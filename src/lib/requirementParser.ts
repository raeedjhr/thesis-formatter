import type { DeepPartial, FontFamily, FormatConfig } from '../types/formatting';
import { FONT_FAMILIES, cloneConfig } from './presets';

export interface ParseRequirementsResult {
  patch: DeepPartial<FormatConfig>;
  detected: string[];
}

function toCm(value: number, rawUnit: string): number {
  const unit = rawUnit.toLowerCase();
  if (unit === 'mm') return Math.round((value / 10) * 100) / 100;
  if (unit === 'in' || unit === 'inch' || unit === 'inches' || unit === '"') {
    return Math.round(value * 2.54 * 100) / 100;
  }
  return Math.round(value * 100) / 100;
}

const UNIT_PATTERN = '(cm|mm|inches|inch|in|")';
const NUM_PATTERN = '(\\d+(?:\\.\\d+)?)';

export function parseUniversityRequirements(input: string): ParseRequirementsResult {
  const text = input.trim();
  const lower = text.toLowerCase();
  const patch: DeepPartial<FormatConfig> = {};
  const detected: string[] = [];

  if (!text) return { patch, detected };

  // 1. Paper Size
  if (/\ba4\b/i.test(text)) {
    patch.page = { ...patch.page, paperSize: 'A4' };
    detected.push('Paper: A4');
  } else if (/\b(us\s*letter|letter\s*size|letter)\b/i.test(text)) {
    patch.page = { ...patch.page, paperSize: 'LETTER' };
    detected.push('Paper: US Letter');
  }

  // 2. Orientation
  if (/\blandscape\b/i.test(text)) {
    patch.page = { ...patch.page, orientation: 'landscape' };
    detected.push('Orientation: Landscape');
  } else if (/\bportrait\b/i.test(text)) {
    patch.page = { ...patch.page, orientation: 'portrait' };
    detected.push('Orientation: Portrait');
  }

  // 3. Margins
  const allSidesRegex = new RegExp(
    `(?:all\\s*(?:sides|around|margins?)|uniform\\s*margins?)\\s*(?:of|:|=)?\\s*${NUM_PATTERN}\\s*${UNIT_PATTERN}|${NUM_PATTERN}\\s*${UNIT_PATTERN}\\s*(?:margins?\\s*)?(?:all\\s*(?:sides|around)|on\\s*all\\s*sides)`,
    'i',
  );
  const allSidesMatch = allSidesRegex.exec(text);
  if (allSidesMatch) {
    const val = parseFloat(allSidesMatch[1] ?? allSidesMatch[3]);
    const unit = allSidesMatch[2] ?? allSidesMatch[4];
    const cm = toCm(val, unit);
    if (cm >= 0.5 && cm <= 8) {
      patch.page = {
        ...patch.page,
        marginTopCm: cm,
        marginBottomCm: cm,
        marginLeftCm: cm,
        marginRightCm: cm,
      };
      detected.push(`All margins: ${cm} cm`);
    }
  }

  // Grouped margins, e.g., "top/bottom/right 2.5 cm", "top, bottom and right 2.5 cm"
  const groupedRegex = new RegExp(
    `\\b((?:(?:top|bottom|left|right|binding)(?:\\s*(?:,|/|&|\\band\\b)\\s*)){1,3}(?:top|bottom|left|right|binding))\\s*(?:margins?)?\\s*(?::|=|of)?\\s*${NUM_PATTERN}\\s*${UNIT_PATTERN}`,
    'gi',
  );
  let gm: RegExpExecArray | null;
  while ((gm = groupedRegex.exec(text)) !== null) {
    const keysStr = gm[1].toLowerCase();
    const val = parseFloat(gm[2]);
    const unit = gm[3];
    const cm = toCm(val, unit);
    if (cm < 0.5 || cm > 8) continue;

    const assigned: string[] = [];
    if (keysStr.includes('top')) {
      patch.page = { ...patch.page, marginTopCm: cm };
      assigned.push('Top');
    }
    if (keysStr.includes('bottom')) {
      patch.page = { ...patch.page, marginBottomCm: cm };
      assigned.push('Bottom');
    }
    if (keysStr.includes('left') || keysStr.includes('binding')) {
      patch.page = { ...patch.page, marginLeftCm: cm };
      assigned.push('Left');
    }
    if (keysStr.includes('right')) {
      patch.page = { ...patch.page, marginRightCm: cm };
      assigned.push('Right');
    }
    if (assigned.length > 0) {
      detected.push(`${assigned.join('/')} margin: ${cm} cm`);
    }
  }

  // Individual margins (only fill if not already matched or refine explicitly)
  const individualDefs: Array<{
    key: 'marginLeftCm' | 'marginRightCm' | 'marginTopCm' | 'marginBottomCm';
    label: string;
    pattern: RegExp;
  }> = [
    {
      key: 'marginLeftCm',
      label: 'Left margin',
      pattern: new RegExp(
        `(?:\\bleft\\b|\\bbinding\\b|\\bL\\s*[:=])(?:\\s*margin)?\\s*(?::|=|of)?\\s*${NUM_PATTERN}\\s*${UNIT_PATTERN}`,
        'i',
      ),
    },
    {
      key: 'marginRightCm',
      label: 'Right margin',
      pattern: new RegExp(
        `(?:\\bright\\b|\\bR\\s*[:=])(?:\\s*margin)?\\s*(?::|=|of)?\\s*${NUM_PATTERN}\\s*${UNIT_PATTERN}`,
        'i',
      ),
    },
    {
      key: 'marginTopCm',
      label: 'Top margin',
      pattern: new RegExp(
        `(?:\\btop\\b|\\bT\\s*[:=])(?:\\s*margin)?\\s*(?::|=|of)?\\s*${NUM_PATTERN}\\s*${UNIT_PATTERN}`,
        'i',
      ),
    },
    {
      key: 'marginBottomCm',
      label: 'Bottom margin',
      pattern: new RegExp(
        `(?:\\bbottom\\b|\\bB\\s*[:=])(?:\\s*margin)?\\s*(?::|=|of)?\\s*${NUM_PATTERN}\\s*${UNIT_PATTERN}`,
        'i',
      ),
    },
  ];

  for (const def of individualDefs) {
    const m = def.pattern.exec(text);
    if (m) {
      const cm = toCm(parseFloat(m[1]), m[2]);
      if (cm >= 0.5 && cm <= 8) {
        if (!patch.page || patch.page[def.key] === undefined) {
          patch.page = { ...patch.page, [def.key]: cm };
          detected.push(`${def.label}: ${cm} cm`);
        }
      }
    }
  }

  // 4. Font Family
  for (const font of FONT_FAMILIES) {
    const regex = new RegExp(`\\b${font.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (regex.test(text)) {
      patch.typography = { ...patch.typography, fontFamily: font as FontFamily };
      detected.push(`Font: ${font}`);
      break;
    }
  }

  // 5. Font Size (pt)
  const fontSizeMatch =
    /\b(\d+(?:\.\d+)?)\s*(?:-?\s*(?:pt|pts|point|points))\b/i.exec(text) ??
    /\bfont\s*size\s*(?::|=|of)?\s*(\d+(?:\.\d+)?)\b/i.exec(text) ??
    /\bsize\s*(?::|=)?\s*(\d+(?:\.\d+)?)\b/i.exec(text);
  if (fontSizeMatch) {
    const size = parseFloat(fontSizeMatch[1]);
    if (size >= 8 && size <= 24) {
      patch.typography = { ...patch.typography, fontSizePt: size };
      detected.push(`Font size: ${size} pt`);
    }
  }

  // 6. Line Spacing
  if (/\bdouble[\s-]*(?:line\s*)?spac(?:ed|ing)\b/i.test(text)) {
    patch.paragraph = { ...patch.paragraph, lineSpacing: 2.0 };
    detected.push('Line spacing: 2.0 (Double)');
  } else if (/\bone[\s-]+and[\s-]+a[\s-]+half\b/i.test(text)) {
    patch.paragraph = { ...patch.paragraph, lineSpacing: 1.5 };
    detected.push('Line spacing: 1.5');
  } else if (/\bsingle[\s-]*(?:line\s*)?spac(?:ed|ing)\b/i.test(text)) {
    patch.paragraph = { ...patch.paragraph, lineSpacing: 1.0 };
    detected.push('Line spacing: 1.0 (Single)');
  } else {
    const spacingMatch =
      /\b(\d+(?:\.\d+)?)\s*(?:x|×)?\s*(?:line\s*spac(?:ed|ing)|lines?\s*spacing)\b/i.exec(text) ??
      /\bline\s*spac(?:ed|ing)\s*(?::|=|of)?\s*(\d+(?:\.\d+)?)\b/i.exec(text) ??
      /\bspacing\s*(?::|=|of)?\s*(1\.0|1\.15|1\.25|1\.5|2\.0|2\.5)\b/i.exec(text);
    if (spacingMatch) {
      const ls = parseFloat(spacingMatch[1]);
      if (ls >= 1.0 && ls <= 3.0) {
        patch.paragraph = { ...patch.paragraph, lineSpacing: ls };
        detected.push(`Line spacing: ${ls}`);
      }
    }
  }

  // 7. Text Alignment
  if (/\bjustif(?:ied|y)\b/i.test(text)) {
    patch.paragraph = { ...patch.paragraph, alignment: 'both' };
    detected.push('Alignment: Justified');
  } else if (/\b(?:left[\s-]*aligned|flush\s*left|align(?:ed)?\s*left)\b/i.test(text)) {
    patch.paragraph = { ...patch.paragraph, alignment: 'left' };
    detected.push('Alignment: Left');
  } else if (/\b(?:right[\s-]*aligned|align(?:ed)?\s*right)\b/i.test(text)) {
    patch.paragraph = { ...patch.paragraph, alignment: 'right' };
    detected.push('Alignment: Right');
  } else if (/\b(?:body|text)\s+cent(?:ered|red)\b/i.test(text)) {
    patch.paragraph = { ...patch.paragraph, alignment: 'center' };
    detected.push('Alignment: Centered');
  }

  // 8. First-line indent
  const indentRegex = new RegExp(
    `(?:first[\\s-]*line\\s*indent|indent(?:ation)?(?:\\s*of)?)\\s*(?::|=)?\\s*${NUM_PATTERN}\\s*${UNIT_PATTERN}|${NUM_PATTERN}\\s*${UNIT_PATTERN}\\s*(?:first[\\s-]*line\\s*)?indent`,
    'i',
  );
  const indentMatch = indentRegex.exec(text);
  if (indentMatch) {
    const val = parseFloat(indentMatch[1] ?? indentMatch[3]);
    const unit = indentMatch[2] ?? indentMatch[4];
    const cm = toCm(val, unit);
    if (cm >= 0 && cm <= 5) {
      patch.paragraph = { ...patch.paragraph, firstLineIndentCm: cm };
      detected.push(`First-line indent: ${cm} cm`);
    }
  }

  // 9. Heading 1 hints
  if (/\b(heading\s*1|h1|chapter\s*headings?|chapter\s*titles?)\b/i.test(text)) {
    const h1Patch: DeepPartial<FormatConfig['headings']['h1']> = {};
    if (/\b(uppercase|all\s*caps|capitals?)\b/i.test(text)) {
      h1Patch.uppercase = true;
      detected.push('H1: Uppercase');
    }
    if (/\bcent(?:ered|red)\b/i.test(text)) {
      h1Patch.alignment = 'center';
      detected.push('H1: Centered');
    }
    if (/\b(page\s*break|new\s*page)\b/i.test(text)) {
      h1Patch.pageBreakBefore = true;
      detected.push('H1: Page break before');
    }
    if (Object.keys(h1Patch).length > 0) {
      patch.headings = { ...patch.headings, h1: h1Patch };
    }
  }

  // 10. Page numbers
  if (/\bno\s*page\s*numbers?\b/i.test(text)) {
    patch.headerFooter = { ...patch.headerFooter, pageNumberPosition: 'none' };
    detected.push('Page numbers: None');
  } else if (/\btop[\s-]*right\b/i.test(text)) {
    patch.headerFooter = { ...patch.headerFooter, pageNumberPosition: 'top-right' };
    detected.push('Page numbers: Top-Right');
  } else if (/\bbottom[\s-]*cent(?:er|re)\b/i.test(text)) {
    patch.headerFooter = { ...patch.headerFooter, pageNumberPosition: 'bottom-center' };
    detected.push('Page numbers: Bottom-Center');
  } else if (/\bbottom[\s-]*right\b/i.test(text)) {
    patch.headerFooter = { ...patch.headerFooter, pageNumberPosition: 'bottom-right' };
    detected.push('Page numbers: Bottom-Right');
  }

  // 11. Different first page / cover page hiding
  if (
    /\b(different\s*first\s*page|hide\s*(?:page\s*)?number\s*on\s*(?:cover|title|first)|no\s*(?:page\s*)?number\s*on\s*(?:cover|title|first))\b/i.test(
      lower,
    )
  ) {
    patch.headerFooter = { ...patch.headerFooter, differentFirstPage: true };
    detected.push('First page: Hide page number');
  }

  // 12. Force black text
  if (/\b(black\s*text|all\s*black|#000000)\b/i.test(text)) {
    patch.typography = { ...patch.typography, forceBlackText: true };
    detected.push('Color: Force black (#000000)');
  }

  return { patch, detected };
}

export function applyConfigPatch(
  base: FormatConfig,
  patch: DeepPartial<FormatConfig>,
): FormatConfig {
  const next = cloneConfig(base);
  if (patch.page) Object.assign(next.page, patch.page);
  if (patch.typography) Object.assign(next.typography, patch.typography);
  if (patch.paragraph) Object.assign(next.paragraph, patch.paragraph);
  if (patch.headings?.h1) Object.assign(next.headings.h1, patch.headings.h1);
  if (patch.headings?.h2) Object.assign(next.headings.h2, patch.headings.h2);
  if (patch.headings?.h3) Object.assign(next.headings.h3, patch.headings.h3);
  if (patch.headerFooter) Object.assign(next.headerFooter, patch.headerFooter);
  if (patch.tablesAndCaptions) Object.assign(next.tablesAndCaptions, patch.tablesAndCaptions);
  return next;
}
