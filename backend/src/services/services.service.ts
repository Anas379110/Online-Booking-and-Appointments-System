import {ConflictException, Injectable, NotFoundException} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service';
import {CreateServiceDto, UpdateServiceDto} from './dto';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  listPublic() {
    return this.prisma.service.findMany({where: {active: true}, orderBy: {name: 'asc'}});
  }

  async getPublic(slug: string) {
    const service = await this.prisma.service.findFirst({where: {slug, active: true}});
    if (!service) throw new NotFoundException('service not found');
    return service;
  }

  listAll() {
    return this.prisma.service.findMany({orderBy: {createdAt: 'desc'}});
  }

  async create(dto: CreateServiceDto) {
    try {
      return await this.prisma.service.create({data: dto});
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('slug already in use');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateServiceDto) {
    await this.ensure(id);
    return this.prisma.service.update({where: {id}, data: dto});
  }

  async setActive(id: string, active: boolean) {
    await this.ensure(id);
    return this.prisma.service.update({where: {id}, data: {active}});
  }

  private async ensure(id: string) {
    const found = await this.prisma.service.findUnique({where: {id}});
    if (!found) throw new NotFoundException('service not found');
    return found;
  }
}
