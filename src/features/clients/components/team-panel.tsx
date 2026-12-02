"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { Field } from "@/components/shared/field";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLE_LABELS, type MemberRole, type Role } from "@/lib/constants";
import { inviteMemberAction, removeMemberAction, revokeInvitationAction } from "../actions";

type Props = {
  clientId: string;
  role: Role;
  members: { id: string; role: MemberRole; name: string; email: string }[];
  pending: { id: string; email: string; role: MemberRole }[];
};

export function TeamPanel({ clientId, role, members, pending: invites }: Props) {
  const [email, setEmail] = useState("");
  const [inviteRole, setRole] = useState<MemberRole>(role === "admin" ? "owner" : "staff");
  const [link, setLink] = useState("");
  const { run, pending } = useAction();
  const canInvite = role === "admin" || role === "owner";
  const canManage = (memberRole: MemberRole) => role === "admin" || (role === "owner" && memberRole === "staff");

  return (
    <section className="card max-w-2xl space-y-4">
      <h2 className="text-lg font-semibold">Anggota</h2>
      <ul className="divide-y">
        {members.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-2 py-2">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{m.name || m.email}</span>
              <span className="block truncate text-[13px] text-muted-foreground">{m.email} · {ROLE_LABELS[m.role]}</span>
            </span>
            {canManage(m.role) && (
              <ConfirmButton
                label={<><Trash2 /><span className="sr-only">Hapus</span></>}
                title="Hapus anggota?"
                description={`${m.email} tidak bisa lagi mengakses data client ini.`}
                disabled={pending}
                onConfirm={() => run(() => removeMemberAction({ memberId: m.id }), { success: "Anggota dihapus" })}
              />
            )}
          </li>
        ))}
        {invites.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-2 py-2">
            <span className="text-[13px] text-muted-foreground">{i.email} · {ROLE_LABELS[i.role]} · menunggu diterima</span>
            {canManage(i.role) && (
              <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => revokeInvitationAction({ invitationId: i.id }))}>
                Batalkan
              </Button>
            )}
          </li>
        ))}
        {!members.length && !invites.length && <li className="py-2 text-sm text-muted-foreground">Belum ada anggota.</li>}
      </ul>

      {canInvite && (
        <form
          className="flex flex-wrap items-end gap-2 border-t pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => inviteMemberAction({ clientId, email, role: inviteRole }), {
              onSuccess: (data) => {
                setEmail("");
                setLink(data.link);
                if (data.emailSent) toast.success("Undangan terkirim lewat email");
                else toast.warning("Email gagal dikirim. Bagikan tautan di bawah.");
              },
            });
          }}
        >
          <Field label="Undang lewat email" htmlFor="inviteEmail" className="min-w-52 flex-1">
            <Input id="inviteEmail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {role === "admin" && (
            <select aria-label="Peran" className="select !w-auto" value={inviteRole} onChange={(e) => setRole(e.target.value as MemberRole)}>
              <option value="owner">Owner</option>
              <option value="staff">Staf</option>
            </select>
          )}
          <Button type="submit" disabled={pending}>Undang</Button>
        </form>
      )}
      {link && (
        <p className="rounded-md bg-surface-2 p-3 text-xs break-all">
          Tautan undangan (berlaku 7 hari, hanya untuk email yang diundang): <span className="font-mono">{link}</span>
        </p>
      )}
    </section>
  );
}
