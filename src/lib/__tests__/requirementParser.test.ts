import { describe, expect, it } from 'vitest';
import { applyConfigPatch, parseUniversityRequirements } from '../requirementParser';
import { getDefaultConfig } from '../presets';

describe('parseUniversityRequirements', () => {
  it('parses the standard UiTM/Malaysian university requirement prompt', () => {
    const text =
      'Left margin 3 cm, right 2.5 cm, top 2.5 cm, bottom 2.5 cm, Times New Roman 12pt, 1.5 line spacing, justified, A4';
    const { patch, detected } = parseUniversityRequirements(text);

    expect(patch.page?.marginLeftCm).toBe(3);
    expect(patch.page?.marginRightCm).toBe(2.5);
    expect(patch.page?.marginTopCm).toBe(2.5);
    expect(patch.page?.marginBottomCm).toBe(2.5);
    expect(patch.page?.paperSize).toBe('A4');
    expect(patch.typography?.fontFamily).toBe('Times New Roman');
    expect(patch.typography?.fontSizePt).toBe(12);
    expect(patch.paragraph?.lineSpacing).toBe(1.5);
    expect(patch.paragraph?.alignment).toBe('both');
    expect(detected.length).toBeGreaterThanOrEqual(8);
  });

  it('parses APA inch units, double spacing, left alignment, indent, and top-right page numbers', () => {
    const text =
      'US Letter, 1 inch margins all sides, Arial 11 pt, double spaced, left-aligned, first-line indent 0.5 inch, page numbers top right, hide page number on cover';
    const { patch } = parseUniversityRequirements(text);

    expect(patch.page?.paperSize).toBe('LETTER');
    expect(patch.page?.marginTopCm).toBe(2.54);
    expect(patch.page?.marginLeftCm).toBe(2.54);
    expect(patch.page?.marginRightCm).toBe(2.54);
    expect(patch.page?.marginBottomCm).toBe(2.54);
    expect(patch.typography?.fontFamily).toBe('Arial');
    expect(patch.typography?.fontSizePt).toBe(11);
    expect(patch.paragraph?.lineSpacing).toBe(2.0);
    expect(patch.paragraph?.alignment).toBe('left');
    expect(patch.paragraph?.firstLineIndentCm).toBe(1.27);
    expect(patch.headerFooter?.pageNumberPosition).toBe('top-right');
    expect(patch.headerFooter?.differentFirstPage).toBe(true);
  });

  it('parses grouped margins, mm units, binding margin, and H1 formatting hints', () => {
    const text =
      'Binding margin 40mm, top/bottom/right 25mm, Georgia 12 point, single spacing, H1 centered uppercase with page break, bottom center, black text';
    const { patch } = parseUniversityRequirements(text);

    expect(patch.page?.marginLeftCm).toBe(4);
    expect(patch.page?.marginTopCm).toBe(2.5);
    expect(patch.page?.marginBottomCm).toBe(2.5);
    expect(patch.page?.marginRightCm).toBe(2.5);
    expect(patch.typography?.fontFamily).toBe('Georgia');
    expect(patch.typography?.fontSizePt).toBe(12);
    expect(patch.typography?.forceBlackText).toBe(true);
    expect(patch.paragraph?.lineSpacing).toBe(1.0);
    expect(patch.headings?.h1?.uppercase).toBe(true);
    expect(patch.headings?.h1?.alignment).toBe('center');
    expect(patch.headings?.h1?.pageBreakBefore).toBe(true);
    expect(patch.headerFooter?.pageNumberPosition).toBe('bottom-center');

    const applied = applyConfigPatch(getDefaultConfig(), patch);
    expect(applied.page.marginLeftCm).toBe(4);
    expect(applied.typography.fontFamily).toBe('Georgia');
  });
});
