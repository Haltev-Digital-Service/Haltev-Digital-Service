"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { magicLinkAction, signInAction } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    start(async () => {
      const result = await signInAction({ email, password, next });
      if (result && !result.ok) setError(result.error.message);
    });
  };

  const magic = () =>
    start(async () => {
      const result = await magicLinkAction({ email, next });
      if (!result.ok) return setError(result.error.message);
      setError("");
      toast.success("Jika email terdaftar, tautan masuk sudah dikirim.");
    });

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Email" htmlFor="email">
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>Masuk</Button>
      <Button type="button" variant="ghost" className="w-full" disabled={pending || !email} onClick={magic}>
        Kirim tautan masuk ke email
      </Button>
    </form>
  );
}
