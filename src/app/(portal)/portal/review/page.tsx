import { loadByStatus } from "@/components/layout/task-panel";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { ReviewList } from "@/features/reviews/components/review-list";
import { requireMember } from "@/lib/auth";

export default async function ReviewPage() {
  const session = await requireMember();
  const items = await loadByStatus(session, "menunggu_review_brief");
  const isOwner = session.membership.role === "owner";
  return (
    <>
      <PageHeader title="Perlu review" description={isOwner ? "Brief yang menunggu keputusan Anda" : "Hanya Owner yang dapat menyetujui"} />
      {items.length ? (
        <ReviewList items={items} timezone={session.membership.timezone} itemBase="/portal/content" canApprove={isOwner} />
      ) : (
        <EmptyState title="Tidak ada yang menunggu" description="Semua brief sudah ditinjau." />
      )}
    </>
  );
}
