import { cn } from "@/lib/utils/cn";

export function Badge({ className, tone = "slate", children }: { className?: string; tone?: "slate" | "success" | "warning"; children: React.ReactNode }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    success: "bg-emerald-100 text-success",
    warning: "bg-amber-100 text-amber-700"
  };
  return <span className={cn("inline-flex rounded border border-border px-2 py-1 text-xs font-semibold", tones[tone], className)}>{children}</span>;
}
