// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { logger } from './logger.config'; // Import your logger configuration
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);
    app.useGlobalPipes(new ValidationPipe());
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

    await app.listen(3000);
    logger.info('Application is running on port 3000');
  } catch (error) {
    logger.error('Error starting the application', error.stack, error);
    process.exit(1);
  }
}

bootstrap();
