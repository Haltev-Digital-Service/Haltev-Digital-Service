import { PageHeader } from "@/components/shared/page";
import { ClientForm } from "@/features/clients/components/client-form";
import { requireAdmin } from "@/lib/auth";

export default async function NewClientPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Tambah client" />
      <ClientForm />
    </>
  );
}
