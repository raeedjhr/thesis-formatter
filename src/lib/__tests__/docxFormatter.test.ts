import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  M_NS,
  PPR_ORDER,
  RPR_ORDER,
  SECTPR_ORDER,
  W_NS,
  cmToTwips,
  formatDocx,
  getEffectivePageSize,
  inchToTwips,
  inspectDocx,
  lineSpacingToTwips,
  parseXml,
  ptToHalfPoints,
  ptToTwips,
} from '../docxFormatter';
import { BUILTIN_PRESETS, cloneConfig } from '../presets';
import { generateSampleThesisDocx } from '../sampleDocxGenerator';

function assertOrderedChildren(parent: Element, order: readonly string[], label: string): void {
  let lastIdx = -1;
  for (let i = 0; i < parent.childNodes.length; i += 1) {
    const node = parent.childNodes[i];
    if (node.nodeType !== 1) continue;
    const el = node as Element;
    const idx = order.indexOf(el.localName);
    if (idx === -1) continue;
    expect(idx, `${label} element <w:${el.localName}> out of order`).toBeGreaterThanOrEqual(
      lastIdx,
    );
    lastIdx = idx;
  }
}

describe('OOXML exact unit conversions', () => {
  it('converts cm and inches to exact twips', () => {
    expect(inchToTwips(1)).toBe(1440);
    expect(cmToTwips(2.54)).toBe(1440);
    expect(cmToTwips(2.5)).toBe(1417);
    expect(cmToTwips(3.0)).toBe(1701);
    expect(cmToTwips(3.8)).toBe(2154);
  });

  it('converts font sizes, paragraph spacing, and line spacing accurately', () => {
    expect(ptToHalfPoints(12)).toBe(24);
    expect(ptToHalfPoints(10.5)).toBe(21);
    expect(ptToTwips(6)).toBe(120);
    expect(ptToTwips(12)).toBe(240);
    expect(lineSpacingToTwips(1.0)).toBe(240);
    expect(lineSpacingToTwips(1.5)).toBe(360);
    expect(lineSpacingToTwips(2.0)).toBe(480);
  });

  it('returns exact A4 and US Letter dimensions and swaps for landscape', () => {
    expect(getEffectivePageSize('A4', 'portrait')).toEqual({ w: 11906, h: 16838 });
    expect(getEffectivePageSize('LETTER', 'portrait')).toEqual({ w: 12240, h: 15840 });
    expect(getEffectivePageSize('A4', 'landscape')).toEqual({
      w: 16838,
      h: 11906,
      orient: 'landscape',
    });
  });
});

