import {Test} from '@nestjs/testing';
import {HealthController} from '../../src/health/health.controller';
import {HealthService} from '../../src/health/health.service';

describe('HealthController', () => {
  it('delegates to the health service', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [HealthService],
    }).compile();
    const controller = moduleRef.get(HealthController);
    expect(controller.check().status).toBe('ok');
  });
});
