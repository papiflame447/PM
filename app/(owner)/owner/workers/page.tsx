"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/browser";

type WorkerSlot = { id: string; worker_id: string; profiles: { full_name: string; phone: string } | null };

export default function OwnerWorkersPage() {
  const supabase = useMemo(() => createClient(), []);
  const [workers, setWorkers] = useState<WorkerSlot[]>([]);
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [ownerId, setOwnerId] = useState("");
  const [origin, setOrigin] = useState("");

  async function load() {
    const { data: userData } = await supabase.auth.getUser();
    const owner = userData.user;
    if (!owner) return;
    setOwnerId(owner.id);
    const { data } = await supabase.from("worker_access").select("id,worker_id,profiles!worker_access_worker_id_fkey(full_name,phone)").eq("owner_id", owner.id);
    const rows = (data as WorkerSlot[] | null) ?? [];
    setWorkers(rows);
    setFull(rows.length >= 2);
  }

  useEffect(() => {
    setOrigin(window.location.origin);
    void load();
  }, []);

  async function revoke(id: string) {
    await supabase.from("worker_access").delete().eq("id", id);
    await load();
  }

  const inviteUrl = origin && ownerId ? `${origin}/profile-setup?ownerId=${ownerId}` : "Loading...";

  return (
    <AppShell title="Worker Seats" nav={[{ href: "/owner/dashboard", label: "Dashboard" }, { href: "/owner/properties", label: "Properties" }, { href: "/owner/workers", label: "Workers" }]}>
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        {[0, 1].map((idx) => {
          const worker = workers[idx];
          return (
            <Card key={idx}>
              <p className="mb-1 font-semibold">Worker {idx + 1}</p>
              {worker ? (
                <>
                  <p className="text-sm">{worker.profiles?.full_name}</p>
                  <p className="text-sm text-slate-600">{worker.profiles?.phone}</p>
                  <Button variant="danger" className="mt-2" onClick={() => revoke(worker.id)}>Revoke</Button>
                </>
              ) : (
                <p className="text-sm text-slate-500">Empty slot</p>
              )}
            </Card>
          );
        })}
      </div>
      <Button onClick={() => setOpen(true)}>Add Worker</Button>
      <Modal open={open} title="Add Worker" onClose={() => setOpen(false)}>
        {full ? (
          <p className="text-sm">Delete a worker to add another. Worker seat limit reached.</p>
        ) : (
          <div className="space-y-2 text-sm">
            <p>Share this invite URL with worker to complete signup and auto-link:</p>
            <code className="block break-all rounded bg-slate-100 p-2">{inviteUrl}</code>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
