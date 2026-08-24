import { Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DlqService } from './dlq.service';

@ApiTags('DLQ')
@Controller('dlq')
export class DlqController {
  constructor(private readonly dlqService: DlqService) {}

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.dlqService.findAll(query);
  }

  @Get('queues')
  getQueues() {
    return this.dlqService.getQueues();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dlqService.findOne(id);
  }

  @Post(':id/retry')
  retry(@Param('id') id: string) {
    return this.dlqService.retry(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.dlqService.remove(id);
  }
}
