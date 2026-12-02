-- Fungsi bantu untuk kebijakan RLS. Memakai plpgsql (late binding) karena
-- dibuat sebelum tabel; security definer agar tidak terjadi rekursi RLS.

create or replace function public.is_haltev_admin() returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_haltev_admin);
end $$;
--> statement-breakpoint
create or replace function public.is_client_member(p_client_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return exists (select 1 from public.client_members m where m.client_id = p_client_id and m.user_id = auth.uid());
end $$;
--> statement-breakpoint
create or replace function public.is_client_owner(p_client_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return exists (
    select 1 from public.client_members m
    where m.client_id = p_client_id and m.user_id = auth.uid() and m.role = 'owner'
  );
end $$;
--> statement-breakpoint
create or replace function public.can_view_plan(p_plan_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return public.is_haltev_admin() or exists (
    select 1 from public.content_plans p
    where p.id = p_plan_id and p.status <> 'draft' and public.is_client_member(p.client_id)
  );
end $$;
--> statement-breakpoint
create or replace function public.can_view_item(p_item_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return public.is_haltev_admin() or exists (
    select 1 from public.content_items i
    where i.id = p_item_id and i.first_sent_at is not null and i.status <> 'draft'
      and public.is_client_member(i.client_id)
  );
end $$;
--> statement-breakpoint
create or replace function public.comment_target_ok(p_client_id uuid, p_item_id uuid, p_plan_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_item_id is not null then
    return public.can_view_item(p_item_id)
      and exists (select 1 from public.content_items i where i.id = p_item_id and i.client_id = p_client_id);
  end if;
  return public.can_view_plan(p_plan_id)
    and exists (select 1 from public.content_plans p where p.id = p_plan_id and p.client_id = p_client_id);
end $$;
--> statement-breakpoint
-- Profil terlihat oleh: diri sendiri, admin, sesama anggota client, dan semua user untuk profil admin.
create or replace function public.can_view_profile(p_profile_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return p_profile_id = auth.uid()
    or public.is_haltev_admin()
    or exists (select 1 from public.profiles p where p.id = p_profile_id and p.is_haltev_admin)
    or exists (
      select 1 from public.client_members mine
      join public.client_members theirs on theirs.client_id = mine.client_id
      where mine.user_id = auth.uid() and theirs.user_id = p_profile_id
    );
end $$;
