"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function GuestVerifyPage() {
  const [checkInCode, setCheckInCode] = useState("");
  const [tenantPhone, setTenantPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/guest/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkInCode, tenantPhone })
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error);
      return;
    }
    router.push(`/guest/chat/${json.leaseId}`);
  }

  return (
    <div className="mx-auto max-w-md p-4">
      <form onSubmit={submit} className="rounded border border-border bg-white p-4">
        <h1 className="mb-3 text-lg font-bold">Guest Verification</h1>
        <div className="space-y-3">
          <Input value={checkInCode} onChange={(e) => setCheckInCode(e.target.value)} placeholder="Check-in code" required />
          <Input value={tenantPhone} onChange={(e) => setTenantPhone(e.target.value)} placeholder="Tenant phone" required />
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit">Verify</Button>
        </div>
      </form>
    </div>
  );
}
