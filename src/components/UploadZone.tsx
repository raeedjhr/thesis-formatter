import React, { useRef, useState } from 'react';
import {
  FileText,
  FunctionSquare,
  Image as ImageIcon,
  RefreshCw,
  Sparkles,
  Table2,
  UploadCloud,
} from 'lucide-react';
import type { DocumentSummary } from '../types/formatting';

interface UploadZoneProps {
  summary: DocumentSummary | null;
  isLoading: boolean;
  error: string | null;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const UploadZone: React.FC<UploadZoneProps> = ({
  summary,
  isLoading,
  error,
  onFileSelected,
  onLoadSample,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <input
        ref={inputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleFileChange}
        className="hidden"
      />

      {!summary ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
          }`}
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            {isLoading ? 'Reading document…' : 'Drop your thesis (.docx) here'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            or click to browse · images, tables, equations &amp; links preserved
          </p>
          <button
            type="button"
            disabled={isLoading}
            onClick={(e) => {
              e.stopPropagation();
              onLoadSample();
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-800 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Try Sample Thesis (.docx)
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border p-3.5 transition ${
            isDragging ? 'border-indigo-500 bg-indigo-50/60' : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-800">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900" title={summary.fileName}>
                  {summary.fileName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatBytes(summary.fileSizeBytes)} · ~{summary.estimatedPages}{' '}
                  {summary.estimatedPages === 1 ? 'page' : 'pages'} · {summary.paragraphCount} paragraphs
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <RefreshCw className="h-3 w-3" />
              Replace
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded-md bg-white px-2 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200">
              H1: {summary.headingCounts.h1} · H2: {summary.headingCounts.h2} · H3: {summary.headingCounts.h3}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200">
              <Table2 className="h-3 w-3 text-slate-500" />
              {summary.tableCount} {summary.tableCount === 1 ? 'table' : 'tables'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200">
              <ImageIcon className="h-3 w-3 text-slate-500" />
              {summary.imageCount} {summary.imageCount === 1 ? 'image' : 'images'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200">
              <FunctionSquare className="h-3 w-3 text-slate-500" />
              {summary.mathCount} {summary.mathCount === 1 ? 'equation' : 'equations'}
            </span>
          </div>

          {summary.detectedFonts.length > 0 && (
            <p className="mt-2 truncate text-[11px] text-slate-500">
              <span className="font-medium text-slate-600">Detected fonts:</span>{' '}
              {summary.detectedFonts.join(', ')}
            </p>
          )}
          {summary.currentMarginsCm && (
            <p className="mt-0.5 text-[11px] text-slate-500">
              <span className="font-medium text-slate-600">Current margins:</span> L{' '}
              {summary.currentMarginsCm.left} · R {summary.currentMarginsCm.right} · T{' '}
              {summary.currentMarginsCm.top} · B {summary.currentMarginsCm.bottom} cm
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
    </section>
  );
};
