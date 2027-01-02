import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addDaysToCalendarDate,
  calendarDaysBetween,
  compareCalendarDates,
  findDayConflicts,
  formatCalendarDate,
  formatDateRange,
  formatDuration,
  getNextActivity,
  maskEmail,
  parseCalendarDate,
  timeToMinutes,
} from '../../src/utils/dates.ts';

describe('calendar date and timeline utilities', () => {
  it('validates calendar dates strictly without UTC shifting', () => {
    assert.deepEqual(parseCalendarDate('2027-02-28'), { year: 2027, month: 2, day: 28 });
    assert.equal(parseCalendarDate('2027-02-30'), null);
    assert.equal(parseCalendarDate('bad-date'), null);
    assert.equal(formatCalendarDate('2027-10-05'), '5 Oct');
    assert.equal(formatDateRange('2027-10-05', '2027-10-12'), '5–12 Oct 2027');
    assert.equal(addDaysToCalendarDate('2027-12-30', 3), '2028-01-02');
    assert.equal(calendarDaysBetween('2027-10-05', '2027-10-12'), 7);
    assert.equal(compareCalendarDates('2027-01-01', '2027-01-02'), -1);
  });

  it('detects overlapping activities in a single day', () => {
    const activities = [
      {
        id: 'a1',
        title: 'Temple Visit',
        category: 'culture' as const,
        startTime: '09:00',
        endTime: '11:00',
        durationMinutes: 120,
        currency: 'INR' as const,
        completed: false,
      },
      {
        id: 'a2',
        title: 'Market Walk',
        category: 'food' as const,
        startTime: '10:30',
        endTime: '12:00',
        durationMinutes: 90,
        currency: 'INR' as const,
        completed: false,
      },
      {
        id: 'a3',
        title: 'Afternoon Tea',
        category: 'dining' as const,
        startTime: '14:00',
        endTime: '15:00',
        durationMinutes: 60,
        currency: 'INR' as const,
        completed: false,
      },
    ];

    const conflicts = findDayConflicts(activities);
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].firstId, 'a1');
    assert.equal(conflicts[0].secondId, 'a2');
  });

  it('selects next incomplete activity chronologically', () => {
    const day = {
      id: 'd1',
      dayNumber: 1,
      dateLocal: '2027-10-05',
      title: 'Day 1',
      activities: [
        {
          id: 'late',
          title: 'Dinner',
          category: 'dining' as const,
          startTime: '19:30',
          endTime: '21:00',
          durationMinutes: 90,
          currency: 'INR' as const,
          completed: false,
        },
        {
          id: 'early-done',
          title: 'Check-in',
          category: 'logistics' as const,
          startTime: '14:00',
          endTime: '15:00',
          durationMinutes: 60,
          currency: 'INR' as const,
          completed: true,
        },
        {
          id: 'mid',
          title: 'Gion Walk',
          category: 'history' as const,
          startTime: '17:00',
          endTime: '18:30',
          durationMinutes: 90,
          currency: 'INR' as const,
          completed: false,
        },
      ],
    };

    assert.equal(getNextActivity(day)?.id, 'mid');
  });

  it('formats durations, parses HH:mm times, and masks emails', () => {
    assert.equal(formatDuration(45), '45m');
    assert.equal(formatDuration(120), '2h');
    assert.equal(formatDuration(135), '2h 15m');
    assert.equal(timeToMinutes('08:15'), 495);
    assert.equal(timeToMinutes('25:00'), null);
    assert.equal(maskEmail('aarav.demo@vihaarii.example'), 'aa*****@vihaarii.example');
  });
});
