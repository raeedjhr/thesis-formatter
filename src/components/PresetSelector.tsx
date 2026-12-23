import React, { useState } from 'react';
import { Bookmark, Check, Plus, Trash2 } from 'lucide-react';
import type { BuiltInPreset, CustomPreset } from '../types/formatting';
import { BUILTIN_PRESETS } from '../lib/presets';

interface PresetSelectorProps {
  activePresetId: string;
  customPresets: CustomPreset[];
  onSelectBuiltIn: (preset: BuiltInPreset) => void;
  onSelectCustom: (preset: CustomPreset) => void;
  onSaveCustom: (name: string) => void;
  onDeleteCustom: (id: string) => void;
}

export const PresetSelector: React.FC<PresetSelectorProps> = ({
  activePresetId,
  customPresets,
  onSelectBuiltIn,
  onSelectCustom,
  onSaveCustom,
  onDeleteCustom,
}) => {
  const [showSave, setShowSave] = useState(false);
  const [presetName, setPresetName] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    onSaveCustom(presetName.trim());
    setPresetName('');
    setShowSave(false);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          University &amp; Style Presets
        </h2>
        <button
          type="button"
          onClick={() => setShowSave((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Save Current
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
        {BUILTIN_PRESETS.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectBuiltIn(preset)}
              className={`group relative flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                isActive
                  ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
              }`}
              title={preset.description}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className={`text-xs font-semibold ${
                    isActive ? 'text-indigo-950' : 'text-slate-900'
                  }`}
                >
                  {preset.shortName}
                </span>
                {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-700" />}
              </div>
              <span
                className={`mt-0.5 text-[10px] font-medium ${
                  isActive ? 'text-indigo-700' : 'text-slate-500'
                }`}
              >
                {preset.badge}
              </span>
            </button>
          );
        })}
      </div>

      {showSave && (
        <form onSubmit={handleSave} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="e.g., My Faculty Guidelines"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            autoFocus
          />
          <button
            type="submit"
            disabled={!presetName.trim()}
            className="rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-50"
          >
            Save
          </button>
        </form>
      )}

      {customPresets.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-2.5">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Saved Custom Presets
          </p>
          <div className="flex flex-wrap gap-1.5">
            {customPresets.map((cp) => {
              const isActive = activePresetId === cp.id;
              return (
                <div
                  key={cp.id}
                  className={`inline-flex items-center gap-1 rounded-lg border pl-2 pr-1 py-1 text-xs transition ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectCustom(cp)}
                    className="inline-flex items-center gap-1 font-medium"
                  >
                    <Bookmark className="h-3 w-3 opacity-70" />
                    {cp.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustom(cp.id)}
                    aria-label={`Delete preset ${cp.name}`}
                    className="rounded p-0.5 text-slate-400 transition hover:bg-rose-100 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
