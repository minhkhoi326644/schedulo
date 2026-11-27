import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ScheduleCategory } from '../schemas/schedule-item.schema';

export class QueryScheduleDto {
  @ApiPropertyOptional({ enum: ScheduleCategory })
  @IsOptional()
  @IsEnum(ScheduleCategory)
  category?: ScheduleCategory;

  @ApiPropertyOptional({ description: 'Tìm theo tiêu đề, phòng học, giảng viên' })
  @IsOptional()
  @IsString()
  search?: string;
}
