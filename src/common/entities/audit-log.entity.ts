import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum AuditAction {
  CREATE_USER = 'CREATE_USER',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  CREATE_WALLET = 'CREATE_WALLET',
  CREATE_TRANSFER = 'CREATE_TRANSFER',
  CONFIRM_TRANSFER = 'CONFIRM_TRANSFER',
  CANCEL_TRANSFER = 'CANCEL_TRANSFER',
  SUBMIT_KYC = 'SUBMIT_KYC',
  APPROVE_KYC = 'APPROVE_KYC',
  REJECT_KYC = 'REJECT_KYC',
  UPDATE_USER = 'UPDATE_USER',
  SUSPEND_USER = 'SUSPEND_USER',
}

export enum AuditEntity {
  USER = 'USER',
  WALLET = 'WALLET',
  TRANSFER = 'TRANSFER',
  KYC_PROFILE = 'KYC_PROFILE',
}

@Entity('audit_logs')
@Index(['actorUserId', 'createdAt'])
@Index(['entity', 'entityId', 'createdAt'])
@Index(['action', 'createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  actorUserId: string;

  @Column({
    type: 'enum',
    enum: AuditAction,
  })
  action: AuditAction;

  @Column({
    type: 'enum',
    enum: AuditEntity,
  })
  entity: AuditEntity;

  @Column()
  entityId: string;

  @Column({ type: 'jsonb', nullable: true })
  meta: Record<string, any>;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

