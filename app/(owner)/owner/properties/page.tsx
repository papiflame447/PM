import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/guards";

export default async function OwnerPropertiesPage() {
  const { supabase, user } = await requireRole("owner");
  const { data: properties } = await supabase.from("properties").select("id,address,rent_amount,created_at").eq("owner_id", user.id).order("created_at", { ascending: false });

  return (
    <AppShell title="Properties" nav={[{ href: "/owner/dashboard", label: "Dashboard" }, { href: "/owner/properties", label: "Properties" }, { href: "/owner/workers", label: "Workers" }]}>
      <form className="mb-4 rounded border border-border bg-white p-4" action="/api/owner/properties" method="post">
        <div className="grid gap-2 md:grid-cols-3">
          <input name="address" placeholder="Address" required />
          <input name="rent_amount" placeholder="Rent amount" type="number" step="0.01" />
          <Button type="submit">Add Property</Button>
        </div>
      </form>
      <div className="space-y-3">
        {properties?.map((p) => (
          <Card key={p.id} className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{p.address}</p>
              <p className="text-sm text-slate-600">Rent: {p.rent_amount ?? "N/A"}</p>
            </div>
            <Link href={`/owner/properties/${p.id}`} className="text-sm font-semibold text-brand">Open</Link>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
