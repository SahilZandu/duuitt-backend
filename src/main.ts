// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { logger } from './logger.config'; // Import your logger configuration
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as path from 'path';
async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);
  /***************************************************************************** */ 
   //const app = await NestFactory.create<NestExpressApplication>(AppModule); 
  /**************************************************************************** */
   app.useGlobalPipes(new ValidationPipe());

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
/*********************************************************** */
    //app.setViewEngine('ejs');
    //app.setBaseViewsDir(path.join(__dirname, 'views'));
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
