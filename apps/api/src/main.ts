/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app/app.module';
import { parseTrustProxy } from './app/trust-proxy';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Behind a reverse proxy, req.ip (and so every per-IP rate limit) must be
  // the client's address, not the proxy's.
  app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));
  app.use(cookieParser());
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Practio API')
    .setDescription('HTTP API for Practio')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, swaggerConfig),
    {
      useGlobalPrefix: true,
    },
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);
  await signalNxReady(app.getHttpServer());
  Logger.log(`🚀 Application: http://localhost:${port}/${globalPrefix}`);
  Logger.log(`Swagger: http://localhost:${port}/${globalPrefix}/docs`);
}

// Set when Nx waits for this server to be ready.
async function signalNxReady(server: unknown): Promise<void> {
  if (!process.env.NX_READY_SIGNAL_SOCKET) return;

  try {
    // Function keeps TypeScript and bundlers from rewriting or bundling the import.
    const load = new Function('s', 'return import(s)') as (
      s: string,
    ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
    (await load('@nx/js/ready-signal')).emitReadySignal(server);
  } catch {
    // @nx/js isn't installed
  }
}

bootstrap();