describe('formatDocx round-trip & OOXML integrity', () => {
  it('inspects the sample thesis and formats all XML parts cleanly without errors', async () => {
    const sample = await generateSampleThesisDocx();
    const summary = await inspectDocx(sample.arrayBuffer, sample.fileName, sample.fileSizeBytes);

    expect(summary.fileName).toBe('Sample_Messy_Thesis.docx');
    expect(summary.headingCounts.h1).toBe(3);
    expect(summary.headingCounts.h2).toBe(1);
    expect(summary.headingCounts.h3).toBe(1);
    expect(summary.tableCount).toBe(1);
    expect(summary.imageCount).toBe(1);
    expect(summary.mathCount).toBe(1);

    const uitm = cloneConfig(BUILTIN_PRESETS.find((p) => p.id === 'uitm')!.config);
    uitm.headerFooter.runningHeaderText = 'ADAPTIVE LEARNING THESIS';
    uitm.headerFooter.pageNumberPosition = 'top-right';

    const result = await formatDocx(sample.arrayBuffer.slice(0), uitm);
    expect(result.stats.h1Updated).toBe(3);
    expect(result.stats.sectionsUpdated).toBeGreaterThanOrEqual(1);
    expect(result.stats.tablesPreserved).toBe(1);
    expect(result.stats.imagesPreserved).toBe(1);
    expect(result.stats.mathPreserved).toBe(1);
    expect(result.stats.hyperlinksPreserved).toBe(1);

    // Re-unzip and verify every XML file parses with zero parsererror
    const zip = await JSZip.loadAsync(result.arrayBuffer);
    const xmlPaths = [
      'word/document.xml',
      'word/styles.xml',
      '[Content_Types].xml',
      'word/_rels/document.xml.rels',
      'word/header_thesisformat.xml',
    ];
    for (const path of xmlPaths) {
      const file = zip.file(path);
      expect(file, `Expected ${path} in formatted archive`).not.toBeNull();
      const xml = await file!.async('string');
      const parsed = parseXml(xml, path);
      expect(parsed.getElementsByTagName('parsererror').length).toBe(0);
    }

    // Verify exact sectPr dimensions & margins
    const docXml = await zip.file('word/document.xml')!.async('string');
    const doc = parseXml(docXml);
    const sectPr = doc.getElementsByTagNameNS(W_NS, 'sectPr')[0];
    expect(sectPr).toBeTruthy();
    assertOrderedChildren(sectPr, SECTPR_ORDER, 'sectPr');

    const pgSz = sectPr.getElementsByTagNameNS(W_NS, 'pgSz')[0];
    expect(pgSz.getAttributeNS(W_NS, 'w')).toBe('11906');
    expect(pgSz.getAttributeNS(W_NS, 'h')).toBe('16838');

    const pgMar = sectPr.getElementsByTagNameNS(W_NS, 'pgMar')[0];
    expect(pgMar.getAttributeNS(W_NS, 'left')).toBe(String(cmToTwips(3.8)));
    expect(pgMar.getAttributeNS(W_NS, 'right')).toBe(String(cmToTwips(2.5)));
    expect(pgMar.getAttributeNS(W_NS, 'top')).toBe(String(cmToTwips(2.5)));
    expect(pgMar.getAttributeNS(W_NS, 'bottom')).toBe(String(cmToTwips(2.5)));

    expect(sectPr.getElementsByTagNameNS(W_NS, 'titlePg').length).toBe(1);
    expect(sectPr.getElementsByTagNameNS(W_NS, 'headerReference').length).toBe(1);

    // Verify canonical ordering of all mutated pPr & rPr nodes
    const allPPr = doc.getElementsByTagNameNS(W_NS, 'pPr');
    for (let i = 0; i < allPPr.length; i += 1) {
      assertOrderedChildren(allPPr[i], PPR_ORDER, `pPr[${i}]`);
    }
    const allRPr = doc.getElementsByTagNameNS(W_NS, 'rPr');
    for (let i = 0; i < allRPr.length; i += 1) {
      assertOrderedChildren(allRPr[i], RPR_ORDER, `rPr[${i}]`);
    }

    // Verify embedded elements & inline runs preserved
    expect(doc.getElementsByTagNameNS(W_NS, 'tbl').length).toBe(1);
    expect(doc.getElementsByTagNameNS(W_NS, 'drawing').length).toBe(1);
    expect(doc.getElementsByTagNameNS(M_NS, 'oMath').length).toBe(1);
    expect(doc.getElementsByTagNameNS(W_NS, 'hyperlink').length).toBe(1);
    expect(doc.getElementsByTagNameNS(W_NS, 'vertAlign').length).toBeGreaterThanOrEqual(2);
    expect(doc.getElementsByTagNameNS(W_NS, 'u').length).toBeGreaterThanOrEqual(1);
    expect(doc.getElementsByTagNameNS(W_NS, 'b').length).toBeGreaterThanOrEqual(1);
    expect(doc.getElementsByTagNameNS(W_NS, 'i').length).toBeGreaterThanOrEqual(1);

    // Verify PAGE field exists in managed header
    const headerXml = await zip.file('word/header_thesisformat.xml')!.async('string');
    expect(headerXml).toContain('PAGE');
    expect(headerXml).toContain('ADAPTIVE LEARNING THESIS');
  });

  it('is idempotent when run twice on the same document (no duplicate rels/overrides/refs)', async () => {
    const sample = await generateSampleThesisDocx();
    const apa = cloneConfig(BUILTIN_PRESETS.find((p) => p.id === 'apa7')!.config);
    apa.headerFooter.pageNumberPosition = 'bottom-center';

    const first = await formatDocx(sample.arrayBuffer.slice(0), apa);
    const second = await formatDocx(first.arrayBuffer.slice(0), apa);

    const zip = await JSZip.loadAsync(second.arrayBuffer);
    const relsDoc = parseXml(await zip.file('word/_rels/document.xml.rels')!.async('string'));
    const rels = Array.from(relsDoc.getElementsByTagName('Relationship')).filter(
      (r) => r.getAttribute('Target') === 'footer_thesisformat.xml',
    );
    expect(rels.length).toBe(1);

    const ctDoc = parseXml(await zip.file('[Content_Types].xml')!.async('string'));
    const overrides = Array.from(ctDoc.getElementsByTagName('Override')).filter(
      (o) => o.getAttribute('PartName') === '/word/footer_thesisformat.xml',
    );
    expect(overrides.length).toBe(1);

    const doc = parseXml(await zip.file('word/document.xml')!.async('string'));
    const sectPr = doc.getElementsByTagNameNS(W_NS, 'sectPr')[0];
    expect(sectPr.getElementsByTagNameNS(W_NS, 'footerReference').length).toBe(1);
  });
});
