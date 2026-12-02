"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { acceptInvitationAction } from "../actions";

export function AcceptInviteForm({ token, defaultName }: { token: string; defaultName: string }) {
  const [fullName, setName] = useState(defaultName);
  const [password, setPassword] = useState("");
  const { run, pending } = useAction();
  const router = useRouter();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => acceptInvitationAction({ token, fullName, password }), { onSuccess: () => router.replace("/portal") });
      }}
    >
      <Field label="Nama lengkap" htmlFor="name">
        <Input id="name" required value={fullName} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Password" htmlFor="password" hint="Minimal 8 karakter">
        <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>Terima undangan</Button>
    </form>
  );
}
