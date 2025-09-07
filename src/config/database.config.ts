import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';
import { User } from '../modules/users/entities/user.entity';
import { KycProfile } from '../modules/kyc/entities/kyc-profile.entity';
import { Wallet } from '../modules/wallets/entities/wallet.entity';
import { Transfer } from '../modules/transfers/entities/transfer.entity';
import { ComplianceEvent } from '../modules/compliance/entities/compliance-event.entity';
import { AuditLog } from '../common/entities/audit-log.entity';

@Injectable()
export class DatabaseConfig implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      host: this.configService.get<string>('DB_HOST'),
      port: this.configService.get<number>('DB_PORT'),
      username: this.configService.get<string>('DB_USER'),
      password: this.configService.get<string>('DB_PASS'),
      database: this.configService.get<string>('DB_NAME'),
      entities: [User, KycProfile, Wallet, Transfer, ComplianceEvent, AuditLog],
      synchronize: this.configService.get<string>('NODE_ENV') === 'development',
      logging: this.configService.get<string>('NODE_ENV') === 'development',
      migrations: ['dist/database/migrations/*.js'],
      migrationsRun: true,
      ssl: this.configService.get<string>('NODE_ENV') === 'production' ? {
        rejectUnauthorized: false,
      } : false,
    };
  }
}

