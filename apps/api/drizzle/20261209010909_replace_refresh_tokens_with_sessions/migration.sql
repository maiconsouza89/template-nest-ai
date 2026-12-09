CREATE TABLE "sessions" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_active_at" timestamp with time zone NOT NULL,
	"mfa" text,
	"metadata" jsonb,
	CONSTRAINT "sessions_mfa_check" CHECK ("mfa" in ('pending', 'verified'))
);
--> statement-breakpoint
DROP TABLE "refresh_tokens";--> statement-breakpoint
DROP TABLE "revoked_refresh_token_families";--> statement-breakpoint
CREATE INDEX "sessions_user_id_index" ON "sessions" ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_at_index" ON "sessions" ("expires_at");