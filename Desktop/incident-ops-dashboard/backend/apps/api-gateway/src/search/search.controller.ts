import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilesService } from '../files/files.service';
import { IncidentsService } from '../incidents/incidents.service';
import { DlqService } from '../dlq/dlq.service';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(
    private readonly filesService: FilesService,
    private readonly incidentsService: IncidentsService,
    private readonly dlqService: DlqService,
  ) {}

  @Get()
  async search(@Query('q') query?: string) {
    if (!query || query.length < 2) return [];

    const [files, incidents, dlq] = await Promise.all([
      this.filesService.search(query),
      this.incidentsService.search(query),
      this.dlqService.search(query),
    ]);

    const results: Array<{ type: string; id: string; label: string; sublabel: string; path: string }> = [];

    files.slice(0, 5).forEach((f) => {
      results.push({ type: 'file', id: f.id, label: f.name, sublabel: f.id, path: `/files/${f.id}` });
    });
    incidents.slice(0, 5).forEach((i) => {
      results.push({ type: 'incident', id: i.id, label: i.title, sublabel: i.id, path: `/incidents/${i.id}` });
    });
    dlq.slice(0, 3).forEach((m) => {
      results.push({ type: 'dlq', id: m.id, label: m.failureReason, sublabel: m.id, path: '/dlq' });
    });

    return results.slice(0, 10);
  }
}
