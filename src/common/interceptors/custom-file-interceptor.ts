import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Observable } from 'rxjs';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { BadRequestException } from '@nestjs/common';
import { map } from 'rxjs/operators'; 
import { tap } from 'rxjs/operators';
@Injectable()
export class CustomFileInterceptor implements NestInterceptor {
  constructor(private readonly name: any) {}


//  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
//   const request = context.switchToHttp().getRequest();
//   const userId = request.user.id;
//   const key = request.body.key;
//   FileInterceptor(this.name, {
//     storage: diskStorage({
//       destination: (request:any, file, callback) => {
//           console.log("jjjjjjjj",request.body);
//         const { key, ...data } = request.body;
//         let uploadPath = '';
//         if (key === 'vehicle_license') {
//           uploadPath = `./uploads/rider/${request.user.id}/documents/license/`;
//         } else {
//           uploadPath = `./uploads/rider/documents/${request.user.id}/`;
//         }

//         if (!existsSync(uploadPath)) {
//           mkdirSync(uploadPath, { recursive: true });
//         }
//         callback(null, uploadPath);
//       },
//       filename: (req, file, callback) => {
//         const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
//         const filename = `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`;
//         callback(null, filename);
//       },
//     }),
//     fileFilter: (req, file, callback) => {
     
//       if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
//         return callback(new BadRequestException('Only image files are allowed!'), false);
//       }
//       callback(null, true);
//     },
//     limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
//   })

  
  
//   return next.handle();
//  // return interceptor.intercept(context, next);
// }

intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
  const request = context.switchToHttp().getRequest();
  const userId = request.user.id;
  const key = request.body.key;

  return next.handle().pipe(
    map(() => {
      const fileInterceptor =  
      FileInterceptor(this.name, {
            storage: diskStorage({
              destination: (request:any, file, callback) => {
                const { key, ...data } = request.body;
                let uploadPath = '';
                if (key === 'vehicle_license') {
                  uploadPath = `./uploads/rider/${request.user.id}/documents/license/`;
                } else {
                  uploadPath = `./uploads/rider/documents/${request.user.id}/`;
                }
        
                if (!existsSync(uploadPath)) {
                  mkdirSync(uploadPath, { recursive: true });
                }
                callback(null, uploadPath);
              },
              filename: (req, file, callback) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const filename = `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`;
                callback(null, filename);
              },
            }),
            fileFilter: (req, file, callback) => {
               console.log("file in filter", file);
              if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
                return callback(new BadRequestException('Only image files are allowed!'), false);
              }
              callback(null, true);
            },
            limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
          })
      console.log("fileintercep",fileInterceptor);  
      return {
        statusCode:200,
        data:fileInterceptor,
        status:"success",
        message:""
      }
      return request.files; // or request.file depending on your use case
    }),
  );
}

}
