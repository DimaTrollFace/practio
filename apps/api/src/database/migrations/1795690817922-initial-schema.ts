import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1795690817922 implements MigrationInterface {
  name = 'InitialSchema1795690817922';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // uuid_generate_v4() below comes from it. down() keeps it: other
    // schemas in the database may use it too.
    await queryRunner.query(`
            CREATE EXTENSION IF NOT EXISTS "uuid-ossp"
        `);
    await queryRunner.query(`
            CREATE TABLE "genders" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "title" character varying(50) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_982487d017174d21f435fb07c64" UNIQUE ("title"),
                CONSTRAINT "PK_529fb131dd4164c94529f53e19d" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "patients" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "first_name" character varying(100) NOT NULL,
                "last_name" character varying(100) NOT NULL,
                "middle_name" character varying(100),
                "date_of_birth" date,
                "gender_id" uuid,
                "phone" character varying(32),
                "email" character varying(255),
                "address" character varying(500),
                "notes" text,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_a7f0b9fcbb3469d5ec0b0aceaa7" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_da2b0c93e172e3bfef4e4f136f" ON "patients" ("last_name", "first_name")
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'doctor', 'nurse', 'receptionist')
        `);
    await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "email" character varying(255) NOT NULL,
                "password_hash" character varying(255) NOT NULL,
                "first_name" character varying(100) NOT NULL DEFAULT '',
                "last_name" character varying(100) NOT NULL DEFAULT '',
                "role" "public"."users_role_enum" NOT NULL DEFAULT 'receptionist',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."appointment_status" AS ENUM(
                'scheduled',
                'confirmed',
                'arrived',
                'completed',
                'cancelled',
                'no-show'
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "appointments" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "patient_id" uuid NOT NULL,
                "employee_id" uuid NOT NULL,
                "date" date NOT NULL,
                "start_time" TIME NOT NULL,
                "end_time" TIME NOT NULL,
                "status" "public"."appointment_status" NOT NULL DEFAULT 'scheduled',
                "reason" character varying(500),
                "notes" text,
                "cancellation_reason" character varying(500),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "CHK_59369fabf819594664545413ee" CHECK ("start_time" < "end_time"),
                CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_abbfe4ed99d28fc84a4c0c7e39" ON "appointments" ("patient_id", "date")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_bd9c6b83b20278c00dddd2caf6" ON "appointments" ("employee_id", "date")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_ae247c80cf2eded57ec5ce40fe" ON "appointments" ("date", "start_time")
        `);
    await queryRunner.query(`
            CREATE TABLE "password_reset_tokens" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "user_id" uuid NOT NULL,
                "token_hash" character varying(64) NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_52ac39dd8a28730c63aeb428c9c" UNIQUE ("user_id"),
                CONSTRAINT "UQ_91185d86d5d7557b19abbb2868b" UNIQUE ("token_hash"),
                CONSTRAINT "PK_d16bebd73e844c48bca50ff8d3d" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "refresh_sessions" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "user_id" uuid NOT NULL,
                "family_id" uuid NOT NULL,
                "token_hash" character varying(64) NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "revoked_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_d76f5941d821678137ef15d9651" UNIQUE ("token_hash"),
                CONSTRAINT "PK_9190032f6967b7971dca07d69f3" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_eb0c40963cccc7058fb8f3a7a7" ON "refresh_sessions" ("expires_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_f22ad614014a610b9851827b84" ON "refresh_sessions" ("family_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "clinic_settings" (
                "id" smallint NOT NULL,
                "time_zone" character varying(64) NOT NULL DEFAULT 'UTC',
                "title" character varying(100) NOT NULL DEFAULT 'Practio',
                "description" character varying(300) NOT NULL DEFAULT '',
                "calendar_start_time" TIME NOT NULL DEFAULT '08:00:00',
                "calendar_end_time" TIME NOT NULL DEFAULT '20:00:00',
                "calendar_step_minutes" smallint NOT NULL DEFAULT '30',
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_b0c4cdd69fc13bd7961fa44e6a7" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "employee_working_slot_overrides" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "employee_id" uuid NOT NULL,
                "date" date NOT NULL,
                "start_time" TIME NOT NULL,
                "end_time" TIME NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "CHK_47102416b3f8a88294d65b587d" CHECK ("start_time" < "end_time"),
                CONSTRAINT "PK_177be80c9227a61ff18a1d822d8" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_07dd13bf51a87f29caac8f71ec" ON "employee_working_slot_overrides" ("employee_id", "date")
        `);
    await queryRunner.query(`
            CREATE TABLE "employee_working_slots" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "employee_id" uuid NOT NULL,
                "day_of_week" smallint NOT NULL,
                "start_time" TIME NOT NULL,
                "end_time" TIME NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "CHK_f7acba9743fc00f70a8a086e3c" CHECK ("start_time" < "end_time"),
                CONSTRAINT "CHK_42d5d296f0a6681b5b5dfe89f8" CHECK (
                    "day_of_week" BETWEEN 1 AND 7
                ),
                CONSTRAINT "PK_1c33e515614353e751ebfe629e2" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_e891989fec9f68cd0c5c67deab" ON "employee_working_slots" ("employee_id", "day_of_week")
        `);
    await queryRunner.query(`
            ALTER TABLE "patients"
            ADD CONSTRAINT "FK_39b33b85afa5e7caa1b306873cc" FOREIGN KEY ("gender_id") REFERENCES "genders"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "appointments"
            ADD CONSTRAINT "FK_3330f054416745deaa2cc130700" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "appointments"
            ADD CONSTRAINT "FK_f4e3a19c74dac65a223368fa9a0" FOREIGN KEY ("employee_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "password_reset_tokens"
            ADD CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "refresh_sessions"
            ADD CONSTRAINT "FK_a7ab4fd82c654c85b9de53d971a" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "employee_working_slot_overrides"
            ADD CONSTRAINT "FK_af754fbe0471dfc60ca81642140" FOREIGN KEY ("employee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "employee_working_slots"
            ADD CONSTRAINT "FK_14b2b1dd92a1e7f9acd2829bcc0" FOREIGN KEY ("employee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "employee_working_slots" DROP CONSTRAINT "FK_14b2b1dd92a1e7f9acd2829bcc0"
        `);
    await queryRunner.query(`
            ALTER TABLE "employee_working_slot_overrides" DROP CONSTRAINT "FK_af754fbe0471dfc60ca81642140"
        `);
    await queryRunner.query(`
            ALTER TABLE "refresh_sessions" DROP CONSTRAINT "FK_a7ab4fd82c654c85b9de53d971a"
        `);
    await queryRunner.query(`
            ALTER TABLE "password_reset_tokens" DROP CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c"
        `);
    await queryRunner.query(`
            ALTER TABLE "appointments" DROP CONSTRAINT "FK_f4e3a19c74dac65a223368fa9a0"
        `);
    await queryRunner.query(`
            ALTER TABLE "appointments" DROP CONSTRAINT "FK_3330f054416745deaa2cc130700"
        `);
    await queryRunner.query(`
            ALTER TABLE "patients" DROP CONSTRAINT "FK_39b33b85afa5e7caa1b306873cc"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_e891989fec9f68cd0c5c67deab"
        `);
    await queryRunner.query(`
            DROP TABLE "employee_working_slots"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_07dd13bf51a87f29caac8f71ec"
        `);
    await queryRunner.query(`
            DROP TABLE "employee_working_slot_overrides"
        `);
    await queryRunner.query(`
            DROP TABLE "clinic_settings"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_f22ad614014a610b9851827b84"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_eb0c40963cccc7058fb8f3a7a7"
        `);
    await queryRunner.query(`
            DROP TABLE "refresh_sessions"
        `);
    await queryRunner.query(`
            DROP TABLE "password_reset_tokens"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_ae247c80cf2eded57ec5ce40fe"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_bd9c6b83b20278c00dddd2caf6"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_abbfe4ed99d28fc84a4c0c7e39"
        `);
    await queryRunner.query(`
            DROP TABLE "appointments"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."appointment_status"
        `);
    await queryRunner.query(`
            DROP TABLE "users"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."users_role_enum"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_da2b0c93e172e3bfef4e4f136f"
        `);
    await queryRunner.query(`
            DROP TABLE "patients"
        `);
    await queryRunner.query(`
            DROP TABLE "genders"
        `);
  }
}
