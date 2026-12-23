import JSZip from 'jszip';
import type {
  AuditItem,
  DocumentSummary,
  FormatConfig,
  FormatResult,
  FormatStats,
  HeadingConfig,
  Orientation,
  PaperSize,
} from '../types/formatting';

// ---------------------------------------------------------------------------
// OOXML Namespaces & Constants
// ---------------------------------------------------------------------------

export const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
export const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const M_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
export const XML_NS = 'http://www.w3.org/XML/1998/namespace';
export const REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
export const CT_NS = 'http://schemas.openxmlformats.org/package/2006/content-types';

export const HEADER_REL_TYPE =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/header';
export const FOOTER_REL_TYPE =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer';

export const HEADER_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml';
export const FOOTER_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml';

export const MANAGED_HEADER_PATH = 'word/header_thesisformat.xml';
export const MANAGED_FOOTER_PATH = 'word/footer_thesisformat.xml';

export const CM_TO_TWIPS = 566.9291339;
export const INCH_TO_TWIPS = 1440;

export const PAPER_DIMENSIONS_TWIPS: Record<PaperSize, { w: number; h: number }> = {
  A4: { w: 11906, h: 16838 },
  LETTER: { w: 12240, h: 15840 },
};

// Canonical OOXML element ordering per ISO/IEC 29500-1 XSD
export const PPR_ORDER = [
  'pStyle',
  'keepNext',
  'keepLines',
  'pageBreakBefore',
  'framePr',
  'widowControl',
  'numPr',
  'suppressLineNumbers',
  'pBdr',
  'shd',
  'tabs',
  'suppressAutoHyphens',
  'kinsoku',
  'wordWrap',
  'overflowPunct',
  'topLinePunct',
  'autoSpaceDE',
  'autoSpaceDN',
  'bidi',
  'adjustRightInd',
  'snapToGrid',
  'spacing',
  'ind',
  'contextualSpacing',
  'mirrorIndents',
  'suppressOverlap',
  'jc',
  'textDirection',
  'textAlignment',
  'textboxTightWrap',
  'outlineLvl',
  'divId',
  'cnfStyle',
  'rPr',
  'sectPr',
  'pPrChange',
] as const;

export const RPR_ORDER = [
  'rStyle',
  'rFonts',
  'b',
  'bCs',
  'i',
  'iCs',
  'caps',
  'smallCaps',
  'strike',
  'dstrike',
  'outline',
  'shadow',
  'emboss',
  'imprint',
  'noProof',
  'snapToGrid',
  'vanish',
  'webHidden',
  'color',
  'spacing',
  'w',
  'kern',
  'position',
  'sz',
  'szCs',
  'highlight',
  'u',
  'effect',
  'bdr',
  'shd',
  'fitText',
  'vertAlign',
  'rtl',
  'cs',
  'em',
  'lang',
  'eastAsianLayout',
  'specVanish',
  'oMath',
  'rPrChange',
] as const;

export const SECTPR_ORDER = [
  'headerReference',
  'footerReference',
  'footnotePr',
  'endnotePr',
  'type',
  'pgSz',
  'pgMar',
  'paperSrc',
  'pgBorders',
  'lnNumType',
  'pgNumType',
  'cols',
  'formProt',
  'vAlign',
  'noEndnote',
  'titlePg',
  'textDirection',
  'bidi',
  'rtlGutter',
  'docGrid',
  'printerSettings',
  'sectPrChange',
] as const;

// ---------------------------------------------------------------------------
// Exact OOXML Unit Conversion Helpers
// ---------------------------------------------------------------------------

export function cmToTwips(cm: number): number {
  return Math.round(cm * CM_TO_TWIPS);
}

export function inchToTwips(inches: number): number {
  return Math.round(inches * INCH_TO_TWIPS);
}

export function twipsToCm(twips: number): number {
  return Math.round((twips / CM_TO_TWIPS) * 100) / 100;
}

export function cmToInches(cm: number): number {
  return Math.round((cm / 2.54) * 100) / 100;
}

export function inchesToCm(inches: number): number {
  return Math.round(inches * 2.54 * 100) / 100;
}

export function ptToHalfPoints(pt: number): number {
  return Math.round(pt * 2);
}

export function ptToTwips(pt: number): number {
  return Math.round(pt * 20);
}

export function lineSpacingToTwips(multiplier: number): number {
  return Math.round(multiplier * 240);
}

export function getEffectivePageSize(
  paperSize: PaperSize,
  orientation: Orientation,
): { w: number; h: number; orient?: 'landscape' } {
  const base = PAPER_DIMENSIONS_TWIPS[paperSize];
  if (orientation === 'landscape') {
    return { w: base.h, h: base.w, orient: 'landscape' };
  }
  return { w: base.w, h: base.h };
}

// ---------------------------------------------------------------------------
// Safe XML & Namespace Helpers
// ---------------------------------------------------------------------------

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

export function parseXml(xmlString: string, context = 'XML'): Document {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const parseErrors = doc.getElementsByTagName('parsererror');
  if (parseErrors.length > 0) {
    const detail = parseErrors[0].textContent?.trim() || 'Malformed XML';
    throw new Error(`Failed to parse ${context}: ${detail}`);
  }
  return doc;
}

export function serializeXml(doc: Document): string {
  const serializer = new XMLSerializer();
  let output = serializer.serializeToString(doc);
  if (!output.startsWith('<?xml')) {
    output = `${XML_HEADER}\n${output}`;
  }
  return output;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getWAttr(el: Element, localName: string): string | null {
  return (
    el.getAttributeNS(W_NS, localName) ??
    el.getAttribute(`w:${localName}`) ??
    el.getAttribute(localName)
  );
}

function setWAttr(el: Element, localName: string, value: string): void {
  el.setAttributeNS(W_NS, `w:${localName}`, value);
}

function removeWAttr(el: Element, localName: string): void {
  if (el.hasAttributeNS(W_NS, localName)) {
    el.removeAttributeNS(W_NS, localName);
  }
  if (el.hasAttribute(`w:${localName}`)) {
    el.removeAttribute(`w:${localName}`);
  }
}

function getDirectWChildren(parent: Element, localName: string): Element[] {
  const matches: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i += 1) {
    const node = parent.childNodes[i];
    if (
      node.nodeType === 1 &&
      (node as Element).localName === localName &&
      ((node as Element).namespaceURI === W_NS || (node as Element).prefix === 'w')
    ) {
      matches.push(node as Element);
    }
  }
  return matches;
}

function getDirectWChild(parent: Element, localName: string): Element | null {
  return getDirectWChildren(parent, localName)[0] ?? null;
}

function getDirectChildrenByLocalName(parent: Element, localName: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i += 1) {
    const node = parent.childNodes[i];
    if (node.nodeType === 1 && (node as Element).localName === localName) {
      out.push(node as Element);
    }
  }
  return out;
}

