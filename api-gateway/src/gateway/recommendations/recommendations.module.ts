import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { RecommendationsController } from './recommendations.controller';

@Module({ imports: [HttpModule], controllers: [RecommendationsController] })
export class RecommendationsModule {}
