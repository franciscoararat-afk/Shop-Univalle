import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { DeletePreferencesUseCase } from './application/use-cases/delete-preferences.use-case.js';
import { GetPreferencesUseCase } from './application/use-cases/get-preferences.use-case.js';
import { GetRecommendationsUseCase } from './application/use-cases/get-recommendations.use-case.js';
import { SavePreferencesUseCase } from './application/use-cases/save-preferences.use-case.js';
import { CATALOG_READER, type CatalogReader } from './domain/ports/catalog.reader.js';
import { PREFERENCES_REPOSITORY, type PreferencesRepository } from './domain/ports/preferences.repository.js';
import { HttpCatalogReader } from './infrastructure/adapters/catalog-http.reader.js';
import { MongoPreferencesRepository } from './infrastructure/adapters/preferences-mongo.repository.js';
import { AuthGuard } from './infrastructure/http/auth.guard.js';
import { RecommendationsController } from './infrastructure/http/recommendations.controller.js';
import { PreferencesSchema } from './infrastructure/persistence/preferences-mongo.schema.js';
import { PreferencesInitializer } from './infrastructure/persistence/preferences-initializer.js';

@Module({
  imports: [
    JwtModule.register({}),
    MongooseModule.forFeature([{ name: 'RecommendationPreferences', schema: PreferencesSchema }]),
  ],
  controllers: [RecommendationsController],
  providers: [
    AuthGuard,
    MongoPreferencesRepository,
    PreferencesInitializer,
    HttpCatalogReader,
    { provide: PREFERENCES_REPOSITORY, useExisting: MongoPreferencesRepository },
    { provide: CATALOG_READER, useExisting: HttpCatalogReader },
    {
      provide: GetPreferencesUseCase,
      useFactory: (repository: PreferencesRepository) => new GetPreferencesUseCase(repository),
      inject: [PREFERENCES_REPOSITORY],
    },
    {
      provide: SavePreferencesUseCase,
      useFactory: (repository: PreferencesRepository) => new SavePreferencesUseCase(repository),
      inject: [PREFERENCES_REPOSITORY],
    },
    {
      provide: DeletePreferencesUseCase,
      useFactory: (repository: PreferencesRepository) => new DeletePreferencesUseCase(repository),
      inject: [PREFERENCES_REPOSITORY],
    },
    {
      provide: GetRecommendationsUseCase,
      useFactory: (repository: PreferencesRepository, catalog: CatalogReader) =>
        new GetRecommendationsUseCase(repository, catalog),
      inject: [PREFERENCES_REPOSITORY, CATALOG_READER],
    },
  ],
})
export class RecommendationsModule {}
