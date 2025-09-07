import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KycProfile, KycStatus } from './entities/kyc-profile.entity';
import { User } from '../users/entities/user.entity';
import { AuditLog, AuditAction, AuditEntity } from '../../common/entities/audit-log.entity';
import { SubmitKycDto } from './dto/submit-kyc.dto';
import { ReviewKycDto } from './dto/review-kyc.dto';

@Injectable()
export class KycService {
  private readonly logger = new Logger(KycService.name);

  constructor(
    @InjectRepository(KycProfile)
    private kycProfileRepository: Repository<KycProfile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async submitKyc(userId: string, submitKycDto: SubmitKycDto): Promise<KycProfile> {
    // Check if user already has a pending or approved KYC
    const existingKyc = await this.kycProfileRepository.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    if (existingKyc && existingKyc.status === KycStatus.PENDING) {
      throw new BadRequestException('KYC submission is already pending review');
    }

    if (existingKyc && existingKyc.status === KycStatus.APPROVED) {
      throw new BadRequestException('KYC is already approved');
    }

    // Create new KYC profile
    const kycProfile = this.kycProfileRepository.create({
      userId,
      ...submitKycDto,
      dateOfBirth: new Date(submitKycDto.dateOfBirth),
      status: KycStatus.PENDING,
    });

    const savedKycProfile = await this.kycProfileRepository.save(kycProfile);

    // Log audit event
    await this.createAuditLog(
      AuditAction.SUBMIT_KYC,
      AuditEntity.KYC_PROFILE,
      savedKycProfile.id,
      { documentType: submitKycDto.documentType },
      userId,
    );

    this.logger.log(`KYC submitted for user: ${userId}`);

    return savedKycProfile;
  }

  async getKycStatus(userId: string): Promise<KycProfile | null> {
    return this.kycProfileRepository.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async reviewKyc(
    userId: string,
    reviewKycDto: ReviewKycDto,
    reviewerId: string,
  ): Promise<KycProfile> {
    const kycProfile = await this.kycProfileRepository.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    if (!kycProfile) {
      throw new NotFoundException('KYC profile not found');
    }

    if (kycProfile.status !== KycStatus.PENDING) {
      throw new BadRequestException('KYC is not pending review');
    }

    // Update KYC status
    kycProfile.status = reviewKycDto.status;
    kycProfile.notes = reviewKycDto.notes;
    kycProfile.reviewedBy = reviewerId;
    kycProfile.reviewedAt = new Date();

    const updatedKycProfile = await this.kycProfileRepository.save(kycProfile);

    // Log audit event
    const auditAction = reviewKycDto.status === KycStatus.APPROVED 
      ? AuditAction.APPROVE_KYC 
      : AuditAction.REJECT_KYC;

    await this.createAuditLog(
      auditAction,
      AuditEntity.KYC_PROFILE,
      updatedKycProfile.id,
      { status: reviewKycDto.status, notes: reviewKycDto.notes },
      reviewerId,
    );

    this.logger.log(`KYC ${reviewKycDto.status.toLowerCase()} for user: ${userId}`);

    return updatedKycProfile;
  }

  async getPendingKycProfiles(page: number = 1, limit: number = 20): Promise<{ profiles: KycProfile[]; total: number }> {
    const [profiles, total] = await this.kycProfileRepository.findAndCount({
      where: { status: KycStatus.PENDING },
      relations: ['user'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'ASC' },
    });

    return { profiles, total };
  }

  async getKycProfileById(id: string): Promise<KycProfile> {
    const kycProfile = await this.kycProfileRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!kycProfile) {
      throw new NotFoundException('KYC profile not found');
    }

    return kycProfile;
  }

  async isKycApproved(userId: string): Promise<boolean> {
    const kycProfile = await this.getKycStatus(userId);
    return kycProfile?.status === KycStatus.APPROVED;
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

