import {
  Controller,
  Post,
  Body,
  Headers,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { WebhooksService } from './webhooks.service';
import { ConfigService } from '@nestjs/config';

@ApiTags('Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly webhooksService: WebhooksService,
    private configService: ConfigService,
  ) {}

  @Post('transfer-updates')
  @ApiOperation({ summary: 'Receive transfer update webhooks' })
  @ApiHeader({
    name: 'x-webhook-signature',
    description: 'Webhook signature for verification',
    required: true,
  })
  @ApiResponse({ status: 200, description: 'Webhook received successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async receiveTransferUpdate(
    @Body() payload: any,
    @Headers('x-webhook-signature') signature: string,
  ): Promise<{ message: string }> {
    if (!signature) {
      throw new BadRequestException('Missing webhook signature');
    }

    const webhookSecret = this.configService.get<string>('WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new BadRequestException('Webhook secret not configured');
    }

    const isValid = this.webhooksService.verifyWebhookSignature(
      JSON.stringify(payload),
      signature,
      webhookSecret,
    );

    if (!isValid) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    // Process the webhook payload here
    // This is where you would handle incoming webhook notifications
    // For example, updating transfer status, sending notifications, etc.

    return { message: 'Webhook received successfully' };
  }
}

