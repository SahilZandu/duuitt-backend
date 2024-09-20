import { ArgumentsHost, Catch, ExceptionFilter,HttpException } from '@nestjs/common';

@Catch(HttpException)
export class GlobalFilter<T> implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    let ctx=host.switchToHttp();
    let response = ctx.getResponse();
    let res:any=exception.getResponse();
    let message="";
     console.log("filter--",exception);
     if(res.message && res.message[0]){
         if(res.message instanceof Array){
           message=res.message[0];
         }
         else{
          message=res.message;
         }
     }   
      response.json({
        statusCode:exception.getStatus() || 500,
        message: message|| 'Something went wrong',
        data:exception,
        status:'faliure'
     }); 
    }
}
