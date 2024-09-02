import { ArgumentsHost, Catch, ExceptionFilter,HttpException } from '@nestjs/common';

@Catch(HttpException)
export class GlobalFilter<T> implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    let ctx=host.switchToHttp();
    let response = ctx.getResponse();
    response.json({
        statusCode:exception.getStatus() || 500,
        message: exception.message|| 'Something went wrong',
        data:null,
        status:'faliure'
     }); 
    }
}
