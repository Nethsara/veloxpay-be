import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AdminStatsDto } from './dto/admin-stats.dto';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/types/user.types';
import { KycProfile } from '../kyc/entities/kyc-profile.entity';
import { Transfer } from '../transfers/entities/transfer.entity';
import { AuditLog } from '../../common/entities/audit-log.entity';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth('JWT-auth')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats/overview')
  @ApiOperation({ summary: 'Get overview statistics' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully', type: AdminStatsDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getOverviewStats(): Promise<AdminStatsDto> {
    return this.adminService.getOverviewStats();
  }

  @Get('kyc/queue')
  @ApiOperation({ summary: 'Get pending KYC profiles' })
  @ApiResponse({ status: 200, description: 'KYC queue retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getKycQueue(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<KycProfile>> {
    const { profiles, total } = await this.adminService.getKycQueue(
      paginationQuery.page,
      paginationQuery.limit,
    );

    return new PaginatedResponseDto(profiles, total, paginationQuery.page, paginationQuery.limit);
  }

  @Get('transfers/recent')
  @ApiOperation({ summary: 'Get recent transfers' })
  @ApiResponse({ status: 200, description: 'Recent transfers retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getRecentTransfers(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<Transfer>> {
    const { transfers, total } = await this.adminService.getRecentTransfers(
      paginationQuery.page,
      paginationQuery.limit,
    );

    return new PaginatedResponseDto(transfers, total, paginationQuery.page, paginationQuery.limit);
  }

  @Get('transfers/failed')
  @ApiOperation({ summary: 'Get failed transfers' })
  @ApiResponse({ status: 200, description: 'Failed transfers retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getFailedTransfers(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<Transfer>> {
    const { transfers, total } = await this.adminService.getFailedTransfers(
      paginationQuery.page,
      paginationQuery.limit,
    );

    return new PaginatedResponseDto(transfers, total, paginationQuery.page, paginationQuery.limit);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit logs' })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getAuditLogs(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<AuditLog>> {
    const { logs, total } = await this.adminService.getAuditLogs(
      paginationQuery.page,
      paginationQuery.limit,
    );

    return new PaginatedResponseDto(logs, total, paginationQuery.page, paginationQuery.limit);
  }

  @Get('stats/daily')
  @ApiOperation({ summary: 'Get daily statistics' })
  @ApiResponse({ status: 200, description: 'Daily statistics retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getDailyStats(
    @Query('days') days: number = 30,
  ): Promise<Array<{
    date: string;
    transfers: number;
    volume: number;
    fees: number;
  }>> {
    return this.adminService.getDailyStats(days);
  }
}

