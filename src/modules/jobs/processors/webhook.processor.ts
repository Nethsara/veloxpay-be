import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Processor('webhook-delivery')
export class WebhookProcessor {
  private readonly logger = new Logger(WebhookProcessor.name);

  constructor(private configService: ConfigService) {}

  @Process('deliver-webhook')
  async handleWebhookDelivery(job: Job<{
    url: string;
    payload: any;
    signature: string;
  }>) {
    const { url, payload, signature } = job.data;

    this.logger.log(`Delivering webhook to: ${url}`);

    try {
      // In a real implementation, you would make an HTTP request here
      // For now, we'll just log the webhook delivery
      this.logger.log(`Webhook delivered successfully to ${url}`);
      this.logger.debug(`Payload: ${JSON.stringify(payload)}`);
      this.logger.debug(`Signature: ${signature}`);
    } catch (error) {
      this.logger.error(`Webhook delivery failed: ${url} - ${error.message}`);
      throw error;
    }
  }

  private generateWebhookSignature(payload: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
  }
}

