CREATE TABLE "organization_invitations" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"organization_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"invited_by" uuid NOT NULL,
	"token_hash" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "organization_invitations_organization_id_email_unique" UNIQUE("organization_id","email"),
	CONSTRAINT "organization_invitations_email_lower_check" CHECK ("email" = lower("email")),
	CONSTRAINT "organization_invitations_role_check" CHECK ("role" in ('admin', 'member'))
);
--> statement-breakpoint
CREATE INDEX "organization_invitations_organization_id_id_index" ON "organization_invitations" ("organization_id","id");--> statement-breakpoint
CREATE INDEX "organization_invitations_invited_by_index" ON "organization_invitations" ("invited_by");--> statement-breakpoint
CREATE INDEX "organization_invitations_expires_at_index" ON "organization_invitations" ("expires_at");--> statement-breakpoint
ALTER TABLE "organization_invitations" ADD CONSTRAINT "organization_invitations_organization_id_organizations_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "organization_invitations" ADD CONSTRAINT "organization_invitations_invited_by_users_id_fkey" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE CASCADE;