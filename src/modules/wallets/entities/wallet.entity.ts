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
import { Transfer } from '../../transfers/entities/transfer.entity';

@Entity('wallets')
@Index(['solanaPublicKey'], { unique: true })
@Index(['associatedUsdcAddress'], { unique: true })
@Index(['userId'])
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ unique: true })
  solanaPublicKey: string;

  @Column({ unique: true })
  associatedUsdcAddress: string;

  @Column({ nullable: true })
  label: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'decimal', precision: 20, scale: 6, default: 0 })
  balance: number;

  @Column({ type: 'decimal', precision: 20, scale: 6, default: 0 })
  pendingBalance: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.wallets)
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => Transfer, (transfer) => transfer.senderWallet)
  sentTransfers: Transfer[];

  @OneToMany(() => Transfer, (transfer) => transfer.recipientWallet)
  receivedTransfers: Transfer[];
}

