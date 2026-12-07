DROP INDEX "email_tokens_purpose_expires_at_index";--> statement-breakpoint
CREATE INDEX "email_tokens_expires_at_index" ON "email_tokens" ("expires_at");