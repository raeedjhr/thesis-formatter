import React, { useState } from 'react';
import {
  AlignLeft,
  ChevronDown,
  FileText,
  Hash,
  Heading,
  Table2,
  Type,
} from 'lucide-react';
import type {
  Alignment,
  FontFamily,
  FormatConfig,
  HeadingConfig,
  PageNumberPosition,
  Unit,
} from '../types/formatting';
import { FONT_FAMILIES } from '../lib/presets';
import { cmToInches, inchesToCm } from '../lib/docxFormatter';

interface FormatControlsProps {
  config: FormatConfig;
  unit: Unit;
  onChange: (updater: (prev: FormatConfig) => FormatConfig) => void;
}

type SectionKey = 'page' | 'typography' | 'paragraph' | 'headings' | 'headerFooter' | 'tables';

interface SectionShellProps {
  id: SectionKey;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const SectionShell: React.FC<SectionShellProps> = ({
  title,
  subtitle,
  icon,
  open,
  onToggle,
  children,
}) => (
  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50/70"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-indigo-800">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-slate-900">{title}</h3>
          <p className="truncate text-[11px] text-slate-500">{subtitle}</p>
        </div>
      </div>
      <ChevronDown
        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
          open ? 'rotate-180' : ''
        }`}
      />
    </button>
    {open && <div className="border-t border-slate-100 px-4 py-3.5">{children}</div>}
  </div>
);

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-800">{label}</p>
      {description && <p className="text-[11px] text-slate-500">{description}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-indigo-700' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </button>
  </label>
);

export const FormatControls: React.FC<FormatControlsProps> = ({ config, unit, onChange }) => {
  const [openSection, setOpenSection] = useState<SectionKey>('page');
  const [headingTab, setHeadingTab] = useState<'h1' | 'h2' | 'h3'>('h1');

  const toggle = (key: SectionKey) =>
    setOpenSection((prev) => (prev === key ? ('' as SectionKey) : key));

  const displayLen = (cm: number) => (unit === 'in' ? cmToInches(cm) : Math.round(cm * 100) / 100);
  const parseLen = (val: string): number => {
    const num = parseFloat(val);
    if (!Number.isFinite(num) || num < 0) return 0;
    return unit === 'in' ? inchesToCm(num) : num;
  };

  const updateHeading = (level: 'h1' | 'h2' | 'h3', patch: Partial<HeadingConfig>) => {
    onChange((prev) => ({
      ...prev,
      headings: {
        ...prev.headings,
        [level]: { ...prev.headings[level], ...patch },
      },
    }));
  };

  const activeHeading = config.headings[headingTab];

  const alignLabel: Record<Alignment, string> = {
    both: 'Justified',
    left: 'Left',
    center: 'Center',
    right: 'Right',
  };

  const pageNumLabel: Record<PageNumberPosition, string> = {
    none: 'None',
    'top-right': 'Top-Right',
    'bottom-center': 'Bottom-Center',
    'bottom-right': 'Bottom-Right',
  };

  return (
    <div className="space-y-2.5">
      {/* 1. Page Setup */}
      <SectionShell
        id="page"
        title="Page Setup"
        subtitle={`${config.page.paperSize === 'A4' ? 'A4' : 'US Letter'} · ${config.page.orientation} · L ${displayLen(config.page.marginLeftCm)} / R ${displayLen(config.page.marginRightCm)} / T ${displayLen(config.page.marginTopCm)} / B ${displayLen(config.page.marginBottomCm)} ${unit}`}
        icon={<FileText className="h-4 w-4" />}
        open={openSection === 'page'}
        onToggle={() => toggle('page')}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Paper Size
              </label>
              <select
                value={config.page.paperSize}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    page: { ...prev.page, paperSize: e.target.value as 'A4' | 'LETTER' },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="A4">A4 (210 × 297 mm)</option>
                <option value="LETTER">US Letter (8.5 × 11 in)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Orientation
              </label>
              <select
                value={config.page.orientation}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    page: {
                      ...prev.page,
                      orientation: e.target.value as 'portrait' | 'landscape',
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(
              [
                ['marginLeftCm', 'Left (Binding)'],
                ['marginRightCm', 'Right'],
                ['marginTopCm', 'Top'],
                ['marginBottomCm', 'Bottom'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  {label} ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.05' : '0.1'}
                  min="0"
                  max={unit === 'in' ? '4' : '10'}
                  value={displayLen(config.page[key])}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      page: { ...prev.page, [key]: parseLen(e.target.value) },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Header Distance ({unit})
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max={unit === 'in' ? '2.5' : '6'}
                value={displayLen(config.page.headerDistanceCm)}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    page: { ...prev.page, headerDistanceCm: parseLen(e.target.value) },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Footer Distance ({unit})
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max={unit === 'in' ? '2.5' : '6'}
                value={displayLen(config.page.footerDistanceCm)}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    page: { ...prev.page, footerDistanceCm: parseLen(e.target.value) },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </SectionShell>

      {/* 2. Body Typography */}
      <SectionShell
        id="typography"
        title="Body Typography"
        subtitle={`${config.typography.fontFamily} · ${config.typography.fontSizePt} pt · ${config.typography.forceBlackText ? 'Black text' : 'Original color'}`}
        icon={<Type className="h-4 w-4" />}
        open={openSection === 'typography'}
        onToggle={() => toggle('typography')}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Font Family
              </label>
              <select
                value={config.typography.fontFamily}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      fontFamily: e.target.value as FontFamily,
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Size (pt)
              </label>
              <input
                type="number"
                step="0.5"
                min="8"
                max="24"
                value={config.typography.fontSizePt}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      fontSizePt: Math.max(8, parseFloat(e.target.value) || 12),
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl bg-slate-50/80 p-3">
            <ToggleRow
              label="Force Black Text (#000000)"
              description="Removes stray gray/blue colors from pasted paragraphs."
              checked={config.typography.forceBlackText}
              onChange={(v) =>
                onChange((prev) => ({
                  ...prev,
                  typography: { ...prev.typography, forceBlackText: v },
                }))
              }
            />
            <ToggleRow
              label="Override Direct Run Formatting"
              description="Cleans mixed fonts/sizes while keeping bold, italic, underline & super/subscripts."
              checked={config.typography.overrideDirectRunFormatting}
              onChange={(v) =>
                onChange((prev) => ({
                  ...prev,
                  typography: { ...prev.typography, overrideDirectRunFormatting: v },
                }))
              }
            />
          </div>
        </div>
      </SectionShell>

      {/* 3. Paragraph & Spacing */}
      <SectionShell
        id="paragraph"
        title="Paragraph & Spacing"
        subtitle={`${config.paragraph.lineSpacing}× spacing · ${alignLabel[config.paragraph.alignment]} · Indent ${displayLen(config.paragraph.firstLineIndentCm)} ${unit}`}
        icon={<AlignLeft className="h-4 w-4" />}
        open={openSection === 'paragraph'}
        onToggle={() => toggle('paragraph')}
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              Line Spacing
            </label>
            <div className="flex items-center gap-1.5">
              {[1.0, 1.15, 1.5, 2.0].map((val) => {
                const active = Math.abs(config.paragraph.lineSpacing - val) < 0.01;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        paragraph: { ...prev.paragraph, lineSpacing: val },
                      }))
                    }
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {val.toFixed(val === 1.15 ? 2 : 1)}
                  </button>
                );
              })}
              <input
                type="number"
                step="0.05"
                min="1"
                max="3"
                value={config.paragraph.lineSpacing}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    paragraph: {
                      ...prev.paragraph,
                      lineSpacing: Math.max(1, parseFloat(e.target.value) || 1.5),
                    },
                  }))
                }
                aria-label="Custom line spacing"
                className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              Text Alignment
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['both', 'left', 'center', 'right'] as Alignment[]).map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      paragraph: { ...prev.paragraph, alignment: al },
                    }))
                  }
                  className={`rounded-lg border py-1.5 text-xs font-medium transition ${
                    config.paragraph.alignment === al
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {alignLabel[al]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Before (pt)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="48"
                value={config.paragraph.spaceBeforePt}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    paragraph: {
                      ...prev.paragraph,
                      spaceBeforePt: Math.max(0, parseFloat(e.target.value) || 0),
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                After (pt)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="48"
                value={config.paragraph.spaceAfterPt}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    paragraph: {
                      ...prev.paragraph,
                      spaceAfterPt: Math.max(0, parseFloat(e.target.value) || 0),
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                1st Indent ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '0.1'}
                min="0"
                max={unit === 'in' ? '2' : '5'}
                value={displayLen(config.paragraph.firstLineIndentCm)}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    paragraph: {
                      ...prev.paragraph,
                      firstLineIndentCm: parseLen(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50/80 p-3">
            <ToggleRow
              label="Widow / Orphan Control"
              description="Prevents single isolated lines at top or bottom of pages."
              checked={config.paragraph.widowOrphanControl}
              onChange={(v) =>
                onChange((prev) => ({
                  ...prev,
                  paragraph: { ...prev.paragraph, widowOrphanControl: v },
                }))
              }
            />
          </div>
        </div>
      </SectionShell>

      {/* 4. Heading Hierarchy */}
      <SectionShell
        id="headings"
        title="Heading Hierarchy"
        subtitle={`H1: ${config.headings.h1.fontSizePt}pt ${config.headings.h1.alignment}${config.headings.h1.uppercase ? ' CAPS' : ''} · H2: ${config.headings.h2.fontSizePt}pt · H3: ${config.headings.h3.fontSizePt}pt`}
        icon={<Heading className="h-4 w-4" />}
        open={openSection === 'headings'}
        onToggle={() => toggle('headings')}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
            {(['h1', 'h2', 'h3'] as const).map((lvl, idx) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setHeadingTab(lvl)}
                className={`rounded-md py-1 transition ${
                  headingTab === lvl
                    ? 'bg-white text-indigo-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Heading {idx + 1}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Size (pt)
              </label>
              <input
                type="number"
                step="0.5"
                min="9"
                max="32"
                value={activeHeading.fontSizePt}
                onChange={(e) =>
                  updateHeading(headingTab, {
                    fontSizePt: Math.max(9, parseFloat(e.target.value) || 12),
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Alignment
              </label>
              <select
                value={activeHeading.alignment}
                onChange={(e) =>
                  updateHeading(headingTab, {
                    alignment: e.target.value as 'left' | 'center',
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Before (pt)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="72"
                value={activeHeading.spaceBeforePt}
                onChange={(e) =>
                  updateHeading(headingTab, {
                    spaceBeforePt: Math.max(0, parseFloat(e.target.value) || 0),
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                After (pt)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="48"
                value={activeHeading.spaceAfterPt}
                onChange={(e) =>
                  updateHeading(headingTab, {
                    spaceAfterPt: Math.max(0, parseFloat(e.target.value) || 0),
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl bg-slate-50/80 p-3">
            <ToggleRow
              label="Bold"
              checked={activeHeading.bold}
              onChange={(v) => updateHeading(headingTab, { bold: v })}
            />
            <ToggleRow
              label="Uppercase (All Caps)"
              checked={activeHeading.uppercase}
              onChange={(v) => updateHeading(headingTab, { uppercase: v })}
            />
            <ToggleRow
              label="Keep with Next Paragraph"
              description="Prevents orphaned headings at the bottom of a page."
              checked={activeHeading.keepWithNext}
              onChange={(v) => updateHeading(headingTab, { keepWithNext: v })}
            />
            {headingTab === 'h1' && (
              <ToggleRow
                label="Page Break Before Heading 1"
                description="Starts each new chapter on a fresh page."
                checked={activeHeading.pageBreakBefore}
                onChange={(v) => updateHeading('h1', { pageBreakBefore: v })}
              />
            )}
          </div>
        </div>
      </SectionShell>

      {/* 5. Headers, Footers & Page Numbers */}
      <SectionShell
        id="headerFooter"
        title="Headers, Footers & Page Numbers"
        subtitle={`${pageNumLabel[config.headerFooter.pageNumberPosition]}${config.headerFooter.differentFirstPage ? ' · Cover hidden' : ''}${config.headerFooter.runningHeaderText ? ' · Running header' : ''}`}
        icon={<Hash className="h-4 w-4" />}
        open={openSection === 'headerFooter'}
        onToggle={() => toggle('headerFooter')}
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              Page Number Position
            </label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(['none', 'top-right', 'bottom-center', 'bottom-right'] as PageNumberPosition[]).map(
                (pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        headerFooter: { ...prev.headerFooter, pageNumberPosition: pos },
                      }))
                    }
                    className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                      config.headerFooter.pageNumberPosition === pos
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pageNumLabel[pos]}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50/80 p-3">
            <ToggleRow
              label="Different First Page (w:titlePg)"
              description="Hides header & page number on the cover/title page."
              checked={config.headerFooter.differentFirstPage}
              onChange={(v) =>
                onChange((prev) => ({
                  ...prev,
                  headerFooter: { ...prev.headerFooter, differentFirstPage: v },
                }))
              }
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-medium text-slate-600">
              Optional Running Header Text
            </label>
            <input
              type="text"
              value={config.headerFooter.runningHeaderText}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  headerFooter: { ...prev.headerFooter, runningHeaderText: e.target.value },
                }))
              }
              placeholder="e.g., ADAPTIVE LEARNING SYSTEMS"
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-medium">
                {(['left', 'right'] as const).map((al) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        headerFooter: { ...prev.headerFooter, runningHeaderAlignment: al },
                      }))
                    }
                    className={`rounded-md px-2.5 py-0.5 capitalize transition ${
                      config.headerFooter.runningHeaderAlignment === al
                        ? 'bg-white text-indigo-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {al}
                  </button>
                ))}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={config.headerFooter.runningHeaderItalic}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      headerFooter: { ...prev.headerFooter, runningHeaderItalic: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-500"
                />
                Italic header
              </label>
            </div>
          </div>
        </div>
      </SectionShell>

      {/* 6. Tables & Captions */}
      <SectionShell
        id="tables"
        title="Tables & Captions"
        subtitle={`Tables: ${config.tablesAndCaptions.formatTables ? `${config.tablesAndCaptions.tableFontSizePt}pt` : 'Off'} · Captions: ${config.tablesAndCaptions.formatCaptions ? `${config.tablesAndCaptions.captionFontSizePt}pt` : 'Off'}`}
        icon={<Table2 className="h-4 w-4" />}
        open={openSection === 'tables'}
        onToggle={() => toggle('tables')}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <ToggleRow
              label="Format table text"
              description="Matches font family while keeping borders & shading."
              checked={config.tablesAndCaptions.formatTables}
              onChange={(v) =>
                onChange((prev) => ({
                  ...prev,
                  tablesAndCaptions: { ...prev.tablesAndCaptions, formatTables: v },
                }))
              }
            />
            {config.tablesAndCaptions.formatTables && (
              <input
                type="number"
                step="0.5"
                min="8"
                max="14"
                value={config.tablesAndCaptions.tableFontSizePt}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    tablesAndCaptions: {
                      ...prev.tablesAndCaptions,
                      tableFontSizePt: Math.max(8, parseFloat(e.target.value) || 10),
                    },
                  }))
                }
                aria-label="Table font size pt"
                className="w-16 shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-xs"
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <ToggleRow
              label="Format Figure & Table captions"
              description="Targets Caption style and 'Figure N' / 'Table N' lines."
              checked={config.tablesAndCaptions.formatCaptions}
              onChange={(v) =>
                onChange((prev) => ({
                  ...prev,
                  tablesAndCaptions: { ...prev.tablesAndCaptions, formatCaptions: v },
                }))
              }
            />
            {config.tablesAndCaptions.formatCaptions && (
              <input
                type="number"
                step="0.5"
                min="8"
                max="14"
                value={config.tablesAndCaptions.captionFontSizePt}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    tablesAndCaptions: {
                      ...prev.tablesAndCaptions,
                      captionFontSizePt: Math.max(8, parseFloat(e.target.value) || 10),
                    },
                  }))
                }
                aria-label="Caption font size pt"
                className="w-16 shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-xs"
              />
            )}
          </div>
        </div>
      </SectionShell>
    </div>
  );
};
