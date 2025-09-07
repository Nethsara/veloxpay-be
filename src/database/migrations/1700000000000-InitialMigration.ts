import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1700000000000 implements MigrationInterface {
  name = 'InitialMigration1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "passwordHash" character varying NOT NULL,
        "role" character varying NOT NULL DEFAULT 'USER',
        "status" character varying NOT NULL DEFAULT 'ACTIVE',
        "firstName" character varying,
        "lastName" character varying,
        "phoneNumber" character varying,
        "emailVerified" boolean NOT NULL DEFAULT false,
        "lastLoginAt" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id")
      )
    `);

    // Create kyc_profiles table
    await queryRunner.query(`
      CREATE TABLE "kyc_profiles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "firstName" character varying NOT NULL,
        "lastName" character varying NOT NULL,
        "dateOfBirth" date NOT NULL,
        "nationality" character varying NOT NULL,
        "documentType" character varying NOT NULL,
        "documentNumber" character varying NOT NULL,
        "status" character varying NOT NULL DEFAULT 'PENDING',
        "notes" text,
        "reviewedBy" character varying,
        "reviewedAt" TIMESTAMP,
        "documentUrls" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_kyc_profiles_id" PRIMARY KEY ("id")
      )
    `);

    // Create wallets table
    await queryRunner.query(`
      CREATE TABLE "wallets" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "solanaPublicKey" character varying NOT NULL,
        "associatedUsdcAddress" character varying NOT NULL,
        "label" character varying,
        "isActive" boolean NOT NULL DEFAULT true,
        "balance" numeric(20,6) NOT NULL DEFAULT '0',
        "pendingBalance" numeric(20,6) NOT NULL DEFAULT '0',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_wallets_solanaPublicKey" UNIQUE ("solanaPublicKey"),
        CONSTRAINT "UQ_wallets_associatedUsdcAddress" UNIQUE ("associatedUsdcAddress"),
        CONSTRAINT "PK_wallets_id" PRIMARY KEY ("id")
      )
    `);

    // Create transfers table
    await queryRunner.query(`
      CREATE TABLE "transfers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "reference" character varying NOT NULL,
        "senderUserId" uuid NOT NULL,
        "recipientUserId" uuid,
        "senderWalletId" uuid NOT NULL,
        "recipientWalletId" uuid,
        "recipientAddress" character varying NOT NULL,
        "amount" numeric(20,6) NOT NULL,
        "feeAmount" numeric(20,6) NOT NULL,
        "status" character varying NOT NULL DEFAULT 'PENDING',
        "type" character varying NOT NULL DEFAULT 'EXTERNAL',
        "signature" character varying,
        "error" text,
        "reference" character varying,
        "memo" character varying,
        "initiatedAt" TIMESTAMP,
        "submittedAt" TIMESTAMP,
        "confirmedAt" TIMESTAMP,
        "cancelledAt" TIMESTAMP,
        "metadata" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_transfers_reference" UNIQUE ("reference"),
        CONSTRAINT "PK_transfers_id" PRIMARY KEY ("id")
      )
    `);

    // Create compliance_events table
    await queryRunner.query(`
      CREATE TABLE "compliance_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "transferId" uuid NOT NULL,
        "eventType" character varying NOT NULL,
        "result" character varying NOT NULL,
        "details" jsonb,
        "notes" text,
        "reviewedBy" character varying,
        "reviewedAt" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_compliance_events_id" PRIMARY KEY ("id")
      )
    `);

    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "actorUserId" character varying,
        "action" character varying NOT NULL,
        "entity" character varying NOT NULL,
        "entityId" character varying NOT NULL,
        "meta" jsonb,
        "ipAddress" character varying,
        "userAgent" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id")
      )
    `);

    // Create indexes
    await queryRunner.query(`CREATE INDEX "IDX_kyc_profiles_userId" ON "kyc_profiles" ("userId")`);
    await queryRunner.query(`CREATE INDEX "IDX_kyc_profiles_status" ON "kyc_profiles" ("status")`);
    await queryRunner.query(`CREATE INDEX "IDX_wallets_userId" ON "wallets" ("userId")`);
    await queryRunner.query(`CREATE INDEX "IDX_transfers_senderUserId" ON "transfers" ("senderUserId")`);
    await queryRunner.query(`CREATE INDEX "IDX_transfers_recipientUserId" ON "transfers" ("recipientUserId")`);
    await queryRunner.query(`CREATE INDEX "IDX_transfers_status" ON "transfers" ("status")`);
    await queryRunner.query(`CREATE INDEX "IDX_transfers_initiatedAt" ON "transfers" ("initiatedAt")`);
    await queryRunner.query(`CREATE INDEX "IDX_compliance_events_transferId" ON "compliance_events" ("transferId")`);
    await queryRunner.query(`CREATE INDEX "IDX_audit_logs_actorUserId_createdAt" ON "audit_logs" ("actorUserId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "IDX_audit_logs_entity_entityId_createdAt" ON "audit_logs" ("entity", "entityId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "IDX_audit_logs_action_createdAt" ON "audit_logs" ("action", "createdAt")`);

    // Add foreign key constraints
    await queryRunner.query(`ALTER TABLE "kyc_profiles" ADD CONSTRAINT "FK_kyc_profiles_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "wallets" ADD CONSTRAINT "FK_wallets_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "transfers" ADD CONSTRAINT "FK_transfers_senderUserId" FOREIGN KEY ("senderUserId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "transfers" ADD CONSTRAINT "FK_transfers_recipientUserId" FOREIGN KEY ("recipientUserId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "transfers" ADD CONSTRAINT "FK_transfers_senderWalletId" FOREIGN KEY ("senderWalletId") REFERENCES "wallets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "transfers" ADD CONSTRAINT "FK_transfers_recipientWalletId" FOREIGN KEY ("recipientWalletId") REFERENCES "wallets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "compliance_events" ADD CONSTRAINT "FK_compliance_events_transferId" FOREIGN KEY ("transferId") REFERENCES "transfers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(`ALTER TABLE "compliance_events" DROP CONSTRAINT "FK_compliance_events_transferId"`);
    await queryRunner.query(`ALTER TABLE "transfers" DROP CONSTRAINT "FK_transfers_recipientWalletId"`);
    await queryRunner.query(`ALTER TABLE "transfers" DROP CONSTRAINT "FK_transfers_senderWalletId"`);
    await queryRunner.query(`ALTER TABLE "transfers" DROP CONSTRAINT "FK_transfers_recipientUserId"`);
    await queryRunner.query(`ALTER TABLE "transfers" DROP CONSTRAINT "FK_transfers_senderUserId"`);
    await queryRunner.query(`ALTER TABLE "wallets" DROP CONSTRAINT "FK_wallets_userId"`);
    await queryRunner.query(`ALTER TABLE "kyc_profiles" DROP CONSTRAINT "FK_kyc_profiles_userId"`);

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_audit_logs_action_createdAt"`);
    await queryRunner.query(`DROP INDEX "IDX_audit_logs_entity_entityId_createdAt"`);
    await queryRunner.query(`DROP INDEX "IDX_audit_logs_actorUserId_createdAt"`);
    await queryRunner.query(`DROP INDEX "IDX_compliance_events_transferId"`);
    await queryRunner.query(`DROP INDEX "IDX_transfers_initiatedAt"`);
    await queryRunner.query(`DROP INDEX "IDX_transfers_status"`);
    await queryRunner.query(`DROP INDEX "IDX_transfers_recipientUserId"`);
    await queryRunner.query(`DROP INDEX "IDX_transfers_senderUserId"`);
    await queryRunner.query(`DROP INDEX "IDX_wallets_userId"`);
    await queryRunner.query(`DROP INDEX "IDX_kyc_profiles_status"`);
    await queryRunner.query(`DROP INDEX "IDX_kyc_profiles_userId"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TABLE "compliance_events"`);
    await queryRunner.query(`DROP TABLE "transfers"`);
    await queryRunner.query(`DROP TABLE "wallets"`);
    await queryRunner.query(`DROP TABLE "kyc_profiles"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}

