import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/guards";

export default async function WorkerHomePage() {
  const { supabase, user } = await requireRole("worker");
  const { data: access } = await supabase.from("worker_access").select("owner_id").eq("worker_id", user.id);
  const ownerIds = (access ?? []).map((a) => a.owner_id);
  const { data: properties } = await supabase.from("properties").select("id,address").in("owner_id", ownerIds.length ? ownerIds : ["00000000-0000-0000-0000-000000000000"]);

  return (
    <AppShell title="Worker Properties" nav={[{ href: "/worker/home", label: "Home" }]}>
      <div className="grid gap-3">
        {properties?.map((p) => (
          <Card key={p.id} className="flex items-center justify-between">
            <p>{p.address}</p>
            <Link href={`/worker/properties/${p.id}/new-lease`} className="text-sm font-semibold text-brand">New lease</Link>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
