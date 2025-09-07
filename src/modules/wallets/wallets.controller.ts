import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Delete,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { WalletsService } from './wallets.service';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/types/user.types';
import { Wallet } from './entities/wallet.entity';
import { User } from '../users/entities/user.entity';

@ApiTags('Wallets')
@Controller('wallets')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Post()
  @ApiOperation({ summary: 'Create or link a Solana wallet' })
  @ApiResponse({ status: 201, description: 'Wallet created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createWallet(
    @CurrentUser() user: User,
    @Body() createWalletDto: CreateWalletDto,
  ): Promise<Wallet> {
    return this.walletsService.createWallet(user.id, createWalletDto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user wallets' })
  @ApiResponse({ status: 200, description: 'Wallets retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUserWallets(@CurrentUser() user: User): Promise<Wallet[]> {
    return this.walletsService.getUserWallets(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get wallet by ID' })
  @ApiResponse({ status: 200, description: 'Wallet retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Wallet not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getWallet(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<Wallet> {
    return this.walletsService.getWalletById(id, user.id);
  }

  @Get(':id/balances')
  @ApiOperation({ summary: 'Get wallet balances (SOL and USDC)' })
  @ApiResponse({ status: 200, description: 'Wallet balances retrieved' })
  @ApiResponse({ status: 400, description: 'Wallet not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getWalletBalances(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<{ solBalance: number; usdcBalance: number }> {
    return this.walletsService.getWalletBalances(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deactivate wallet' })
  @ApiResponse({ status: 200, description: 'Wallet deactivated successfully' })
  @ApiResponse({ status: 400, description: 'Wallet not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deactivateWallet(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ): Promise<Wallet> {
    return this.walletsService.deactivateWallet(id, user.id);
  }

  @Get('admin/users/:userId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get user wallets (Admin only)' })
  @ApiResponse({ status: 200, description: 'User wallets retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getUserWalletsAdmin(@Param('userId') userId: string): Promise<Wallet[]> {
    return this.walletsService.getUserWallets(userId);
  }
}

