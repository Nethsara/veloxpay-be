import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Repository, Between } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Transfer, TransferStatus, TransferType } from './entities/transfer.entity';
import { User } from '../users/entities/user.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { AuditLog, AuditAction, AuditEntity } from '../../common/entities/audit-log.entity';
import { SolanaService } from '../../providers/solana/solana.service';
import { KycService } from '../kyc/kyc.service';
import { ComplianceService } from '../compliance/compliance.service';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { TransferQueryDto } from './dto/transfer-query.dto';
import { PaginatedResponseDto } from '@/common/dto/pagination.dto';

@Injectable()
export class TransfersService {
  private readonly logger = new Logger(TransfersService.name);

  constructor(
    @InjectRepository(Transfer)
    private transferRepository: Repository<Transfer>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    @InjectQueue('transfer-confirmation')
    private transferConfirmationQueue: Queue,
    private solanaService: SolanaService,
    private kycService: KycService,
    private complianceService: ComplianceService,
  ) {}

  async createTransfer(
    senderUserId: string,
    createTransferDto: CreateTransferDto,
    idempotencyKey?: string,
  ): Promise<Transfer> {
    const { recipientAddress, amount, reference, memo } = createTransferDto;

    // Check for duplicate request using idempotency key
    if (idempotencyKey) {
      const existingTransfer = await this.transferRepository.findOne({
        where: { metadata: { idempotencyKey } },
      });
      if (existingTransfer) {
        return existingTransfer;
      }
    }

    // Get sender's default wallet
    const senderWallet = await this.walletRepository.findOne({
      where: { userId: senderUserId, isActive: true },
      order: { createdAt: 'ASC' },
    });

    if (!senderWallet) {
      throw new BadRequestException('No active wallet found');
    }

    // Check if recipient is an internal user
    const recipientWallet = await this.walletRepository.findOne({
      where: { solanaPublicKey: recipientAddress, isActive: true },
    });

    const transferType = recipientWallet ? TransferType.INTERNAL : TransferType.EXTERNAL;

    // Calculate fee
    const feeAmount = this.calculateFee(amount);

    // Check KYC requirements
    await this.checkKycRequirements(senderUserId, amount);

    // Check compliance
    await this.complianceService.runComplianceChecks(senderUserId, amount, recipientAddress);

    // Check balance
    const walletBalances = await this.solanaService.getWalletBalances(
      senderWallet.solanaPublicKey,
      senderWallet.associatedUsdcAddress,
    );

    if (walletBalances.usdcBalance < amount + feeAmount) {
      throw new BadRequestException('Insufficient USDC balance');
    }

    // Create transfer record
    const transfer = this.transferRepository.create({
      reference: reference || `TXN-${Date.now()}-${uuidv4().slice(0, 8)}`,
      senderUserId,
      recipientUserId: recipientWallet?.userId,
      senderWalletId: senderWallet.id,
      recipientWalletId: recipientWallet?.id,
      recipientAddress,
      amount,
      feeAmount,
      type: transferType,
      status: TransferStatus.PENDING,
      memo,
      initiatedAt: new Date(),
      metadata: idempotencyKey ? { idempotencyKey } : {},
    });

    const savedTransfer = await this.transferRepository.save(transfer);

    // Log audit event
    await this.createAuditLog(
      AuditAction.CREATE_TRANSFER,
      AuditEntity.TRANSFER,
      savedTransfer.id,
      { amount, recipientAddress, type: transferType },
      senderUserId,
    );

    this.logger.log(`Transfer created: ${savedTransfer.reference}`);

    // Process transfer asynchronously
    await this.processTransfer(savedTransfer.id);

    return savedTransfer;
  }

