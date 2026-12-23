import React, { useEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import {
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface DocxPreviewPaneProps {
  hasDocument: boolean;
  beforeBuffer: ArrayBuffer | null;
  afterBuffer: ArrayBuffer | null;
  previewMode: 'before' | 'after';
  onPreviewModeChange: (mode: 'before' | 'after') => void;
  isFormatting: boolean;
  onDownload: () => void;
  onLoadSample: () => void;
}

export const DocxPreviewPane: React.FC<DocxPreviewPaneProps> = ({
  hasDocument,
  beforeBuffer,
  afterBuffer,
  previewMode,
  onPreviewModeChange,
  isFormatting,
  onDownload,
  onLoadSample,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const renderSeqRef = useRef(0);
  const [zoom, setZoom] = useState(85);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  const activeBuffer = previewMode === 'after' ? afterBuffer : beforeBuffer;

  useEffect(() => {
    if (!hostRef.current || !activeBuffer) return;

    const seq = ++renderSeqRef.current;
    const container = hostRef.current;
    setIsRendering(true);
    setRenderError(null);

    // Clone buffer because docx-preview/JSZip may detach or consume slices
    const bufferCopy = activeBuffer.slice(0);

    // Render into a detached element first to avoid flashing blank states
    const scratch = document.createElement('div');
    renderAsync(bufferCopy, scratch, undefined, {
      className: 'docx',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      ignoreLastRenderedPageBreak: false,
      experimental: false,
      trimXmlDeclaration: true,
      useBase64URL: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
    })
      .then(() => {
        if (renderSeqRef.current !== seq) return;
        container.replaceChildren(...Array.from(scratch.childNodes));
        setIsRendering(false);
      })
      .catch((err) => {
        if (renderSeqRef.current !== seq) return;
        setRenderError(err instanceof Error ? err.message : 'Unable to preview this .docx file.');
        setIsRendering(false);
      });
  }, [activeBuffer]);

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
        {/* Before / After Toggle */}
        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-slate-200/70 p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Preview mode"
          >
            <button
              type="button"
              disabled={!hasDocument}
              onClick={() => onPreviewModeChange('before')}
              className={`rounded-md px-3 py-1 transition ${
                previewMode === 'before'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 disabled:opacity-40'
              }`}
            >
              Before
            </button>
            <button
              type="button"
              disabled={!hasDocument}
              onClick={() => onPreviewModeChange('after')}
              className={`rounded-md px-3 py-1 transition ${
                previewMode === 'after'
                  ? 'bg-indigo-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 disabled:opacity-40'
              }`}
            >
              After (Formatted)
            </button>
          </div>

          {(isFormatting || isRendering) && hasDocument && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Updating…
            </span>
          )}
        </div>

        {/* Zoom + Download */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-1.5 py-0.5 sm:flex">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 10))}
              className="rounded p-1 text-slate-600 hover:bg-slate-100"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-[11px] font-semibold text-slate-700">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(150, z + 10))}
              className="rounded p-1 text-slate-600 hover:bg-slate-100"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(85)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Reset zoom"
              title="Reset zoom"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            disabled={!hasDocument || !afterBuffer || isFormatting}
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-900/20 transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Format &amp; Download .docx
          </button>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="custom-scrollbar relative h-[620px] overflow-auto bg-slate-100/90">
        {!hasDocument ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-indigo-800 shadow-sm ring-1 ring-slate-200">
              <FileText className="h-8 w-8" />
            </div>
            <h3 className="font-serif-display text-xl font-semibold text-slate-900">
              Live Document Preview
            </h3>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              Upload your Microsoft Word thesis on the left or load our sample multi-chapter thesis
              to see real-time page margins, typography, headings, tables, equations, and page
              numbers.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-800"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              Try Sample Thesis (.docx)
            </button>
          </div>
        ) : renderError ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              Preview error: {renderError}
            </p>
          </div>
        ) : (
          <div
            className="docx-preview-host origin-top transition-transform duration-150"
            style={{
              transform: `scale(${zoom / 100})`,
              width: `${100 / (zoom / 100)}%`,
            }}
            ref={hostRef}
          />
        )}
      </div>
    </section>
  );
};
