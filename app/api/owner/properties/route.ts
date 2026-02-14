import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const form = await req.formData();
  const address = String(form.get("address") ?? "");
  const rentAmount = Number(form.get("rent_amount") ?? 0);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));
  await supabase.from("properties").insert({ owner_id: user.id, address, rent_amount: Number.isNaN(rentAmount) ? null : rentAmount });
  return NextResponse.redirect(new URL("/owner/properties", req.url));
}
