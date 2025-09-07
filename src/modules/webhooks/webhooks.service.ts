import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @InjectQueue('webhook-delivery')
    private webhookQueue: Queue,
    private configService: ConfigService,
  ) {}

  async sendTransferUpdateWebhook(
    transferId: string,
    status: string,
    amount: number,
    recipientAddress: string,
  ): Promise<void> {
    const webhookUrl = this.configService.get<string>('WEBHOOK_URL');
    const webhookSecret = this.configService.get<string>('WEBHOOK_SECRET');

    if (!webhookUrl || !webhookSecret) {
      this.logger.debug('Webhook URL or secret not configured, skipping webhook');
      return;
    }

    const payload = {
      event: 'transfer.update',
      data: {
        transferId,
        status,
        amount,
        recipientAddress,
        timestamp: new Date().toISOString(),
      },
    };

    const signature = this.generateWebhookSignature(JSON.stringify(payload), webhookSecret);

    await this.webhookQueue.add(
      'deliver-webhook',
      {
        url: webhookUrl,
        payload,
        signature,
      },
      {
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    );

    this.logger.log(`Webhook queued for transfer: ${transferId}`);
  }

  private generateWebhookSignature(payload: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
  }

  verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
    const expectedSignature = this.generateWebhookSignature(payload, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex'),
    );
  }
}

