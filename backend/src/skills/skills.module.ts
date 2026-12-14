import { Controller, Get, Module, Query } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { DatabaseService } from '../database/database.service';

// GET /skills?q= : référentiel des compétences (offer.skills).
@Controller('skills')
export class SkillsController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async list(@Query('q') q?: string) {
    const result = await this.db.query(
      `SELECT id, name FROM offer.skills
        WHERE ($1::text IS NULL OR name ILIKE '%' || $1 || '%')
        ORDER BY name
        LIMIT 100`,
      [q?.trim() || null],
    );
    return result.rows;
  }
}

@Module({ imports: [DatabaseModule], controllers: [SkillsController] })
export class SkillsModule {}
