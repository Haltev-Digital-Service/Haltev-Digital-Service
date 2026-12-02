import { AppShell } from "@/components/layout/app-shell";
import { loadByStatus, TaskPanel } from "@/components/layout/task-panel";
import { requireMember } from "@/lib/auth";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await requireMember();
  const waiting = await loadByStatus(session, "menunggu_review_brief");
  return (
    <AppShell
      area="portal"
      session={session}
      reviewCount={waiting.length}
      panel={
        <TaskPanel
          title={session.membership.role === "owner" ? "Menunggu persetujuanmu" : "Menunggu persetujuan"}
          empty="Semua brief sudah ditinjau."
          items={waiting}
          timezone={() => session.membership.timezone}
          href={(i) => `/portal/content/${i.id}`}
        />
      }
    >
      {children}
    </AppShell>
  );
}
