import { Module } from '@nestjs/common';
import { PlatformService } from './platform.service';
import { ListingsController } from './platform.listings.controller';
import { ProfilesController } from './platform.profiles.controller';
import { RequestsController } from './platform.requests.controller';
import { UsersController } from './platform.users.controller';
import { StatsController } from './platform.stats.controller';
import { WalletController } from './platform.wallet.controller';
import { AdminController } from './platform.admin.controller';
import { DatabaseService } from '../config/database';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { RolesGuard } from '../auth/roles.guard';

@Module({
  controllers: [
    ListingsController,
    ProfilesController,
    RequestsController,
    UsersController,
    StatsController,
    WalletController,
    AdminController,
  ],
  providers: [PlatformService, DatabaseService, JwtAuthGuard, RolesGuard],
  exports: [PlatformService],
})
export class PlatformModule {}
