import { Controller, Get } from '@nestjs/common';
import { Public } from './common/session';
import { DatabaseService } from './database/database.service';

@Controller()
export class AppController {
  constructor(private readonly db: DatabaseService) {}

  // Route de santé utilisée par le déploiement (HEALTH_PATH=/api/v1/health) :
  // 200 seulement si la base répond.
  @Public()
  @Get('health')
  async health() {
    await this.db.query('SELECT 1');
    return { status: 'ok' };
  }
}
