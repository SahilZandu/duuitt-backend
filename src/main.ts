// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { logger } from './logger.config'; // Import your logger configuration
import { ValidationPipe } from '@nestjs/common';
import { GlobalFilter } from './common/filters/global.filter';
import { LocationGateway } from './common/gateways/Location.gateway';
import { IoAdapter } from '@nestjs/platform-socket.io';
import helmet from 'helmet';
import * as multer from 'multer';
async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);
    const allowedOrigins = [
      'http://localhost:3000/', // Your React app's URL
      // 'http://duuitt.hashsoft.io/',
      'http://localhost:5173', // Any other allowed origin
      // 'https://duuitt.hsdevbox.com/',
      'https://duuitt.hashsoftware.com/',
      'https://api.duuitt.com/',
    ];
    app.enableCors();
    // app.use(multer().any());
    app.use(helmet());
    app.useWebSocketAdapter(new IoAdapter(app));
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.useGlobalFilters(new GlobalFilter());

    // app.useWebSocketAdapter(new LocationGateway());
    // app.useLogger({
    //   log: (message: string, context: string) => {
    //     logger.info(`[${context}] ${message}`);
    //   },
    //   error: (message: string, trace: string, context: string) => {
    //     logger.error(`[${context}] ${message} - ${trace}`);
    //   },
    //   warn: (message: string, context: string) => {
    //     logger.warn(`[${context}] ${message}`);
    //   },
    //   debug: (message: string, context: string) => {
    //     logger.debug(`[${context}] ${message}`);
    //   },
    // });

    /*********************************************************** */

    /******************************************************* */
    await app.listen(3001);
  } catch (error) {
    logger.error('Error starting the application', error.stack, error);
    process.exit(1);
  }
}

bootstrap();
