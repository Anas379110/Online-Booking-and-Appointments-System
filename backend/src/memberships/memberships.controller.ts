import {Body, Controller, Get, Param, Post} from '@nestjs/common';
import {Role} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import {AuthUser} from '../identity/jwt-auth.guard';
import {Public} from '../identity/public.decorator';
import {Roles} from '../identity/roles.decorator';
import {MembershipsService} from './memberships.service';
import {CreatePlanDto} from './dto';

@Controller('memberships')
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  @Public()
  @Get('plans')
  plans() {
    return this.memberships.listPlans();
  }

  @Roles(Role.ADMIN)
  @Post('plans')
  createPlan(@Body() dto: CreatePlanDto) {
    return this.memberships.createPlan(dto);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.memberships.mine(user.id);
  }

  @Post('plans/:planId/subscribe')
  subscribe(@CurrentUser() user: AuthUser, @Param('planId') planId: string) {
    return this.memberships.subscribe(user.id, planId);
  }

  @Post(':membershipId/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('membershipId') membershipId: string) {
    return this.memberships.cancel(user, membershipId);
  }
}
