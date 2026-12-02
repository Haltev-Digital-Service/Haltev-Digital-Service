"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/shared/field";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  FORMAT_LABELS, FORMATS, ITEM_KINDS, KIND_LABELS, PLATFORM_LABELS, PLATFORMS, PRODUCTION_LABELS, PRODUCTION_STATUSES,
} from "@/lib/constants";
import { utcToZonedParts } from "@/lib/dates";
import { createItemAction, updateItemAction } from "../actions";
import { itemSchema, type ItemInput } from "../schemas";
import type { ItemView } from "../service";

type Option = { id: string; name: string };
type Props = {
  planId: string;
  item?: ItemView;
  timezone: string;
  period: { start: string; end: string };
  pillars: Option[];
  funnelStages: Option[];
  trigger: React.ReactNode;
};

function defaults({ item, timezone, period, pillars, funnelStages }: Props): ItemInput {
  const at = item ? utcToZonedParts(new Date(item.scheduledAt), timezone) : { date: period.start, time: "19:00" };
  return {
    ...at,
    kind: item?.kind ?? "haltev",
    title: item?.title ?? "",
    format: item?.format ?? "static",
    platforms: item?.platforms ?? ["instagram"],
    pillarId: item?.pillarId ?? pillars[0]?.id ?? "",
    funnelStageId: item?.funnelStageId ?? funnelStages[0]?.id ?? "",
    productionStatus: item?.productionStatus ?? "belum_dibuat",
    visualDescription: item?.visualDescription ?? "",
    caption: item?.caption ?? "",
    clientNote: item?.clientNote ?? "",
    series: item?.series ?? "",
    companionContent: item?.companionContent ?? "",
    neededAssets: item?.neededAssets ?? "",
    assetProvider: item?.assetProvider ?? null,
    moveReason: "",
  };
}

export function ItemFormSheet(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{props.trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{props.item ? "Ubah konten" : "Tambah konten"}</SheetTitle>
        </SheetHeader>
        {open && <ItemForm {...props} onDone={() => setOpen(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function ItemForm(props: Props & { onDone: () => void }) {
  const { item, planId, pillars, funnelStages, period, timezone, onDone } = props;
  const initial = defaults(props);
  const form = useForm<ItemInput>({ resolver: zodResolver(itemSchema), defaultValues: initial });
  const { register, handleSubmit, watch, formState: { errors } } = form;
  const { run, pending } = useAction();
  // Pemindahan tanggal pada konten yang sudah pernah dikirim wajib beralasan.
  // eslint-disable-next-line react-hooks/incompatible-library
  const dateMoved = Boolean(item?.firstSentAt) && watch("date") !== utcToZonedParts(new Date(item!.scheduledAt), timezone).date;
  const approved = item && ["brief_disetujui", "produksi"].includes(item.status);

  const submit = handleSubmit((values) =>
    run<unknown>(() => (item ? updateItemAction({ itemId: item.id, values }) : createItemAction({ planId, values })), {
      success: "Konten disimpan",
      onSuccess: onDone,
    }),
  );

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3 px-4 pb-6">
      {approved && (
        <p className="col-span-2 rounded-md bg-warning-tint p-3 text-sm text-warning-text">
          Brief ini sudah disetujui. Mengubah isi atau jadwal akan mengembalikannya ke review.
        </p>
      )}
      <Field label="Judul" htmlFor="title" className="col-span-2" error={errors.title?.message}>
        <Input id="title" {...register("title")} />
      </Field>
      <Field label="Tanggal tayang" htmlFor="date" error={errors.date?.message}>
        <Input id="date" type="date" min={period.start} max={period.end} {...register("date")} />
      </Field>
      <Field label="Jam tayang" htmlFor="time" error={errors.time?.message}>
        <Input id="time" type="time" {...register("time")} />
      </Field>
      {dateMoved && (
        <Field label="Alasan pindah tanggal" htmlFor="moveReason" className="col-span-2" error={errors.moveReason?.message}>
          <Input id="moveReason" {...register("moveReason")} />
        </Field>
      )}
      <Field label="Jenis item" htmlFor="kind">
        <select id="kind" className="select" {...register("kind")}>
          {ITEM_KINDS.map((v) => <option key={v} value={v}>{KIND_LABELS[v]}</option>)}
        </select>
      </Field>
      <Field label="Format" htmlFor="format">
        <select id="format" className="select" {...register("format")}>
          {FORMATS.map((v) => <option key={v} value={v}>{FORMAT_LABELS[v]}</option>)}
        </select>
      </Field>
      <fieldset className="col-span-2 space-y-1.5">
        <legend className="text-sm font-medium">Platform tujuan</legend>
        <div className="flex flex-wrap gap-4">
          {PLATFORMS.map((v) => (
            <label key={v} className="flex min-h-8 items-center gap-2 text-sm">
              <input type="checkbox" value={v} className="size-4 accent-primary" {...register("platforms")} />
              {PLATFORM_LABELS[v]}
            </label>
          ))}
        </div>
        {errors.platforms && <p className="text-xs text-danger-text">{errors.platforms.message}</p>}
      </fieldset>
      <Field label="Pilar konten" htmlFor="pillarId" error={errors.pillarId?.message}>
        <select id="pillarId" className="select" {...register("pillarId")}>
          {pillars.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </Field>
      <Field label="Tahap funnel" htmlFor="funnelStageId" error={errors.funnelStageId?.message}>
        <select id="funnelStageId" className="select" {...register("funnelStageId")}>
          {funnelStages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </Field>
      <Field label="Status produksi" htmlFor="productionStatus" className="col-span-2">
        <select id="productionStatus" className="select" {...register("productionStatus")}>
          {PRODUCTION_STATUSES.map((v) => <option key={v} value={v}>{PRODUCTION_LABELS[v]}</option>)}
        </select>
      </Field>
      <Field label="Deskripsi visual" htmlFor="visualDescription" className="col-span-2" error={errors.visualDescription?.message}>
        <Textarea id="visualDescription" rows={4} {...register("visualDescription")} />
      </Field>
      <Field label="Caption & CTA" htmlFor="caption" className="col-span-2">
        <Textarea id="caption" rows={3} {...register("caption")} />
      </Field>
      <Field label="Catatan untuk client" htmlFor="clientNote" className="col-span-2">
        <Textarea id="clientNote" rows={2} {...register("clientNote")} />
      </Field>
      <Field label="Seri/kampanye" htmlFor="series">
        <Input id="series" {...register("series")} />
      </Field>
      <Field label="Konten pendamping" htmlFor="companionContent">
        <Input id="companionContent" {...register("companionContent")} />
      </Field>
      <Field label="Aset yang dibutuhkan" htmlFor="neededAssets" hint="Satu aset per baris" className="col-span-2">
        <Textarea id="neededAssets" rows={2} {...register("neededAssets")} />
      </Field>
      <Field label="Penanggung jawab aset" htmlFor="assetProvider" className="col-span-2">
        <select id="assetProvider" className="select" {...register("assetProvider", { setValueAs: (v) => v || null })}>
          <option value="">—</option>
          <option value="haltev">Haltev</option>
          <option value="client">Client</option>
        </select>
      </Field>
      {(!pillars.length || !funnelStages.length) && (
        <p className="col-span-2 text-sm text-danger-text">Isi dulu Pilar dan Tahap Funnel di menu Pengaturan.</p>
      )}
      <Button type="submit" size="lg" className="col-span-2" disabled={pending}>Simpan</Button>
    </form>
  );
}
