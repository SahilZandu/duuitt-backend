import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators'; // Import the map operator

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler<any>,
  ): Observable<any> {
    const ctx = context.switchToHttp();
    const response = ctx.getResponse(); // Get the native response object

    return next.handle().pipe(
      map((data) => {
        let dynamicStatusCode = this.determineStatusCode(data);
        if (data && typeof data.statusCode === 'number') {
          dynamicStatusCode = data.statusCode;
        }
        response.status(dynamicStatusCode);
        if (data instanceof HttpException) {
          const { statusCode, ...rest } = data.getResponse() as any;
          return {
            statusCode: statusCode || HttpStatus.INTERNAL_SERVER_ERROR, // Fallback to 500 if statusCode is not available
            ...rest,
          };
        }
        const { statusCode, ...responseData } = data;
        return responseData;
      }),
    );
  }

  private determineStatusCode(data: any): number {
    if (data && !(data instanceof HttpException)) {
      return HttpStatus.OK; // Return 200 for successful responses
    }
    return HttpStatus.NO_CONTENT; // Return 204 if no content
  }
}
