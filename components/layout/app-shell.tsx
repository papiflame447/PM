import Link from "next/link";

export function AppShell({ title, nav, children }: { title: string; nav: { href: string; label: string }[]; children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="w-full bg-primary p-4 text-white md:w-64">
        <h1 className="mb-6 text-xl font-bold">SenProp</h1>
        <nav className="space-y-2">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="block rounded border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800">
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-4 md:p-8">
        <h2 className="mb-4 text-2xl font-bold text-primary">{title}</h2>
        {children}
      </main>
    </div>
  );
}
