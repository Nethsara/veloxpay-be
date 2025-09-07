import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Transfer } from '../../transfers/entities/transfer.entity';

export enum ComplianceEventType {
  KYC_CHECK = 'KYC_CHECK',
  SANCTION_SCREEN = 'SANCTION_SCREEN',
  LARGE_TX_REVIEW = 'LARGE_TX_REVIEW',
  AML_CHECK = 'AML_CHECK',
  GEO_BLOCK = 'GEO_BLOCK',
}

export enum ComplianceResult {
  PASS = 'PASS',
  REVIEW = 'REVIEW',
  FAIL = 'FAIL',
}

@Entity('compliance_events')
@Index(['transferId'])
@Index(['eventType'])
@Index(['result'])
@Index(['createdAt'])
export class ComplianceEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  transferId: string;

  @Column({
    type: 'enum',
    enum: ComplianceEventType,
  })
  eventType: ComplianceEventType;

  @Column({
    type: 'enum',
    enum: ComplianceResult,
  })
  result: ComplianceResult;

  @Column({ type: 'jsonb', nullable: true })
  details: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  reviewedBy: string;

  @Column({ nullable: true })
  reviewedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Transfer, (transfer) => transfer.complianceEvents)
  @JoinColumn({ name: 'transferId' })
  transfer: Transfer;
}

