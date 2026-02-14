import { AppShell } from "@/components/layout/app-shell";
import { NewLeaseForm } from "@/components/forms/new-lease-form";
import { requireRole } from "@/lib/auth/guards";

export default async function NewLeasePage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("worker");
  const { id } = await params;
  return (
    <AppShell title="New Lease Intake" nav={[{ href: "/worker/home", label: "Home" }]}>
      <NewLeaseForm propertyId={id} />
    </AppShell>
  );
}
