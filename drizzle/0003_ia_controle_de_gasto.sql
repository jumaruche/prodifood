CREATE TYPE "public"."ai_call_status" AS ENUM('reserved', 'ok', 'rejected', 'failed', 'unknown');--> statement-breakpoint
CREATE TABLE "ai_budget" (
	"id" text PRIMARY KEY NOT NULL,
	"committed_nano" bigint DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_budget_nao_negativo" CHECK ("ai_budget"."committed_nano" >= 0)
);
--> statement-breakpoint
CREATE TABLE "ai_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"task" text NOT NULL,
	"purpose" text DEFAULT 'app' NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"status" "ai_call_status" NOT NULL,
	"reason" text,
	"input_tokens" integer,
	"output_tokens" integer,
	"reserved_nano" bigint NOT NULL,
	"actual_nano" bigint,
	"latency_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ai_proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"key" text NOT NULL,
	"output" jsonb NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_proposals_chave" UNIQUE("workspace_id","key")
);
--> statement-breakpoint
ALTER TABLE "ai_proposals" ADD CONSTRAINT "ai_proposals_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_calls_dia" ON "ai_calls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "ai_calls_sessao" ON "ai_calls" USING btree ("workspace_id","task");