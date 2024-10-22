// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { logger } from './logger.config'; // Import your logger configuration
import { ValidationPipe } from '@nestjs/common';
import {GlobalFilter} from "./common/filters/global.filter"
import { LocationGateway } from './common/gateways/Location.gateway';
import { IoAdapter } from '@nestjs/platform-socket.io';
import helmet from 'helmet';
async function bootstrap() {
  try {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.useWebSocketAdapter(new IoAdapter(app));
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalFilters(new GlobalFilter());
  app.enableCors({
    origin: "*", // Allows all origins, specify a URL string or array for specific origins
    credentials: true, // Allows cookies to be sent
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  });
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