function insertOrderedWChild(
  parent: Element,
  child: Element,
  order: readonly string[],
): Element {
  const targetIndex = order.indexOf(child.localName);
  if (targetIndex === -1) {
    parent.appendChild(child);
    return child;
  }

  for (let i = 0; i < parent.childNodes.length; i += 1) {
    const node = parent.childNodes[i];
    if (node.nodeType !== 1) continue;
    const sibling = node as Element;
    const siblingIndex = order.indexOf(sibling.localName);
    if (siblingIndex !== -1 && siblingIndex > targetIndex) {
      parent.insertBefore(child, sibling);
      return child;
    }
  }

  parent.appendChild(child);
  return child;
}

function sortOrderedWChildren(parent: Element, order: readonly string[]): void {
  const children: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i += 1) {
    const node = parent.childNodes[i];
    if (node.nodeType === 1) {
      children.push(node as Element);
    }
  }
  const sorted = [...children].sort((a, b) => {
    const ia = order.indexOf(a.localName);
    const ib = order.indexOf(b.localName);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
  for (const child of sorted) {
    parent.appendChild(child);
  }
}

function getOrCreateOrderedWChild(
  doc: Document,
  parent: Element,
  localName: string,
  order: readonly string[],
): Element {
  const existing = getDirectWChild(parent, localName);
  if (existing) {
    sortOrderedWChildren(parent, order);
    return existing;
  }
  const el = doc.createElementNS(W_NS, `w:${localName}`);
  const inserted = insertOrderedWChild(parent, el, order);
  sortOrderedWChildren(parent, order);
  return inserted;
}

function removeDirectWChild(parent: Element, localName: string): void {
  const matches = getDirectWChildren(parent, localName);
  for (const el of matches) {
    parent.removeChild(el);
  }
}

function ensurePPr(doc: Document, p: Element): Element {
  const existing = getDirectWChild(p, 'pPr');
  if (existing) return existing;
  const pPr = doc.createElementNS(W_NS, 'w:pPr');
  p.insertBefore(pPr, p.firstChild);
  return pPr;
}

function ensureRPr(doc: Document, r: Element): Element {
  const existing = getDirectWChild(r, 'rPr');
  if (existing) return existing;
  const rPr = doc.createElementNS(W_NS, 'w:rPr');
  r.insertBefore(rPr, r.firstChild);
  return rPr;
}

function hasAncestorLocalName(el: Element, names: Set<string>, stopAt?: Element): boolean {
  let curr = el.parentElement;
  while (curr && curr !== stopAt) {
    if (names.has(curr.localName)) return true;
    curr = curr.parentElement;
  }
  return false;
}

function getParagraphText(p: Element): string {
  const parts: string[] = [];
  const tNodes = p.getElementsByTagNameNS(W_NS, 't');
  for (let i = 0; i < tNodes.length; i += 1) {
    parts.push(tNodes[i].textContent ?? '');
  }
  return parts.join('').trim();
}

// ---------------------------------------------------------------------------
// Style Resolution Helpers
// ---------------------------------------------------------------------------

interface StyleMaps {
  h1Ids: Set<string>;
  h2Ids: Set<string>;
  h3Ids: Set<string>;
  captionIds: Set<string>;
  normalId: string;
}

function buildStyleMaps(stylesDoc: Document | null): StyleMaps {
  const maps: StyleMaps = {
    h1Ids: new Set(['Heading1', 'heading1', 'Heading 1']),
    h2Ids: new Set(['Heading2', 'heading2', 'Heading 2']),
    h3Ids: new Set(['Heading3', 'heading3', 'Heading 3']),
    captionIds: new Set(['Caption', 'caption']),
    normalId: 'Normal',
  };

  if (!stylesDoc) return maps;

  const styles = stylesDoc.getElementsByTagNameNS(W_NS, 'style');
  for (let i = 0; i < styles.length; i += 1) {
    const style = styles[i];
    const styleType = getWAttr(style, 'type');
    if (styleType !== 'paragraph') continue;
    const styleId = getWAttr(style, 'styleId');
    if (!styleId) continue;

    const nameEl = getDirectWChild(style, 'name');
    const nameVal = nameEl ? (getWAttr(nameEl, 'val') ?? '').trim().toLowerCase() : '';
    const isDefault = getWAttr(style, 'default') === '1' || getWAttr(style, 'default') === 'true';

    if (isDefault || nameVal === 'normal') {
      maps.normalId = styleId;
    }
    if (nameVal === 'heading 1' || styleId.toLowerCase() === 'heading1') {
      maps.h1Ids.add(styleId);
    } else if (nameVal === 'heading 2' || styleId.toLowerCase() === 'heading2') {
      maps.h2Ids.add(styleId);
    } else if (nameVal === 'heading 3' || styleId.toLowerCase() === 'heading3') {
      maps.h3Ids.add(styleId);
    } else if (nameVal === 'caption' || styleId.toLowerCase() === 'caption') {
      maps.captionIds.add(styleId);
    }
  }

  return maps;
}

function applyFontToRPr(
  doc: Document,
  rPr: Element,
  fontFamily: string,
  fontSizePt?: number,
  forceBlack?: boolean,
): void {
  const rFonts = getOrCreateOrderedWChild(doc, rPr, 'rFonts', RPR_ORDER);
  removeWAttr(rFonts, 'asciiTheme');
  removeWAttr(rFonts, 'hAnsiTheme');
  removeWAttr(rFonts, 'cstheme');
  removeWAttr(rFonts, 'eastAsiaTheme');
  setWAttr(rFonts, 'ascii', fontFamily);
  setWAttr(rFonts, 'hAnsi', fontFamily);
  setWAttr(rFonts, 'cs', fontFamily);
  setWAttr(rFonts, 'eastAsia', fontFamily);

  if (typeof fontSizePt === 'number' && fontSizePt > 0) {
    const halfPts = String(ptToHalfPoints(fontSizePt));
    const sz = getOrCreateOrderedWChild(doc, rPr, 'sz', RPR_ORDER);
    setWAttr(sz, 'val', halfPts);
    const szCs = getOrCreateOrderedWChild(doc, rPr, 'szCs', RPR_ORDER);
    setWAttr(szCs, 'val', halfPts);
  }

  if (forceBlack) {
    const color = getOrCreateOrderedWChild(doc, rPr, 'color', RPR_ORDER);
    removeWAttr(color, 'themeColor');
    removeWAttr(color, 'themeTint');
    removeWAttr(color, 'themeShade');
    setWAttr(color, 'val', '000000');
  }
}

function applyToggleElement(
  doc: Document,
  parent: Element,
  localName: string,
  order: readonly string[],
  enabled: boolean,
): void {
  if (enabled) {
    const el = getOrCreateOrderedWChild(doc, parent, localName, order);
    removeWAttr(el, 'val');
  } else {
    const el = getOrCreateOrderedWChild(doc, parent, localName, order);
    setWAttr(el, 'val', '0');
  }
}

function applyHeadingStyleToPPr(
  doc: Document,
  pPr: Element,
  heading: HeadingConfig,
  lineSpacing: number,
  widowOrphan: boolean,
  suppressPageBreak = false,
): void {
  // keepNext
  applyToggleElement(doc, pPr, 'keepNext', PPR_ORDER, heading.keepWithNext);

  // pageBreakBefore
  if (heading.pageBreakBefore) {
    if (suppressPageBreak) {
      const pbb = getOrCreateOrderedWChild(doc, pPr, 'pageBreakBefore', PPR_ORDER);
      setWAttr(pbb, 'val', '0');
    } else {
      const pbb = getOrCreateOrderedWChild(doc, pPr, 'pageBreakBefore', PPR_ORDER);
      removeWAttr(pbb, 'val');
    }
  } else {
    removeDirectWChild(pPr, 'pageBreakBefore');
  }

  // widowControl
  applyToggleElement(doc, pPr, 'widowControl', PPR_ORDER, widowOrphan);

  // spacing
  const spacing = getOrCreateOrderedWChild(doc, pPr, 'spacing', PPR_ORDER);
  setWAttr(spacing, 'before', String(ptToTwips(heading.spaceBeforePt)));
  setWAttr(spacing, 'after', String(ptToTwips(heading.spaceAfterPt)));
  setWAttr(spacing, 'line', String(lineSpacingToTwips(lineSpacing)));
  setWAttr(spacing, 'lineRule', 'auto');

  // Clear body first-line indent on headings
  const ind = getOrCreateOrderedWChild(doc, pPr, 'ind', PPR_ORDER);
  setWAttr(ind, 'firstLine', '0');

  // alignment
  const jc = getOrCreateOrderedWChild(doc, pPr, 'jc', PPR_ORDER);
  setWAttr(jc, 'val', heading.alignment);
}

function applyHeadingStyleToRPr(
  doc: Document,
  rPr: Element,
  heading: HeadingConfig,
  fontFamily: string,
  forceBlack: boolean,
): void {
  applyFontToRPr(doc, rPr, fontFamily, heading.fontSizePt, forceBlack);
  applyToggleElement(doc, rPr, 'b', RPR_ORDER, heading.bold);
  applyToggleElement(doc, rPr, 'bCs', RPR_ORDER, heading.bold);
  if (heading.uppercase) {
    const caps = getOrCreateOrderedWChild(doc, rPr, 'caps', RPR_ORDER);
    removeWAttr(caps, 'val');
  } else {
    removeDirectWChild(rPr, 'caps');
  }
}

function createMinimalStylesDoc(): Document {
  return parseXml(
    `${XML_HEADER}
<w:styles xmlns:w="${W_NS}" xmlns:r="${R_NS}">
  <w:docDefaults>
    <w:rPrDefault><w:rPr/></w:rPrDefault>
    <w:pPrDefault><w:pPr/></w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
  </w:style>
</w:styles>`,
    'minimal styles.xml',
  );
}

// ---------------------------------------------------------------------------
// Header / Footer / Relationships / Content Types Helpers
// ---------------------------------------------------------------------------

function buildPageFieldRunsXml(
  fontFamily: string,
  fontSizePt: number,
  italic = false,
): string {
  const halfPts = ptToHalfPoints(fontSizePt);
  const escFont = escapeXml(fontFamily);
  const italicXml = italic ? '<w:i/><w:iCs/>' : '';
  const rPr = `<w:rPr><w:rFonts w:ascii="${escFont}" w:hAnsi="${escFont}" w:cs="${escFont}" w:eastAsia="${escFont}"/>${italicXml}<w:color w:val="000000"/><w:sz w:val="${halfPts}"/><w:szCs w:val="${halfPts}"/></w:rPr>`;

  return [
    `<w:r>${rPr}<w:fldChar w:fldCharType="begin"/></w:r>`,
    `<w:r>${rPr}<w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>`,
    `<w:r>${rPr}<w:fldChar w:fldCharType="separate"/></w:r>`,
    `<w:r>${rPr}<w:t>1</w:t></w:r>`,
    `<w:r>${rPr}<w:fldChar w:fldCharType="end"/></w:r>`,
  ].join('');
}

function buildTextRunXml(
  text: string,
  fontFamily: string,
  fontSizePt: number,
  italic = false,
): string {
  const halfPts = ptToHalfPoints(fontSizePt);
  const escFont = escapeXml(fontFamily);
  const italicXml = italic ? '<w:i/><w:iCs/>' : '';
  const rPr = `<w:rPr><w:rFonts w:ascii="${escFont}" w:hAnsi="${escFont}" w:cs="${escFont}" w:eastAsia="${escFont}"/>${italicXml}<w:color w:val="000000"/><w:sz w:val="${halfPts}"/><w:szCs w:val="${halfPts}"/></w:rPr>`;
  return `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

function buildHeaderXml(config: FormatConfig, contentWidthTwips: number): string {
  const { pageNumberPosition, runningHeaderText, runningHeaderAlignment, runningHeaderItalic } =
    config.headerFooter;
  const trimmedText = runningHeaderText.trim();
  const hasPageNum = pageNumberPosition === 'top-right';
  const fontFamily = config.typography.fontFamily;
  const sizePt = Math.min(config.typography.fontSizePt, 12);

  let pPrInner = '';
  let content = '';

  if (trimmedText && hasPageNum) {
    if (runningHeaderAlignment === 'left') {
      pPrInner = `<w:tabs><w:tab w:val="right" w:pos="${Math.max(1440, contentWidthTwips)}"/></w:tabs><w:jc w:val="left"/>`;
      content =
        buildTextRunXml(trimmedText, fontFamily, sizePt, runningHeaderItalic) +
        '<w:r><w:tab/></w:r>' +
        buildPageFieldRunsXml(fontFamily, sizePt, false);
    } else {
      pPrInner = '<w:jc w:val="right"/>';
      content =
        buildTextRunXml(`${trimmedText}   `, fontFamily, sizePt, runningHeaderItalic) +
        buildPageFieldRunsXml(fontFamily, sizePt, false);
    }
  } else if (hasPageNum) {
    pPrInner = '<w:jc w:val="right"/>';
    content = buildPageFieldRunsXml(fontFamily, sizePt, false);
  } else {
    pPrInner = `<w:jc w:val="${runningHeaderAlignment}"/>`;
    content = buildTextRunXml(trimmedText, fontFamily, sizePt, runningHeaderItalic);
  }

  return `${XML_HEADER}
<w:hdr xmlns:w="${W_NS}" xmlns:r="${R_NS}">
  <w:p>
    <w:pPr>${pPrInner}</w:pPr>
    ${content}
  </w:p>
</w:hdr>`;
}

function buildFooterXml(config: FormatConfig): string {
  const alignment =
    config.headerFooter.pageNumberPosition === 'bottom-right' ? 'right' : 'center';
  const fontFamily = config.typography.fontFamily;
  const sizePt = Math.min(config.typography.fontSizePt, 12);

  return `${XML_HEADER}
<w:ftr xmlns:w="${W_NS}" xmlns:r="${R_NS}">
  <w:p>
    <w:pPr><w:jc w:val="${alignment}"/></w:pPr>
    ${buildPageFieldRunsXml(fontFamily, sizePt, false)}
  </w:p>
</w:ftr>`;
}

function upsertRelationship(
  relsDoc: Document,
  target: string,
  type: string,
): string {
  const root = relsDoc.documentElement;
  const rels = getDirectChildrenByLocalName(root, 'Relationship');

  let maxNum = 0;
  for (const rel of rels) {
    const id = rel.getAttribute('Id') ?? '';
    const match = /^rId(\d+)$/i.exec(id);
    if (match) {
      maxNum = Math.max(maxNum, Number(match[1]));
    }
    if (rel.getAttribute('Target') === target && rel.getAttribute('Type') === type) {
      return id;
    }
  }

  const newId = `rId${maxNum + 1}`;
  const relEl = relsDoc.createElementNS(REL_NS, 'Relationship');
  relEl.setAttribute('Id', newId);
  relEl.setAttribute('Type', type);
  relEl.setAttribute('Target', target);
  root.appendChild(relEl);
  return newId;
}

function upsertContentTypeOverride(
  ctDoc: Document,
  partName: string,
  contentType: string,
): void {
  const root = ctDoc.documentElement;
  const overrides = getDirectChildrenByLocalName(root, 'Override');
  for (const ov of overrides) {
    if (ov.getAttribute('PartName') === partName) {
      ov.setAttribute('ContentType', contentType);
      return;
    }
  }
  const ovEl = ctDoc.createElementNS(CT_NS, 'Override');
  ovEl.setAttribute('PartName', partName);
  ovEl.setAttribute('ContentType', contentType);
  root.appendChild(ovEl);
}

// ---------------------------------------------------------------------------
// Document Inspection (for Upload Intelligence Strip)
// ---------------------------------------------------------------------------

export async function inspectDocx(
  arrayBuffer: ArrayBuffer,
  fileName: string,
  fileSizeBytes: number,
): Promise<DocumentSummary> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('This file does not appear to be a valid .docx archive (missing word/document.xml).');
  }

  const docXml = await docFile.async('string');
  const doc = parseXml(docXml, 'word/document.xml');

  const stylesFile = zip.file('word/styles.xml');
  const stylesDoc = stylesFile ? parseXml(await stylesFile.async('string'), 'word/styles.xml') : null;
  const styleMaps = buildStyleMaps(stylesDoc);

  const paragraphs = doc.getElementsByTagNameNS(W_NS, 'p');
  const paragraphCount = paragraphs.length;
  const headingCounts = { h1: 0, h2: 0, h3: 0 };
  const fontSet = new Set<string>();
  let wordCount = 0;

  for (let i = 0; i < paragraphs.length; i += 1) {
    const p = paragraphs[i];
    const pPr = getDirectWChild(p, 'pPr');
    const pStyleEl = pPr ? getDirectWChild(pPr, 'pStyle') : null;
    const styleId = pStyleEl ? (getWAttr(pStyleEl, 'val') ?? '') : '';

    if (styleMaps.h1Ids.has(styleId)) headingCounts.h1 += 1;
    else if (styleMaps.h2Ids.has(styleId)) headingCounts.h2 += 1;
    else if (styleMaps.h3Ids.has(styleId)) headingCounts.h3 += 1;

    const text = getParagraphText(p);
    if (text) {
      wordCount += text.split(/\s+/).filter(Boolean).length;
    }
  }

  const collectFonts = (xmlDoc: Document | null) => {
    if (!xmlDoc) return;
    const rFontsList = xmlDoc.getElementsByTagNameNS(W_NS, 'rFonts');
    for (let i = 0; i < rFontsList.length; i += 1) {
      const f = rFontsList[i];
      const ascii = getWAttr(f, 'ascii');
      const hAnsi = getWAttr(f, 'hAnsi');
      if (ascii && !ascii.startsWith('+')) fontSet.add(ascii);
      else if (hAnsi && !hAnsi.startsWith('+')) fontSet.add(hAnsi);
    }
  };
  collectFonts(stylesDoc);
  collectFonts(doc);

  const tableCount = doc.getElementsByTagNameNS(W_NS, 'tbl').length;
  const drawingCount = doc.getElementsByTagNameNS(W_NS, 'drawing').length;
  const pictCount = doc.getElementsByTagNameNS(W_NS, 'pict').length;
  const imageCount = drawingCount + pictCount;

  const oMathPara = doc.getElementsByTagNameNS(M_NS, 'oMathPara').length;
  const oMath = doc.getElementsByTagNameNS(M_NS, 'oMath').length;
  const mathCount = oMathPara > 0 ? oMathPara : oMath;

  // Read current margins from last sectPr
  let currentMarginsCm: DocumentSummary['currentMarginsCm'];
  const sectPrList = doc.getElementsByTagNameNS(W_NS, 'sectPr');
  if (sectPrList.length > 0) {
    const lastSect = sectPrList[sectPrList.length - 1];
    const pgMar = getDirectWChild(lastSect, 'pgMar');
    if (pgMar) {
      const top = Number(getWAttr(pgMar, 'top'));
      const bottom = Number(getWAttr(pgMar, 'bottom'));
      const left = Number(getWAttr(pgMar, 'left'));
      const right = Number(getWAttr(pgMar, 'right'));
      if ([top, bottom, left, right].every((n) => Number.isFinite(n) && n >= 0)) {
        currentMarginsCm = {
          top: twipsToCm(top),
          bottom: twipsToCm(bottom),
          left: twipsToCm(left),
          right: twipsToCm(right),
        };
      }
    }
  }

  // Estimated pages from docProps/app.xml if available, otherwise word count heuristic
  let estimatedPages = Math.max(1, Math.ceil(wordCount / 300));
  const appFile = zip.file('docProps/app.xml');
  if (appFile) {
    try {
      const appDoc = parseXml(await appFile.async('string'), 'docProps/app.xml');
      const pagesEls = appDoc.getElementsByTagName('Pages');
      if (pagesEls.length > 0) {
        const parsedPages = parseInt(pagesEls[0].textContent ?? '', 10);
        if (Number.isFinite(parsedPages) && parsedPages > 0) {
          estimatedPages = parsedPages;
        }
      }
    } catch {
      // Fallback to word count estimate
    }
  }

  return {
    fileName,
    fileSizeBytes,
    estimatedPages,
    paragraphCount,
    headingCounts,
    tableCount,
    imageCount,
    mathCount,
    detectedFonts: Array.from(fontSet).slice(0, 6),
    currentMarginsCm,
  };
}

// ---------------------------------------------------------------------------
// Core OOXML Formatting Engine
// ---------------------------------------------------------------------------

const SKIP_PARAGRAPH_ANCESTORS = new Set(['oMath', 'oMathPara', 'txbxContent']);
const SKIP_RUN_ANCESTORS = new Set(['oMath', 'oMathPara']);
const CAPTION_REGEX = /^(figure|fig\.?|table)\s+\d+/i;

export async function formatDocx(
  inputBuffer: ArrayBuffer,
  config: FormatConfig,
): Promise<FormatResult> {
  const zip = await JSZip.loadAsync(inputBuffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Invalid .docx file: missing word/document.xml');
  }

  const doc = parseXml(await docFile.async('string'), 'word/document.xml');

  const stylesFile = zip.file('word/styles.xml');
  const stylesDoc = stylesFile
    ? parseXml(await stylesFile.async('string'), 'word/styles.xml')
    : createMinimalStylesDoc();

  const ctFile = zip.file('[Content_Types].xml');
  if (!ctFile) {
    throw new Error('Invalid .docx file: missing [Content_Types].xml');
  }
  const ctDoc = parseXml(await ctFile.async('string'), '[Content_Types].xml');

  const relsPath = 'word/_rels/document.xml.rels';
  const relsFile = zip.file(relsPath);
  const relsDoc = relsFile
    ? parseXml(await relsFile.async('string'), relsPath)
    : parseXml(
        `${XML_HEADER}\n<Relationships xmlns="${REL_NS}"></Relationships>`,
        relsPath,
      );

  const styleMaps = buildStyleMaps(stylesDoc);
  const stats: FormatStats = {
    paragraphsNormalized: 0,
    h1Updated: 0,
    h2Updated: 0,
    h3Updated: 0,
    sectionsUpdated: 0,
    tablesPreserved: doc.getElementsByTagNameNS(W_NS, 'tbl').length,
    tablesFormatted: 0,
    captionsFormatted: 0,
    imagesPreserved:
      doc.getElementsByTagNameNS(W_NS, 'drawing').length +
      doc.getElementsByTagNameNS(W_NS, 'pict').length,
    mathPreserved:
      doc.getElementsByTagNameNS(M_NS, 'oMathPara').length ||
      doc.getElementsByTagNameNS(M_NS, 'oMath').length,
    hyperlinksPreserved: doc.getElementsByTagNameNS(W_NS, 'hyperlink').length,
  };

  // 1. Update word/styles.xml
  updateStylesDocument(stylesDoc, styleMaps, config);

  // 2. Update paragraphs & runs in word/document.xml
  const body = doc.getElementsByTagNameNS(W_NS, 'body')[0];
  if (!body) {
    throw new Error('Invalid .docx file: missing w:body element');
  }

  const topLevelParagraphs = getDirectWChildren(body, 'p');
  const firstTopLevelParagraph = topLevelParagraphs[0] ?? null;

  const allParagraphs = body.getElementsByTagNameNS(W_NS, 'p');
  for (let i = 0; i < allParagraphs.length; i += 1) {
    const p = allParagraphs[i];
    if (hasAncestorLocalName(p, SKIP_PARAGRAPH_ANCESTORS, body)) continue;

    const inTable = hasAncestorLocalName(p, new Set(['tbl']), body);
    const pPr = getDirectWChild(p, 'pPr');
    const pStyleEl = pPr ? getDirectWChild(pPr, 'pStyle') : null;
    const styleId = pStyleEl ? (getWAttr(pStyleEl, 'val') ?? '') : '';
    const text = getParagraphText(p);

    const isH1 = styleMaps.h1Ids.has(styleId);
    const isH2 = styleMaps.h2Ids.has(styleId);
    const isH3 = styleMaps.h3Ids.has(styleId);
    const isCaption =
      styleMaps.captionIds.has(styleId) ||
      (!isH1 && !isH2 && !isH3 && !inTable && CAPTION_REGEX.test(text));

    if (isH1 || isH2 || isH3) {
      const headingCfg = isH1
        ? config.headings.h1
        : isH2
          ? config.headings.h2
          : config.headings.h3;
      const targetPPr = ensurePPr(doc, p);
      applyHeadingStyleToPPr(
        doc,
        targetPPr,
        headingCfg,
        config.paragraph.lineSpacing,
        config.paragraph.widowOrphanControl,
        isH1 && p === firstTopLevelParagraph,
      );

      // Clean direct paragraph-level rPr mark on heading
      const pRPr = getDirectWChild(targetPPr, 'rPr');
      if (pRPr) {
        applyHeadingStyleToRPr(
          doc,
          pRPr,
          headingCfg,
          config.typography.fontFamily,
          config.typography.forceBlackText,
        );
      }

      // Normalize runs inside heading
      const runs = p.getElementsByTagNameNS(W_NS, 'r');
      for (let rIdx = 0; rIdx < runs.length; rIdx += 1) {
        const r = runs[rIdx];
        if (hasAncestorLocalName(r, SKIP_RUN_ANCESTORS, p)) continue;
        const rPr = ensureRPr(doc, r);
        applyHeadingStyleToRPr(
          doc,
          rPr,
          headingCfg,
          config.typography.fontFamily,
          config.typography.forceBlackText,
        );
      }

      if (isH1) stats.h1Updated += 1;
      else if (isH2) stats.h2Updated += 1;
      else stats.h3Updated += 1;
      continue;
    }

    if (inTable) {
      if (config.tablesAndCaptions.formatTables) {
        const runs = p.getElementsByTagNameNS(W_NS, 'r');
        for (let rIdx = 0; rIdx < runs.length; rIdx += 1) {
          const r = runs[rIdx];
          if (hasAncestorLocalName(r, SKIP_RUN_ANCESTORS, p)) continue;
          const rPr = ensureRPr(doc, r);
          const inHyperlink = hasAncestorLocalName(r, new Set(['hyperlink']), p);
          applyFontToRPr(
            doc,
            rPr,
            config.typography.fontFamily,
            config.tablesAndCaptions.tableFontSizePt,
            inHyperlink ? false : config.typography.forceBlackText,
          );
        }
        stats.tablesFormatted += 1;
      }
      continue;
    }

    if (isCaption && config.tablesAndCaptions.formatCaptions) {
      const targetPPr = ensurePPr(doc, p);
      applyToggleElement(
        doc,
        targetPPr,
        'widowControl',
        PPR_ORDER,
        config.paragraph.widowOrphanControl,
      );
      if (/^table\s+\d+/i.test(text)) {
        applyToggleElement(doc, targetPPr, 'keepNext', PPR_ORDER, true);
      }
      const spacing = getOrCreateOrderedWChild(doc, targetPPr, 'spacing', PPR_ORDER);
      setWAttr(spacing, 'before', String(ptToTwips(6)));
      setWAttr(spacing, 'after', String(ptToTwips(6)));
      setWAttr(spacing, 'line', String(lineSpacingToTwips(1.15)));
      setWAttr(spacing, 'lineRule', 'auto');

      const runs = p.getElementsByTagNameNS(W_NS, 'r');
      for (let rIdx = 0; rIdx < runs.length; rIdx += 1) {
        const r = runs[rIdx];
        if (hasAncestorLocalName(r, SKIP_RUN_ANCESTORS, p)) continue;
        const rPr = ensureRPr(doc, r);
        const inHyperlink = hasAncestorLocalName(r, new Set(['hyperlink']), p);
        applyFontToRPr(
          doc,
          rPr,
          config.typography.fontFamily,
          config.tablesAndCaptions.captionFontSizePt,
          inHyperlink ? false : config.typography.forceBlackText,
        );
      }
      stats.captionsFormatted += 1;
      continue;
    }

    // Standard body paragraph
    const targetPPr = ensurePPr(doc, p);
    applyToggleElement(
      doc,
      targetPPr,
      'widowControl',
      PPR_ORDER,
      config.paragraph.widowOrphanControl,
    );

    const spacing = getOrCreateOrderedWChild(doc, targetPPr, 'spacing', PPR_ORDER);
    setWAttr(spacing, 'before', String(ptToTwips(config.paragraph.spaceBeforePt)));
    setWAttr(spacing, 'after', String(ptToTwips(config.paragraph.spaceAfterPt)));
    setWAttr(spacing, 'line', String(lineSpacingToTwips(config.paragraph.lineSpacing)));
    setWAttr(spacing, 'lineRule', 'auto');

    // Keep list indents intact if w:numPr is present
    const hasNumPr = Boolean(getDirectWChild(targetPPr, 'numPr'));
    if (!hasNumPr) {
      const ind = getOrCreateOrderedWChild(doc, targetPPr, 'ind', PPR_ORDER);
      setWAttr(ind, 'firstLine', String(cmToTwips(config.paragraph.firstLineIndentCm)));
      removeWAttr(ind, 'firstLineChars');
    }

    // Preserve explicit centered title blocks only? No: apply user's chosen alignment cleanly
    const jc = getOrCreateOrderedWChild(doc, targetPPr, 'jc', PPR_ORDER);
    setWAttr(jc, 'val', config.paragraph.alignment);

    // Update paragraph mark rPr
    const pRPr = getDirectWChild(targetPPr, 'rPr');
    if (pRPr && config.typography.overrideDirectRunFormatting) {
      applyFontToRPr(
        doc,
        pRPr,
        config.typography.fontFamily,
        config.typography.fontSizePt,
        config.typography.forceBlackText,
      );
    }

    // Update runs while strictly preserving bold/italic/underline/vertAlign/drawings/math/hyperlinks
    const runs = p.getElementsByTagNameNS(W_NS, 'r');
    for (let rIdx = 0; rIdx < runs.length; rIdx += 1) {
      const r = runs[rIdx];
      if (hasAncestorLocalName(r, SKIP_RUN_ANCESTORS, p)) continue;

      const inHyperlink = hasAncestorLocalName(r, new Set(['hyperlink']), p);
      if (config.typography.overrideDirectRunFormatting || config.typography.forceBlackText) {
        const rPr = ensureRPr(doc, r);
        if (config.typography.overrideDirectRunFormatting) {
          applyFontToRPr(
            doc,
            rPr,
            config.typography.fontFamily,
            config.typography.fontSizePt,
            inHyperlink ? false : config.typography.forceBlackText,
          );
        } else if (config.typography.forceBlackText && !inHyperlink) {
          const color = getOrCreateOrderedWChild(doc, rPr, 'color', RPR_ORDER);
          removeWAttr(color, 'themeColor');
          removeWAttr(color, 'themeTint');
          removeWAttr(color, 'themeShade');
          setWAttr(color, 'val', '000000');
        }
      }
    }

    stats.paragraphsNormalized += 1;
  }

  // 3. Headers, Footers & Page Numbers
  const pageDims = getEffectivePageSize(config.page.paperSize, config.page.orientation);
  const leftMarginTwips = cmToTwips(config.page.marginLeftCm);
  const rightMarginTwips = cmToTwips(config.page.marginRightCm);
  const topMarginTwips = cmToTwips(config.page.marginTopCm);
  const bottomMarginTwips = cmToTwips(config.page.marginBottomCm);
  const headerDistTwips = cmToTwips(config.page.headerDistanceCm);
  const footerDistTwips = cmToTwips(config.page.footerDistanceCm);
  const contentWidthTwips = pageDims.w - leftMarginTwips - rightMarginTwips;

  const needsHeader =
    config.headerFooter.pageNumberPosition === 'top-right' ||
    config.headerFooter.runningHeaderText.trim().length > 0;
  const needsFooter =
    config.headerFooter.pageNumberPosition === 'bottom-center' ||
    config.headerFooter.pageNumberPosition === 'bottom-right';

  let headerRelId: string | null = null;
  let footerRelId: string | null = null;

  if (needsHeader) {
    const headerXml = buildHeaderXml(config, contentWidthTwips);
    zip.file(MANAGED_HEADER_PATH, headerXml);
    headerRelId = upsertRelationship(relsDoc, 'header_thesisformat.xml', HEADER_REL_TYPE);
    upsertContentTypeOverride(ctDoc, `/${MANAGED_HEADER_PATH}`, HEADER_CONTENT_TYPE);
  }

  if (needsFooter) {
    const footerXml = buildFooterXml(config);
    zip.file(MANAGED_FOOTER_PATH, footerXml);
    footerRelId = upsertRelationship(relsDoc, 'footer_thesisformat.xml', FOOTER_REL_TYPE);
    upsertContentTypeOverride(ctDoc, `/${MANAGED_FOOTER_PATH}`, FOOTER_CONTENT_TYPE);
  }

  // 4. Update ALL w:sectPr elements (create body-level sectPr if absent)
  if (!getDirectWChild(body, 'sectPr')) {
    const newSectPr = doc.createElementNS(W_NS, 'w:sectPr');
    body.appendChild(newSectPr);
  }

  const sectPrList = body.getElementsByTagNameNS(W_NS, 'sectPr');
  for (let i = 0; i < sectPrList.length; i += 1) {
    const sectPr = sectPrList[i];

    // Page size
    const pgSz = getOrCreateOrderedWChild(doc, sectPr, 'pgSz', SECTPR_ORDER);
    setWAttr(pgSz, 'w', String(pageDims.w));
    setWAttr(pgSz, 'h', String(pageDims.h));
    if (pageDims.orient === 'landscape') {
      setWAttr(pgSz, 'orient', 'landscape');
    } else {
      removeWAttr(pgSz, 'orient');
    }

    // Margins
    const pgMar = getOrCreateOrderedWChild(doc, sectPr, 'pgMar', SECTPR_ORDER);
    setWAttr(pgMar, 'top', String(topMarginTwips));
    setWAttr(pgMar, 'right', String(rightMarginTwips));
    setWAttr(pgMar, 'bottom', String(bottomMarginTwips));
    setWAttr(pgMar, 'left', String(leftMarginTwips));
    setWAttr(pgMar, 'header', String(headerDistTwips));
    setWAttr(pgMar, 'footer', String(footerDistTwips));
    setWAttr(pgMar, 'gutter', '0');

    // Different first page (w:titlePg)
    if (config.headerFooter.differentFirstPage) {
      const titlePg = getOrCreateOrderedWChild(doc, sectPr, 'titlePg', SECTPR_ORDER);
      removeWAttr(titlePg, 'val');
    } else {
      removeDirectWChild(sectPr, 'titlePg');
    }

    // Remove existing default header/footer references before linking updated ones
    for (const ref of getDirectWChildren(sectPr, 'headerReference')) {
      const type = getWAttr(ref, 'type') ?? 'default';
      if (type === 'default') sectPr.removeChild(ref);
    }
    for (const ref of getDirectWChildren(sectPr, 'footerReference')) {
      const type = getWAttr(ref, 'type') ?? 'default';
      if (type === 'default') sectPr.removeChild(ref);
    }

    if (headerRelId) {
      const hRef = doc.createElementNS(W_NS, 'w:headerReference');
      setWAttr(hRef, 'type', 'default');
      hRef.setAttributeNS(R_NS, 'r:id', headerRelId);
      insertOrderedWChild(sectPr, hRef, SECTPR_ORDER);
    }

    if (footerRelId) {
      const fRef = doc.createElementNS(W_NS, 'w:footerReference');
      setWAttr(fRef, 'type', 'default');
      fRef.setAttributeNS(R_NS, 'r:id', footerRelId);
      insertOrderedWChild(sectPr, fRef, SECTPR_ORDER);
    }

    stats.sectionsUpdated += 1;
  }

  // 5. Serialize XML files back into archive
  zip.file('word/document.xml', serializeXml(doc));
  zip.file('word/styles.xml', serializeXml(stylesDoc));
  zip.file('[Content_Types].xml', serializeXml(ctDoc));
  zip.file(relsPath, serializeXml(relsDoc));

  // Optional: ensure word/settings.xml marks updateFields if present so Word refreshes PAGE fields
  const settingsFile = zip.file('word/settings.xml');
  if (settingsFile && (needsHeader || needsFooter)) {
    try {
      const settingsDoc = parseXml(await settingsFile.async('string'), 'word/settings.xml');
      const root = settingsDoc.documentElement;
      const existing = getDirectWChild(root, 'updateFields');
      if (existing) {
        setWAttr(existing, 'val', 'true');
      } else {
        const uf = settingsDoc.createElementNS(W_NS, 'w:updateFields');
        setWAttr(uf, 'val', 'true');
        root.appendChild(uf);
      }
      zip.file('word/settings.xml', serializeXml(settingsDoc));
    } catch {
      // Leave settings.xml untouched if unreadable
    }
  }

  const outArrayBuffer = await zip.generateAsync({
    type: 'arraybuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const blob = new Blob([outArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  const audit = buildAuditReport(config, stats, needsHeader, needsFooter);

  return {
    blob,
    arrayBuffer: outArrayBuffer,
    audit,
    stats,
  };
}

function updateStylesDocument(
  stylesDoc: Document,
  styleMaps: StyleMaps,
  config: FormatConfig,
): void {
  const root = stylesDoc.documentElement;

  // docDefaults
  const docDefaults = getDirectWChild(root, 'docDefaults');
  if (docDefaults) {
    const rPrDefault = getDirectWChild(docDefaults, 'rPrDefault');
    if (rPrDefault) {
      const rPr = getDirectWChild(rPrDefault, 'rPr') ?? rPrDefault.appendChild(stylesDoc.createElementNS(W_NS, 'w:rPr'));
      applyFontToRPr(
        stylesDoc,
        rPr,
        config.typography.fontFamily,
        config.typography.fontSizePt,
        config.typography.forceBlackText,
      );
    }
    const pPrDefault = getDirectWChild(docDefaults, 'pPrDefault');
    if (pPrDefault) {
      const pPr = getDirectWChild(pPrDefault, 'pPr') ?? pPrDefault.appendChild(stylesDoc.createElementNS(W_NS, 'w:pPr'));
      const spacing = getOrCreateOrderedWChild(stylesDoc, pPr, 'spacing', PPR_ORDER);
      setWAttr(spacing, 'before', String(ptToTwips(config.paragraph.spaceBeforePt)));
      setWAttr(spacing, 'after', String(ptToTwips(config.paragraph.spaceAfterPt)));
      setWAttr(spacing, 'line', String(lineSpacingToTwips(config.paragraph.lineSpacing)));
      setWAttr(spacing, 'lineRule', 'auto');
    }
  }

  const styles = stylesDoc.getElementsByTagNameNS(W_NS, 'style');
  for (let i = 0; i < styles.length; i += 1) {
    const style = styles[i];
    if (getWAttr(style, 'type') !== 'paragraph') continue;
    const styleId = getWAttr(style, 'styleId') ?? '';

    const ensureStyleChild = (name: 'pPr' | 'rPr'): Element => {
      const existing = getDirectWChild(style, name);
      if (existing) return existing;
      const el = stylesDoc.createElementNS(W_NS, `w:${name}`);
      style.appendChild(el);
      return el;
    };

    if (styleId === styleMaps.normalId || styleId === 'Normal') {
      const pPr = ensureStyleChild('pPr');
      const spacing = getOrCreateOrderedWChild(stylesDoc, pPr, 'spacing', PPR_ORDER);
      setWAttr(spacing, 'before', String(ptToTwips(config.paragraph.spaceBeforePt)));
      setWAttr(spacing, 'after', String(ptToTwips(config.paragraph.spaceAfterPt)));
      setWAttr(spacing, 'line', String(lineSpacingToTwips(config.paragraph.lineSpacing)));
      setWAttr(spacing, 'lineRule', 'auto');
      const jc = getOrCreateOrderedWChild(stylesDoc, pPr, 'jc', PPR_ORDER);
      setWAttr(jc, 'val', config.paragraph.alignment);
      const ind = getOrCreateOrderedWChild(stylesDoc, pPr, 'ind', PPR_ORDER);
      setWAttr(ind, 'firstLine', String(cmToTwips(config.paragraph.firstLineIndentCm)));
      applyToggleElement(
        stylesDoc,
        pPr,
        'widowControl',
        PPR_ORDER,
        config.paragraph.widowOrphanControl,
      );

      const rPr = ensureStyleChild('rPr');
      applyFontToRPr(
        stylesDoc,
        rPr,
        config.typography.fontFamily,
        config.typography.fontSizePt,
        config.typography.forceBlackText,
      );
    } else if (styleMaps.h1Ids.has(styleId)) {
      applyHeadingStyleToPPr(
        stylesDoc,
        ensureStyleChild('pPr'),
        config.headings.h1,
        config.paragraph.lineSpacing,
        config.paragraph.widowOrphanControl,
      );
      applyHeadingStyleToRPr(
        stylesDoc,
        ensureStyleChild('rPr'),
        config.headings.h1,
        config.typography.fontFamily,
        config.typography.forceBlackText,
      );
    } else if (styleMaps.h2Ids.has(styleId)) {
      applyHeadingStyleToPPr(
        stylesDoc,
        ensureStyleChild('pPr'),
        config.headings.h2,
        config.paragraph.lineSpacing,
        config.paragraph.widowOrphanControl,
      );
      applyHeadingStyleToRPr(
        stylesDoc,
        ensureStyleChild('rPr'),
        config.headings.h2,
        config.typography.fontFamily,
        config.typography.forceBlackText,
      );
    } else if (styleMaps.h3Ids.has(styleId)) {
      applyHeadingStyleToPPr(
        stylesDoc,
        ensureStyleChild('pPr'),
        config.headings.h3,
        config.paragraph.lineSpacing,
        config.paragraph.widowOrphanControl,
      );
      applyHeadingStyleToRPr(
        stylesDoc,
        ensureStyleChild('rPr'),
        config.headings.h3,
        config.typography.fontFamily,
        config.typography.forceBlackText,
      );
    } else if (styleMaps.captionIds.has(styleId) && config.tablesAndCaptions.formatCaptions) {
      applyFontToRPr(
        stylesDoc,
        ensureStyleChild('rPr'),
        config.typography.fontFamily,
        config.tablesAndCaptions.captionFontSizePt,
        config.typography.forceBlackText,
      );
    }
  }
}

function buildAuditReport(
  config: FormatConfig,
  stats: FormatStats,
  needsHeader: boolean,
  needsFooter: boolean,
): AuditItem[] {
  const alignLabels: Record<string, string> = {
    both: 'Justified',
    left: 'Left-aligned',
    right: 'Right-aligned',
    center: 'Centered',
  };
  const pageNumLabels: Record<string, string> = {
    none: 'No page numbers',
    'top-right': 'Top-Right',
    'bottom-center': 'Bottom-Center',
    'bottom-right': 'Bottom-Right',
  };

  const items: AuditItem[] = [
    {
      category: 'Page Setup',
      label: `Paper & margins updated (${stats.sectionsUpdated} section${stats.sectionsUpdated === 1 ? '' : 's'})`,
      detail: `${config.page.paperSize === 'A4' ? 'A4' : 'US Letter'} ${config.page.orientation} · L: ${config.page.marginLeftCm.toFixed(2)}cm, R: ${config.page.marginRightCm.toFixed(2)}cm, T: ${config.page.marginTopCm.toFixed(2)}cm, B: ${config.page.marginBottomCm.toFixed(2)}cm`,
      status: 'applied',
    },
    {
      category: 'Typography',
      label: `${stats.paragraphsNormalized} body paragraphs normalized`,
      detail: `${config.typography.fontFamily} ${config.typography.fontSizePt}pt · ${config.typography.forceBlackText ? 'Black (#000000)' : 'Original colors'}${config.typography.overrideDirectRunFormatting ? ' · Direct overrides cleaned' : ''}`,
      status: 'applied',
    },
    {
      category: 'Spacing',
      label: 'Line spacing & paragraph rhythm set',
      detail: `${config.paragraph.lineSpacing}× spacing · ${alignLabels[config.paragraph.alignment]} · Before ${config.paragraph.spaceBeforePt}pt / After ${config.paragraph.spaceAfterPt}pt · Indent ${config.paragraph.firstLineIndentCm.toFixed(2)}cm`,
      status: 'applied',
    },
    {
      category: 'Headings',
      label: `Heading hierarchy updated (${stats.h1Updated} H1, ${stats.h2Updated} H2, ${stats.h3Updated} H3)`,
      detail: `H1: ${config.headings.h1.fontSizePt}pt ${config.headings.h1.uppercase ? 'UPPERCASE ' : ''}${config.headings.h1.alignment}${config.headings.h1.pageBreakBefore ? ' + page break' : ''}`,
      status: 'applied',
    },
  ];

  if (needsHeader || needsFooter) {
    items.push({
      category: 'Headers & Pages',
      label: 'Headers & page numbering configured',
      detail: `${pageNumLabels[config.headerFooter.pageNumberPosition]}${config.headerFooter.differentFirstPage ? ' · First page hidden' : ''}${config.headerFooter.runningHeaderText.trim() ? ` · Header: "${config.headerFooter.runningHeaderText.trim()}"` : ''}`,
      status: 'applied',
    });
  } else {
    items.push({
      category: 'Headers & Pages',
      label: 'Page numbers disabled',
      detail: 'No managed header or footer injected.',
      status: 'info',
    });
  }

  if (config.tablesAndCaptions.formatTables || config.tablesAndCaptions.formatCaptions) {
    items.push({
      category: 'Tables & Captions',
      label: 'Tables & caption typography harmonized',
      detail: `Tables: ${config.tablesAndCaptions.formatTables ? `${stats.tablesFormatted} paragraphs @ ${config.tablesAndCaptions.tableFontSizePt}pt` : 'unchanged'} · Captions: ${config.tablesAndCaptions.formatCaptions ? `${stats.captionsFormatted} styled @ ${config.tablesAndCaptions.captionFontSizePt}pt` : 'unchanged'}`,
      status: 'applied',
    });
  }

  const preservedParts: string[] = [];
  if (stats.tablesPreserved > 0) preservedParts.push(`${stats.tablesPreserved} table${stats.tablesPreserved === 1 ? '' : 's'}`);
  if (stats.imagesPreserved > 0) preservedParts.push(`${stats.imagesPreserved} image${stats.imagesPreserved === 1 ? '' : 's'}`);
  if (stats.mathPreserved > 0) preservedParts.push(`${stats.mathPreserved} math equation${stats.mathPreserved === 1 ? '' : 's'}`);
  if (stats.hyperlinksPreserved > 0) preservedParts.push(`${stats.hyperlinksPreserved} hyperlink${stats.hyperlinksPreserved === 1 ? '' : 's'}`);

  items.push({
    category: 'Preservation',
    label: 'Embedded academic elements preserved intact',
    detail:
      preservedParts.length > 0
        ? `${preservedParts.join(', ')} kept untouched with inline bold/italic/underline/super/subscript.`
        : 'Inline bold, italic, underline, superscript, subscript, and references preserved.',
    status: 'preserved',
  });

  return items;
}
