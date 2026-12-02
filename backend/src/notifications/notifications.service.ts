import {Injectable, Logger} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {NotificationStatus, NotificationChannel, Prisma} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service';

/**
 * Notification dispatch behind a provider-agnostic surface, mirroring the
 * payments adapter: the LOG provider renders the template into the
 * notification record and the application log, so the full flow is observable
 * without external accounts. A SendGrid (email) or Twilio (SMS) provider can
 * implement `deliver` when keys are configured.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async send(customerId: string, channel: NotificationChannel, template: string, payload: Record<string, unknown>, bookingId?: string) {
    const rendered = this.render(template, payload);
    let status: NotificationStatus = NotificationStatus.SENT;
    let error: string | undefined;
    try {
      await this.deliver(channel, rendered);
    } catch (deliveryError) {
      status = NotificationStatus.FAILED;
      error = (deliveryError as Error).message;
      this.logger.error(`notification ${template} failed: ${error}`);
    }
    return this.prisma.notification.create({
      data: {
        customerId,
        bookingId,
        channel,
        template,
        payload: payload as Prisma.InputJsonValue,
        status,
        error,
        sentAt: status === NotificationStatus.SENT ? new Date() : undefined,
      },
    });
  }

  mine(customerId: string) {
    return this.prisma.notification.findMany({where: {customerId}, orderBy: {createdAt: 'desc'}, take: 50});
  }

  private render(template: string, payload: Record<string, unknown>): string {
    return `${template}: ${JSON.stringify(payload)}`;
  }

  private async deliver(type: NotificationChannel, rendered: string) {
    const provider = this.config.get<string>('NOTIFICATIONS_PROVIDER') ?? 'LOG';
    if (provider !== 'LOG') {
      throw new Error(`provider ${provider} is not configured in this deployment`);
    }
    this.logger.log(`[${type}] ${rendered}`);
  }
}
