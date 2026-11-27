import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  RecurrenceType,
  ScheduleCategory,
  ScheduleItem,
  ScheduleItemDocument,
} from './schemas/schedule-item.schema';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { CheckConflictDto } from './dto/check-conflict.dto';
import { QueryScheduleDto } from './dto/query-schedule.dto';

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function getDayOfWeekFromDate(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

function rangesOverlap(
  aStart?: string | null,
  aEnd?: string | null,
  bStart?: string | null,
  bEnd?: string | null,
): boolean {
  if (aStart && bEnd && aStart > bEnd) return false;
  if (bStart && aEnd && bStart > aEnd) return false;
  return true;
}

function dateInRange(
  dateStr: string,
  startDate?: string | null,
  endDate?: string | null,
): boolean {
  if (startDate && dateStr < startDate) return false;
  if (endDate && dateStr > endDate) return false;
  return true;
}

interface NormalizedTimeSlot {
  isRecurring: boolean;
  recurrenceType: RecurrenceType;
  isAllDay: boolean;
  dayOfWeek: number;
  date: string | null;
  startDate: string | null;
  endDate: string | null;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
}

@Injectable()
export class SchedulesService {
  constructor(
    @InjectModel(ScheduleItem.name)
    private readonly scheduleModel: Model<ScheduleItemDocument>,
  ) {}

  private normalizeSlot(input: {
    isRecurring?: boolean;
    recurrenceType?: RecurrenceType;
    isAllDay?: boolean;
    dayOfWeek?: number;
    date?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    startTime?: string;
    endTime?: string;
  }): NormalizedTimeSlot {
    const isAllDay = input.isAllDay ?? false;
    const startTime = isAllDay ? '00:00' : input.startTime || '07:30';
    const endTime = isAllDay ? '23:59' : input.endTime || '09:30';

    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);

    if (!isAllDay && endMinutes <= startMinutes) {
      throw new BadRequestException('Giờ kết thúc phải lớn hơn giờ bắt đầu');
    }

    const recurrenceType: RecurrenceType =
      input.recurrenceType ??
      (input.isRecurring === false
        ? RecurrenceType.NONE
        : RecurrenceType.WEEKLY);

    const isRecurring = recurrenceType !== RecurrenceType.NONE;
    let dayOfWeek = input.dayOfWeek;
    let date: string | null = input.date || null;

    if (
      recurrenceType === RecurrenceType.NONE ||
      recurrenceType === RecurrenceType.YEARLY
    ) {
      if (!date) {
        throw new BadRequestException(
          recurrenceType === RecurrenceType.YEARLY
            ? 'Vui lòng chọn ngày (dd/mm/yyyy) cho sự kiện lặp hàng năm'
            : 'Vui lòng chọn ngày cụ thể cho sự kiện một ngày',
        );
      }
      dayOfWeek = getDayOfWeekFromDate(date);
    } else {
      date = null;
      if (dayOfWeek === undefined || dayOfWeek === null) {
        throw new BadRequestException(
          'Vui lòng chọn thứ trong tuần cho lịch lặp hàng tuần',
        );
      }
    }

    const startDate =
      recurrenceType === RecurrenceType.WEEKLY ? input.startDate || null : null;
    const endDate =
      recurrenceType === RecurrenceType.WEEKLY ? input.endDate || null : null;

    if (startDate && endDate && endDate < startDate) {
      throw new BadRequestException(
        'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu',
      );
    }

    return {
      isRecurring,
      recurrenceType,
      isAllDay,
      dayOfWeek,
      date,
      startDate,
      endDate,
      startTime,
      endTime,
      startMinutes,
      endMinutes,
    };
  }

  private async findConflicts(
    userId: string,
    slot: NormalizedTimeSlot,
    excludeId?: string,
  ): Promise<ScheduleItemDocument[]> {
    // All-day events (birthdays, holidays, etc.) do not block/conflict with timed schedules
    if (slot.isAllDay) {
      return [];
    }

    const filter: any = {
      userId: new Types.ObjectId(userId),
      isAllDay: { $ne: true },
      startMinutes: { $lt: slot.endMinutes },
      endMinutes: { $gt: slot.startMinutes },
    };

    if (slot.recurrenceType !== RecurrenceType.YEARLY) {
      filter.$or = [
        { dayOfWeek: slot.dayOfWeek },
        { recurrenceType: RecurrenceType.YEARLY },
      ];
    }

    if (excludeId && Types.ObjectId.isValid(excludeId)) {
      filter._id = { $ne: new Types.ObjectId(excludeId) };
    }

    const candidates = await this.scheduleModel
      .find(filter)
      .sort({ startMinutes: 1 })
      .exec();

    return candidates.filter((item) => {
      const itemType: RecurrenceType =
        item.recurrenceType ??
        (item.isRecurring ? RecurrenceType.WEEKLY : RecurrenceType.NONE);

      if (slot.recurrenceType === RecurrenceType.YEARLY) {
        if (itemType === RecurrenceType.YEARLY) {
          return slot.date?.slice(5) === item.date?.slice(5);
        }
        if (itemType === RecurrenceType.NONE && item.date && slot.date) {
          return item.date.slice(5) === slot.date.slice(5);
        }
        return false;
      }

      if (itemType === RecurrenceType.YEARLY) {
        if (slot.recurrenceType === RecurrenceType.NONE && slot.date && item.date) {
          return slot.date.slice(5) === item.date.slice(5);
        }
        return false;
      }

      if (
        slot.recurrenceType === RecurrenceType.WEEKLY &&
        itemType === RecurrenceType.WEEKLY
      ) {
        return rangesOverlap(
          slot.startDate,
          slot.endDate,
          item.startDate,
          item.endDate,
        );
      }
      if (
        slot.recurrenceType === RecurrenceType.NONE &&
        itemType === RecurrenceType.NONE
      ) {
        return slot.date === item.date;
      }
      if (
        slot.recurrenceType === RecurrenceType.WEEKLY &&
        itemType === RecurrenceType.NONE &&
        item.date
      ) {
        return dateInRange(item.date, slot.startDate, slot.endDate);
      }
      if (
        slot.recurrenceType === RecurrenceType.NONE &&
        itemType === RecurrenceType.WEEKLY &&
        slot.date
      ) {
        return dateInRange(slot.date, item.startDate, item.endDate);
      }
      return false;
    });
  }

  async findAll(userId: string, query: QueryScheduleDto) {
    const filter: any = { userId: new Types.ObjectId(userId) };

    if (query.category) {
      filter.category = query.category;
    }

    if (query.search && query.search.trim()) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { title: regex },
        { location: regex },
        { instructor: regex },
        { notes: regex },
      ];
    }

    const items = await this.scheduleModel
      .find(filter)
      .sort({ dayOfWeek: 1, startMinutes: 1 })
      .exec();

    return items.map((item) => item.toJSON());
  }

  async checkConflict(userId: string, dto: CheckConflictDto) {
    const slot = this.normalizeSlot(dto);
    const conflicts = await this.findConflicts(userId, slot, dto.excludeId);
    return {
      hasConflict: conflicts.length > 0,
      conflicts: conflicts.map((c) => c.toJSON()),
    };
  }

  async create(userId: string, dto: CreateScheduleDto) {
    const slot = this.normalizeSlot(dto);
    const conflicts = await this.findConflicts(userId, slot);

    if (conflicts.length > 0 && !dto.allowConflict) {
      throw new ConflictException({
        message: 'Khung giờ này bị trùng với lịch đã có!',
        errorCode: 'SCHEDULE_CONFLICT',
        conflicts: conflicts.map((c) => c.toJSON()),
      });
    }

    const created = new this.scheduleModel({
      userId: new Types.ObjectId(userId),
      title: dto.title.trim(),
      category: dto.category || ScheduleCategory.STUDY,
      color: dto.color || '#4f46e5',
      location: dto.location?.trim() || '',
      instructor: dto.instructor?.trim() || '',
      notes: dto.notes?.trim() || '',
      reminderMinutes:
        dto.reminderMinutes !== undefined ? dto.reminderMinutes : 15,
      reminderTime:
        dto.reminderTime !== undefined ? dto.reminderTime : '08:00',
      ...slot,
    });

    const saved = await created.save();
    return saved.toJSON();
  }

  async update(userId: string, id: string, dto: UpdateScheduleDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID lịch không hợp lệ');
    }

    const existing = await this.scheduleModel
      .findOne({ _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) })
      .exec();

    if (!existing) {
      throw new NotFoundException('Không tìm thấy lịch cần cập nhật');
    }

    const mergedRecurrenceType: RecurrenceType =
      dto.recurrenceType ??
      (dto.isRecurring !== undefined
        ? dto.isRecurring
          ? RecurrenceType.WEEKLY
          : RecurrenceType.NONE
        : existing.recurrenceType ??
          (existing.isRecurring ? RecurrenceType.WEEKLY : RecurrenceType.NONE));

    const slot = this.normalizeSlot({
      isRecurring: mergedRecurrenceType !== RecurrenceType.NONE,
      recurrenceType: mergedRecurrenceType,
      isAllDay: dto.isAllDay !== undefined ? dto.isAllDay : existing.isAllDay,
      dayOfWeek: dto.dayOfWeek !== undefined ? dto.dayOfWeek : existing.dayOfWeek,
      date: dto.date !== undefined ? dto.date : existing.date,
      startDate: dto.startDate !== undefined ? dto.startDate : existing.startDate,
      endDate: dto.endDate !== undefined ? dto.endDate : existing.endDate,
      startTime: dto.startTime ?? existing.startTime,
      endTime: dto.endTime ?? existing.endTime,
    });

    const conflicts = await this.findConflicts(userId, slot, id);
    if (conflicts.length > 0 && !dto.allowConflict) {
      throw new ConflictException({
        message: 'Khung giờ mới bị trùng với lịch đã có!',
        errorCode: 'SCHEDULE_CONFLICT',
        conflicts: conflicts.map((c) => c.toJSON()),
      });
    }

    if (dto.title !== undefined) existing.title = dto.title.trim();
    if (dto.category !== undefined) existing.category = dto.category;
    if (dto.color !== undefined) existing.color = dto.color;
    if (dto.location !== undefined) existing.location = dto.location.trim();
    if (dto.instructor !== undefined) existing.instructor = dto.instructor.trim();
    if (dto.notes !== undefined) existing.notes = dto.notes.trim();
    if (dto.reminderMinutes !== undefined) {
      existing.reminderMinutes = dto.reminderMinutes;
    }
    if (dto.reminderTime !== undefined) {
      existing.reminderTime = dto.reminderTime;
    }

    existing.isRecurring = slot.isRecurring;
    existing.recurrenceType = slot.recurrenceType;
    existing.isAllDay = slot.isAllDay;
    existing.dayOfWeek = slot.dayOfWeek;
    existing.date = slot.date;
    existing.startDate = slot.startDate;
    existing.endDate = slot.endDate;
    existing.startTime = slot.startTime;
    existing.endTime = slot.endTime;
    existing.startMinutes = slot.startMinutes;
    existing.endMinutes = slot.endMinutes;

    const saved = await existing.save();
    return saved.toJSON();
  }

  async remove(userId: string, id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID lịch không hợp lệ');
    }

    const deleted = await this.scheduleModel
      .findOneAndDelete({
        _id: new Types.ObjectId(id),
        userId: new Types.ObjectId(userId),
      })
      .exec();

    if (!deleted) {
      throw new NotFoundException('Không tìm thấy lịch để xóa');
    }

    return { deleted: true, id };
  }
}
