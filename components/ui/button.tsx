import { cn } from "@/lib/utils/cn";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
};

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  const styles = {
    primary: "bg-brand text-white hover:bg-blue-900",
    secondary: "bg-white text-primary border border-border hover:bg-slate-50",
    danger: "bg-red-700 text-white hover:bg-red-800"
  };
  return <button className={cn("h-10 rounded border border-transparent px-4 text-sm font-semibold transition", styles[variant], className)} {...props} />;
}
