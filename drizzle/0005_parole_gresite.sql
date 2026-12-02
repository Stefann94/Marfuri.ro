CREATE TABLE "login_fails" (
	"id" serial PRIMARY KEY NOT NULL,
	"ip" varchar(64) NOT NULL,
	"email_hash" char(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "login_fails" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "login_fails_ip_idx" ON "login_fails" USING btree ("ip","id");--> statement-breakpoint
CREATE INDEX "login_fails_created_idx" ON "login_fails" USING btree ("created_at");