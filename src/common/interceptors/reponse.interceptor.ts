// import {
//   CallHandler,
//   ExecutionContext,
//   HttpException,
//   HttpStatus,
//   Injectable,
//   NestInterceptor,
// } from '@nestjs/common';
// import { Observable } from 'rxjs';
// import { map } from 'rxjs/operators'; // Import the map operator

// @Injectable()
// export class ResponseInterceptor implements NestInterceptor {
//   intercept(
//     context: ExecutionContext,
//     next: CallHandler<any>,
//   ): Observable<any> {
//     const ctx = context.switchToHttp();
//     const response = ctx.getResponse(); // Get the native response object
//     //    console.log(response)
//     //     console.log("intercepor",ctx.getRequest().body);
//     return next.handle().pipe(
//       map((data) => {
//         if (data instanceof HttpException) {
//           const { statusCode, ...rest } = data.getResponse() as any;
//           return {
//             statusCode: statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
//             ...rest,
//             data: data,
//             status: 'faliure',
//           };
//         }

//         return {
//           statusCode: data.statusCode || 200,
//           data: data.data || null,
//           message: data.message || 'success',
//           status: data.status || 'success',
//         };
//       }),
//     );
//   }

//   private determineStatusCode(data: any): number {
//     if (data && !(data instanceof HttpException)) {
//       return HttpStatus.OK; // Return 200 for successful responses
//     }
//     return HttpStatus.NO_CONTENT; // Return 204 if no content
//   }
// }
import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const response = ctx.getResponse();

    // If response is sending a file/stream (PDF, CSV, image), skip interceptor
    const contentType = response.getHeader('content-type');
    if (
      contentType &&
      (contentType.toString().includes('pdf') ||
        contentType.toString().includes('octet-stream'))
    ) {
      return next.handle();
    }

    return next.handle().pipe(
      map((data) => {
        // If exception somehow passed through
        if (data instanceof HttpException) {
          const { statusCode, ...rest } = data.getResponse() as any;
          return {
            statusCode: statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
            ...rest,
            data: null,
            status: 'failure',
          };
        }

        return {
          statusCode: data?.statusCode || 200,
          data: data?.data ?? data ?? null,
          message: data?.message || 'success',
          status: data?.status || 'success',
        };
      }),
    );
  }
}
