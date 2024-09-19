import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { BadRequestException } from '@nestjs/common';

export function FileInterceptorConfig(userId: string, key: string) {
  return {
    storage: diskStorage({
      destination: (req: any, file, callback) => {
        let uploadPath = '';
        if (key === 'vehicle_license') {
          uploadPath = `./uploads/rider/${userId}/documents/license/`;
        } else {
          uploadPath = `./uploads/rider/documents/${userId}/`;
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
      if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
        return callback(new BadRequestException('Only image files are allowed!'), false);
      }
      callback(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
  };
}
