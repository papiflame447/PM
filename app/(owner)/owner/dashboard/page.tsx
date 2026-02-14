import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/guards";

export default async function OwnerDashboardPage() {
  const { supabase, user } = await requireRole("owner");

  const { data: properties } = await supabase
    .from("properties")
    .select("id,address,leases(status),payments(amount,created_at),audit_media(created_at)")
    .eq("owner_id", user.id);

  return (
    <AppShell title="Owner Vault" nav={[{ href: "/owner/dashboard", label: "Dashboard" }, { href: "/owner/properties", label: "Properties" }, { href: "/owner/workers", label: "Workers" }]}>
      <div className="grid gap-4">
        {properties?.map((property) => {
          const leases = Array.isArray(property.leases) ? property.leases : [];
          const pending = leases.filter((l) => l.status === "pending_approval").length;
          const active = leases.filter((l) => l.status === "active").length;
          const payments = (property.payments as { amount: number; created_at: string }[] | null) ?? [];
          const lastPayment = payments.at(-1);
          const media = (property.audit_media as { created_at: string }[] | null) ?? [];
          const lastMedia = media.at(-1);
          return (
            <Card key={property.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{property.address}</p>
                <div className="flex gap-2">
                  <Badge tone="warning">Pending {pending}</Badge>
                  <Badge tone="success">Active {active}</Badge>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600">Last payment: {lastPayment ? `${lastPayment.amount} at ${new Date(lastPayment.created_at).toLocaleString()}` : "None"}</p>
              <p className="text-sm text-slate-600">Last media: {lastMedia ? new Date(lastMedia.created_at).toLocaleString() : "None"}</p>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
