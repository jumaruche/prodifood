CREATE TABLE "experience_proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"invitation_id" uuid NOT NULL,
	"opportunity_key" text NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"producer_id" uuid NOT NULL,
	"terms" jsonb NOT NULL,
	"terms_version" integer DEFAULT 1 NOT NULL,
	"financial" jsonb NOT NULL,
	"content" jsonb NOT NULL,
	"ai_proposal_id" uuid,
	"status" text NOT NULL,
	"block_reason" text,
	"experience_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experience_proposals_experience_id_unique" UNIQUE("experience_id"),
	CONSTRAINT "propostas_um_convite" UNIQUE("workspace_id","invitation_id"),
	CONSTRAINT "propostas_versao" CHECK ("experience_proposals"."terms_version" >= 1),
	CONSTRAINT "propostas_estado" CHECK ("experience_proposals"."status" in ('aguardando_restaurante','reaprovacao_do_produtor','aguardando_produtor','publicada','recusada_pelo_restaurante','recusada_pelo_produtor','bloqueada','expirada'))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"kind" text NOT NULL,
	"dedup_key" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"link" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	CONSTRAINT "notificacoes_sem_repeticao" UNIQUE("workspace_id","dedup_key"),
	CONSTRAINT "notificacoes_publico" CHECK ("notifications"."audience" in ('consumidor','restaurante','produtor'))
);
--> statement-breakpoint
CREATE TABLE "producer_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"opportunity_key" text NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"producer_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"terms" jsonb NOT NULL,
	"explanation" jsonb NOT NULL,
	"status" text NOT NULL,
	"response" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"viewed_at" timestamp with time zone,
	"responded_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "convites_sem_repeticao" UNIQUE("workspace_id","opportunity_key","producer_id"),
	CONSTRAINT "convites_estado" CHECK ("producer_invitations"."status" in ('enviado','visto','interessado','recusado','ajuste_solicitado','expirado','substituido'))
);
--> statement-breakpoint
CREATE TABLE "radar_settings" (
	"workspace_id" uuid PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"region" text,
	"simulated_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "producers" ADD COLUMN "workspace_id" uuid;--> statement-breakpoint
ALTER TABLE "producers" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "producers" ADD COLUMN "capacity_min" integer;--> statement-breakpoint
ALTER TABLE "producers" ADD COLUMN "duration_min" integer;--> statement-breakpoint
ALTER TABLE "producers" ADD COLUMN "infrastructure" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "producers" ADD COLUMN "accepts_proposals" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "producers" ADD COLUMN "updated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "experience_proposals" ADD CONSTRAINT "experience_proposals_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_proposals" ADD CONSTRAINT "experience_proposals_invitation_id_producer_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."producer_invitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_proposals" ADD CONSTRAINT "experience_proposals_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_proposals" ADD CONSTRAINT "experience_proposals_producer_id_producers_id_fk" FOREIGN KEY ("producer_id") REFERENCES "public"."producers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_proposals" ADD CONSTRAINT "experience_proposals_ai_proposal_id_ai_proposals_id_fk" FOREIGN KEY ("ai_proposal_id") REFERENCES "public"."ai_proposals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_proposals" ADD CONSTRAINT "experience_proposals_experience_id_experiences_id_fk" FOREIGN KEY ("experience_id") REFERENCES "public"."experiences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "producer_invitations" ADD CONSTRAINT "producer_invitations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "producer_invitations" ADD CONSTRAINT "producer_invitations_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "producer_invitations" ADD CONSTRAINT "producer_invitations_producer_id_producers_id_fk" FOREIGN KEY ("producer_id") REFERENCES "public"."producers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_settings" ADD CONSTRAINT "radar_settings_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "proposta_viva_por_oportunidade" ON "experience_proposals" USING btree ("workspace_id","opportunity_key") WHERE "experience_proposals"."status" not in ('recusada_pelo_restaurante','recusada_pelo_produtor','expirada');--> statement-breakpoint
CREATE INDEX "propostas_do_restaurante" ON "experience_proposals" USING btree ("workspace_id","restaurant_id");--> statement-breakpoint
CREATE INDEX "notificacoes_nao_lidas" ON "notifications" USING btree ("workspace_id","audience") WHERE "notifications"."read_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "convite_ativo_por_oportunidade" ON "producer_invitations" USING btree ("workspace_id","opportunity_key") WHERE "producer_invitations"."status" in ('enviado','visto','interessado','ajuste_solicitado');--> statement-breakpoint
CREATE INDEX "convites_do_produtor" ON "producer_invitations" USING btree ("workspace_id","producer_id");--> statement-breakpoint
ALTER TABLE "producers" ADD CONSTRAINT "producers_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "producers_um_por_sessao" ON "producers" USING btree ("workspace_id") WHERE "producers"."workspace_id" is not null;