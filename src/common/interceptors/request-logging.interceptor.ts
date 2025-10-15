import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { RequestLog } from '../schemas/request-log.schema';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  constructor(
    @InjectModel(RequestLog.name)
    private readonly requestLogModel: Model<RequestLog>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const now = Date.now();
    const httpCtx = context.switchToHttp();
    const req = httpCtx.getRequest();
    const res = httpCtx.getResponse();

    return next.handle().pipe(
      // Success path
      tap(async (responseData) => {
        // <-- response data here
        try {
          const responseTimeMs = Date.now() - now;
          const { method, originalUrl, url, query, params, ip } = req;
          const statusCode = res?.statusCode ?? 0;
          const body = req?.body;
          const userId = req?.user?._id || req?.user?.id || undefined;

          await this.requestLogModel.create({
            method,
            url: originalUrl || url,
            statusCode,
            responseTimeMs,
            query,
            params,
            body,
            responseData, // <-- store response data
            ip,
            userId,
          });
        } catch {
          // avoid throwing from logging
        }
      }),
      // Error path
      catchError((err) => {
        (async () => {
          try {
            const responseTimeMs = Date.now() - now;
            const { method, originalUrl, url, query, params, ip } = req;
            const statusCode =
              (typeof err?.getStatus === 'function' && err.getStatus()) ||
              res?.statusCode ||
              500;
            const body = req?.body;
            const userId = req?.user?._id || req?.user?.id || undefined;

            await this.requestLogModel.create({
              method,
              url: originalUrl || url,
              statusCode,
              responseTimeMs,
              query,
              params,
              body,
              responseData: err?.message || err, // <-- store error message
              ip,
              userId,
            });
          } catch {
            // avoid throwing from logging
          }
        })();
        return throwError(() => err);
      }),
    );
  }
}
