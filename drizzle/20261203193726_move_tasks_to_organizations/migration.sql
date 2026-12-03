-- Tasks belong to an organization now. The existing ones are deleted, not
-- moved to an organization of their owner (#45).
DELETE FROM "tasks";--> statement-breakpoint
ALTER TABLE "tasks" DROP CONSTRAINT "tasks_owner_id_users_id_fkey";--> statement-breakpoint
ALTER TABLE "tasks" DROP CONSTRAINT "tasks_owner_id_title_unique";--> statement-breakpoint
DROP INDEX "tasks_owner_id_id_index";--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "organization_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "created_by" uuid;--> statement-breakpoint
ALTER TABLE "tasks" DROP COLUMN "owner_id";--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_organization_id_title_unique" UNIQUE("organization_id","title");--> statement-breakpoint
CREATE INDEX "tasks_organization_id_id_index" ON "tasks" ("organization_id","id");--> statement-breakpoint
CREATE INDEX "tasks_created_by_index" ON "tasks" ("created_by");--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_organization_id_organizations_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;