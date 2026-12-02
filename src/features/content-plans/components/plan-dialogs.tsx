"use client";

import { Copy, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createPlanAction, duplicatePlanAction, sendPlanAction, updatePlanAction } from "../actions";
import type { PlanInput } from "../schemas";

export function PlanFormDialog({ clientId, plan, trigger }: {
  clientId: string;
  plan?: PlanInput & { id: string };
  trigger: React.ReactNode;
}) {
  const empty: PlanInput = { title: "", periodStart: "", periodEnd: "", summaryNotes: "" };
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<PlanInput>(plan ?? empty);
  const { run, pending } = useAction();
  const router = useRouter();
  const set = (key: keyof PlanInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const { title, periodStart, periodEnd, summaryNotes } = values;
    const payload = { title, periodStart, periodEnd, summaryNotes };
    if (plan) {
      run(() => updatePlanAction({ planId: plan.id, values: payload }), { success: "Plan disimpan", onSuccess: () => setOpen(false) });
    } else {
      run(() => createPlanAction({ clientId, values: payload }), {
        success: "Plan dibuat",
        onSuccess: ({ id }) => router.push(`/admin/clients/${clientId}/plans/${id}`),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{plan ? "Ubah plan" : "Buat content plan"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-2 gap-3">
          <Field label="Nama plan" htmlFor="title" className="col-span-2">
            <Input id="title" required value={values.title} onChange={set("title")} />
          </Field>
          <Field label="Mulai" htmlFor="start">
            <Input id="start" type="date" required value={values.periodStart} onChange={set("periodStart")} />
          </Field>
          <Field label="Selesai" htmlFor="end">
            <Input id="end" type="date" required min={values.periodStart} value={values.periodEnd} onChange={set("periodEnd")} />
          </Field>
          <Field label="Catatan/aturan plan" htmlFor="notes" className="col-span-2">
            <Textarea id="notes" rows={5} value={values.summaryNotes} onChange={set("summaryNotes")} />
          </Field>
          <Button type="submit" className="col-span-2" disabled={pending}>Simpan</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DuplicatePlanDialog({ clientId, planId, title }: { clientId: string; planId: string; title: string }) {
  const [name, setName] = useState(`${title} (salinan)`);
  const [periodStart, setStart] = useState("");
  const { run, pending } = useAction();
  const router = useRouter();
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="ghost"><Copy /> Duplikasi</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Duplikasi plan</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => duplicatePlanAction({ planId, title: name, periodStart }), {
              success: "Plan diduplikasi",
              onSuccess: ({ id }) => router.push(`/admin/clients/${clientId}/plans/${id}`),
            });
          }}
        >
          <Field label="Nama plan baru" htmlFor="dupName">
            <Input id="dupName" required value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Mulai periode baru" htmlFor="dupStart" hint="Tanggal konten digeser dengan selisih yang sama.">
            <Input id="dupStart" type="date" required value={periodStart} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" disabled={pending}>Duplikasi</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SendPlanButton({ planId, drafts }: { planId: string; drafts: number }) {
  const { run, pending } = useAction();
  return (
    <Button
      disabled={pending || drafts === 0}
      onClick={() => run(() => sendPlanAction({ planId }), { success: "Plan terkirim ke client" })}
    >
      <Send /> Kirim plan{drafts > 0 ? ` (${drafts} draft)` : ""}
    </Button>
  );
}
