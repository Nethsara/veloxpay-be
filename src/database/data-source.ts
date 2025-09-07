import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { User } from '../modules/users/entities/user.entity';
import { KycProfile } from '../modules/kyc/entities/kyc-profile.entity';
import { Wallet } from '../modules/wallets/entities/wallet.entity';
import { Transfer } from '../modules/transfers/entities/transfer.entity';
import { ComplianceEvent } from '../modules/compliance/entities/compliance-event.entity';
import { AuditLog } from '../common/entities/audit-log.entity';

config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'velox',
  password: process.env.DB_PASS || 'velox',
  database: process.env.DB_NAME || 'veloxpay',
  entities: [User, KycProfile, Wallet, Transfer, ComplianceEvent, AuditLog],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});

