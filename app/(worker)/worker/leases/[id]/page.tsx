import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/guards";

export default async function WorkerLeasePage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireRole("worker");
  const { id } = await params;
  const { data: lease } = await supabase.from("leases").select("id,tenant_full_name,status,check_in_code").eq("id", id).single();

  return (
    <AppShell title="Lease Detail" nav={[{ href: "/worker/home", label: "Home" }]}>
      <Card>
        <p className="font-semibold">{lease?.tenant_full_name}</p>
        <p className="text-sm">Code: {lease?.check_in_code}</p>
        <Badge tone={lease?.status === "active" ? "success" : "warning"}>{lease?.status ?? "unknown"}</Badge>
      </Card>
      <form className="mt-4 rounded border border-border bg-white p-4" action="/api/worker/payments" method="post" encType="multipart/form-data">
        <h3 className="mb-2 text-base font-semibold">Add Payment</h3>
        <input type="hidden" name="leaseId" value={id} />
        <div className="grid gap-2 md:grid-cols-4">
          <input name="amount" type="number" step="0.01" required placeholder="Amount" />
          <select name="method" required>
            <option value="wave">Wave</option>
            <option value="orange_money">Orange Money</option>
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
          </select>
          <input name="proof" type="file" accept="image/*" capture="environment" />
          <button className="rounded border border-transparent bg-brand px-4 py-2 text-white" type="submit">Save</button>
        </div>
      </form>
    </AppShell>
  );
}
