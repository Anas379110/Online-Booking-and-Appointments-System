import {Controller, Get, Query} from '@nestjs/common';
import {Public} from '../identity/public.decorator';
import {AvailabilityService} from './availability.service';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Public()
  @Get()
  slots(
    @Query('serviceId') serviceId: string,
    @Query('staffId') staffId: string,
    @Query('date') date: string,
  ) {
    return this.availability.slotsFor(serviceId, staffId, date);
  }
}
