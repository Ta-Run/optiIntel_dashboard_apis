import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  getMetrics(@Query('period') period?: string) {
    return this.reportsService.getMetrics(period ?? '7d');
  }

  @Get('charts')
  getCharts(@Query('period') period?: string) {
    return this.reportsService.getCharts(period ?? '7d');
  }

  @Get('dashboard')
  getDashboard() {
    return this.reportsService.getDashboardStats();
  }
}
