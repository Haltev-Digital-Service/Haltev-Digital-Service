-- Profil otomatis untuk setiap user Auth.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
--> statement-breakpoint
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
--> statement-breakpoint

-- Pembatasan kolom: user tidak boleh menaikkan dirinya menjadi admin.
revoke update on public.profiles from authenticated, anon;
--> statement-breakpoint
grant update (full_name, avatar_url) on public.profiles to authenticated;
--> statement-breakpoint
revoke update on public.notifications from authenticated, anon;
--> statement-breakpoint
grant update (read_at) on public.notifications to authenticated;
--> statement-breakpoint

-- ---------- Keputusan review ----------
-- Validasi sebelum insert: status dan versi harus masih yang dilihat Owner.
create or replace function public.check_review_decision() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_item public.content_items%rowtype;
begin
  select * into v_item from public.content_items where id = new.item_id for update;
  if not found or v_item.client_id <> new.client_id then
    raise exception 'ITEM_TIDAK_DITEMUKAN';
  end if;
  -- Review preview baru dibuka pada Tahap 2.
  if new.stage <> 'brief' then
    raise exception 'TAHAP_BELUM_DIDUKUNG';
  end if;
  if v_item.status <> 'menunggu_review_brief' then
    raise exception 'STATUS_BERUBAH';
  end if;
  if not exists (
    select 1 from public.content_item_versions v
    where v.id = new.version_id and v.item_id = new.item_id and v.stage = new.stage
      and v.version = v_item.current_brief_version
  ) then
    raise exception 'VERSI_USANG';
  end if;
  new.previous_changed_flag := v_item.changed_since_review;
  new.created_at := now();
  new.undone_at := null;
  return new;
end $$;
--> statement-breakpoint
create trigger review_decisions_check before insert on public.review_decisions
for each row execute function public.check_review_decision();
--> statement-breakpoint

-- Terapkan keputusan: status, komentar revisi, aktivitas, notifikasi (satu transaksi).
create or replace function public.apply_review_decision() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_title text;
begin
  update public.content_items
  set status = case when new.decision = 'approve' then 'brief_disetujui'::public.item_status
                    else 'revisi_brief'::public.item_status end,
      changed_since_review = false,
      updated_at = now()
  where id = new.item_id
  returning title into v_title;

  if new.decision = 'revise' then
    insert into public.comments (client_id, item_id, version_id, author_id, body, kind)
    values (new.client_id, new.item_id, new.version_id, new.decided_by, trim(new.comment), 'revision');
  end if;

  insert into public.activity_logs (client_id, actor_id, entity_type, entity_id, action)
  values (new.client_id, new.decided_by, 'content_item', new.item_id,
          case when new.decision = 'approve' then 'brief_approved' else 'brief_revision_requested' end);

  insert into public.notifications (user_id, client_id, type, payload)
  select p.id, new.client_id,
         case when new.decision = 'approve' then 'brief_approved' else 'brief_revision_requested' end,
         jsonb_build_object(
           'title', case when new.decision = 'approve' then 'Brief disetujui: ' else 'Revisi diminta: ' end || v_title,
           'itemId', new.item_id)
  from public.profiles p where p.is_haltev_admin;
  return new;
end $$;
--> statement-breakpoint
create trigger review_decisions_apply after insert on public.review_decisions
for each row execute function public.apply_review_decision();
--> statement-breakpoint

