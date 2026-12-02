import {computeSlots} from '../../src/availability/availability.service';

const DAY = Date.parse('2030-06-03T00:00:00.000Z'); // a Monday
const MIN = 60_000;

describe('computeSlots', () => {
  const base = {dayStartMs: DAY, durationMin: 60, bufferMin: 0, nowMs: DAY - 60 * MIN};

  it('generates hourly slots inside a single working window', () => {
    const slots = computeSlots({...base, windows: [{startMin: 9 * 60, endMin: 12 * 60}], busy: []});
    expect(slots.map((s) => s.startsAt)).toEqual([
      '2030-06-03T09:00:00.000Z',
      '2030-06-03T10:00:00.000Z',
      '2030-06-03T11:00:00.000Z',
    ]);
  });

  it('drops slots that overlap a busy interval', () => {
    const slots = computeSlots({
      ...base,
      windows: [{startMin: 9 * 60, endMin: 12 * 60}],
      busy: [{startMs: DAY + 10 * 60 * MIN, endMs: DAY + 11 * 60 * MIN}],
    });
    expect(slots.map((s) => s.startsAt)).toEqual(['2030-06-03T09:00:00.000Z', '2030-06-03T11:00:00.000Z']);
  });

  it('respects the buffer by stepping starts by duration plus buffer', () => {
    const slots = computeSlots({...base, bufferMin: 15, windows: [{startMin: 9 * 60, endMin: 12 * 60}], busy: []});
    // 11:30 + 60min ends at 12:30, past the 12:00 window close, so only two starts fit.
    expect(slots.map((s) => s.startsAt)).toEqual(['2030-06-03T09:00:00.000Z', '2030-06-03T10:15:00.000Z']);
  });

  it('frees the slot right after a booking plus its buffer', () => {
    // Booking 09:00-10:30 already includes the 30-minute buffer, so 10:30 is free.
    const slots = computeSlots({
      ...base,
      bufferMin: 30,
      windows: [{startMin: 9 * 60, endMin: 13 * 60}],
      busy: [{startMs: DAY + 9 * 60 * MIN, endMs: DAY + (10 * 60 + 30) * MIN}],
    });
    expect(slots.map((s) => s.startsAt)).toEqual(['2030-06-03T10:30:00.000Z', '2030-06-03T12:00:00.000Z']);
  });

  it('hides past slots', () => {
    const slots = computeSlots({...base, nowMs: DAY + 10 * 60 * MIN, windows: [{startMin: 9 * 60, endMin: 12 * 60}], busy: []});
    expect(slots.map((s) => s.startsAt)).toEqual(['2030-06-03T10:00:00.000Z', '2030-06-03T11:00:00.000Z']);
  });

  it('splits availability around multiple windows', () => {
    const slots = computeSlots({
      ...base,
      durationMin: 30,
      windows: [
        {startMin: 9 * 60, endMin: 10 * 60},
        {startMin: 14 * 60, endMin: 15 * 60},
      ],
      busy: [],
    });
    expect(slots).toHaveLength(4);
  });
});
