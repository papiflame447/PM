"use client";

import { cn } from "@/lib/utils/cn";

export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="flex gap-2 border-b border-border pb-2">
      {tabs.map((tab) => (
        <button key={tab.id} onClick={() => onChange(tab.id)} className={cn("rounded border px-3 py-1 text-sm", active === tab.id ? "border-brand text-brand" : "border-border text-slate-600")}>
          {tab.label}
        </button>
      ))}
    </div>
  );
}
