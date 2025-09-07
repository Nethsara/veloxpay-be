import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import {
  getOrCreateAssociatedTokenAccount,
  createTransferInstruction,
  getAccount,
  TokenAccountNotFoundError,
  TokenInvalidAccountOwnerError,
} from '@solana/spl-token';
import * as bs58 from 'bs58';

export interface TransferUsdcParams {
  fromSecret: string;
  toPublicKey: string;
  amount: number; // in USDC base units (6 decimals)
}

export interface TransferUsdcResult {
  signature: string;
  fromTokenAccount: string;
  toTokenAccount: string;
}

export interface WalletBalance {
  solBalance: number;
  usdcBalance: number;
}

@Injectable()
export class SolanaService {
  private readonly logger = new Logger(SolanaService.name);
  private readonly connection: Connection;
  private readonly usdcMint: PublicKey;
  private readonly platformWallet: Keypair;

  constructor(private configService: ConfigService) {
    const rpcUrl = this.configService.get<string>('SOLANA_RPC_URL');
    const commitment = this.configService.get<string>('SOLANA_COMMITMENT') as any;
    const usdcMintAddress = this.configService.get<string>('USDC_MINT_ADDRESS');
    const platformWalletSecret = this.configService.get<string>('PLATFORM_WALLET_SECRET');

    this.connection = new Connection(rpcUrl, commitment);
    this.usdcMint = new PublicKey(usdcMintAddress);
    this.platformWallet = Keypair.fromSecretKey(bs58.decode(platformWalletSecret));

    this.logger.log(`Connected to Solana ${rpcUrl}`);
    this.logger.log(`USDC Mint: ${usdcMintAddress}`);
    this.logger.log(`Platform Wallet: ${this.platformWallet.publicKey.toString()}`);
  }

  getConnection(): Connection {
    return this.connection;
  }

  getUsdcMint(): PublicKey {
    return this.usdcMint;
  }

  getPlatformWallet(): Keypair {
    return this.platformWallet;
  }

  /**
   * Convert USDC amount to base units (6 decimals)
   */
  toBaseUnits(amount: number): number {
    return Math.floor(amount * 1_000_000);
  }

  /**
   * Convert base units to USDC amount (6 decimals)
   */
  fromBaseUnits(baseUnits: number): number {
    return baseUnits / 1_000_000;
  }

  /**
   * Get or create associated token account for USDC
   */
  async getOrCreateAssociatedTokenAccount(
    owner: PublicKey,
    payer?: Keypair,
  ): Promise<string> {
    try {
      const tokenAccount = await getOrCreateAssociatedTokenAccount(
        this.connection,
        payer || this.platformWallet,
        this.usdcMint,
        owner,
      );
      return tokenAccount.address.toString();
    } catch (error) {
      this.logger.error(`Failed to get/create token account for ${owner.toString()}:`, error);
      throw new BadRequestException('Failed to create token account');
    }
  }

  /**
   * Get USDC balance for a token account
   */
  async getUsdcBalance(tokenAccountAddress: string): Promise<number> {
    try {
      const tokenAccount = await getAccount(
        this.connection,
        new PublicKey(tokenAccountAddress),
      );
      return this.fromBaseUnits(Number(tokenAccount.amount));
    } catch (error) {
      if (error instanceof TokenAccountNotFoundError) {
        return 0;
      }
      this.logger.error(`Failed to get USDC balance for ${tokenAccountAddress}:`, error);
      throw new BadRequestException('Failed to get USDC balance');
    }
  }

  /**
   * Get SOL balance for a wallet
   */
  async getSolBalance(publicKey: string): Promise<number> {
    try {
      const balance = await this.connection.getBalance(new PublicKey(publicKey));
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      this.logger.error(`Failed to get SOL balance for ${publicKey}:`, error);
      throw new BadRequestException('Failed to get SOL balance');
    }
  }

  /**
   * Get wallet balances (SOL and USDC)
   */
  async getWalletBalances(publicKey: string, usdcTokenAccount?: string): Promise<WalletBalance> {
    const solBalance = await this.getSolBalance(publicKey);
    
    let usdcBalance = 0;
    if (usdcTokenAccount) {
      usdcBalance = await this.getUsdcBalance(usdcTokenAccount);
    }

    return { solBalance, usdcBalance };
  }

  /**
   * Transfer USDC tokens (custodial model using platform wallet)
   */
  async transferUsdc({
    fromSecret,
    toPublicKey,
    amount,
  }: TransferUsdcParams): Promise<TransferUsdcResult> {
    try {
      const fromKeypair = Keypair.fromSecretKey(bs58.decode(fromSecret));
      const toPublicKeyObj = new PublicKey(toPublicKey);
      const amountInBaseUnits = this.toBaseUnits(amount);

      this.logger.log(`Transferring ${amount} USDC from ${fromKeypair.publicKey.toString()} to ${toPublicKey}`);

      // Get or create token accounts
      const fromTokenAccount = await getOrCreateAssociatedTokenAccount(
        this.connection,
        fromKeypair,
        this.usdcMint,
        fromKeypair.publicKey,
      );

      const toTokenAccount = await getOrCreateAssociatedTokenAccount(
        this.connection,
        fromKeypair,
        this.usdcMint,
        toPublicKeyObj,
      );

      // Check balance
      const fromBalance = await this.getUsdcBalance(fromTokenAccount.address.toString());
      if (fromBalance < amount) {
        throw new BadRequestException('Insufficient USDC balance');
      }

      // Create transfer instruction
      const transferInstruction = createTransferInstruction(
        fromTokenAccount.address,
        toTokenAccount.address,
        fromKeypair.publicKey,
        amountInBaseUnits,
      );

      // Create and send transaction
      const transaction = new Transaction().add(transferInstruction);
      
      const signature = await sendAndConfirmTransaction(
        this.connection,
        transaction,
        [fromKeypair],
        {
          commitment: this.configService.get<string>('SOLANA_COMMITMENT') as any,
          maxRetries: 3,
        },
      );

      this.logger.log(`USDC transfer successful: ${signature}`);

      return {
        signature,
        fromTokenAccount: fromTokenAccount.address.toString(),
        toTokenAccount: toTokenAccount.address.toString(),
      };
    } catch (error) {
      this.logger.error('USDC transfer failed:', error);
      
      if (error instanceof BadRequestException) {
        throw error;
      }
      
      throw new BadRequestException('Transfer failed: ' + error.message);
    }
  }

  /**
   * Check if a transaction is confirmed
   */
  async isTransactionConfirmed(signature: string): Promise<boolean> {
    try {
      const status = await this.connection.getSignatureStatus(signature);
      return status.value?.confirmationStatus === 'confirmed' || 
             status.value?.confirmationStatus === 'finalized';
    } catch (error) {
      this.logger.error(`Failed to check transaction status for ${signature}:`, error);
      return false;
    }
  }

  /**
   * Get transaction details
   */
  async getTransaction(signature: string) {
    try {
      return await this.connection.getTransaction(signature);
    } catch (error) {
      this.logger.error(`Failed to get transaction ${signature}:`, error);
      throw new BadRequestException('Failed to get transaction details');
    }
  }

  /**
   * Validate Solana public key
   */
  isValidPublicKey(publicKey: string): boolean {
    try {
      new PublicKey(publicKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Validate Solana secret key
   */
  isValidSecretKey(secretKey: string): boolean {
    try {
      Keypair.fromSecretKey(bs58.decode(secretKey));
      return true;
    } catch {
      return false;
    }
  }
}

