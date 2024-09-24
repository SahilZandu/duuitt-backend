// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { logger } from './logger.config'; // Import your logger configuration
import { ValidationPipe } from '@nestjs/common';
import {GlobalFilter} from "./common/filters/global.filter"
import { ServeStaticModule } from '@nestjs/serve-static';
import helmet from 'helmet';
async function bootstrap() {
  try {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalFilters(new GlobalFilter());
    app.useLogger({
      log: (message: string, context: string) => {
        logger.info(`[${context}] ${message}`);
      },
      error: (message: string, trace: string, context: string) => {
        logger.error(`[${context}] ${message} - ${trace}`);
      },
      warn: (message: string, context: string) => {
        logger.warn(`[${context}] ${message}`);
      },
      debug: (message: string, context: string) => {
        logger.debug(`[${context}] ${message}`);
      },
    });
    app.enableCors({
      origin: '*', // Allow only your frontend
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
      credentials: true, // Include credentials if needed
    });    
/*********************************************************** */

/******************************************************* */
    await app.listen(3001);
//    logger.info('Application is running on port 3001');
  } catch (error) {
 //   console.log('error -- ', error);
    logger.error('Error starting the application', error.stack, error);
    process.exit(1);
  }
}


bootstrap();
