import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { RecommendationsService } from './recommendations/application/recommendations.service.js';
import { CATALOG_READER, PREFERENCES_REPOSITORY } from './recommendations/domain/recommendations.js';
import { AuthGuard } from './recommendations/infrastructure/auth.guard.js';
import { HttpCatalogReader } from './recommendations/infrastructure/catalog.http.js';
import { MongoPreferencesRepository, PreferencesSchema } from './recommendations/infrastructure/preferences.mongo.js';
import { RecommendationsController } from './recommendations/infrastructure/recommendations.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    JwtModule.register({}),
    MongooseModule.forRoot(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/univalle_recommendations'),
    MongooseModule.forFeature([{ name: 'RecommendationPreferences', schema: PreferencesSchema }]),
  ],
  controllers: [RecommendationsController],
  providers: [
    AuthGuard,
    RecommendationsService,
    { provide: PREFERENCES_REPOSITORY, useClass: MongoPreferencesRepository },
    { provide: CATALOG_READER, useClass: HttpCatalogReader },
  ],
})
export class AppModule {}
