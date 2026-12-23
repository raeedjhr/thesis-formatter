import type { BuiltInPreset, CustomPreset, FontFamily, FormatConfig } from '../types/formatting';

export const FONT_FAMILIES: FontFamily[] = [
  'Times New Roman',
  'Arial',
  'Calibri',
  'Georgia',
  'Garamond',
  'Cambria',
];

export const BUILTIN_PRESETS: BuiltInPreset[] = [
  {
    id: 'uitm',
    name: 'Malaysian University / UiTM Thesis',
    shortName: 'UiTM / MY Uni',
    badge: 'A4 · 3.8cm Binding',
    description:
      'A4, 3.8 cm left binding margin, 2.5 cm top/bottom/right, Times New Roman 12 pt, 1.5 spacing, justified, centered uppercase H1 with page breaks.',
    config: {
      page: {
        paperSize: 'A4',
        orientation: 'portrait',
        marginTopCm: 2.5,
        marginBottomCm: 2.5,
        marginLeftCm: 3.8,
        marginRightCm: 2.5,
        headerDistanceCm: 1.25,
        footerDistanceCm: 1.25,
      },
      typography: {
        fontFamily: 'Times New Roman',
        fontSizePt: 12,
        forceBlackText: true,
        overrideDirectRunFormatting: true,
      },
      paragraph: {
        lineSpacing: 1.5,
        spaceBeforePt: 0,
        spaceAfterPt: 6,
        alignment: 'both',
        firstLineIndentCm: 0,
        widowOrphanControl: true,
      },
      headings: {
        h1: {
          fontSizePt: 12,
          bold: true,
          uppercase: true,
          alignment: 'center',
          pageBreakBefore: true,
          keepWithNext: true,
          spaceBeforePt: 0,
          spaceAfterPt: 12,
        },
        h2: {
          fontSizePt: 12,
          bold: true,
          uppercase: false,
          alignment: 'left',
          pageBreakBefore: false,
          keepWithNext: true,
          spaceBeforePt: 12,
          spaceAfterPt: 6,
        },
        h3: {
          fontSizePt: 12,
          bold: true,
          uppercase: false,
          alignment: 'left',
          pageBreakBefore: false,
          keepWithNext: true,
          spaceBeforePt: 6,
          spaceAfterPt: 6,
        },
      },
      headerFooter: {
        pageNumberPosition: 'bottom-center',
        differentFirstPage: true,
        runningHeaderText: '',
        runningHeaderAlignment: 'left',
        runningHeaderItalic: false,
      },
      tablesAndCaptions: {
        formatTables: true,
        tableFontSizePt: 10,
        formatCaptions: true,
        captionFontSizePt: 10,
      },
    },
  },
  {
    id: 'apa7',
    name: 'APA 7th Edition',
    shortName: 'APA 7th',
    badge: 'Letter · Double Spaced',
    description:
      'US Letter, 1 inch (2.54 cm) margins all around, Times New Roman 12 pt, 2.0 double spacing, left-aligned, 0.5 inch (1.27 cm) first-line indent, top-right page numbers.',
    config: {
      page: {
        paperSize: 'LETTER',
        orientation: 'portrait',
        marginTopCm: 2.54,
        marginBottomCm: 2.54,
        marginLeftCm: 2.54,
        marginRightCm: 2.54,
        headerDistanceCm: 1.27,
        footerDistanceCm: 1.27,
      },
      typography: {
        fontFamily: 'Times New Roman',
        fontSizePt: 12,
        forceBlackText: true,
        overrideDirectRunFormatting: true,
      },
      paragraph: {
        lineSpacing: 2.0,
        spaceBeforePt: 0,
        spaceAfterPt: 0,
        alignment: 'left',
        firstLineIndentCm: 1.27,
        widowOrphanControl: true,
      },
      headings: {
        h1: {
          fontSizePt: 12,
          bold: true,
          uppercase: false,
          alignment: 'center',
          pageBreakBefore: false,
          keepWithNext: true,
          spaceBeforePt: 0,
          spaceAfterPt: 0,
        },
        h2: {
          fontSizePt: 12,
          bold: true,
          uppercase: false,
          alignment: 'left',
          pageBreakBefore: false,
          keepWithNext: true,
          spaceBeforePt: 0,
          spaceAfterPt: 0,
        },
        h3: {
          fontSizePt: 12,
          bold: true,
          uppercase: false,
          alignment: 'left',
          pageBreakBefore: false,
          keepWithNext: true,
          spaceBeforePt: 0,
          spaceAfterPt: 0,
        },
      },
      headerFooter: {
        pageNumberPosition: 'top-right',
        differentFirstPage: false,
        runningHeaderText: '',
        runningHeaderAlignment: 'left',
        runningHeaderItalic: false,
      },
      tablesAndCaptions: {
        formatTables: true,
        tableFontSizePt: 11,
        formatCaptions: true,
        captionFontSizePt: 11,
      },
    },
  },
  {
    id: 'general',
    name: 'General Academic Thesis',
    shortName: 'General Thesis',
    badge: 'A4 · 3.0cm Left',
    description:
      'A4, 3.0 cm left margin, 2.5 cm top/bottom/right, Times New Roman 12 pt, 1.5 line spacing, justified body text, 14 pt bold H1 with page breaks.',
    config: {
      page: {
        paperSize: 'A4',
        orientation: 'portrait',
        marginTopCm: 2.5,
        marginBottomCm: 2.5,
        marginLeftCm: 3.0,
        marginRightCm: 2.5,
        headerDistanceCm: 1.25,
        footerDistanceCm: 1.25,
      },
      typography: {
        fontFamily: 'Times New Roman',
        fontSizePt: 12,
        forceBlackText: true,
        overrideDirectRunFormatting: true,
      },
      paragraph: {
        lineSpacing: 1.5,
        spaceBeforePt: 0,
        spaceAfterPt: 6,
        alignment: 'both',
        firstLineIndentCm: 0,
        widowOrphanControl: true,
      },
      headings: {
        h1: {
          fontSizePt: 14,
          bold: true,
          uppercase: false,
          alignment: 'left',
          pageBreakBefore: true,
          keepWithNext: true,
          spaceBeforePt: 0,
          spaceAfterPt: 12,
        },
        h2: {
          fontSizePt: 12,
          bold: true,
          uppercase: false,
          alignment: 'left',
          pageBreakBefore: false,
          keepWithNext: true,
          spaceBeforePt: 12,
          spaceAfterPt: 6,
        },
        h3: {
          fontSizePt: 12,
          bold: true,
          uppercase: false,
          alignment: 'left',
          pageBreakBefore: false,
          keepWithNext: true,
          spaceBeforePt: 6,
          spaceAfterPt: 4,
        },
      },
      headerFooter: {
        pageNumberPosition: 'bottom-center',
        differentFirstPage: true,
        runningHeaderText: '',
        runningHeaderAlignment: 'left',
        runningHeaderItalic: false,
      },
      tablesAndCaptions: {
        formatTables: true,
        tableFontSizePt: 10,
        formatCaptions: true,
        captionFontSizePt: 10,
      },
    },
  },
];

