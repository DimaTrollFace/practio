import { MigrationInterface, QueryRunner } from 'typeorm';

export class RefreshSessionsUserIndex1796049024822
  implements MigrationInterface
{
  name = 'RefreshSessionsUserIndex1796049024822';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE INDEX "IDX_a7ab4fd82c654c85b9de53d971" ON "refresh_sessions" ("user_id")
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DROP INDEX "public"."IDX_a7ab4fd82c654c85b9de53d971"
        `);
  }
}
