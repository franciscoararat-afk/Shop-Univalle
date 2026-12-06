import { Module } from '@nestjs/common';
import { GetSuggestionsUseCase } from './application/use-cases/get-suggestions.use-case.js';
import { CATALOG_READER, type CatalogReader } from './domain/ports/catalog.reader.js';
import { HttpCatalogReader } from './infrastructure/adapters/catalog-http.reader.js';
import { SearchController } from './infrastructure/http/search.controller.js';

@Module({
  controllers: [SearchController],
  providers: [
    HttpCatalogReader,
    { provide: CATALOG_READER, useExisting: HttpCatalogReader },
    {
      provide: GetSuggestionsUseCase,
      useFactory: (catalog: CatalogReader) => new GetSuggestionsUseCase(catalog),
      inject: [CATALOG_READER],
    },
  ],
})
export class SearchModule {}
