"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addMasterAction, deleteMasterAction } from "../actions";

export function MasterPanel({ type, title, entries }: {
  type: "pillar" | "funnel"; title: string; entries: { id: string; name: string }[];
}) {
  const [name, setName] = useState("");
  const { run, pending } = useAction();
  return (
    <section className="card space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="divide-y">
        {entries.map((e) => (
          <li key={e.id} className="flex items-center justify-between py-1.5 text-sm">
            {e.name}
            <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${e.name}`} disabled={pending} onClick={() => run(() => deleteMasterAction({ type, id: e.id }))}>
              <X />
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => addMasterAction({ type, name }), { onSuccess: () => setName("") });
        }}
      >
        <Input aria-label={`${title} baru`} placeholder="Nama baru" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" variant="secondary" disabled={pending || !name.trim()}>Tambah</Button>
      </form>
    </section>
  );
}
