import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Query,
  Headers,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { TransfersService } from './transfers.service';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { TransferQueryDto } from './dto/transfer-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/types/user.types';
import { Transfer } from './entities/transfer.entity';
import { User } from '../users/entities/user.entity';

@ApiTags('Transfers')
@Controller('transfers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new transfer' })
  @ApiHeader({
    name: 'idempotency-key',
    description: 'Idempotency key to prevent duplicate requests',
    required: false,
  })
  @ApiResponse({ status: 201, description: 'Transfer created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createTransfer(
    @CurrentUser() user: User,
    @Body() createTransferDto: CreateTransferDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<Transfer> {
    return this.transfersService.createTransfer(user.id, createTransferDto, idempotencyKey);
  }

  @Get()
  @ApiOperation({ summary: 'Get user transfers' })
  @ApiResponse({ status: 200, description: 'Transfers retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUserTransfers(
    @CurrentUser() user: User,
    @Query() query: TransferQueryDto,
  ) {
    return this.transfersService.getTransfers(query, user.id);
  }

  @Get('admin/all')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all transfers (Admin only)' })
  @ApiResponse({ status: 200, description: 'All transfers retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getAllTransfers(@Query() query: TransferQueryDto) {
    return this.transfersService.getTransfers(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get transfer by ID' })
  @ApiResponse({ status: 200, description: 'Transfer retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Transfer not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getTransfer(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<Transfer> {
    return this.transfersService.getTransferById(id, user.id);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a pending transfer' })
  @ApiResponse({ status: 200, description: 'Transfer cancelled successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Transfer not found' })
  async cancelTransfer(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<Transfer> {
    return this.transfersService.cancelTransfer(id, user.id);
  }
}

