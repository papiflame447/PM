import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { viewed, status } = (await req.json()) as { viewed: boolean; status: "active" | "rejected" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: lease } = await supabase.from("leases").select("id,property_id").eq("id", id).single();
  if (!lease) return NextResponse.json({ error: "Lease not found" }, { status: 404 });

  const { data: property } = await supabase.from("properties").select("owner_id").eq("id", lease.property_id).single();
  if (property?.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data: checkIn } = await supabase.from("audit_media").select("id").eq("lease_id", id).eq("media_type", "checkin_video").maybeSingle();
  if (status === "active" && (!viewed || !checkIn)) {
    return NextResponse.json({ error: "View check-in video before approval" }, { status: 400 });
  }

  const payload = status === "active"
    ? { status: "active", approved_at: new Date().toISOString(), approved_by: user.id }
    : { status: "rejected", approved_at: null, approved_by: null };

  const { error } = await supabase.from("leases").update(payload).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
