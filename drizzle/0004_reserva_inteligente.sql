CREATE TYPE "public"."payment_state" AS ENUM('on_site', 'paid', 'refunded', 'refund_review', 'refund_denied');--> statement-breakpoint
CREATE TYPE "public"."prep_state" AS ENUM('waiting', 'preparing', 'ready', 'delivered', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."transport_mode" AS ENUM('own', 'scheduled');--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"menu_item_id" uuid NOT NULL,
	"name" text NOT NULL,
	"quantity" integer NOT NULL,
	"price_cents" integer NOT NULL,
	"prep_minutes" integer NOT NULL,
	CONSTRAINT "order_items_prato_unico" UNIQUE("reservation_id","menu_item_id"),
	CONSTRAINT "order_items_quantidade" CHECK ("order_items"."quantity" between 1 and 8)
);
--> statement-breakpoint
CREATE TABLE "visit_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"payment_state" "payment_state" NOT NULL,
	"transport_mode" "transport_mode" NOT NULL,
	"transport_category" text,
	"transport_minutes" integer DEFAULT 0 NOT NULL,
	"transport_cost_cents" integer DEFAULT 0 NOT NULL,
	"delay_minutes" integer DEFAULT 0 NOT NULL,
	"delay_after_start" boolean DEFAULT false NOT NULL,
	"prep_state" "prep_state" DEFAULT 'waiting' NOT NULL,
	"prep_started_at" timestamp with time zone,
	"ready_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"arrived_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"rating" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "visit_plans_reservation_id_unique" UNIQUE("reservation_id"),
	CONSTRAINT "plans_atraso" CHECK ("visit_plans"."delay_minutes" between 0 and 60),
	CONSTRAINT "plans_nota" CHECK ("visit_plans"."rating" is null or "visit_plans"."rating" between 1 and 5),
	CONSTRAINT "plans_transporte" CHECK (("visit_plans"."transport_mode" = 'scheduled') = ("visit_plans"."transport_category" is not null))
);
--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_menu_item_id_menu_items_id_fk" FOREIGN KEY ("menu_item_id") REFERENCES "public"."menu_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_plans" ADD CONSTRAINT "visit_plans_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_plans" ADD CONSTRAINT "visit_plans_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_items_reserva" ON "order_items" USING btree ("reservation_id");