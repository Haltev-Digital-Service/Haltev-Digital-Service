import { PageHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";
import { TeamPanel } from "@/features/clients/components/team-panel";
import { listTeam } from "@/features/clients/service";
import { requireMember } from "@/lib/auth";

export default async function TeamPage() {
  const session = await requireMember();
  const { clientId, role, clientName } = session.membership;
  const team = await listTeam(session, clientId);
  return (
    <>
      <PageHeader title="Tim" description={clientName}>
        <form action={signOutAction} className="md:hidden">
          <Button variant="outline" type="submit">Keluar</Button>
        </form>
      </PageHeader>
      <TeamPanel clientId={clientId} role={role} members={team.members} pending={role === "owner" ? team.pending : []} />
    </>
  );
}
