"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Sparkles } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { ADMIN_ACCOUNT, ADMIN_SESSION_KEY, CLIENT_ACCOUNT, CLIENT_EMAIL_KEY } from "@/demo/session";
import { readAccounts } from "@/demo/store";

export function DemoLogin() {
  const router = useRouter();
  const [email, setEmail] = useState<string>(ADMIN_ACCOUNT.email);
  const [password, setPassword] = useState<string>(ADMIN_ACCOUNT.password);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (localStorage.getItem(ADMIN_SESSION_KEY)) router.replace("/");
  }, [router]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = email.trim().toLowerCase();
    const isAdmin = typed === ADMIN_ACCOUNT.email && password === ADMIN_ACCOUNT.password;
    const client = readAccounts().find((account) => account.email.toLowerCase() === typed && account.password === password);
    const role = isAdmin ? "admin" : client ? "client" : null;
    if (!role) {
      setError("Email atau password tidak sesuai.");
      return;
    }
    localStorage.setItem(ADMIN_SESSION_KEY, role);
    if (client && !isAdmin) localStorage.setItem(CLIENT_EMAIL_KEY, client.email);
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#f5f7fb] p-4">
      <div className="pointer-events-none absolute -left-32 -top-36 size-[420px] rounded-full bg-blue-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 size-[440px] rounded-full bg-cyan-100/70 blur-3xl" />
      <div className="relative grid w-full max-w-[940px] overflow-hidden rounded-[28px] border bg-card shadow-overlay md:grid-cols-[1fr_1fr]">
        <section className="hidden flex-col justify-between bg-[#102b56] p-10 text-white md:flex">
          <div><div className="inline-flex rounded-xl bg-white p-2"><Logo /></div><p className="label-mono mt-16 text-blue-200">HALTEV DIGITAL SERVICE</p><h1 className="mt-4 max-w-sm text-4xl font-semibold leading-tight tracking-tight">Semua ide konten, satu ruang kerja.</h1><p className="mt-4 max-w-sm text-sm leading-6 text-blue-100/80">Rencanakan konten, kolaborasi dengan client, dan pantau progres dalam satu dashboard.</p></div>
          <div className="flex items-center gap-3 text-sm text-blue-100"><span className="grid size-9 place-items-center rounded-full bg-white/10"><Sparkles size={16}/></span>Workspace Haltev Studio</div>
        </section>
        <section className="p-6 sm:p-10 md:p-12">
          <div className="mb-10 md:hidden"><Logo /></div>
          <div className="mb-8 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"><Sparkles size={13}/> MASUK</div>
          <h2 className="text-2xl font-semibold tracking-tight">Selamat datang kembali</h2>
          <p className="mt-2 text-sm text-muted-foreground">Masuk sebagai admin atau client.</p>
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block space-y-2"><span className="text-sm font-medium">Email</span><input autoComplete="username" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/20" /></label>
            <label className="block space-y-2"><span className="text-sm font-medium">Password</span><span className="relative block"><input autoComplete="current-password" type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 w-full rounded-lg border bg-card px-3 pr-11 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/20"/><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
            {error && <p role="alert" className="rounded-lg bg-danger-tint px-3 py-2 text-sm text-danger-text">{error}</p>}
            <button type="submit" className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition hover:bg-primary-hover">Masuk <ArrowRight size={16}/></button>
          </form>
          <div className="mt-6 grid gap-2">
            {[
              { label: "Akun admin", account: ADMIN_ACCOUNT },
              { label: "Akun client", account: CLIENT_ACCOUNT },
            ].map(({ label, account }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  setError("");
                }}
                className="rounded-xl border border-dashed bg-surface-2 p-3 text-left hover:border-primary"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
                <span className="mt-1 block text-sm font-medium">{account.email}</span>
                <span className="block text-xs text-muted-foreground">Password: {account.password}</span>
              </button>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-muted-foreground">Akun hanya tersimpan di browser ini.</p>
        </section>
      </div>
    </main>
  );
}
