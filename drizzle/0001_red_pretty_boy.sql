CREATE TYPE "public"."reservation_status" AS ENUM('pending', 'confirmed', 'cancelled', 'completed');--> statement-breakpoint
CREATE TABLE "consumers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"alias" text NOT NULL,
	CONSTRAINT "consumers_workspace_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "menu_items" (
	"id" uuid PRIMARY KEY NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"price_cents" integer NOT NULL,
	"prep_minutes" integer NOT NULL,
	"available" boolean NOT NULL,
	"photo" text
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"consumer_id" uuid NOT NULL,
	"slot_id" uuid NOT NULL,
	"party_size" integer NOT NULL,
	"status" "reservation_status" NOT NULL,
	"price_snapshot_cents" integer NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancelled_at" timestamp with time zone,
	CONSTRAINT "reservations_idempotencia" UNIQUE("workspace_id","idempotency_key"),
	CONSTRAINT "reservations_pessoas" CHECK ("reservations"."party_size" between 1 and 8)
);
--> statement-breakpoint
CREATE TABLE "restaurant_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"capacity" integer NOT NULL,
	"base_booked" integer NOT NULL,
	"reserved_seats" integer DEFAULT 0 NOT NULL,
	"allocated_seats" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "slots_horario_unico" UNIQUE("workspace_id","restaurant_id","starts_at"),
	CONSTRAINT "slots_workspace_id" UNIQUE("workspace_id","id"),
	CONSTRAINT "slots_capacidade" CHECK ("restaurant_slots"."base_booked" >= 0 and "restaurant_slots"."reserved_seats" >= 0 and "restaurant_slots"."allocated_seats" >= 0 and "restaurant_slots"."base_booked" + "restaurant_slots"."reserved_seats" + "restaurant_slots"."allocated_seats" <= "restaurant_slots"."capacity")
);
--> statement-breakpoint
CREATE TABLE "restaurants" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"neighborhood" text NOT NULL,
	"city" text NOT NULL,
	"cuisine" text NOT NULL,
	"description" text NOT NULL,
	"tags" text[] NOT NULL,
	"amenities" text[] NOT NULL,
	"price_per_person_cents" integer NOT NULL,
	"slot_capacity" integer NOT NULL,
	"kitchen_limit" integer NOT NULL,
	"photo" text NOT NULL,
	"synthetic" boolean DEFAULT true NOT NULL,
	CONSTRAINT "restaurants_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "consumers" ADD CONSTRAINT "consumers_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_slot_da_sessao" FOREIGN KEY ("workspace_id","slot_id") REFERENCES "public"."restaurant_slots"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_consumidor_da_sessao" FOREIGN KEY ("workspace_id","consumer_id") REFERENCES "public"."consumers"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurant_slots" ADD CONSTRAINT "restaurant_slots_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurant_slots" ADD CONSTRAINT "restaurant_slots_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "menu_items_restaurant" ON "menu_items" USING btree ("restaurant_id");--> statement-breakpoint
CREATE INDEX "reservations_workspace" ON "reservations" USING btree ("workspace_id","created_at");