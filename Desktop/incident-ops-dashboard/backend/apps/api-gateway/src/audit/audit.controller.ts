import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuditService } from './audit.service';

@ApiTags('Audit Logs')
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.auditService.findAll(query);
  }

  @Get('actions')
  getActions() {
    return this.auditService.getActions();
  }

  @Get('users')
  getUsers() {
    return this.auditService.getUsers();
  }
}
