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
         console.log("intercepted data ", data);
        // Determine the status code based on the response data
        let dynamicStatusCode = this.determineStatusCode(data);

        // If statusCode exists in data, use it
        if (data && typeof data.statusCode === 'number') {
          dynamicStatusCode = data.statusCode;
        }

        // Set the status code directly on the response object
        response.status(dynamicStatusCode);

        // If data is an instance of HttpException, handle it accordingly
        if (data instanceof HttpException) {
          const { statusCode, ...rest } = data.getResponse() as any;
          return {
            statusCode: statusCode || HttpStatus.INTERNAL_SERVER_ERROR, // Fallback to 500 if statusCode is not available
            ...rest,
          };
        }
        // Return the response object without statusCode in the body
        const { statusCode, ...responseData } = data;
        return responseData;
      }),
    );
  }

  private determineStatusCode(data: any): number {
    // Example logic to determine the status code
    // Modify this logic as needed
    if (data && !(data instanceof HttpException)) {
      return HttpStatus.OK; // Return 200 for successful responses
    }
    return HttpStatus.NO_CONTENT; // Return 204 if no content
  }
}
