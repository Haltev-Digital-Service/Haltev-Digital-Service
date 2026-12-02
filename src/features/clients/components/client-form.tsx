"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Field } from "@/components/shared/field";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TIMEZONE_LABELS, TIMEZONES } from "@/lib/constants";
import { createClientAction, updateClientAction } from "../actions";
import { clientSchema, type ClientInput } from "../schemas";

export function ClientForm({ clientId, initial }: { clientId?: string; initial?: ClientInput }) {
  const { register, handleSubmit, formState: { errors } } = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: initial ?? { name: "", contactName: "", contactEmail: "", contactPhone: "", timezone: "Asia/Jakarta" },
  });
  const { run, pending } = useAction();
  const router = useRouter();

  const submit = handleSubmit((values) => {
    if (clientId) {
      run(() => updateClientAction({ clientId, values }), { success: "Profil disimpan" });
    } else {
      run(() => createClientAction(values), {
        success: "Client dibuat",
        onSuccess: ({ id }) => router.push(`/admin/clients/${id}/settings`),
      });
    }
  });

  return (
    <form onSubmit={submit} className="card grid max-w-2xl gap-3 sm:grid-cols-2">
      <Field label="Nama brand" htmlFor="name" error={errors.name?.message} className="sm:col-span-2">
        <Input id="name" {...register("name")} />
      </Field>
      <Field label="Nama kontak" htmlFor="contactName">
        <Input id="contactName" {...register("contactName")} />
      </Field>
      <Field label="Email kontak" htmlFor="contactEmail" error={errors.contactEmail?.message}>
        <Input id="contactEmail" type="email" {...register("contactEmail")} />
      </Field>
      <Field label="Telepon" htmlFor="contactPhone">
        <Input id="contactPhone" {...register("contactPhone")} />
      </Field>
      <Field label="Zona waktu" htmlFor="timezone">
        <select id="timezone" className="select" {...register("timezone")}>
          {TIMEZONES.map((tz) => <option key={tz} value={tz}>{TIMEZONE_LABELS[tz]}</option>)}
        </select>
      </Field>
      <Button type="submit" className="sm:col-span-2" disabled={pending}>Simpan</Button>
    </form>
  );
}
