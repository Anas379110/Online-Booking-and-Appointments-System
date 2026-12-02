import {Body, Controller, Delete, Get, Param, Patch, Post, Put} from '@nestjs/common';
import {Role} from '@prisma/client';
import {Public} from '../identity/public.decorator';
import {Roles} from '../identity/roles.decorator';
import {StaffService} from './staff.service';
import {CreateStaffDto, CreateTimeOffDto, UpdateStaffDto, WorkingHoursDto} from './dto';

@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Public()
  @Get()
  listPublic() {
    return this.staff.listPublic();
  }

  @Roles(Role.ADMIN)
  @Get('admin/all')
  listAll() {
    return this.staff.listAll();
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateStaffDto) {
    return this.staff.create(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateStaffDto) {
    return this.staff.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.staff.setActive(id, false);
  }

  @Roles(Role.ADMIN)
  @Put(':id/hours')
  setHours(@Param('id') id: string, @Body() dto: WorkingHoursDto) {
    return this.staff.setWorkingHours(id, dto.hours);
  }

  @Roles(Role.ADMIN)
  @Post(':id/time-off')
  addTimeOff(@Param('id') id: string, @Body() dto: CreateTimeOffDto) {
    return this.staff.addTimeOff(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id/time-off/:timeOffId')
  removeTimeOff(@Param('id') id: string, @Param('timeOffId') timeOffId: string) {
    return this.staff.removeTimeOff(id, timeOffId);
  }
}
