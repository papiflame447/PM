import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safePath } from "@/lib/storage/files";

export async function POST(req: Request) {
  const form = await req.formData();
  const leaseId = String(form.get("leaseId") ?? "");
  const amount = Number(form.get("amount") ?? 0);
  const method = String(form.get("method") ?? "cash");
  const proof = form.get("proof") as File | null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));

  let proofPath: string | null = null;
  if (proof && proof.size > 0) {
    proofPath = safePath(`payments-${leaseId}`, proof.name || "receipt.jpg");
    const upload = await supabase.storage.from("audit-logs").upload(proofPath, proof, { contentType: proof.type, upsert: false });
    if (upload.error) return NextResponse.json({ error: upload.error.message }, { status: 400 });
  }

  const { error } = await supabase.from("payments").insert({ lease_id: leaseId, amount, method, proof_url: proofPath, created_by: user.id });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.redirect(new URL(`/worker/leases/${leaseId}`, req.url));
}
