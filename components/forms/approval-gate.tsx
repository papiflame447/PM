"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ApprovalGate({ leaseId, hasVideo }: { leaseId: string; hasVideo: boolean }) {
  const [viewed, setViewed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function approve(status: "active" | "rejected") {
    const res = await fetch(`/api/owner/leases/${leaseId}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, viewed })
    });
    const json = await res.json();
    setMessage(json.error ?? "Saved");
  }

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={viewed} onChange={(e) => setViewed(e.target.checked)} /> I viewed the check-in video
      </label>
      <div className="flex gap-2">
        <Button disabled={!hasVideo || !viewed} onClick={() => approve("active")}>Approve</Button>
        <Button variant="danger" onClick={() => approve("rejected")}>Reject</Button>
      </div>
      {message ? <p className="text-sm">{message}</p> : null}
    </div>
  );
}
