import React, { useState } from 'react';
import { Wand2 } from 'lucide-react';
import type { DeepPartial, FormatConfig } from '../types/formatting';
import { parseUniversityRequirements } from '../lib/requirementParser';

interface RequirementParserBoxProps {
  onApplyPatch: (patch: DeepPartial<FormatConfig>, detected: string[]) => void;
}

const EXAMPLE_TEXT =
  'Left margin 3 cm, right 2.5 cm, top 2.5 cm, bottom 2.5 cm, Times New Roman 12pt, 1.5 line spacing, justified, A4, bottom center page numbers, hide page number on cover';

export const RequirementParserBox: React.FC<RequirementParserBoxProps> = ({
  onApplyPatch,
}) => {
  const [text, setText] = useState('');
  const [lastDetected, setLastDetected] = useState<string[] | null>(null);

  const handleParse = () => {
    const result = parseUniversityRequirements(text);
    setLastDetected(result.detected);
    if (result.detected.length > 0) {
      onApplyPatch(result.patch, result.detected);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Paste Your University Requirements
        </h2>
        <button
          type="button"
          onClick={() => {
            setText(EXAMPLE_TEXT);
            setLastDetected(null);
          }}
          className="text-[11px] font-medium text-indigo-700 hover:underline"
        >
          Insert example
        </button>
      </div>

      <textarea aria-label="University requirements"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder='e.g. "Left margin 3 cm, right 2.5 cm, top 2.5 cm, bottom 2.5 cm, Times New Roman 12pt, 1.5 line spacing, justified, A4"'
        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400">
          Check the detected values before downloading.
        </span>
        <button
          type="button"
          onClick={handleParse}
          disabled={!text.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Wand2 className="h-3.5 w-3.5" />
          Auto-Fill Settings
        </button>
      </div>

      {lastDetected && (
        <div className="mt-2.5 border-t border-slate-100 pt-2.5">
          {lastDetected.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {lastDetected.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800 ring-1 ring-emerald-200"
                >
                  ✓ {item}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-amber-700">
              No recognizable rules found. Try specifying margins (e.g. &ldquo;left 3 cm&rdquo;), font (&ldquo;Times New Roman 12pt&rdquo;), or spacing (&ldquo;1.5 line spacing&rdquo;).
            </p>
          )}
        </div>
      )}
    </section>
  );
};
