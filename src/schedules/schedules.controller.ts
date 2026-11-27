import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../auth/decorators/current-user.decorator';
import { SchedulesService } from './schedules.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { CheckConflictDto } from './dto/check-conflict.dto';
import { QueryScheduleDto } from './dto/query-schedule.dto';

@ApiTags('Schedules (TKB)')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('schedules')
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy toàn bộ lịch / thời khóa biểu của tài khoản' })
  findAll(
    @CurrentUser() user: CurrentUserPayload,
    @Query() query: QueryScheduleDto,
  ) {
    return this.schedulesService.findAll(user.userId, query);
  }

  @Post('check-conflict')
  @ApiOperation({ summary: 'Kiểm tra trùng lịch trước khi tạo hoặc chỉnh sửa' })
  checkConflict(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CheckConflictDto,
  ) {
    return this.schedulesService.checkConflict(user.userId, dto);
  }

  @Post()
  @ApiOperation({ summary: 'Thêm mới môn học / sự kiện vào thời khóa biểu' })
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateScheduleDto,
  ) {
    return this.schedulesService.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật hoặc kéo thả di chuyển lịch' })
  update(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id') id: string,
    @Body() dto: UpdateScheduleDto,
  ) {
    return this.schedulesService.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa lịch khỏi thời khóa biểu' })
  remove(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.schedulesService.remove(user.userId, id);
  }
}
