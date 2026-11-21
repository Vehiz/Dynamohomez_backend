import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PlatformService } from './platform.service';

const ADMIN_LISTING_TYPES = ['shared', 'roommate', 'takeover'] as const;

class AdminListingsQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsIn(ADMIN_LISTING_TYPES)
  type?: (typeof ADMIN_LISTING_TYPES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(
    @Inject(PlatformService)
    private readonly platformService: PlatformService,
  ) {}

  @Get('overview')
  async getOverview() {
    const data = await this.platformService.getAdminOverview();
    return { success: true, data };
  }

  @Get('listings')
  async getListings(@Query() query: AdminListingsQuery) {
    const data = await this.platformService.getAdminListings(query);
    return { success: true, data };
  }
}
