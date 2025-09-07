import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet } from './entities/wallet.entity';
import { User } from '../users/entities/user.entity';
import { AuditLog, AuditAction, AuditEntity } from '../../common/entities/audit-log.entity';
import { SolanaService } from '../../providers/solana/solana.service';
import { CreateWalletDto } from './dto/create-wallet.dto';

@Injectable()
export class WalletsService {
  private readonly logger = new Logger(WalletsService.name);

  constructor(
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    private solanaService: SolanaService,
  ) {}

  async createWallet(userId: string, createWalletDto: CreateWalletDto): Promise<Wallet> {
    const { publicKey, label } = createWalletDto;

    // Validate Solana public key
    if (!this.solanaService.isValidPublicKey(publicKey)) {
      throw new BadRequestException('Invalid Solana public key');
    }

    // Check if wallet already exists
    const existingWallet = await this.walletRepository.findOne({
      where: { solanaPublicKey: publicKey },
    });

    if (existingWallet) {
      throw new BadRequestException('Wallet with this public key already exists');
    }

    // Check if user already has this wallet
    const userWallet = await this.walletRepository.findOne({
      where: { userId, solanaPublicKey: publicKey },
    });

    if (userWallet) {
      throw new BadRequestException('You already have this wallet linked');
    }

    // Get or create associated USDC token account
    const associatedUsdcAddress = await this.solanaService.getOrCreateAssociatedTokenAccount(
      new (await import('@solana/web3.js')).PublicKey(publicKey),
    );

    // Create wallet
    const wallet = this.walletRepository.create({
      userId,
      solanaPublicKey: publicKey,
      associatedUsdcAddress,
      label: label || `Wallet ${publicKey.slice(0, 8)}...`,
      isActive: true,
      balance: 0,
      pendingBalance: 0,
    });

    const savedWallet = await this.walletRepository.save(wallet);

    // Log audit event
    await this.createAuditLog(
      AuditAction.CREATE_WALLET,
      AuditEntity.WALLET,
      savedWallet.id,
      { publicKey, associatedUsdcAddress },
      userId,
    );

    this.logger.log(`Wallet created for user ${userId}: ${publicKey}`);

    return savedWallet;
  }

  async getUserWallets(userId: string): Promise<Wallet[]> {
    return this.walletRepository.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getWalletById(id: string, userId?: string): Promise<Wallet> {
    const whereCondition: any = { id };
    if (userId) {
      whereCondition.userId = userId;
    }

    const wallet = await this.walletRepository.findOne({ where: whereCondition });
    if (!wallet) {
      throw new BadRequestException('Wallet not found');
    }

    return wallet;
  }

  async updateWalletBalance(walletId: string, balance: number, pendingBalance: number = 0): Promise<Wallet> {
    const wallet = await this.getWalletById(walletId);
    
    wallet.balance = balance;
    wallet.pendingBalance = pendingBalance;
    
    return this.walletRepository.save(wallet);
  }

  async deactivateWallet(walletId: string, userId: string): Promise<Wallet> {
    const wallet = await this.getWalletById(walletId, userId);
    
    wallet.isActive = false;
    const updatedWallet = await this.walletRepository.save(wallet);

    // Log audit event
    await this.createAuditLog(
      AuditAction.UPDATE_USER, // Using generic action for wallet deactivation
      AuditEntity.WALLET,
      walletId,
      { action: 'deactivated' },
      userId,
    );

    this.logger.log(`Wallet deactivated: ${walletId}`);

    return updatedWallet;
  }

  async getWalletBalances(walletId: string): Promise<{ solBalance: number; usdcBalance: number }> {
    const wallet = await this.getWalletById(walletId);
    
    return this.solanaService.getWalletBalances(
      wallet.solanaPublicKey,
      wallet.associatedUsdcAddress,
    );
  }

  private async createAuditLog(
    action: AuditAction,
    entity: AuditEntity,
    entityId: string,
    meta: Record<string, any>,
    actorUserId: string,
  ): Promise<void> {
    const auditLog = this.auditLogRepository.create({
      action,
      entity,
      entityId,
      meta,
      actorUserId,
    });

    await this.auditLogRepository.save(auditLog);
  }
}

