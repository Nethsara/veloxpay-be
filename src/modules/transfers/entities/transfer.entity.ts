import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Wallet } from '../../wallets/entities/wallet.entity';
import { ComplianceEvent } from '../../compliance/entities/compliance-event.entity';

export enum TransferStatus {
  PENDING = 'PENDING',
  SUBMITTED = 'SUBMITTED',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum TransferType {
  INTERNAL = 'INTERNAL',
  EXTERNAL = 'EXTERNAL',
}

@Entity('transfers')
@Index(['reference'], { unique: true })
@Index(['senderUserId'])
@Index(['recipientUserId'])
@Index(['status'])
@Index(['initiatedAt'])
export class Transfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  reference: string;

  @Column()
  senderUserId: string;

  @Column({ nullable: true })
  recipientUserId: string;

  @Column()
  senderWalletId: string;

  @Column({ nullable: true })
  recipientWalletId: string;

  @Column()
  recipientAddress: string;

  @Column({ type: 'decimal', precision: 20, scale: 6 })
  amount: number;

  @Column({ type: 'decimal', precision: 20, scale: 6 })
  feeAmount: number;

  @Column({
    type: 'enum',
    enum: TransferStatus,
    default: TransferStatus.PENDING,
  })
  status: TransferStatus;

  @Column({
    type: 'enum',
    enum: TransferType,
    default: TransferType.EXTERNAL,
  })
  type: TransferType;

  @Column({ nullable: true })
  signature: string;

  @Column({ type: 'text', nullable: true })
  error: string;

  @Column({ nullable: true })
  memo: string;

  @Column({ nullable: true })
  initiatedAt: Date;

  @Column({ nullable: true })
  submittedAt: Date;

  @Column({ nullable: true })
  confirmedAt: Date;

  @Column({ nullable: true })
  cancelledAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.sentTransfers)
  @JoinColumn({ name: 'senderUserId' })
  senderUser: User;

  @ManyToOne(() => User, (user) => user.receivedTransfers, { nullable: true })
  @JoinColumn({ name: 'recipientUserId' })
  recipientUser: User;

  @ManyToOne(() => Wallet, (wallet) => wallet.sentTransfers)
  @JoinColumn({ name: 'senderWalletId' })
  senderWallet: Wallet;

  @ManyToOne(() => Wallet, (wallet) => wallet.receivedTransfers, { nullable: true })
  @JoinColumn({ name: 'recipientWalletId' })
  recipientWallet: Wallet;

  @OneToMany(() => ComplianceEvent, (event) => event.transfer)
  complianceEvents: ComplianceEvent[];

  // Virtual properties
  get totalAmount(): number {
    return this.amount + this.feeAmount;
  }

  get isCompleted(): boolean {
    return this.status === TransferStatus.CONFIRMED;
  }

  get isFailed(): boolean {
    return this.status === TransferStatus.FAILED;
  }

  get isPending(): boolean {
    return this.status === TransferStatus.PENDING;
  }
}
