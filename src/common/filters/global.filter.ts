import { ArgumentsHost, Catch, ExceptionFilter,HttpException } from '@nestjs/common';

@Catch(HttpException)
export class GlobalFilter<T> implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    let ctx=host.switchToHttp();
    let response = ctx.getResponse();
    let res:any=exception.getResponse();
    let message="";
     if(res.message && res.message[0]){
         if(res.message instanceof Array){
           message=res.message[0];
         }
         else{
          message=res.message;
         }
     }   
     console.log(res);
      response.json({
        statusCode:exception.getStatus() || 500,
        message: message|| 'Something went wrong',
        data:null,
        status:'faliure'
     }); 
    }
}