export function cloneConfig(config: FormatConfig): FormatConfig {
  return JSON.parse(JSON.stringify(config)) as FormatConfig;
}

export function getDefaultConfig(): FormatConfig {
  return cloneConfig(BUILTIN_PRESETS[0].config);
}

const STORAGE_KEY = 'thesisformat_custom_presets_v1';

export function loadCustomPresets(): CustomPreset[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomPreset =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        isValidFormatConfig(item.config),
    );
  } catch {
    return [];
  }
}

export function saveCustomPreset(name: string, config: FormatConfig): CustomPreset[] {
  const existing = loadCustomPresets();
  const trimmed = name.trim();
  if (!trimmed) return existing;

  const newPreset: CustomPreset = {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    config: cloneConfig(config),
    createdAt: new Date().toISOString(),
  };
  const updated = [newPreset, ...existing];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return updated;
}

export function deleteCustomPreset(id: string): CustomPreset[] {
  const existing = loadCustomPresets();
  const updated = existing.filter((p) => p.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function isValidFormatConfig(value: unknown): value is FormatConfig {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.page === 'object' &&
    obj.page !== null &&
    typeof obj.typography === 'object' &&
    obj.typography !== null &&
    typeof obj.paragraph === 'object' &&
    obj.paragraph !== null &&
    typeof obj.headings === 'object' &&
    obj.headings !== null &&
    typeof obj.headerFooter === 'object' &&
    obj.headerFooter !== null &&
    typeof obj.tablesAndCaptions === 'object' &&
    obj.tablesAndCaptions !== null
  );
}

export function exportConfigToJson(config: FormatConfig, presetName = 'ThesisFormat Settings'): string {
  return JSON.stringify(
    {
      schema: 'thesisformat-config-v1',
      name: presetName,
      exportedAt: new Date().toISOString(),
      config,
    },
    null,
    2,
  );
}

export function parseImportedConfigJson(jsonText: string): { config: FormatConfig; name?: string } {
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  if (parsed && typeof parsed === 'object') {
    const candidate = 'config' in parsed ? parsed.config : parsed;
    if (isValidFormatConfig(candidate)) {
      const defaults = getDefaultConfig();
      const merged: FormatConfig = {
        page: { ...defaults.page, ...candidate.page },
        typography: { ...defaults.typography, ...candidate.typography },
        paragraph: { ...defaults.paragraph, ...candidate.paragraph },
        headings: {
          h1: { ...defaults.headings.h1, ...candidate.headings.h1 },
          h2: { ...defaults.headings.h2, ...candidate.headings.h2 },
          h3: { ...defaults.headings.h3, ...candidate.headings.h3 },
        },
        headerFooter: { ...defaults.headerFooter, ...candidate.headerFooter },
        tablesAndCaptions: { ...defaults.tablesAndCaptions, ...candidate.tablesAndCaptions },
      };
      return {
        config: merged,
        name: typeof parsed.name === 'string' ? parsed.name : undefined,
      };
    }
  }
  throw new Error('Invalid ThesisFormat JSON configuration file.');
}
