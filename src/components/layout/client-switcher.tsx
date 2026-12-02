"use client";

import { useParams, useRouter } from "next/navigation";

export function ClientSwitcher({ clients }: { clients: { id: string; name: string; waiting: number }[] }) {
  const router = useRouter();
  const { clientId } = useParams<{ clientId?: string }>();
  return (
    <select
      aria-label="Pilih client"
      className="select"
      value={clientId ?? ""}
      onChange={(e) => router.push(e.target.value ? `/admin/clients/${e.target.value}` : "/admin")}
    >
      <option value="">Semua client</option>
      {clients.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}{c.waiting ? ` (${c.waiting} menunggu)` : ""}
        </option>
      ))}
    </select>
  );
}
