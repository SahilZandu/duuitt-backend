// import { ArgumentsHost, Catch, ExceptionFilter,HttpException } from '@nestjs/common';

// @Catch(HttpException)
// export class GlobalFilter<T> implements ExceptionFilter {
//   catch(exception: HttpException, host: ArgumentsHost) {
//     let ctx=host.switchToHttp();
//     let response = ctx.getResponse();
//     let res:any=exception.getResponse();
//     let message="";

//      if(res.message && res.message[0]){
//          if(res.message instanceof Array){
//            message=res.message[0];
//          }
//          else{
//           message=res.message;
//          }
//      }
//       response.json({
//         statusCode:exception.getStatus() || 500,
//         message: message|| 'Something went wrong',
//         data:null,
//         status:'faliure'
//      });
//     }
// }

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class GlobalFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Something went wrong';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse() as any;
      if (res?.message) {
        message = Array.isArray(res.message) ? res.message[0] : res.message;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    if (!response.headersSent) {
      response.status(status).json({
        statusCode: status,
        message,
        data: null,
        status: 'failure',
      });
    }
  }
}
