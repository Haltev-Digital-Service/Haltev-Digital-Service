import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";

export function NoAccess({ email, title = "Belum punya akses", children }: {
  email: string; title?: string; children?: React.ReactNode;
}) {
  return (
    <main className="grid min-h-svh place-items-center p-4">
      <div className="card max-w-md space-y-3 text-center">
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">
          {children ?? "Akun ini belum terhubung ke client mana pun. Minta undangan dari Haltev."}
        </p>
        <p className="text-xs text-muted-foreground">Masuk sebagai {email}</p>
        <form action={signOutAction}>
          <Button variant="outline" type="submit">Keluar</Button>
        </form>
      </div>
    </main>
  );
}
