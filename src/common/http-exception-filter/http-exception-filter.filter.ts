import { ArgumentsHost, Catch, ExceptionFilter ,HttpException} from '@nestjs/common';

@Catch(HttpException)
export class HttpExceptionFilter<T> implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    
    const ctx = host.switchToHttp();
    const response=ctx.getResponse();
    const request = ctx.getRequest<Request>();
   response
      .status(100)
      .json({
        statusCode: 200,
        timestamp: new Date().toISOString(),
        path: request.url,
      });    
  }
}
