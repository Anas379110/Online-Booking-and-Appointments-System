import {Injectable} from '@nestjs/common';

@Injectable()
export class HealthService {
  private readonly startedAt = new Date();

  check() {
    return {
      status: 'ok',
      service: 'brand-marketplace-backend',
      startedAt: this.startedAt.toISOString(),
      uptimeSeconds: Math.round((Date.now() - this.startedAt.getTime()) / 1000),
    };
  }
}
