import React, { useRef } from 'react';
import { Download, FileCheck2, ShieldCheck, Upload } from 'lucide-react';
import type { Unit } from '../types/formatting';

interface HeaderProps {
  unit: Unit;
  onUnitChange: (unit: Unit) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  unit,
  onUnitChange,
  onExportJson,
  onImportJson,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportJson(text);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-900 text-white shadow-sm shadow-indigo-900/20">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif-display text-lg font-bold tracking-tight text-slate-900">
                ThesisFormat
              </h1>
              <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 sm:inline-flex">
                .docx Studio
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              In-place OOXML thesis &amp; academic paper formatter
            </p>
          </div>
        </div>

        {/* Privacy Badge */}
        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3 py-1 text-xs font-medium text-emerald-800 lg:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>
            100% Private — Processed locally in your browser. Your thesis is never uploaded to any server.
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Unit Toggle */}
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium"
            role="group"
            aria-label="Measurement unit"
          >
            <button
              type="button"
              onClick={() => onUnitChange('cm')}
              className={`rounded-md px-2.5 py-1 transition ${
                unit === 'cm'
                  ? 'bg-white text-indigo-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('in')}
              className={`rounded-md px-2.5 py-1 transition ${
                unit === 'in'
                  ? 'bg-white text-indigo-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              in
            </button>
          </div>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            title="Export formatting settings as JSON"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            title="Import formatting settings from JSON"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>

      {/* Compact privacy banner on smaller viewports */}
      <div className="flex items-center justify-center gap-1.5 border-t border-emerald-100 bg-emerald-50/70 px-4 py-1 text-[11px] font-medium text-emerald-800 lg:hidden">
        <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600" />
        <span className="truncate">
          100% Private — Processed locally in your browser. Never uploaded.
        </span>
      </div>
    </header>
  );
};
