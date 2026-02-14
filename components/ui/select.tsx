import { cn } from "@/lib/utils/cn";

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn("h-10 w-full rounded border border-border bg-white px-3 text-sm", props.className)} />;
}
