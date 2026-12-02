import {Test} from '@nestjs/testing';
import {HealthModule} from '../../src/health/health.module';
import {HealthController} from '../../src/health/health.controller';

describe('HealthModule wiring', () => {
  it('resolves the controller with its service from module metadata alone', async () => {
    const moduleRef = await Test.createTestingModule({imports: [HealthModule]}).compile();
    const controller = moduleRef.get(HealthController, {strict: false});
    expect(controller.check().status).toBe('ok');
    await moduleRef.close();
  });
});
