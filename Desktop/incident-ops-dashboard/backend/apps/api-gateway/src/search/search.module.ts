import { Module } from '@nestjs/common';
import { SearchController } from './search.controller';
import { FilesModule } from '../files/files.module';
import { IncidentsModule } from '../incidents/incidents.module';
import { DlqModule } from '../dlq/dlq.module';

@Module({
  imports: [FilesModule, IncidentsModule, DlqModule],
  controllers: [SearchController],
})
export class SearchModule {}
