import { Injectable, Inject } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { v4 as uuid } from 'uuid';

@Injectable()
export class S3Service {
  private bucket: string;

  constructor(
    @Inject('S3_CLIENT') private readonly s3: S3Client,
    private readonly configService: ConfigService,
  ) {
    this.bucket = this.configService.get<string>('AWS_S3_BUCKET');
  }

  // async uploadFile(file: Express.Multer.File) {
  //   const key = `${uuid()}-${file.originalname}`;

  //   await this.s3.send(
  //     new PutObjectCommand({
  //       Bucket: this.bucket,
  //       Key: key,
  //       Body: file.buffer,
  //       ContentType: file.mimetype,
  //     }),
  //   );

  //   return {
  //     url: `https://${this.bucket}.s3.${this.configService.get<string>(
  //       'AWS_REGION',
  //     )}.amazonaws.com/${key}`,
  //     key,
  //   };
  // }
  async uploadFile(file: Express.Multer.File, path?: string) {
    const fileName = `${uuid()}-${file.originalname}`;
    const key = path ? `${path}/${fileName}` : fileName;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    return {
      url: `https://${this.bucket}.s3.${this.configService.get<string>('AWS_REGION')}.amazonaws.com/${key}`,
      key,
    };
  }

  async deleteFile(key: string) {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    return { deleted: true };
  }
}
