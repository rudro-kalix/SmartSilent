export enum EventType {
  CLASS = 'CLASS',
  PRAYER = 'PRAYER',
  OTHER = 'OTHER'
}

export enum DayOfWeek {
  SUNDAY = 0,
  MONDAY = 1,
  TUESDAY = 2,
  WEDNESDAY = 3,
  THURSDAY = 4,
  FRIDAY = 5,
  SATURDAY = 6
}

export interface ScheduleEvent {
  id: string;
  name: string;
  startTime: string; // HH:mm format (24h)
  endTime: string;   // HH:mm format (24h)
  days: DayOfWeek[];
  type: EventType;
  isActive?: boolean; // Calculated at runtime
}

export interface TimeStatus {
  isSilent: boolean;
  currentEvent: ScheduleEvent | null;
  nextEvent: ScheduleEvent | null;
  timeToNext: string;
}
