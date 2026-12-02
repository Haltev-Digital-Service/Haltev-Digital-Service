import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page";
import { ClientForm } from "@/features/clients/components/client-form";
import { TeamPanel } from "@/features/clients/components/team-panel";
import { getClient, listTeam } from "@/features/clients/service";
import { assertUuid, requireAdmin } from "@/lib/auth";
import { TIMEZONES } from "@/lib/constants";

export default async function ClientSettings({ params }: { params: Promise<{ clientId: string }> }) {
  const clientId = assertUuid((await params).clientId);
  const session = await requireAdmin();
  const client = await getClient(session, clientId);
  if (!client) notFound();
  const team = await listTeam(session, clientId);
  return (
    <>
      <PageHeader title={`Profil & tim · ${client.name}`} />
      <ClientForm
        key={clientId}
        clientId={clientId}
        initial={{
          name: client.name,
          contactName: client.contactName ?? "",
          contactEmail: client.contactEmail ?? "",
          contactPhone: client.contactPhone ?? "",
          timezone: TIMEZONES.find((t) => t === client.timezone) ?? "Asia/Jakarta",
        }}
      />
      <TeamPanel clientId={clientId} role="admin" members={team.members} pending={team.pending} />
    </>
  );
}
