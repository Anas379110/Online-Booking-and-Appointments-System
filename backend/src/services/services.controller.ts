import {Body, Controller, Delete, Get, Param, Patch, Post} from '@nestjs/common';
import {Role} from '@prisma/client';
import {Public} from '../identity/public.decorator';
import {Roles} from '../identity/roles.decorator';
import {ServicesService} from './services.service';
import {CreateServiceDto, UpdateServiceDto} from './dto';

@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Public()
  @Get()
  list() {
    // Inactive services are never listed publicly; admin uses the admin route.
    return this.services.listPublic();
  }

  @Public()
  @Get(':slug')
  detail(@Param('slug') slug: string) {
    return this.services.getPublic(slug);
  }

  @Roles(Role.ADMIN)
  @Get('admin/all')
  listAll() {
    return this.services.listAll();
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateServiceDto) {
    return this.services.create(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateServiceDto) {
    return this.services.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  async deactivate(@Param('id') id: string) {
    // Soft delete only: services with bookings must stay for history.
    return this.services.setActive(id, false);
  }
}
