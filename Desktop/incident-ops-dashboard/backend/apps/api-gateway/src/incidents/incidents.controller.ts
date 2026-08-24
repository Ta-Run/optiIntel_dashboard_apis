import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IncidentsService } from './incidents.service';

@ApiTags('Incidents')
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.incidentsService.findAll(query);
  }

  @Get('services')
  getServices() {
    return this.incidentsService.getServices();
  }

  @Get('active')
  findActive(@Query('limit') limit?: string) {
    return this.incidentsService.findActive(parseInt(limit ?? '5', 10));
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.incidentsService.findOne(id);
  }

  @Post(':id/resolve')
  @ApiOperation({ summary: 'Resolve incident' })
  resolve(@Param('id') id: string) {
    return this.incidentsService.resolve(id);
  }

  @Post(':id/ignore')
  ignore(@Param('id') id: string) {
    return this.incidentsService.ignore(id);
  }

  @Post(':id/assign')
  assign(@Param('id') id: string, @Body('assignee') assignee: string) {
    return this.incidentsService.assign(id, assignee);
  }
}