  async processTransfer(transferId: string): Promise<void> {
    const transfer = await this.transferRepository.findOne({
      where: { id: transferId },
      relations: ['senderWallet', 'recipientWallet'],
    });

    if (!transfer) {
      throw new NotFoundException('Transfer not found');
    }

    if (transfer.status !== TransferStatus.PENDING) {
      throw new BadRequestException('Transfer is not pending');
    }

    try {
      // Update status to submitted
      transfer.status = TransferStatus.SUBMITTED;
      transfer.submittedAt = new Date();
      await this.transferRepository.save(transfer);

      // Execute Solana transfer
      const result = await this.solanaService.transferUsdc({
        fromSecret: process.env.PLATFORM_WALLET_SECRET, // Using platform wallet for demo
        toPublicKey: transfer.recipientAddress,
        amount: transfer.amount,
      });

      // Update transfer with signature
      transfer.signature = result.signature;
      await this.transferRepository.save(transfer);

      // Queue confirmation job
      await this.transferConfirmationQueue.add(
        'confirm-transfer',
        { transferId, signature: result.signature },
        {
          delay: 5000, // Wait 5 seconds before first check
          attempts: 10,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );

      this.logger.log(`Transfer submitted: ${transfer.reference} - ${result.signature}`);
    } catch (error) {
      // Mark transfer as failed
      transfer.status = TransferStatus.FAILED;
      transfer.error = error.message;
      await this.transferRepository.save(transfer);

      this.logger.error(`Transfer failed: ${transfer.reference} - ${error.message}`);
      throw error;
    }
  }

  async confirmTransfer(transferId: string, signature: string): Promise<void> {
    const transfer = await this.transferRepository.findOne({
      where: { id: transferId },
    });

    if (!transfer) {
      throw new NotFoundException('Transfer not found');
    }

    if (transfer.status === TransferStatus.CONFIRMED) {
      return; // Already confirmed
    }

    try {
      const isConfirmed = await this.solanaService.isTransactionConfirmed(signature);

      if (isConfirmed) {
        transfer.status = TransferStatus.CONFIRMED;
        transfer.confirmedAt = new Date();
        await this.transferRepository.save(transfer);

        // Log audit event
        await this.createAuditLog(
          AuditAction.CONFIRM_TRANSFER,
          AuditEntity.TRANSFER,
          transfer.id,
          { signature },
          transfer.senderUserId,
        );

        this.logger.log(`Transfer confirmed: ${transfer.reference}`);
      } else {
        // Transaction not yet confirmed, will be retried by the queue
        throw new Error('Transaction not yet confirmed');
      }
    } catch (error) {
      if (error.message === 'Transaction not yet confirmed') {
        throw error; // Let the queue retry
      }

      // Mark as failed after max retries
      transfer.status = TransferStatus.FAILED;
      transfer.error = error.message;
      await this.transferRepository.save(transfer);

      this.logger.error(`Transfer confirmation failed: ${transfer.reference} - ${error.message}`);
    }
  }

  async cancelTransfer(transferId: string, userId: string): Promise<Transfer> {
    const transfer = await this.transferRepository.findOne({
      where: { id: transferId, senderUserId: userId },
    });

    if (!transfer) {
      throw new NotFoundException('Transfer not found');
    }

    if (transfer.status !== TransferStatus.PENDING) {
      throw new BadRequestException('Only pending transfers can be cancelled');
    }

    transfer.status = TransferStatus.CANCELLED;
    transfer.cancelledAt = new Date();
    const updatedTransfer = await this.transferRepository.save(transfer);

    // Log audit event
    await this.createAuditLog(
      AuditAction.CANCEL_TRANSFER,
      AuditEntity.TRANSFER,
      transfer.id,
      {},
      userId,
    );

    this.logger.log(`Transfer cancelled: ${transfer.reference}`);

    return updatedTransfer;
  }

  async getTransfers(
    query: TransferQueryDto,
    userId?: string,
  ): Promise<PaginatedResponseDto<Transfer>> {
    const { page = 1, limit = 20, status, senderUserId, recipientUserId, from, to } = query;

    const whereCondition: any = {};

    if (userId) {
      whereCondition.senderUserId = userId;
    }

    if (status) {
      whereCondition.status = status;
    }

    if (senderUserId) {
      whereCondition.senderUserId = senderUserId;
    }

    if (recipientUserId) {
      whereCondition.recipientUserId = recipientUserId;
    }

    if (from && to) {
      whereCondition.createdAt = Between(new Date(from), new Date(to));
    }

    const [transfers, total] = await this.transferRepository.findAndCount({
      where: whereCondition,
      relations: ['senderUser', 'recipientUser', 'senderWallet', 'recipientWallet'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return new PaginatedResponseDto(transfers, total, page, limit);
  }

  async getTransferById(id: string, userId?: string): Promise<Transfer> {
    const whereCondition: any = { id };
    if (userId) {
      whereCondition.senderUserId = userId;
    }

    const transfer = await this.transferRepository.findOne({
      where: whereCondition,
      relations: [
        'senderUser',
        'recipientUser',
        'senderWallet',
        'recipientWallet',
        'complianceEvents',
      ],
    });

    if (!transfer) {
      throw new NotFoundException('Transfer not found');
    }

    return transfer;
  }

  private calculateFee(amount: number): number {
    const feeBps = parseInt(process.env.PLATFORM_FEE_BPS || '25');
    return (amount * feeBps) / 10000;
  }

  private async checkKycRequirements(userId: string, amount: number): Promise<void> {
    const kycThreshold = parseFloat(process.env.KYC_REQUIRED_THRESHOLD || '1000');

    if (amount >= kycThreshold) {
      const isKycApproved = await this.kycService.isKycApproved(userId);
      if (!isKycApproved) {
        throw new BadRequestException('KYC verification required for this transfer amount');
      }
    }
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
