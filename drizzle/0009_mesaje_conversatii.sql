CREATE TABLE "conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"load_id" integer,
	"truck_id" integer,
	"owner_company_id" integer NOT NULL,
	"other_company_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conversations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "conversation_id" integer;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "kind" varchar(8) DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "amount" integer;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "currency" char(3);--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "offer_status" varchar(10);--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "action" varchar(40);--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "href2" varchar(200);--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "action2" varchar(40);--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "urgent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_load_id_loads_id_fk" FOREIGN KEY ("load_id") REFERENCES "public"."loads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_truck_id_trucks_id_fk" FOREIGN KEY ("truck_id") REFERENCES "public"."trucks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_owner_company_id_companies_id_fk" FOREIGN KEY ("owner_company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_other_company_id_companies_id_fk" FOREIGN KEY ("other_company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversations_owner_idx" ON "conversations" USING btree ("owner_company_id","last_at");--> statement-breakpoint
CREATE INDEX "conversations_other_idx" ON "conversations" USING btree ("other_company_id","last_at");--> statement-breakpoint
CREATE UNIQUE INDEX "conversations_load_idx" ON "conversations" USING btree ("load_id","other_company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "conversations_truck_idx" ON "conversations" USING btree ("truck_id","other_company_id");--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "messages_conversation_idx" ON "messages" USING btree ("conversation_id","created_at");