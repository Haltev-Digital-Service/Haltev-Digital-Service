CREATE TYPE "public"."member_role" AS ENUM('owner', 'staff');--> statement-breakpoint
CREATE TYPE "public"."plan_status" AS ENUM('draft', 'sent', 'archived');--> statement-breakpoint
CREATE TYPE "public"."asset_provider" AS ENUM('haltev', 'client');--> statement-breakpoint
CREATE TYPE "public"."content_format" AS ENUM('reels', 'carousel', 'static', 'story');--> statement-breakpoint
CREATE TYPE "public"."item_kind" AS ENUM('haltev', 'client_slot');--> statement-breakpoint
CREATE TYPE "public"."item_status" AS ENUM('draft', 'menunggu_review_brief', 'revisi_brief', 'brief_disetujui', 'produksi', 'menunggu_review_preview', 'revisi_preview', 'terjadwal', 'tayang', 'perlu_posting_manual', 'gagal_publish', 'terlewat', 'dibatalkan');--> statement-breakpoint
CREATE TYPE "public"."platform" AS ENUM('instagram', 'facebook', 'threads');--> statement-breakpoint
CREATE TYPE "public"."production_status" AS ENUM('belum_dibuat', 'editing', 'sudah_dibuat');--> statement-breakpoint
CREATE TYPE "public"."review_stage" AS ENUM('brief', 'preview');--> statement-breakpoint
CREATE TYPE "public"."comment_kind" AS ENUM('normal', 'revision');--> statement-breakpoint
CREATE TYPE "public"."review_decision" AS ENUM('approve', 'revise');--> statement-breakpoint
CREATE TABLE "client_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "member_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_members_user_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "client_members" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo_path" text,
	"contact_name" text,
	"contact_email" text,
	"contact_phone" text,
	"timezone" text DEFAULT 'Asia/Jakarta' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clients_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "clients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role" "member_role" NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "invitations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"full_name" text DEFAULT '' NOT NULL,
	"avatar_url" text,
	"is_haltev_admin" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"title" text NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"summary_notes" text DEFAULT '' NOT NULL,
	"status" "plan_status" DEFAULT 'draft' NOT NULL,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "content_plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shoot_day_items" (
	"shoot_day_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	CONSTRAINT "shoot_day_items_shoot_day_id_item_id_pk" PRIMARY KEY("shoot_day_id","item_id")
);
--> statement-breakpoint
ALTER TABLE "shoot_day_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shoot_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"date" date NOT NULL,
	"title" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shoot_days" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_item_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"stage" "review_stage" NOT NULL,
	"version" integer NOT NULL,
	"snapshot" jsonb NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_item_versions_unique" UNIQUE("item_id","stage","version")
);
--> statement-breakpoint
ALTER TABLE "content_item_versions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"kind" "item_kind" DEFAULT 'haltev' NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"title" text NOT NULL,
	"format" "content_format" NOT NULL,
	"platforms" "platform"[] NOT NULL,
	"pillar_id" uuid NOT NULL,
	"funnel_stage_id" uuid NOT NULL,
	"production_status" "production_status" DEFAULT 'belum_dibuat' NOT NULL,
	"visual_description" text NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"client_note" text DEFAULT '' NOT NULL,
	"series" text DEFAULT '' NOT NULL,
	"companion_content" text DEFAULT '' NOT NULL,
	"needed_assets" text DEFAULT '' NOT NULL,
	"asset_provider" "asset_provider",
	"status" "item_status" DEFAULT 'draft' NOT NULL,
	"first_sent_at" timestamp with time zone,
	"current_brief_version" integer DEFAULT 0 NOT NULL,
	"current_preview_version" integer DEFAULT 0 NOT NULL,
	"changed_since_review" boolean DEFAULT false NOT NULL,
	"moved_from_date" date,
	"move_reason" text,
	"cancel_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "content_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_pillars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "content_pillars" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "funnel_stages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "funnel_stages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"item_id" uuid,
	"plan_id" uuid,
	"version_id" uuid,
	"author_id" uuid NOT NULL,
	"body" text NOT NULL,
	"kind" "comment_kind" DEFAULT 'normal' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comments_one_target" CHECK (num_nonnulls("comments"."item_id", "comments"."plan_id") = 1),
	CONSTRAINT "comments_body_not_blank" CHECK (length(trim("comments"."body")) > 0)
);
--> statement-breakpoint
ALTER TABLE "comments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "review_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	"stage" "review_stage" NOT NULL,
	"decision" "review_decision" NOT NULL,
	"comment" text,
	"decided_by" uuid NOT NULL,
	"previous_changed_flag" boolean DEFAULT false NOT NULL,
	"undone_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_decisions_revise_needs_comment" CHECK ("review_decisions"."decision" = 'approve' or length(trim(coalesce("review_decisions"."comment", ''))) > 0)
);
--> statement-breakpoint
ALTER TABLE "review_decisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "activity_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"actor_id" uuid,
	"entity_type" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"action" text NOT NULL,
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"client_id" uuid,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_members" ADD CONSTRAINT "client_members_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_members" ADD CONSTRAINT "client_members_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_profiles_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_plans" ADD CONSTRAINT "content_plans_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoot_day_items" ADD CONSTRAINT "shoot_day_items_shoot_day_id_shoot_days_id_fk" FOREIGN KEY ("shoot_day_id") REFERENCES "public"."shoot_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoot_day_items" ADD CONSTRAINT "shoot_day_items_item_id_content_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."content_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoot_days" ADD CONSTRAINT "shoot_days_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoot_days" ADD CONSTRAINT "shoot_days_plan_id_content_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."content_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_item_versions" ADD CONSTRAINT "content_item_versions_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_item_versions" ADD CONSTRAINT "content_item_versions_item_id_content_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."content_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_item_versions" ADD CONSTRAINT "content_item_versions_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_plan_id_content_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."content_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_pillar_id_content_pillars_id_fk" FOREIGN KEY ("pillar_id") REFERENCES "public"."content_pillars"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_funnel_stage_id_funnel_stages_id_fk" FOREIGN KEY ("funnel_stage_id") REFERENCES "public"."funnel_stages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_pillars" ADD CONSTRAINT "content_pillars_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funnel_stages" ADD CONSTRAINT "funnel_stages_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_item_id_content_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."content_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_plan_id_content_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."content_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_version_id_content_item_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."content_item_versions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_author_id_profiles_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_decisions" ADD CONSTRAINT "review_decisions_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_decisions" ADD CONSTRAINT "review_decisions_item_id_content_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."content_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_decisions" ADD CONSTRAINT "review_decisions_version_id_content_item_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."content_item_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_decisions" ADD CONSTRAINT "review_decisions_decided_by_profiles_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_actor_id_profiles_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "client_members_client_idx" ON "client_members" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "invitations_client_idx" ON "invitations" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "content_plans_client_idx" ON "content_plans" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "shoot_days_plan_idx" ON "shoot_days" USING btree ("plan_id");--> statement-breakpoint
CREATE INDEX "content_items_plan_idx" ON "content_items" USING btree ("plan_id");--> statement-breakpoint
CREATE INDEX "content_items_client_status_idx" ON "content_items" USING btree ("client_id","status");--> statement-breakpoint
CREATE INDEX "comments_item_idx" ON "comments" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "comments_plan_idx" ON "comments" USING btree ("plan_id");--> statement-breakpoint
CREATE INDEX "review_decisions_item_idx" ON "review_decisions" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "activity_logs_entity_idx" ON "activity_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "activity_logs_client_idx" ON "activity_logs" USING btree ("client_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE POLICY "client_members_select" ON "client_members" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_haltev_admin() or public.is_client_member("client_members"."client_id"));--> statement-breakpoint
CREATE POLICY "client_members_admin_write" ON "client_members" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "client_members_owner_remove_staff" ON "client_members" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.is_client_owner("client_members"."client_id") and "client_members"."role" = 'staff');--> statement-breakpoint
CREATE POLICY "clients_select" ON "clients" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_haltev_admin() or public.is_client_member("clients"."id"));--> statement-breakpoint
CREATE POLICY "clients_admin_write" ON "clients" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "invitations_select" ON "invitations" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_haltev_admin() or public.is_client_member("invitations"."client_id"));--> statement-breakpoint
CREATE POLICY "invitations_admin_write" ON "invitations" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "invitations_owner_insert_staff" ON "invitations" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.is_client_owner("invitations"."client_id") and "invitations"."role" = 'staff');--> statement-breakpoint
CREATE POLICY "invitations_owner_delete_staff" ON "invitations" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.is_client_owner("invitations"."client_id") and "invitations"."role" = 'staff');--> statement-breakpoint
CREATE POLICY "profiles_select" ON "profiles" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.can_view_profile("profiles"."id"));--> statement-breakpoint
CREATE POLICY "profiles_update_own" ON "profiles" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("profiles"."id" = auth.uid()) WITH CHECK ("profiles"."id" = auth.uid());--> statement-breakpoint
CREATE POLICY "content_plans_select" ON "content_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_haltev_admin() or (public.is_client_member("content_plans"."client_id") and "content_plans"."status" <> 'draft'));--> statement-breakpoint
CREATE POLICY "content_plans_admin_write" ON "content_plans" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "shoot_day_items_select" ON "shoot_day_items" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.can_view_item("shoot_day_items"."item_id"));--> statement-breakpoint
CREATE POLICY "shoot_day_items_admin_write" ON "shoot_day_items" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "shoot_days_select" ON "shoot_days" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.can_view_plan("shoot_days"."plan_id"));--> statement-breakpoint
CREATE POLICY "shoot_days_admin_write" ON "shoot_days" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "content_item_versions_select" ON "content_item_versions" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.can_view_item("content_item_versions"."item_id"));--> statement-breakpoint
CREATE POLICY "content_item_versions_admin_insert" ON "content_item_versions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "content_items_select" ON "content_items" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_haltev_admin() or (public.is_client_member("content_items"."client_id") and "content_items"."first_sent_at" is not null and "content_items"."status" <> 'draft'));--> statement-breakpoint
CREATE POLICY "content_items_admin_write" ON "content_items" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "content_pillars_select" ON "content_pillars" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("content_pillars"."client_id" is null or public.is_haltev_admin() or public.is_client_member("content_pillars"."client_id"));--> statement-breakpoint
CREATE POLICY "content_pillars_admin_write" ON "content_pillars" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "funnel_stages_select" ON "funnel_stages" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("funnel_stages"."client_id" is null or public.is_haltev_admin() or public.is_client_member("funnel_stages"."client_id"));--> statement-breakpoint
CREATE POLICY "funnel_stages_admin_write" ON "funnel_stages" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_haltev_admin()) WITH CHECK (public.is_haltev_admin());--> statement-breakpoint
CREATE POLICY "comments_select" ON "comments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (case when "comments"."item_id" is not null then public.can_view_item("comments"."item_id") else public.can_view_plan("comments"."plan_id") end);--> statement-breakpoint
CREATE POLICY "comments_insert" ON "comments" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("comments"."author_id" = auth.uid() and "comments"."kind" = 'normal'
        and (public.is_haltev_admin() or public.is_client_member("comments"."client_id"))
        and public.comment_target_ok("comments"."client_id", "comments"."item_id", "comments"."plan_id"));--> statement-breakpoint
CREATE POLICY "review_decisions_select" ON "review_decisions" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.can_view_item("review_decisions"."item_id"));--> statement-breakpoint
CREATE POLICY "review_decisions_owner_insert" ON "review_decisions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.is_client_owner("review_decisions"."client_id") and "review_decisions"."decided_by" = auth.uid());--> statement-breakpoint
CREATE POLICY "activity_logs_select" ON "activity_logs" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_haltev_admin() or (public.is_client_member("activity_logs"."client_id")
        and ("activity_logs"."entity_type" <> 'content_item' or public.can_view_item("activity_logs"."entity_id"))
        and ("activity_logs"."entity_type" <> 'content_plan' or public.can_view_plan("activity_logs"."entity_id"))));--> statement-breakpoint
CREATE POLICY "activity_logs_admin_insert" ON "activity_logs" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.is_haltev_admin() and "activity_logs"."actor_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notifications_select_own" ON "notifications" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("notifications"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notifications_update_own" ON "notifications" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("notifications"."user_id" = auth.uid()) WITH CHECK ("notifications"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "notifications_admin_insert" ON "notifications" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.is_haltev_admin());