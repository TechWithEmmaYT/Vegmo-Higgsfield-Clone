CREATE TABLE "credit_reservations" (
	"video_id" uuid NOT NULL,
	"grant_id" integer NOT NULL,
	"request_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"state" text DEFAULT 'held' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone,
	CONSTRAINT "positive_reservation" CHECK ("credit_reservations"."amount" > 0),
	CONSTRAINT "reservation_state" CHECK (("credit_reservations"."state"='held' and "credit_reservations"."settled_at" is null) or ("credit_reservations"."state" in ('captured','released') and "credit_reservations"."settled_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "credit_grants" ALTER COLUMN "invoice_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_grants" ALTER COLUMN "event_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_grants" ADD COLUMN "recovery_video_id" uuid;--> statement-breakpoint
ALTER TABLE "credit_reservations" ADD CONSTRAINT "credit_reservations_grant_id_credit_grants_id_fk" FOREIGN KEY ("grant_id") REFERENCES "public"."credit_grants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "video_grant" ON "credit_reservations" USING btree ("video_id","grant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "request_grant" ON "credit_reservations" USING btree ("request_id","grant_id");--> statement-breakpoint
CREATE INDEX "grant_charges" ON "credit_reservations" USING btree ("grant_id","state");--> statement-breakpoint
ALTER TABLE "credit_grants" ADD CONSTRAINT "credit_grants_recovery_video_id_unique" UNIQUE("recovery_video_id");--> statement-breakpoint
ALTER TABLE "credit_grants" ADD CONSTRAINT "grant_source" CHECK (("credit_grants"."invoice_id" is not null and "credit_grants"."event_id" is not null and "credit_grants"."recovery_video_id" is null) or ("credit_grants"."invoice_id" is null and "credit_grants"."event_id" is null and "credit_grants"."recovery_video_id" is not null));