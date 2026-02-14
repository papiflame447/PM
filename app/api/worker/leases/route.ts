import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safePath } from "@/lib/storage/files";

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const propertyId = String(form.get("propertyId") ?? "");
  const tenantName = String(form.get("tenantName") ?? "");
  const tenantPhone = String(form.get("tenantPhone") ?? "");
  const leaseType = String(form.get("leaseType") ?? "short");
  const startDate = String(form.get("startDate") ?? "");
  const endDateRaw = String(form.get("endDate") ?? "");
  const idCard = form.get("idCard") as File | null;
  const video = form.get("video") as File | null;
  const duration = Number(form.get("duration") ?? 0);

  if (!idCard || !video || duration < 25) {
    return NextResponse.json({ error: "Missing mandatory media or duration under 25 seconds" }, { status: 400 });
  }

  const checkInCode = Math.floor(100000 + Math.random() * 900000).toString();
  const { data: lease, error: leaseError } = await supabase.from("leases").insert({
    property_id: propertyId,
    tenant_full_name: tenantName,
    tenant_phone: tenantPhone,
    lease_type: leaseType,
    status: "pending_approval",
    check_in_code: checkInCode,
    start_date: startDate,
    end_date: endDateRaw || null,
    created_by: user.id
  }).select("id").single();
  if (leaseError || !lease) return NextResponse.json({ error: leaseError?.message ?? "Failed to create lease" }, { status: 400 });

  const idPath = safePath(`lease-${lease.id}`, idCard.name || "id.jpg");
  const videoPath = safePath(`lease-${lease.id}`, video.name || "checkin.webm");

  const idUpload = await supabase.storage.from("private-kyc").upload(idPath, idCard, { upsert: false, contentType: idCard.type });
  if (idUpload.error) return NextResponse.json({ error: idUpload.error.message }, { status: 400 });

  const videoUpload = await supabase.storage.from("audit-logs").upload(videoPath, video, { upsert: false, contentType: video.type });
  if (videoUpload.error) return NextResponse.json({ error: videoUpload.error.message }, { status: 400 });

  await supabase.from("audit_media").insert([
    { lease_id: lease.id, media_type: "id_card", file_url: idPath, created_by: user.id },
    { lease_id: lease.id, media_type: "checkin_video", file_url: videoPath, duration_seconds: duration, created_by: user.id }
  ]);

  return NextResponse.json({ leaseId: lease.id });
}
