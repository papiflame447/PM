import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(req: Request) {
  const { checkInCode, tenantPhone } = (await req.json()) as { checkInCode: string; tenantPhone: string };
  const supabase = createServiceClient();
  const { data: lease } = await supabase.from("leases").select("id,status").eq("check_in_code", checkInCode).eq("tenant_phone", tenantPhone).maybeSingle();

  if (!lease) return NextResponse.json({ error: "Lease not found. Check code/phone." }, { status: 404 });
  if (lease.status !== "active") return NextResponse.json({ error: "Not approved yet. Contact owner/worker." }, { status: 403 });
  return NextResponse.json({ leaseId: lease.id });
}
