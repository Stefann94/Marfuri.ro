CREATE TABLE "user_routes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"from_country" char(2) NOT NULL,
	"from_city" varchar(120),
	"from_lat" real,
	"from_lng" real,
	"to_country" char(2) NOT NULL,
	"to_city" varchar(120),
	"to_lat" real,
	"to_lng" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_routes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_zones" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"country" char(2) NOT NULL,
	"city" varchar(120) NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL,
	"radius_km" integer,
	"want" varchar(10) DEFAULT 'marfa' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_zones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_routes" ADD CONSTRAINT "user_routes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_zones" ADD CONSTRAINT "user_zones_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_routes_user_idx" ON "user_routes" USING btree ("user_id");