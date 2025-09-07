import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ComplianceEvent, ComplianceEventType, ComplianceResult } from './entities/compliance-event.entity';
import { Transfer } from '../transfers/entities/transfer.entity';

@Injectable()
export class ComplianceService {
  private readonly logger = new Logger(ComplianceService.name);

  constructor(
    @InjectRepository(ComplianceEvent)
    private complianceEventRepository: Repository<ComplianceEvent>,
    @InjectRepository(Transfer)
    private transferRepository: Repository<Transfer>,
  ) {}

  async runComplianceChecks(
    senderUserId: string,
    amount: number,
    recipientAddress: string,
  ): Promise<void> {
    // This is a simulation - in production, you would integrate with real compliance services
    this.logger.log(`Running compliance checks for transfer: ${amount} USDC to ${recipientAddress}`);

    // Simulate KYC check
    await this.performKycCheck(senderUserId, amount);

    // Simulate sanction screening
    await this.performSanctionScreening(recipientAddress);

    // Simulate AML check for large amounts
    if (amount > 10000) {
      await this.performAmlCheck(senderUserId, amount);
    }
  }

  private async performKycCheck(userId: string, amount: number): Promise<void> {
    // Simulate KYC check - in production, this would check against KYC service
    const result = ComplianceResult.PASS; // Always pass in simulation
    
    await this.createComplianceEvent(
      null, // Will be set when transfer is created
      ComplianceEventType.KYC_CHECK,
      result,
      { userId, amount, checkType: 'automated' },
    );
  }

  private async performSanctionScreening(address: string): Promise<void> {
    // Simulate sanction screening - in production, this would check against OFAC/Sanctions lists
    const result = ComplianceResult.PASS; // Always pass in simulation
    
    await this.createComplianceEvent(
      null, // Will be set when transfer is created
      ComplianceEventType.SANCTION_SCREEN,
      result,
      { address, checkType: 'automated' },
    );
  }

  private async performAmlCheck(userId: string, amount: number): Promise<void> {
    // Simulate AML check for large amounts
    const result = amount > 50000 ? ComplianceResult.REVIEW : ComplianceResult.PASS;
    
    await this.createComplianceEvent(
      null, // Will be set when transfer is created
      ComplianceEventType.AML_CHECK,
      result,
      { userId, amount, checkType: 'automated' },
    );
  }

  async createComplianceEvent(
    transferId: string | null,
    eventType: ComplianceEventType,
    result: ComplianceResult,
    details: Record<string, any>,
    notes?: string,
  ): Promise<ComplianceEvent> {
    const complianceEvent = this.complianceEventRepository.create({
      transferId,
      eventType,
      result,
      details,
      notes,
    });

    return this.complianceEventRepository.save(complianceEvent);
  }

  async getComplianceEvents(transferId: string): Promise<ComplianceEvent[]> {
    return this.complianceEventRepository.find({
      where: { transferId },
      order: { createdAt: 'ASC' },
    });
  }

  async updateComplianceEvent(
    eventId: string,
    result: ComplianceResult,
    notes?: string,
    reviewedBy?: string,
  ): Promise<ComplianceEvent> {
    const event = await this.complianceEventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new Error('Compliance event not found');
    }

    event.result = result;
    event.notes = notes;
    event.reviewedBy = reviewedBy;
    event.reviewedAt = new Date();

    return this.complianceEventRepository.save(event);
  }
}

