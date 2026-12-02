import {HealthService} from '../../src/health/health.service';

describe('HealthService', () => {
  it('reports ok status with service name and uptime', () => {
    const service = new HealthService();
    const result = service.check();
    expect(result.status).toBe('ok');
    expect(result.service).toBe('brand-marketplace-backend');
    expect(result.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(Number.isNaN(Date.parse(result.startedAt))).toBe(false);
  });
});
