import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ApprovalGate } from "@/components/forms/approval-gate";
import { requireRole } from "@/lib/auth/guards";
import { createSignedUrl } from "@/lib/storage/files";

type LeaseView = {
  lease: { id: string; tenant_full_name: string; status: string; check_in_code: string };
  checkInUrl: string | null;
  idCardUrl: string | null;
  payments: { amount: number; method: string }[];
  logs: { role: string; content: string }[];
};

export default async function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireRole("owner");

  const { data: property } = await supabase.from("properties").select("id,address").eq("id", id).eq("owner_id", user.id).single();
  const { data: leases } = await supabase.from("leases").select("id,tenant_full_name,status,check_in_code,created_at").eq("property_id", id).order("created_at", { ascending: false });

  const leaseViews: LeaseView[] = await Promise.all((leases ?? []).map(async (lease) => {
    const { data: media } = await supabase.from("audit_media").select("media_type,file_url").eq("lease_id", lease.id);
    const checkIn = media?.find((m) => m.media_type === "checkin_video");
    const idCard = media?.find((m) => m.media_type === "id_card");
    const checkInUrl = checkIn ? await createSignedUrl("audit-logs", checkIn.file_url, 60 * 15) : null;
    const idCardUrl = idCard ? await createSignedUrl("private-kyc", idCard.file_url, 60 * 15) : null;
    const { data: payments } = await supabase.from("payments").select("amount,method").eq("lease_id", lease.id).order("created_at", { ascending: false });
    const { data: logs } = await supabase.from("ai_logs").select("role,content").eq("lease_id", lease.id).order("created_at", { ascending: true });
    return { lease, checkInUrl, idCardUrl, payments: payments ?? [], logs: logs ?? [] };
  }));

  return (
    <AppShell title={`Property: ${property?.address ?? "Unknown"}`} nav={[{ href: "/owner/dashboard", label: "Dashboard" }, { href: "/owner/properties", label: "Properties" }, { href: "/owner/workers", label: "Workers" }]}>
      <div className="space-y-4">
        {leaseViews.map(({ lease, checkInUrl, idCardUrl, payments, logs }) => (
          <Card key={lease.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{lease.tenant_full_name}</p>
              <Badge tone={lease.status === "active" ? "success" : "warning"}>{lease.status}</Badge>
            </div>
            <p className="text-sm">Check-in code: {lease.check_in_code}</p>
            {checkInUrl ? <video className="max-h-52 w-full" src={checkInUrl} controls /> : <p className="text-sm">No check-in video</p>}
            {idCardUrl ? <img src={idCardUrl} alt="ID" className="max-h-40 rounded border border-border" /> : null}
            <ApprovalGate leaseId={lease.id} hasVideo={Boolean(checkInUrl)} />
            <div>
              <p className="mb-1 text-sm font-semibold">Payments</p>
              {payments.map((payment, idx) => <p key={idx} className="text-sm">{payment.amount} via {payment.method}</p>)}
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold">AI Logs</p>
              {logs.map((log, idx) => <p key={idx} className="text-xs"><strong>{log.role}:</strong> {log.content}</p>)}
            </div>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
