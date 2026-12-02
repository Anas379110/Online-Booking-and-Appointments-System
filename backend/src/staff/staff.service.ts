import {BadRequestException, Injectable, NotFoundException} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service';
import {CreateStaffDto, CreateTimeOffDto, UpdateStaffDto, WorkingHourEntryDto} from './dto';

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  listPublic() {
    return this.prisma.staff.findMany({where: {active: true}, orderBy: {name: 'asc'}});
  }

  listAll() {
    return this.prisma.staff.findMany({
      orderBy: {name: 'asc'},
      include: {hours: {orderBy: [{dayOfWeek: 'asc'}, {startMin: 'asc'}]}, timeOff: {orderBy: {startsAt: 'asc'}}},
    });
  }

  create(dto: CreateStaffDto) {
    return this.prisma.staff.create({data: dto});
  }

  async update(id: string, dto: UpdateStaffDto) {
    await this.ensure(id);
    return this.prisma.staff.update({where: {id}, data: dto});
  }

  async setActive(id: string, active: boolean) {
    await this.ensure(id);
    return this.prisma.staff.update({where: {id}, data: {active}});
  }

  async setWorkingHours(id: string, hours: WorkingHourEntryDto[]) {
    await this.ensure(id);
    for (const h of hours) {
      if (h.endMin <= h.startMin) throw new BadRequestException('endMin must be after startMin');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.workingHours.deleteMany({where: {staffId: id}});
      await tx.workingHours.createMany({data: hours.map((h) => ({...h, staffId: id}))});
      return tx.workingHours.findMany({where: {staffId: id}, orderBy: [{dayOfWeek: 'asc'}, {startMin: 'asc'}]});
    });
  }

  async addTimeOff(id: string, dto: CreateTimeOffDto) {
    await this.ensure(id);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (!(endsAt > startsAt)) throw new BadRequestException('endsAt must be after startsAt');
    return this.prisma.timeOff.create({data: {staffId: id, startsAt, endsAt, reason: dto.reason}});
  }

  async removeTimeOff(id: string, timeOffId: string) {
    const row = await this.prisma.timeOff.findFirst({where: {id: timeOffId, staffId: id}});
    if (!row) throw new NotFoundException('time off not found');
    await this.prisma.timeOff.delete({where: {id: timeOffId}});
    return {deleted: true};
  }

  private async ensure(id: string) {
    const found = await this.prisma.staff.findUnique({where: {id}});
    if (!found) throw new NotFoundException('staff not found');
    return found;
  }
}
