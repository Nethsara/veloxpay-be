import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserStatus } from './entities/user.entity';
import { AuditLog, AuditAction, AuditEntity } from '../../common/entities/audit-log.entity';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async updateProfile(userId: string, updateUserDto: UpdateUserDto, actorUserId?: string): Promise<User> {
    const user = await this.findById(userId);
    
    // Update user fields
    Object.assign(user, updateUserDto);
    const updatedUser = await this.userRepository.save(user);

    // Log audit event
    await this.createAuditLog(
      AuditAction.UPDATE_USER,
      AuditEntity.USER,
      userId,
      { updatedFields: Object.keys(updateUserDto) },
      actorUserId || userId,
    );

    this.logger.log(`User profile updated: ${user.email}`);

    return updatedUser;
  }

  async suspendUser(userId: string, actorUserId: string, reason?: string): Promise<User> {
    const user = await this.findById(userId);
    
    user.status = UserStatus.SUSPENDED;
    const updatedUser = await this.userRepository.save(user);

    // Log audit event
    await this.createAuditLog(
      AuditAction.SUSPEND_USER,
      AuditEntity.USER,
      userId,
      { reason },
      actorUserId,
    );

    this.logger.log(`User suspended: ${user.email}`);

    return updatedUser;
  }

  async activateUser(userId: string, actorUserId: string): Promise<User> {
    const user = await this.findById(userId);
    
    user.status = UserStatus.ACTIVE;
    const updatedUser = await this.userRepository.save(user);

    // Log audit event
    await this.createAuditLog(
      AuditAction.UPDATE_USER,
      AuditEntity.USER,
      userId,
      { status: 'ACTIVATED' },
      actorUserId,
    );

    this.logger.log(`User activated: ${user.email}`);

    return updatedUser;
  }

  async findAll(page: number = 1, limit: number = 20): Promise<{ users: User[]; total: number }> {
    const [users, total] = await this.userRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { users, total };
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

