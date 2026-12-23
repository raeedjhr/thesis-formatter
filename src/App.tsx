import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { UploadZone } from './components/UploadZone';
import { PresetSelector } from './components/PresetSelector';
import { RequirementParserBox } from './components/RequirementParserBox';
import { FormatControls } from './components/FormatControls';
import { DocxPreviewPane } from './components/DocxPreviewPane';
import { AuditReport } from './components/AuditReport';
import type {
  BuiltInPreset,
  CustomPreset,
  DeepPartial,
  DocumentSummary,
  FormatConfig,
  FormatResult,
  Unit,
} from './types/formatting';
import {
  cloneConfig,
  deleteCustomPreset,
  exportConfigToJson,
  getDefaultConfig,
  loadCustomPresets,
  parseImportedConfigJson,
  saveCustomPreset,
} from './lib/presets';
import { formatDocx, inspectDocx } from './lib/docxFormatter';
import { generateSampleThesisDocx } from './lib/sampleDocxGenerator';
import { applyConfigPatch } from './lib/requirementParser';

export function App(): React.ReactElement {
  const [unit, setUnit] = useState<Unit>('cm');
  const [config, setConfig] = useState<FormatConfig>(() => getDefaultConfig());
  const [activePresetId, setActivePresetId] = useState<string>('uitm');
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(() => loadCustomPresets());

  const [originalFileName, setOriginalFileName] = useState<string>('');
  const [originalBuffer, setOriginalBuffer] = useState<ArrayBuffer | null>(null);
  const [summary, setSummary] = useState<DocumentSummary | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [formatResult, setFormatResult] = useState<FormatResult | null>(null);
  const [isFormatting, setIsFormatting] = useState(false);
  const [previewMode, setPreviewMode] = useState<'before' | 'after'>('after');
  const [toast, setToast] = useState<string | null>(null);

  const formatSeqRef = useRef(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Automatically re-format whenever source file or settings change (debounced)
  useEffect(() => {
    if (!originalBuffer) {
      setFormatResult(null);
      return;
    }

    const seq = ++formatSeqRef.current;
    setIsFormatting(true);

    const timer = window.setTimeout(() => {
      formatDocx(originalBuffer.slice(0), config)
        .then((res) => {
          if (formatSeqRef.current !== seq) return;
          setFormatResult(res);
          setIsFormatting(false);
        })
        .catch((err) => {
          if (formatSeqRef.current !== seq) return;
          setUploadError(
            err instanceof Error ? err.message : 'Failed to format the .docx archive.',
          );
          setIsFormatting(false);
        });
    }, 180);

    return () => {
      window.clearTimeout(timer);
    };
  }, [originalBuffer, config]);

  const handleLoadBuffer = useCallback(
    async (buffer: ArrayBuffer, fileName: string, fileSizeBytes: number) => {
      setIsLoadingFile(true);
      setUploadError(null);
      try {
        const docSummary = await inspectDocx(buffer.slice(0), fileName, fileSizeBytes);
        setOriginalBuffer(buffer);
        setOriginalFileName(fileName);
        setSummary(docSummary);
        setPreviewMode('after');
        showToast(`Loaded "${fileName}"`);
      } catch (err) {
        setUploadError(
          err instanceof Error
            ? err.message
            : 'Could not read this file. Please upload a valid Microsoft Word .docx document.',
        );
      } finally {
        setIsLoadingFile(false);
      }
    },
    [showToast],
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith('.docx')) {
        setUploadError('Please upload a .docx file (Microsoft Word Open XML format).');
        return;
      }
      const buffer = await file.arrayBuffer();
      await handleLoadBuffer(buffer, file.name, file.size);
    },
    [handleLoadBuffer],
  );

  const handleLoadSample = useCallback(async () => {
    setIsLoadingFile(true);
    setUploadError(null);
    try {
      const sample = await generateSampleThesisDocx();
      await handleLoadBuffer(sample.arrayBuffer, sample.fileName, sample.fileSizeBytes);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to generate sample thesis document.',
      );
      setIsLoadingFile(false);
    }
  }, [handleLoadBuffer]);

  const handleSelectBuiltIn = useCallback(
    (preset: BuiltInPreset) => {
      setConfig(cloneConfig(preset.config));
      setActivePresetId(preset.id);
      showToast(`Applied ${preset.shortName} preset`);
    },
    [showToast],
  );

  const handleSelectCustom = useCallback(
    (preset: CustomPreset) => {
      setConfig(cloneConfig(preset.config));
      setActivePresetId(preset.id);
      showToast(`Loaded "${preset.name}"`);
    },
    [showToast],
  );

  const handleSaveCustom = useCallback(
    (name: string) => {
      const updated = saveCustomPreset(name, config);
      setCustomPresets(updated);
      if (updated[0]) setActivePresetId(updated[0].id);
      showToast(`Saved custom preset "${name}"`);
    },
    [config, showToast],
  );

  const handleDeleteCustom = useCallback(
    (id: string) => {
      const updated = deleteCustomPreset(id);
      setCustomPresets(updated);
      if (activePresetId === id) setActivePresetId('custom');
      showToast('Deleted custom preset');
    },
    [activePresetId, showToast],
  );

  const handleConfigChange = useCallback((updater: (prev: FormatConfig) => FormatConfig) => {
    setConfig((prev) => updater(prev));
    setActivePresetId('custom');
  }, []);

  const handleApplyPatch = useCallback(
    (patch: DeepPartial<FormatConfig>, detected: string[]) => {
      setConfig((prev) => applyConfigPatch(prev, patch));
      setActivePresetId('custom');
      showToast(`Auto-filled ${detected.length} formatting rule${detected.length === 1 ? '' : 's'}`);
    },
    [showToast],
  );

  const handleExportJson = useCallback(() => {
    const json = exportConfigToJson(config, `ThesisFormat (${activePresetId})`);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'thesisformat-settings.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported settings JSON');
  }, [config, activePresetId, showToast]);

  const handleImportJson = useCallback(
    (jsonText: string) => {
      try {
        const imported = parseImportedConfigJson(jsonText);
        setConfig(imported.config);
        setActivePresetId('custom');
        showToast(`Imported settings${imported.name ? `: ${imported.name}` : ''}`);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Invalid JSON settings file.');
      }
    },
    [showToast],
  );

  const handleDownload = useCallback(async () => {
    if (!originalBuffer) return;
    let blobToSave = formatResult?.blob ?? null;
    if (!blobToSave) {
      setIsFormatting(true);
      try {
        const fresh = await formatDocx(originalBuffer.slice(0), config);
        setFormatResult(fresh);
        blobToSave = fresh.blob;
      } finally {
        setIsFormatting(false);
      }
    }
    if (!blobToSave) return;

    const cleanName = originalFileName || 'thesis.docx';
    const downloadName = cleanName.toLowerCase().startsWith('formatted_')
      ? cleanName
      : `formatted_${cleanName}`;

    const url = URL.createObjectURL(blobToSave);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${downloadName}`);
  }, [originalBuffer, originalFileName, formatResult, config, showToast]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        unit={unit}
        onUnitChange={setUnit}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />

      <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[430px_minmax(0,1fr)] xl:grid-cols-[460px_minmax(0,1fr)]">
          {/* Left Column: Upload, Presets, Parser & Controls */}
          <div className="space-y-4">
            <UploadZone
              summary={summary}
              isLoading={isLoadingFile}
              error={uploadError}
              onFileSelected={handleFileSelected}
              onLoadSample={handleLoadSample}
            />

            <PresetSelector
              activePresetId={activePresetId}
              customPresets={customPresets}
              onSelectBuiltIn={handleSelectBuiltIn}
              onSelectCustom={handleSelectCustom}
              onSaveCustom={handleSaveCustom}
              onDeleteCustom={handleDeleteCustom}
            />

            <RequirementParserBox onApplyPatch={handleApplyPatch} />

            <FormatControls config={config} unit={unit} onChange={handleConfigChange} />
          </div>

          {/* Right Column: Live Preview & Audit Summary */}
          <div className="space-y-4 lg:sticky lg:top-[76px] lg:self-start">
            <DocxPreviewPane
              hasDocument={Boolean(originalBuffer)}
              beforeBuffer={originalBuffer}
              afterBuffer={formatResult?.arrayBuffer ?? null}
              previewMode={previewMode}
              onPreviewModeChange={setPreviewMode}
              isFormatting={isFormatting}
              onDownload={handleDownload}
              onLoadSample={handleLoadSample}
            />

            {formatResult && <AuditReport items={formatResult.audit} />}
          </div>
        </div>
      </main>

      <footer className="mt-8 border-t border-slate-200/80 bg-white/60 px-4 py-4 text-center text-xs text-slate-500">
        ThesisFormat runs 100% locally in your browser using JSZip &amp; OOXML XML editing. Zero
        backend, zero tracking, zero file uploads.
      </footer>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg shadow-slate-900/20">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
