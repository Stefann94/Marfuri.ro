CREATE TABLE "saved_trucks" (
	"id" serial PRIMARY KEY NOT NULL,
	"company_id" integer NOT NULL,
	"name" varchar(60) NOT NULL,
	"vehicle" varchar(30) NOT NULL,
	"capacity_t" real,
	"ldm" real,
	"volume_m3" real,
	"plate" varchar(20),
	"equipment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_trucks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "saved_trucks" ADD CONSTRAINT "saved_trucks_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "saved_trucks_company_name_idx" ON "saved_trucks" USING btree ("company_id","name");