import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = 'Lỗi hệ thống nội bộ';
    let errorCode = 'INTERNAL_SERVER_ERROR';
    let details: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'object' && res !== null) {
        const resObj = res as any;
        message = resObj.message || exception.message;
        errorCode = resObj.errorCode || resObj.error || errorCode;
        if (resObj.conflicts) {
          details = { conflicts: resObj.conflicts };
        }
      } else {
        message = res;
      }
    } else if (typeof exception === 'object' && exception !== null) {
      const err = exception as any;
      // MongoDB Duplicate Key Error
      if (err.code === 11000) {
        status = HttpStatus.CONFLICT;
        const fields = err.keyPattern ? Object.keys(err.keyPattern).join(', ') : '';
        message = fields
          ? `Dữ liệu đã tồn tại (${fields})`
          : 'Dữ liệu đã tồn tại trong hệ thống';
        errorCode = 'DUPLICATE_ENTRY';
      } else if (err.name === 'CastError') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Định dạng ID không hợp lệ';
        errorCode = 'INVALID_ID';
      } else if (err.name === 'ValidationError') {
        status = HttpStatus.BAD_REQUEST;
        message = err.message || 'Dữ liệu không hợp lệ';
        errorCode = 'VALIDATION_ERROR';
      }
    }

    this.logger.error(
      `[${request.method}] ${request.url} - Status: ${status} - Error: ${JSON.stringify(message)}`,
      exception instanceof Error ? exception.stack : '',
    );

    response.status(status).json({
      success: false,
      statusCode: status,
      errorCode,
      message,
      ...(details ? { details } : {}),
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
