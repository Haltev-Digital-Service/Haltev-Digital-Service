"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { Field } from "@/components/shared/field";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fmtDay } from "@/lib/format";
import { deleteShootDayAction, saveShootDayAction } from "../actions";

type ShootDay = {
  id: string;
  date: string;
  title: string;
  notes: string;
  checklist: { label: string; done: boolean }[];
  itemIds: string[];
};
type Item = { id: string; title: string };

function ShootDayDialog({ planId, day, items, trigger }: { planId: string; day?: ShootDay; items: Item[]; trigger: React.ReactNode }) {
  const initial = () => ({
    date: day?.date ?? "",
    title: day?.title ?? "",
    notes: day?.notes ?? "",
    checklist: day?.checklist.map((c) => c.label).join("\n") ?? "",
    itemIds: day?.itemIds ?? [],
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initial);
  const { run, pending } = useAction();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const checklist = form.checklist
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((label) => ({ label, done: day?.checklist.find((c) => c.label === label)?.done ?? false }));
    run(() => saveShootDayAction({ ...form, checklist, planId, shootDayId: day?.id }), {
      success: "Jadwal syuting disimpan",
      onSuccess: () => setOpen(false),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setForm(initial());
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader><DialogTitle>{day ? "Ubah hari syuting" : "Tambah hari syuting"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <Field label="Tanggal" htmlFor="shootDate">
            <Input id="shootDate" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="Judul sesi" htmlFor="shootTitle">
            <Input id="shootTitle" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Catatan" htmlFor="shootNotes">
            <Textarea id="shootNotes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <Field label="Checklist persiapan" htmlFor="shootChecklist" hint="Satu item per baris">
            <Textarea id="shootChecklist" value={form.checklist} onChange={(e) => setForm({ ...form, checklist: e.target.value })} />
          </Field>
          <fieldset className="space-y-1">
            <legend className="text-sm font-medium">Konten yang dihasilkan</legend>
            {items.map((item) => (
              <label key={item.id} className="flex min-h-8 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={form.itemIds.includes(item.id)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      itemIds: e.target.checked ? [...form.itemIds, item.id] : form.itemIds.filter((id) => id !== item.id),
                    })
                  }
                />
                {item.title}
              </label>
            ))}
          </fieldset>
          <Button type="submit" className="w-full" disabled={pending}>Simpan</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ShootSchedule({ planId, days, items, itemBase, canEdit }: {
  planId: string; days: ShootDay[]; items: Item[]; itemBase: string; canEdit?: boolean;
}) {
  const { run, pending } = useAction();
  const toggle = (day: ShootDay, index: number) =>
    run(() =>
      saveShootDayAction({
        ...day,
        planId,
        shootDayId: day.id,
        checklist: day.checklist.map((c, i) => (i === index ? { ...c, done: !c.done } : c)),
      }),
    );

  if (!days.length && !canEdit) return null;
  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Jadwal syuting</h2>
        {canEdit && (
          <ShootDayDialog planId={planId} items={items} trigger={<Button variant="secondary" size="sm"><Plus /> Tambah hari</Button>} />
        )}
      </div>
      {!days.length && <p className="text-sm text-muted-foreground">Belum ada jadwal syuting.</p>}
      {days.map((day) => (
        <div key={day.id} className="space-y-2 rounded-lg bg-surface-2 p-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-semibold">{fmtDay(day.date)} · {day.title}</h3>
            {canEdit && (
              <div className="flex">
                <ShootDayDialog planId={planId} day={day} items={items} trigger={<Button variant="ghost" size="icon-sm" aria-label="Ubah"><Pencil /></Button>} />
                <ConfirmButton
                  label={<><Trash2 /><span className="sr-only">Hapus</span></>}
                  title="Hapus hari syuting?"
                  description={`${day.title} akan dihapus dari plan.`}
                  disabled={pending}
                  onConfirm={() => run(() => deleteShootDayAction({ shootDayId: day.id }), { success: "Dihapus" })}
                />
              </div>
            )}
          </div>
          {day.notes && <p className="text-sm whitespace-pre-wrap">{day.notes}</p>}
          {day.itemIds.length > 0 && (
            <p className="text-sm">
              <span className="text-muted-foreground">Menghasilkan: </span>
              {items
                .filter((i) => day.itemIds.includes(i.id))
                .map((i) => <a key={i.id} href={`${itemBase}/${i.id}`} className="mr-2 text-primary">{i.title}</a>)}
            </p>
          )}
          {day.checklist.map((c, index) => (
            <label key={index} className="flex min-h-7 items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-primary" checked={c.done} disabled={!canEdit || pending} onChange={() => toggle(day, index)} />
              {c.label}
            </label>
          ))}
        </div>
      ))}
    </section>
  );
}
