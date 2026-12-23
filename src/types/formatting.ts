export type PaperSize = 'A4' | 'LETTER';
export type Orientation = 'portrait' | 'landscape';
export type Unit = 'cm' | 'in';
export type FontFamily =
  | 'Times New Roman'
  | 'Arial'
  | 'Calibri'
  | 'Georgia'
  | 'Garamond'
  | 'Cambria';

export type Alignment = 'both' | 'left' | 'right' | 'center';
export type HeadingAlignment = 'left' | 'center';
export type PageNumberPosition =
  | 'none'
  | 'top-right'
  | 'bottom-center'
  | 'bottom-right';

export interface HeadingConfig {
  fontSizePt: number;
  bold: boolean;
  uppercase: boolean;
  alignment: HeadingAlignment;
  pageBreakBefore: boolean;
  keepWithNext: boolean;
  spaceBeforePt: number;
  spaceAfterPt: number;
}

export interface PageConfig {
  paperSize: PaperSize;
  orientation: Orientation;
  marginTopCm: number;
  marginBottomCm: number;
  marginLeftCm: number;
  marginRightCm: number;
  headerDistanceCm: number;
  footerDistanceCm: number;
}

export interface TypographyConfig {
  fontFamily: FontFamily;
  fontSizePt: number;
  forceBlackText: boolean;
  overrideDirectRunFormatting: boolean;
}

export interface ParagraphConfig {
  lineSpacing: number;
  spaceBeforePt: number;
  spaceAfterPt: number;
  alignment: Alignment;
  firstLineIndentCm: number;
  widowOrphanControl: boolean;
}

export interface HeadingsConfig {
  h1: HeadingConfig;
  h2: HeadingConfig;
  h3: HeadingConfig;
}

export interface HeaderFooterConfig {
  pageNumberPosition: PageNumberPosition;
  differentFirstPage: boolean;
  runningHeaderText: string;
  runningHeaderAlignment: 'left' | 'right';
  runningHeaderItalic: boolean;
}

export interface TablesAndCaptionsConfig {
  formatTables: boolean;
  tableFontSizePt: number;
  formatCaptions: boolean;
  captionFontSizePt: number;
}

export interface FormatConfig {
  page: PageConfig;
  typography: TypographyConfig;
  paragraph: ParagraphConfig;
  headings: HeadingsConfig;
  headerFooter: HeaderFooterConfig;
  tablesAndCaptions: TablesAndCaptionsConfig;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export interface DocumentSummary {
  fileName: string;
  fileSizeBytes: number;
  estimatedPages: number;
  paragraphCount: number;
  headingCounts: {
    h1: number;
    h2: number;
    h3: number;
  };
  tableCount: number;
  imageCount: number;
  mathCount: number;
  detectedFonts: string[];
  currentMarginsCm?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
}

export interface AuditItem {
  category:
    | 'Page Setup'
    | 'Typography'
    | 'Spacing'
    | 'Headings'
    | 'Headers & Pages'
    | 'Tables & Captions'
    | 'Preservation';
  label: string;
  detail: string;
  status: 'applied' | 'preserved' | 'info';
}

export interface FormatStats {
  paragraphsNormalized: number;
  h1Updated: number;
  h2Updated: number;
  h3Updated: number;
  sectionsUpdated: number;
  tablesPreserved: number;
  tablesFormatted: number;
  captionsFormatted: number;
  imagesPreserved: number;
  mathPreserved: number;
  hyperlinksPreserved: number;
}

export interface FormatResult {
  blob: Blob;
  arrayBuffer: ArrayBuffer;
  audit: AuditItem[];
  stats: FormatStats;
}

export interface BuiltInPreset {
  id: 'uitm' | 'apa7' | 'general';
  name: string;
  shortName: string;
  description: string;
  badge: string;
  config: FormatConfig;
}

export interface CustomPreset {
  id: string;
  name: string;
  config: FormatConfig;
  createdAt: string;
}
