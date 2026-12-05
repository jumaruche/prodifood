CREATE TYPE "public"."booking_origin" AS ENUM('consumer', 'simulation');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('active', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."experience_origin" AS ENUM('catalog', 'partner');--> statement-breakpoint
CREATE TYPE "public"."experience_status" AS ENUM('pending', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TABLE "demand_signals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"region" text NOT NULL,
	"activity" text NOT NULL,
	"profile_key" text NOT NULL,
	"people" integer NOT NULL,
	"budget_cents" integer NOT NULL,
	"weekday" integer NOT NULL,
	"period" text NOT NULL,
	"synthetic" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "experience_allocations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"experience_id" uuid NOT NULL,
	"slot_id" uuid NOT NULL,
	"seats" integer NOT NULL,
	"released_at" timestamp with time zone,
	CONSTRAINT "allocations_unica" UNIQUE("experience_id","slot_id"),
	CONSTRAINT "allocations_vagas" CHECK ("experience_allocations"."seats" > 0)
);
--> statement-breakpoint
CREATE TABLE "experience_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"experience_id" uuid NOT NULL,
	"consumer_id" uuid,
	"origin" "booking_origin" NOT NULL,
	"label" text NOT NULL,
	"party_size" integer NOT NULL,
	"status" "booking_status" DEFAULT 'active' NOT NULL,
	"price_snapshot_cents" integer NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancelled_at" timestamp with time zone,
	"cancel_reason" text,
	CONSTRAINT "bookings_idempotencia" UNIQUE("workspace_id","idempotency_key"),
	CONSTRAINT "bookings_pessoas" CHECK ("experience_bookings"."party_size" between 1 and 8),
	CONSTRAINT "bookings_origem" CHECK (("experience_bookings"."origin" = 'consumer') = ("experience_bookings"."consumer_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "experiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"producer_id" uuid NOT NULL,
	"origin" "experience_origin" NOT NULL,
	"catalog_slug" text,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"included" text NOT NULL,
	"activity" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"price_cents" integer NOT NULL,
	"capacity" integer NOT NULL,
	"min_participants" integer NOT NULL,
	"base_participants" integer DEFAULT 0 NOT NULL,
	"booked_seats" integer DEFAULT 0 NOT NULL,
	"deadline_at" timestamp with time zone NOT NULL,
	"deadline_simulated_at" timestamp with time zone,
	"status" "experience_status" NOT NULL,
	"cancelled_at" timestamp with time zone,
	"cancel_reason" text,
	"photo" text,
	"simulation" jsonb,
	"idempotency_key" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiences_workspace_id" UNIQUE("workspace_id","id"),
	CONSTRAINT "experiences_ocorrencia" UNIQUE("workspace_id","catalog_slug","starts_at"),
	CONSTRAINT "experiences_idempotencia" UNIQUE("workspace_id","idempotency_key"),
	CONSTRAINT "experiences_vagas" CHECK ("experiences"."capacity" between 1 and 200 and "experiences"."base_participants" >= 0 and "experiences"."booked_seats" >= 0 and "experiences"."base_participants" + "experiences"."booked_seats" <= "experiences"."capacity"),
	CONSTRAINT "experiences_minimo" CHECK ("experiences"."min_participants" between 1 and "experiences"."capacity"),
	CONSTRAINT "experiences_periodo" CHECK ("experiences"."ends_at" > "experiences"."starts_at" and "experiences"."price_cents" > 0)
);
--> statement-breakpoint
CREATE TABLE "interests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"consumer_id" uuid NOT NULL,
	"activity" text NOT NULL,
	"region" text NOT NULL,
	"budget_cents" integer NOT NULL,
	"desired_date" date NOT NULL,
	"period" text NOT NULL,
	"people" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "interests_sem_duplicata" UNIQUE("workspace_id","consumer_id","activity","region","desired_date","period","people","budget_cents"),
	CONSTRAINT "interests_pessoas" CHECK ("interests"."people" between 1 and 8)
);
--> statement-breakpoint
CREATE TABLE "producers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"activities" text[] NOT NULL,
	"regions" text[] NOT NULL,
	"weekdays" integer[] NOT NULL,
	"periods" text[] NOT NULL,
	"capacity_max" integer NOT NULL,
	"supplies_materials" boolean NOT NULL,
	"material_cost_cents" integer NOT NULL,
	"fee_cents" integer NOT NULL,
	"photo" text,
	"synthetic" boolean DEFAULT true NOT NULL,
	CONSTRAINT "producers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "experience_allocations" ADD CONSTRAINT "allocations_experiencia_da_sessao" FOREIGN KEY ("workspace_id","experience_id") REFERENCES "public"."experiences"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_allocations" ADD CONSTRAINT "allocations_slot_da_sessao" FOREIGN KEY ("workspace_id","slot_id") REFERENCES "public"."restaurant_slots"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_bookings" ADD CONSTRAINT "bookings_experiencia_da_sessao" FOREIGN KEY ("workspace_id","experience_id") REFERENCES "public"."experiences"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_bookings" ADD CONSTRAINT "bookings_consumidor_da_sessao" FOREIGN KEY ("workspace_id","consumer_id") REFERENCES "public"."consumers"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_producer_id_producers_id_fk" FOREIGN KEY ("producer_id") REFERENCES "public"."producers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interests" ADD CONSTRAINT "interests_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interests" ADD CONSTRAINT "interests_consumidor_da_sessao" FOREIGN KEY ("workspace_id","consumer_id") REFERENCES "public"."consumers"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demand_signals_region" ON "demand_signals" USING btree ("region");--> statement-breakpoint
CREATE INDEX "bookings_experiencia" ON "experience_bookings" USING btree ("workspace_id","experience_id");