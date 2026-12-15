-- The existing tasks have no assignee. The foreign key keeps the assignee a
-- member of the organization of the task; when the membership goes, only
-- "assignee_id" is emptied. Drizzle Kit writes ON DELETE SET NULL without the
-- column list, which would also empty "organization_id", NOT NULL, and fail
-- the leave: the list is added by hand (PostgreSQL 15 and later).
ALTER TABLE "tasks" ADD COLUMN "assignee_id" uuid;--> statement-breakpoint
CREATE INDEX "tasks_organization_id_assignee_id_index" ON "tasks" ("organization_id","assignee_id");--> statement-breakpoint
CREATE INDEX "tasks_organization_id_due_at_id_index" ON "tasks" ("organization_id","due_at","id");--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assignee_membership_fkey" FOREIGN KEY ("organization_id","assignee_id") REFERENCES "organization_members"("organization_id","user_id") ON DELETE SET NULL ("assignee_id");