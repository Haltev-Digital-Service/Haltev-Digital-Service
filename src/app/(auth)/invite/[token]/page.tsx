import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { NoAccess } from "@/components/shared/no-access";
import { AcceptInviteForm } from "@/features/clients/components/accept-invite-form";
import { getInvitation } from "@/features/clients/service";
import { requireSession } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const session = await requireSession();
  const invitation = await getInvitation(session, token);
  if (!invitation) {
    return (
      <NoAccess email={session.email} title="Undangan tidak berlaku">
        Undangan sudah dipakai, kedaluwarsa, atau ditujukan untuk email lain.{" "}
        <Link href="/" className="text-primary underline">Ke beranda</Link>
      </NoAccess>
    );
  }
  return (
    <main className="grid min-h-svh place-items-center p-4">
      <div className="card w-full max-w-sm space-y-4 !p-6">
        <Logo />
        <h1 className="text-2xl font-semibold">Bergabung dengan {invitation.client_name}</h1>
        <p className="text-sm text-muted-foreground">
          {invitation.email} · sebagai {ROLE_LABELS[invitation.role]}
        </p>
        <AcceptInviteForm token={token} defaultName={session.fullName === session.email ? "" : session.fullName} />
      </div>
    </main>
  );
}
