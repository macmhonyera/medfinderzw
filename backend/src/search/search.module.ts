import { Module } from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';
import { LocationModule } from '../location/location.module';

@Module({
  imports: [LocationModule],
  providers: [SearchService],
  controllers: [SearchController],
})
export class SearchModule {}
