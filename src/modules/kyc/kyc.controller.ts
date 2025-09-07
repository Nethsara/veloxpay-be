import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { KycService } from './kyc.service';
import { SubmitKycDto } from './dto/submit-kyc.dto';
import { ReviewKycDto } from './dto/review-kyc.dto';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/types/user.types';
import { KycProfile } from './entities/kyc-profile.entity';
import { User } from '../users/entities/user.entity';

@ApiTags('KYC')
@Controller('kyc')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Post()
  @ApiOperation({ summary: 'Submit KYC information' })
  @ApiResponse({ status: 201, description: 'KYC submitted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async submitKyc(
    @CurrentUser() user: User,
    @Body() submitKycDto: SubmitKycDto,
  ): Promise<KycProfile> {
    return this.kycService.submitKyc(user.id, submitKycDto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user KYC status' })
  @ApiResponse({ status: 200, description: 'KYC status retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getKycStatus(@CurrentUser() user: User): Promise<KycProfile | null> {
    return this.kycService.getKycStatus(user.id);
  }

  @Get('admin/queue')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get pending KYC profiles (Admin only)' })
  @ApiResponse({ status: 200, description: 'Pending KYC profiles retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getPendingKycProfiles(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<KycProfile>> {
    const { profiles, total } = await this.kycService.getPendingKycProfiles(
      paginationQuery.page,
      paginationQuery.limit,
    );

    return new PaginatedResponseDto(profiles, total, paginationQuery.page, paginationQuery.limit);
  }

  @Post('admin/:userId/approve')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve KYC (Admin only)' })
  @ApiResponse({ status: 200, description: 'KYC approved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'KYC profile not found' })
  async approveKyc(
    @Param('userId') userId: string,
    @Body() reviewKycDto: ReviewKycDto,
    @CurrentUser() currentUser: User,
  ): Promise<KycProfile> {
    return this.kycService.reviewKyc(userId, { ...reviewKycDto, status: 'APPROVED' as any }, currentUser.id);
  }

  @Post('admin/:userId/reject')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Reject KYC (Admin only)' })
  @ApiResponse({ status: 200, description: 'KYC rejected' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'KYC profile not found' })
  async rejectKyc(
    @Param('userId') userId: string,
    @Body() reviewKycDto: ReviewKycDto,
    @CurrentUser() currentUser: User,
  ): Promise<KycProfile> {
    return this.kycService.reviewKyc(userId, { ...reviewKycDto, status: 'REJECTED' as any }, currentUser.id);
  }
}

