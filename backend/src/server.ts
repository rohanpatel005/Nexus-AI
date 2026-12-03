import { env } from './config/env';
import { AppDataSource } from './database/data-source';
import { createApp } from './app';

async function bootstrap() {
  try {
    await AppDataSource.initialize();
    console.log('PostgreSQL connected via TypeORM');
  } catch (err) {
    console.error('Database initialization failed:', err);
    process.exit(1);
  }

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`NEXUS AI backend listening on http://localhost:${env.PORT}`);
  });
}

bootstrap();
