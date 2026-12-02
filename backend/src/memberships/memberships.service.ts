import {ConflictException, ForbiddenException, Injectable, NotFoundException} from '@nestjs/common';
import {BillingInterval, MembershipStatus, Prisma, Role} from '@prisma/client';
import {AuthUser} from '../identity/jwt-auth.guard';
import {PrismaService} from '../prisma/prisma.service';
import {CreatePlanDto} from './dto';

@Injectable()
export class MembershipsService {
  constructor(private readonly prisma: PrismaService) {}

  listPlans() {
    return this.prisma.membershipPlan.findMany({where: {active: true}, orderBy: {priceCents: 'asc'}});
  }

  async createPlan(dto: CreatePlanDto) {
    try {
      return await this.prisma.membershipPlan.create({data: dto});
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('slug already in use');
      }
      throw error;
    }
  }

  mine(customerId: string) {
    return this.prisma.customerMembership.findMany({where: {customerId}, include: {plan: true}, orderBy: {createdAt: 'desc'}});
  }

  async subscribe(customerId: string, planId: string) {
    const plan = await this.prisma.membershipPlan.findFirst({where: {id: planId, active: true}});
    if (!plan) throw new NotFoundException('plan not found');
    const existing = await this.prisma.customerMembership.findFirst({
      where: {customerId, status: MembershipStatus.ACTIVE, currentPeriodEnd: {gt: new Date()}},
    });
    if (existing) throw new ConflictException('an active membership already exists');
    const currentPeriodEnd = new Date();
    if (plan.interval === BillingInterval.YEAR) {
      currentPeriodEnd.setUTCFullYear(currentPeriodEnd.getUTCFullYear() + 1);
    } else {
      currentPeriodEnd.setUTCMonth(currentPeriodEnd.getUTCMonth() + 1);
    }
    // Simulated billing: the payment adapter can attach a real providerRef later.
    return this.prisma.customerMembership.create({
      data: {customerId, planId, currentPeriodEnd},
      include: {plan: true},
    });
  }

  async cancel(user: AuthUser, membershipId: string) {
    const membership = await this.prisma.customerMembership.findUnique({where: {id: membershipId}});
    if (!membership) throw new NotFoundException('membership not found');
    if (membership.customerId !== user.id && user.role !== Role.ADMIN) throw new ForbiddenException();
    if (membership.status !== MembershipStatus.ACTIVE) throw new ConflictException('membership is not active');
    return this.prisma.customerMembership.update({
      where: {id: membershipId},
      data: {status: MembershipStatus.CANCELLED},
      include: {plan: true},
    });
  }
}
