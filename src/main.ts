// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { logger } from './logger.config'; // Import your logger configuration
import { ValidationPipe } from '@nestjs/common';
import {GlobalFilter} from "./common/filters/global.filter"
import { LocationGateway } from './common/gateways/Location.gateway';
import { IoAdapter } from '@nestjs/platform-socket.io';
import helmet from 'helmet';
import * as multer from 'multer';
async function bootstrap() {
  try {
  const app = await NestFactory.create(AppModule);
  const allowedOrigins = [
    'http://localhost:3000', // Your React app's URL
    'https://duuitt.hashsoft.io',     // Any other allowed origin
];
app.enableCors({
  origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or Postman)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.indexOf(origin) !== -1) {
          callback(null, true); // Allow the request
      } 
  },
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  //credentials: true, // Allow credentials
});
  // app.use(multer().any());
  app.use(helmet());
  app.useWebSocketAdapter(new IoAdapter(app));
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true ,forbidNonWhitelisted: true,}));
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