-- "Urungkan" setelah approve (DESIGN-SYSTEM §8.10). Keputusan tetap tercatat, ditandai undone_at.
-- Batas 30 detik memberi kelonggaran di atas toast 5 detik.
create or replace function public.undo_approval(p_decision_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_dec public.review_decisions%rowtype;
  v_title text;
begin
  select * into v_dec from public.review_decisions where id = p_decision_id for update;
  if not found or v_dec.decided_by <> auth.uid() or not public.is_client_owner(v_dec.client_id)
     or v_dec.decision <> 'approve' or v_dec.undone_at is not null
     or v_dec.created_at < now() - interval '30 seconds' then
    raise exception 'TIDAK_BISA_DIURUNGKAN';
  end if;

  update public.content_items i
  set status = 'menunggu_review_brief', changed_since_review = v_dec.previous_changed_flag, updated_at = now()
  where i.id = v_dec.item_id and i.status = 'brief_disetujui'
    and exists (select 1 from public.content_item_versions v
                where v.id = v_dec.version_id and v.version = i.current_brief_version)
  returning i.title into v_title;
  if not found then
    raise exception 'TIDAK_BISA_DIURUNGKAN';
  end if;

  update public.review_decisions set undone_at = now() where id = p_decision_id;

  insert into public.activity_logs (client_id, actor_id, entity_type, entity_id, action)
  values (v_dec.client_id, auth.uid(), 'content_item', v_dec.item_id, 'brief_approval_undone');

  insert into public.notifications (user_id, client_id, type, payload)
  select p.id, v_dec.client_id, 'brief_approval_undone',
         jsonb_build_object('title', 'Persetujuan diurungkan: ' || v_title, 'itemId', v_dec.item_id)
  from public.profiles p where p.is_haltev_admin;
end $$;
--> statement-breakpoint

-- ---------- Komentar: aktivitas + notifikasi ke pihak lain ----------
create or replace function public.after_comment_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_title text;
  v_visible boolean;
  v_from_admin boolean;
begin
  -- Komentar revisi sudah dicatat oleh apply_review_decision.
  if new.kind <> 'normal' then
    return new;
  end if;

  if new.item_id is not null then
    select title, first_sent_at is not null and status <> 'draft' into v_title, v_visible
    from public.content_items where id = new.item_id;
  else
    select title, status <> 'draft' into v_title, v_visible
    from public.content_plans where id = new.plan_id;
  end if;

  select is_haltev_admin into v_from_admin from public.profiles where id = new.author_id;

  insert into public.activity_logs (client_id, actor_id, entity_type, entity_id, action)
  values (new.client_id, new.author_id,
          case when new.item_id is not null then 'content_item' else 'content_plan' end,
          coalesce(new.item_id, new.plan_id), 'commented');

  insert into public.notifications (user_id, client_id, type, payload)
  select r.user_id, new.client_id, 'comment',
         jsonb_strip_nulls(jsonb_build_object(
           'title', 'Komentar baru: ' || v_title, 'itemId', new.item_id, 'planId', new.plan_id))
  from (
    select m.user_id from public.client_members m
    where m.client_id = new.client_id and v_visible
    union
    select p.id from public.profiles p where p.is_haltev_admin and not v_from_admin
  ) r
  where r.user_id <> new.author_id;
  return new;
end $$;
--> statement-breakpoint
create trigger comments_after_insert after insert on public.comments
for each row execute function public.after_comment_insert();
--> statement-breakpoint

-- ---------- Undangan ----------
-- Hanya mengembalikan data bila email undangan sama dengan email user yang login.
create or replace function public.get_invitation(p_token_hash text)
returns table (client_name text, email text, role public.member_role)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query
  select c.name, i.email, i.role
  from public.invitations i
  join public.clients c on c.id = i.client_id
  join auth.users u on u.id = auth.uid() and lower(u.email) = lower(i.email)
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > now();
end $$;
--> statement-breakpoint
create or replace function public.accept_invitation(p_token_hash text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitations%rowtype;
begin
  select i.* into v_inv
  from public.invitations i
  join auth.users u on u.id = auth.uid() and lower(u.email) = lower(i.email)
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > now()
  for update of i;
  if not found then
    raise exception 'UNDANGAN_TIDAK_BERLAKU';
  end if;
  if public.is_haltev_admin() or exists (select 1 from public.client_members m where m.user_id = auth.uid()) then
    raise exception 'SUDAH_TERDAFTAR';
  end if;

  insert into public.client_members (client_id, user_id, role) values (v_inv.client_id, auth.uid(), v_inv.role);
  update public.invitations set accepted_at = now() where id = v_inv.id;
  insert into public.activity_logs (client_id, actor_id, entity_type, entity_id, action)
  values (v_inv.client_id, auth.uid(), 'client', v_inv.client_id, 'member_joined');
end $$;
--> statement-breakpoint
revoke execute on function public.undo_approval(uuid) from public, anon;
--> statement-breakpoint
revoke execute on function public.get_invitation(text) from public, anon;
--> statement-breakpoint
revoke execute on function public.accept_invitation(text) from public, anon;
--> statement-breakpoint
grant execute on function public.undo_approval(uuid), public.get_invitation(text), public.accept_invitation(text) to authenticated;
--> statement-breakpoint

-- ---------- Realtime untuk lonceng notifikasi ----------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
