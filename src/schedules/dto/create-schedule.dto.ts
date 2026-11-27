import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  RecurrenceType,
  ScheduleCategory,
} from '../schemas/schedule-item.schema';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateScheduleDto {
  @ApiProperty({ example: 'Lập trình Web' })
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên môn học hoặc sự kiện' })
  @MaxLength(150)
  title: string;

  @ApiPropertyOptional({ enum: ScheduleCategory, default: ScheduleCategory.STUDY })
  @IsOptional()
  @IsEnum(ScheduleCategory)
  category?: ScheduleCategory;

  @ApiPropertyOptional({ example: '#4f46e5' })
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Màu sắc phải ở định dạng hex (#RRGGBB)' })
  color?: string;

  @ApiPropertyOptional({ example: 'Phòng A2-301' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  location?: string;

  @ApiPropertyOptional({ example: 'TS. Nguyễn Văn B' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  instructor?: string;

  @ApiPropertyOptional({ example: 'Mang theo laptop thực hành' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ default: true, description: 'true = lặp hàng tuần, false = sự kiện 1 ngày' })
  @IsOptional()
  @IsBoolean()
  isRecurring?: boolean;

  @ApiPropertyOptional({ enum: RecurrenceType, default: RecurrenceType.WEEKLY })
  @IsOptional()
  @IsEnum(RecurrenceType)
  recurrenceType?: RecurrenceType;

  @ApiPropertyOptional({ default: false, description: 'Sự kiện cả ngày (không kiểm tra trùng giờ)' })
  @IsOptional()
  @IsBoolean()
  isAllDay?: boolean;

  @ApiPropertyOptional({ example: 1, description: '0 = CN, 1 = T2 ... 6 = T7' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek?: number;

  @ApiPropertyOptional({ example: '2026-11-30', description: 'Bắt buộc khi isRecurring = false' })
  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX, { message: 'Ngày phải có định dạng YYYY-MM-DD' })
  date?: string;

  @ApiPropertyOptional({ example: '2026-09-01' })
  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX, { message: 'startDate phải có định dạng YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX, { message: 'endDate phải có định dạng YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({ example: '07:30' })
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: 'Giờ bắt đầu phải có định dạng HH:mm' })
  startTime?: string;

  @ApiPropertyOptional({ example: '09:30' })
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: 'Giờ kết thúc phải có định dạng HH:mm' })
  endTime?: string;

  @ApiPropertyOptional({ default: false, description: 'Cho phép lưu dù bị trùng lịch' })
  @IsOptional()
  @IsBoolean()
  allowConflict?: boolean;

  @ApiPropertyOptional({
    example: 15,
    nullable: true,
    description: 'Nhắc trước bao nhiêu phút (null = tắt nhắc)',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  reminderMinutes?: number | null;

  @ApiPropertyOptional({
    example: '08:00',
    nullable: true,
    description: 'Giờ nhắc (HH:mm) cho sự kiện cả ngày',
  })
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: 'Giờ nhắc phải có định dạng HH:mm' })
  reminderTime?: string | null;
}
