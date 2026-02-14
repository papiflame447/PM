"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default function ProfileSetupPage() {
  const supabase = createClient();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"owner" | "worker">("worker");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: authData } = await supabase.auth.getUser();
    const user = authData.user;
    if (!user) return router.push("/login");

    const inviteOwnerId = new URLSearchParams(window.location.search).get("ownerId");
    if (!inviteOwnerId && role === "worker") {
      setError("Workers must use an owner invitation link.");
      return;
    }

    const { error: upsertError } = await supabase.from("profiles").upsert({ id: user.id, full_name: fullName, phone, role });
    if (upsertError) {
      setError(upsertError.message);
      return;
    }

    if (role === "worker" && inviteOwnerId) {
      await supabase.from("worker_access").insert({ owner_id: inviteOwnerId, worker_id: user.id });
      router.push("/worker/home");
      return;
    }

    router.push(role === "owner" ? "/owner/dashboard" : "/worker/home");
  }

  return (
    <div className="mx-auto max-w-lg p-4">
      <form onSubmit={submit} className="rounded border border-border bg-white p-6">
        <h1 className="mb-4 text-xl font-bold">Complete Profile</h1>
        <div className="space-y-3">
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" required />
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" required />
          <Select value={role} onChange={(e) => setRole(e.target.value as "owner" | "worker")}>
            <option value="owner">Owner</option>
            <option value="worker">Worker (invite required)</option>
          </Select>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit">Save profile</Button>
        </div>
      </form>
    </div>
  );
}
