CREATE TABLE "class_level_state" (
	"class_id" text NOT NULL,
	"level_id" text NOT NULL,
	"game_id" text NOT NULL,
	"completions" integer DEFAULT 0 NOT NULL,
	"first_completed_at" timestamp with time zone,
	"last_played_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"retries" integer DEFAULT 0 NOT NULL,
	"hints_shown" integer DEFAULT 0 NOT NULL,
	"abandons" integer DEFAULT 0 NOT NULL,
	"duration_ms" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "class_level_state_class_id_level_id_pk" PRIMARY KEY("class_id","level_id")
);
--> statement-breakpoint
CREATE TABLE "progress_event" (
	"id" text PRIMARY KEY NOT NULL,
	"class_id" text NOT NULL,
	"seq" bigserial NOT NULL,
	"type" text NOT NULL,
	"level_id" text,
	"game_id" text,
	"occurred_at" timestamp with time zone NOT NULL,
	"duration_ms" integer DEFAULT 0 NOT NULL,
	"moves" integer DEFAULT 0 NOT NULL,
	"runs" integer DEFAULT 0 NOT NULL,
	"retries" integer DEFAULT 0 NOT NULL,
	"hints_shown" integer DEFAULT 0 NOT NULL,
	"restarts" integer DEFAULT 0 NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "progress_event_seq_unique" UNIQUE("seq")
);
--> statement-breakpoint
CREATE TABLE "class" (
	"id" text PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"archived_at" timestamp with time zone,
	"reset_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "class_level_state" ADD CONSTRAINT "class_level_state_class_id_class_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."class"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_event" ADD CONSTRAINT "progress_event_class_id_class_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."class"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class" ADD CONSTRAINT "class_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "progress_event_class_seq_idx" ON "progress_event" USING btree ("class_id","seq");--> statement-breakpoint
CREATE INDEX "progress_event_class_occurred_idx" ON "progress_event" USING btree ("class_id","occurred_at");--> statement-breakpoint
CREATE INDEX "class_owner_idx" ON "class" USING btree ("owner_id");