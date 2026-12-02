import {BadRequestException, Injectable, NotFoundException} from '@nestjs/common';
import {BookingStatus} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service';

export interface Slot {
  startsAt: string;
  endsAt: string;
}

const ACTIVE_STATUSES: BookingStatus[] = [BookingStatus.PENDING, BookingStatus.CONFIRMED];

/**
 * Slot generation, UTC-based: for a UTC calendar day, take the staff member's
 * working windows for that weekday, subtract time-off and active bookings
 * (each extended by the service buffer), then step through the remaining
 * space in duration+buffer increments. Only future slots are returned.
 * Pure date math, unit-tested without a database via `computeSlots`.
 */
export function computeSlots(params: {
  windows: {startMin: number; endMin: number}[];
  busy: {startMs: number; endMs: number}[];
  dayStartMs: number;
  durationMin: number;
  bufferMin: number;
  nowMs: number;
}): Slot[] {
  const {windows, busy, dayStartMs, durationMin, bufferMin, nowMs} = params;
  const stepMs = (durationMin + bufferMin) * 60_000;
  const needMs = durationMin * 60_000;
  const slots: Slot[] = [];
  for (const w of windows) {
    const windowStart = dayStartMs + w.startMin * 60_000;
    const windowEnd = dayStartMs + w.endMin * 60_000;
    for (let start = windowStart; start + needMs <= windowEnd; start += stepMs) {
      const end = start + needMs;
      const busyEnd = end + bufferMin * 60_000;
      if (start < nowMs) continue;
      const conflict = busy.some((b) => start < b.endMs && busyEnd > b.startMs);
      if (!conflict) {
        slots.push({startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString()});
      }
    }
  }
  return slots;
}

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async slotsFor(serviceId: string, staffId: string, date: string): Promise<{date: string; slots: Slot[]}> {
    if (!serviceId || !staffId || !date) throw new BadRequestException('serviceId, staffId and date are required');
    const dayStartMs = Date.parse(`${date}T00:00:00.000Z`);
    if (Number.isNaN(dayStartMs) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('date must be YYYY-MM-DD (UTC day)');
    }
    const service = await this.prisma.service.findFirst({where: {id: serviceId, active: true}});
    if (!service) throw new NotFoundException('service not found');
    const staff = await this.prisma.staff.findFirst({where: {id: staffId, active: true}});
    if (!staff) throw new NotFoundException('staff not found');

    const dayEndMs = dayStartMs + 24 * 60 * 60_000;
    const dayOfWeek = new Date(dayStartMs).getUTCDay();

    const [hours, timeOff, bookings] = await Promise.all([
      this.prisma.workingHours.findMany({where: {staffId, dayOfWeek}}),
      this.prisma.timeOff.findMany({where: {staffId, startsAt: {lt: new Date(dayEndMs)}, endsAt: {gt: new Date(dayStartMs)}}}),
      this.prisma.booking.findMany({
        where: {staffId, status: {in: ACTIVE_STATUSES}, startsAt: {lt: new Date(dayEndMs)}, endsAt: {gt: new Date(dayStartMs)}},
        select: {startsAt: true, endsAt: true},
      }),
    ]);

    const busy = [
      ...timeOff.map((t) => ({startMs: t.startsAt.getTime(), endMs: t.endsAt.getTime()})),
      ...bookings.map((b) => ({startMs: b.startsAt.getTime(), endMs: b.endsAt.getTime() + service.bufferMin * 60_000})),
    ];

    const slots = computeSlots({
      windows: hours.map((h) => ({startMin: h.startMin, endMin: h.endMin})),
      busy,
      dayStartMs,
      durationMin: service.durationMin,
      bufferMin: service.bufferMin,
      nowMs: Date.now(),
    });
    return {date, slots};
  }
}
