import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { getAssistantResponse } from "@/lib/ai/adapter";

export async function POST(req: Request) {
  const { leaseId, message } = (await req.json()) as { leaseId: string; message: string };
  const supabase = createServiceClient();

  const { data: lease } = await supabase.from("leases").select("id,status,property_id,created_by").eq("id", leaseId).single();
  if (!lease || lease.status !== "active") return NextResponse.json({ error: "Lease not active" }, { status: 403 });

  const { data: property } = await supabase.from("properties").select("ai_knowledge,house_rules").eq("id", lease.property_id).single();
  const { data: creator } = await supabase.from("profiles").select("phone").eq("id", lease.created_by).maybeSingle();

  const systemPrompt = [
    "You are a professional estate manager.",
    `Knowledge: ${property?.ai_knowledge ?? "n/a"}`,
    `Rules: ${property?.house_rules ?? "n/a"}`,
    `Escalation worker phone: ${creator?.phone ?? "Unavailable"}`,
    "For maintenance issues, always advise guest to contact worker phone and mention escalation."
  ].join("\n");

  await supabase.from("ai_logs").insert({ lease_id: leaseId, role: "guest", content: message });
  const reply = await getAssistantResponse({ message, systemPrompt });
  await supabase.from("ai_logs").insert([
    { lease_id: leaseId, role: "system", content: systemPrompt },
    { lease_id: leaseId, role: "assistant", content: reply }
  ]);

  return NextResponse.json({ reply });
}
