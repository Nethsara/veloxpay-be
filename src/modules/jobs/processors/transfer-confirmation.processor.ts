import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { TransfersService } from '../../transfers/transfers.service';

@Processor('transfer-confirmation')
export class TransferConfirmationProcessor {
  private readonly logger = new Logger(TransferConfirmationProcessor.name);

  constructor(private transfersService: TransfersService) {}

  @Process('confirm-transfer')
  async handleTransferConfirmation(job: Job<{ transferId: string; signature: string }>) {
    const { transferId, signature } = job.data;

    this.logger.log(`Processing transfer confirmation: ${transferId}`);

    try {
      await this.transfersService.confirmTransfer(transferId, signature);
      this.logger.log(`Transfer confirmation completed: ${transferId}`);
    } catch (error) {
      this.logger.error(`Transfer confirmation failed: ${transferId} - ${error.message}`);
      
      // If it's a retryable error, throw it to trigger retry
      if (error.message === 'Transaction not yet confirmed') {
        throw error;
      }
      
      // For other errors, mark the job as failed
      throw new Error(`Transfer confirmation failed: ${error.message}`);
    }
  }
}

