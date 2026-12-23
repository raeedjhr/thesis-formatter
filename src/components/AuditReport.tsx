import React from 'react';
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import type { AuditItem } from '../types/formatting';

interface AuditReportProps {
  items: AuditItem[];
}

export const AuditReport: React.FC<AuditReportProps> = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Compliance Audit Summary
          </h2>
          <p className="text-[11px] text-slate-400">
            Before vs. After OOXML changes verified locally
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
          {items.filter((i) => i.status === 'applied').length} rules applied
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {items.map((item, idx) => (
          <div
            key={`${item.category}-${idx}`}
            className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
          >
            {item.status === 'applied' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : item.status === 'preserved' ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  {item.category}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-900">{item.label}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
