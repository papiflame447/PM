import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const { bucket, path, expiresIn } = (await req.json()) as { bucket: string; path: string; expiresIn?: number };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn ?? 900);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ signedUrl: data.signedUrl });
}
