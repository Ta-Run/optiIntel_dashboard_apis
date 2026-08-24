import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FilesService } from './files.service';

@ApiTags('Files')
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get()
  @ApiOperation({ summary: 'List files with optional filters' })
  findAll(@Query() query: Record<string, string>) {
    return this.filesService.findAll(query);
  }

  @Get('uploaders')
  @ApiOperation({ summary: 'List users who have uploaded files' })
  getUploaders() {
    return this.filesService.getUploaders();
  }

  @Get('recent')
  @ApiOperation({ summary: 'Recent files for dashboard' })
  findRecent(@Query('limit') limit?: string) {
    return this.filesService.findRecent(parseInt(limit ?? '5', 10));
  }

  @Get('chart')
  @ApiOperation({ summary: 'Processing chart data' })
  getChart(@Query('period') period?: string) {
    return this.filesService.getProcessingChart(period ?? '24h');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get file by ID' })
  findOne(@Param('id') id: string) {
    return this.filesService.findOne(id);
  }

  @Post('upload')
  @ApiOperation({ summary: 'Upload a file' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  upload(@UploadedFile() file: Express.Multer.File) {
    return this.filesService.upload(file);
  }

  @Post(':id/retry')
  @ApiOperation({ summary: 'Retry file processing' })
  retry(@Param('id') id: string) {
    return this.filesService.retry(id);
  }

  @Post(':id/reprocess')
  @ApiOperation({ summary: 'Reprocess file from validation' })
  reprocess(@Param('id') id: string) {
    return this.filesService.reprocess(id);
  }
}
