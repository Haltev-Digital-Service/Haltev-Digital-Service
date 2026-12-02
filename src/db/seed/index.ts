import { createClient } from "@supabase/supabase-js";
import { seedDemo } from "./demo";

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} belum diisi di .env.local`);
  return value;
};

async function main() {
  const password = required("SEED_PASSWORD");
  if (password.length < 8) throw new Error("SEED_PASSWORD minimal 8 karakter");
  const auth = createClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.admin;

  const { data, error } = await auth.listUsers({ perPage: 1000 });
  if (error) throw error;
  const ensureUser = async (email: string) => {
    const found = data.users.find((u) => u.email === email);
    if (found) return found.id;
    const created = await auth.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    return created.data.user.id;
  };

  const { skipped } = await seedDemo({
    adminId: await ensureUser("admin@haltev.test"),
    ownerId: await ensureUser("owner@bestkids.test"),
    staffId: await ensureUser("staff@bestkids.test"),
  });
  console.log(skipped ? "Client Bestkids sudah ada, data contoh tidak diulang." : "Seed selesai.");
  console.log("Akun: admin@haltev.test, owner@bestkids.test, staff@bestkids.test (password = SEED_PASSWORD)");
}

main().then(() => process.exit(0), (error) => {
  console.error(error);
  process.exit(1);
});
