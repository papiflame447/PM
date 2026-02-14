"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function NewLeaseForm({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const [tenantName, setTenantName] = useState("");
  const [tenantPhone, setTenantPhone] = useState("");
  const [leaseType, setLeaseType] = useState("short");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [idCard, setIdCard] = useState<File | null>(null);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  async function startRecording() {
    setError(null);
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (event) => chunks.push(event.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      setVideoBlob(blob);
      stream.getTracks().forEach((t) => t.stop());
    };
    recorder.start();
    mediaRecorder.current = recorder;
    setRecording(true);
    setSeconds(0);
    timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
  }

  function stopRecording() {
    if (seconds < 25) {
      setError("Check-in video must be at least 25 seconds.");
      return;
    }
    mediaRecorder.current?.stop();
    if (timerRef.current) window.clearInterval(timerRef.current);
    setRecording(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!idCard || !videoBlob || seconds < 25) {
      setError("ID card and 25s+ check-in video are required.");
      return;
    }
    const formData = new FormData();
    formData.append("propertyId", propertyId);
    formData.append("tenantName", tenantName);
    formData.append("tenantPhone", tenantPhone);
    formData.append("leaseType", leaseType);
    formData.append("startDate", startDate);
    formData.append("endDate", endDate);
    formData.append("idCard", idCard);
    formData.append("video", new File([videoBlob], "checkin.webm", { type: "video/webm" }));
    formData.append("duration", String(seconds));

    const res = await fetch("/api/worker/leases", { method: "POST", body: formData });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to submit lease.");
      return;
    }
    router.push(`/worker/leases/${json.leaseId}`);
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded border border-border bg-white p-4">
      <Input placeholder="Tenant full name" value={tenantName} onChange={(e) => setTenantName(e.target.value)} required />
      <Input placeholder="Tenant phone" value={tenantPhone} onChange={(e) => setTenantPhone(e.target.value)} required />
      <Select value={leaseType} onChange={(e) => setLeaseType(e.target.value)}><option value="short">Short</option><option value="long">Long</option></Select>
      <div className="grid gap-2 md:grid-cols-2">
        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
      </div>
      <Input type="file" accept="image/*" capture="environment" onChange={(e) => setIdCard(e.target.files?.[0] ?? null)} required />
      <div className="rounded border border-border p-3">
        <p className="mb-2 text-sm">Record check-in video (min 25s): {seconds}s</p>
        {!recording ? <Button type="button" onClick={startRecording}>Start recording</Button> : <Button type="button" onClick={stopRecording} disabled={seconds < 25}>Stop ({seconds < 25 ? `wait ${25 - seconds}s` : "ready"})</Button>}
      </div>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <Button type="submit">Submit Lease Intake</Button>
    </form>
  );
}
