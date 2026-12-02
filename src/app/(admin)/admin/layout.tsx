import { AppShell } from "@/components/layout/app-shell";
import { ClientSwitcher } from "@/components/layout/client-switcher";
import { loadByStatus, TaskPanel } from "@/components/layout/task-panel";
import { listClientsOverview } from "@/features/clients/service";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_TIMEZONE } from "@/lib/dates";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const [clients, revisions] = await Promise.all([listClientsOverview(session), loadByStatus(session, "revisi_brief")]);
  const timezone = (clientId: string) => clients.find((c) => c.id === clientId)?.timezone ?? DEFAULT_TIMEZONE;
  return (
    <AppShell
      area="admin"
      session={session}
      switcher={<ClientSwitcher clients={clients.map((c) => ({ id: c.id, name: c.name, waiting: c.waitingReview }))} />}
      panel={
        <TaskPanel
          title="Revisi diminta"
          empty="Tidak ada revisi yang menunggu."
          items={revisions}
          timezone={timezone}
          href={(i) => `/admin/clients/${i.clientId}/content/${i.id}`}
        />
      }
    >
      {children}
    </AppShell>
  );
}
