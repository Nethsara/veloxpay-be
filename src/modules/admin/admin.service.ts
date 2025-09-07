import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { User, UserStatus } from '../users/entities/user.entity';
import { Transfer, TransferStatus } from '../transfers/entities/transfer.entity';
import { KycProfile, KycStatus } from '../kyc/entities/kyc-profile.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { AuditLog } from '../../common/entities/audit-log.entity';
import { AdminStatsDto } from './dto/admin-stats.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Transfer)
    private transferRepository: Repository<Transfer>,
    @InjectRepository(KycProfile)
    private kycProfileRepository: Repository<KycProfile>,
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async getOverviewStats(): Promise<AdminStatsDto> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get basic counts
    const [
      totalUsers,
      activeUsers,
      totalTransfers,
      pendingKyc,
      failedTransfers,
    ] = await Promise.all([
      this.userRepository.count(),
      this.userRepository.count({ where: { status: UserStatus.ACTIVE } }),
      this.transferRepository.count(),
      this.kycProfileRepository.count({ where: { status: KycStatus.PENDING } }),
      this.transferRepository.count({ where: { status: TransferStatus.FAILED } }),
    ]);

    // Get volume and fees
    const volumeResult = await this.transferRepository
      .createQueryBuilder('transfer')
      .select('SUM(transfer.amount)', 'totalVolume')
      .addSelect('SUM(transfer.feeAmount)', 'totalFees')
      .where('transfer.status = :status', { status: TransferStatus.CONFIRMED })
      .getRawOne();

    // Get daily stats
    const dailyStats = await this.transferRepository
      .createQueryBuilder('transfer')
      .select('SUM(transfer.amount)', 'dailyVolume')
      .addSelect('COUNT(transfer.id)', 'dailyTransfers')
      .where('transfer.status = :status', { status: TransferStatus.CONFIRMED })
      .andWhere('transfer.createdAt >= :today', { today })
      .andWhere('transfer.createdAt < :tomorrow', { tomorrow })
      .getRawOne();

    return {
      totalUsers,
      activeUsers,
      totalTransfers,
      totalVolume: parseFloat(volumeResult?.totalVolume || '0'),
      totalFees: parseFloat(volumeResult?.totalFees || '0'),
      pendingKyc,
      failedTransfers,
      dailyVolume: parseFloat(dailyStats?.dailyVolume || '0'),
      dailyTransfers: parseInt(dailyStats?.dailyTransfers || '0'),
    };
  }

  async getKycQueue(page: number = 1, limit: number = 20): Promise<{ profiles: KycProfile[]; total: number }> {
    const [profiles, total] = await this.kycProfileRepository.findAndCount({
      where: { status: KycStatus.PENDING },
      relations: ['user'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'ASC' },
    });

    return { profiles, total };
  }

  async getRecentTransfers(page: number = 1, limit: number = 20): Promise<{ transfers: Transfer[]; total: number }> {
    const [transfers, total] = await this.transferRepository.findAndCount({
      relations: ['senderUser', 'recipientUser', 'senderWallet'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { transfers, total };
  }

  async getFailedTransfers(page: number = 1, limit: number = 20): Promise<{ transfers: Transfer[]; total: number }> {
    const [transfers, total] = await this.transferRepository.findAndCount({
      where: { status: TransferStatus.FAILED },
      relations: ['senderUser', 'senderWallet'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { transfers, total };
  }

  async getAuditLogs(page: number = 1, limit: number = 20): Promise<{ logs: AuditLog[]; total: number }> {
    const [logs, total] = await this.auditLogRepository.findAndCount({
      relations: ['actorUser'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { logs, total };
  }

  async getDailyStats(days: number = 30): Promise<Array<{
    date: string;
    transfers: number;
    volume: number;
    fees: number;
  }>> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const results = await this.transferRepository
      .createQueryBuilder('transfer')
      .select('DATE(transfer.createdAt)', 'date')
      .addSelect('COUNT(transfer.id)', 'transfers')
      .addSelect('SUM(transfer.amount)', 'volume')
      .addSelect('SUM(transfer.feeAmount)', 'fees')
      .where('transfer.createdAt >= :startDate', { startDate })
      .andWhere('transfer.createdAt <= :endDate', { endDate })
      .andWhere('transfer.status = :status', { status: TransferStatus.CONFIRMED })
      .groupBy('DATE(transfer.createdAt)')
      .orderBy('date', 'ASC')
      .getRawMany();

    return results.map(result => ({
      date: result.date,
      transfers: parseInt(result.transfers),
      volume: parseFloat(result.volume || '0'),
      fees: parseFloat(result.fees || '0'),
    }));
  }
}

