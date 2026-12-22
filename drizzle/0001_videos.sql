CREATE TABLE "videos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"request_id" uuid NOT NULL,
	"settings" jsonb NOT NULL,
	"model" text NOT NULL,
	"frame_roles" jsonb NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"operation" jsonb,
	"output" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "videos" ADD CONSTRAINT "videos_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "videos_user_request" ON "videos" USING btree ("user_id","request_id");--> statement-breakpoint
CREATE INDEX "videos_user_created" ON "videos" USING btree ("user_id","created_at");