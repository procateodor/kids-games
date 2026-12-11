CREATE TABLE "entitlement_grant" (
	"id" text PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text,
	"org_id" text,
	"source" text NOT NULL,
	"plan" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entitlement_grant_owner" CHECK ((user_id is null) <> (org_id is null))
);
--> statement-breakpoint
ALTER TABLE "entitlement_grant" ADD CONSTRAINT "entitlement_grant_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlement_grant" ADD CONSTRAINT "entitlement_grant_org_id_organization_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entitlement_grant_user_idx" ON "entitlement_grant" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "entitlement_grant_org_idx" ON "entitlement_grant" USING btree ("org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "entitlement_grant_one_trial" ON "entitlement_grant" USING btree ("user_id") WHERE source = 'trial';