import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTransactions1749750000000 implements MigrationInterface {
  name = 'CreateTransactions1749750000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "date" date NOT NULL,
        "merchant" character varying(255) NOT NULL,
        "amount" numeric(10,2) NOT NULL,
        "category" character varying(100) NOT NULL,
        "account" character varying(100) NOT NULL,
        "description" text,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_transactions" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_date" ON "transactions" ("date")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_category" ON "transactions" ("category")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_transactions_category"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_transactions_date"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
  }
}
