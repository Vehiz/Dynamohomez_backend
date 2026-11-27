import { Controller, Get, Inject, Query, UseGuards, Post, Param, Body, Req, BadRequestException, ForbiddenException, StreamableFile, Header, Res } from '@nestjs/common';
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

  @Post('listings/:id/moderate')
  async moderateListing(
    @Param('id') id: string,
    @Body() body: { action: 'approve' | 'reject' | 'flag'; reason: string },
    @Req() req: any,
  ) {
    if (!body?.action || !body?.reason) throw new BadRequestException('Action and reason are required');
    const adminId = req.userId || req.user?.id;
    if (!adminId) throw new ForbiddenException('Missing admin user');
    const result = await this.platformService.moderateListing(id, body.action, body.reason, adminId);
    return { success: true, data: result };
  }

  @Get('listings/:id/audit')
  async getListingAudit(@Param('id') id: string) {
    const data = await this.platformService.getListingModerationAudit(id);
    return { success: true, data };
  }

  @Get('verifications')
  async getVerifications(@Query() query: Record<string, string>) {
    const data = await this.platformService.getAdminVerificationQueue({
      page: query.page ? Number(query.page) : 1,
      limit: query.limit ? Number(query.limit) : 20,
      status: query.status,
      search: query.search,
    });
    return { success: true, data };
  }

  @Get('verifications/:id/document')
  @Header('Cache-Control', 'private, no-store')
  async getVerificationDocument(@Param('id') id: string) {
    const document = await this.platformService.getAdminVerificationDocument(id);
    const fs = await import('fs');
    const stream = fs.createReadStream(document.filePath);
    const file = new StreamableFile(stream, { type: document.mimeType, disposition: `inline; filename="${document.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"` });
    return file;
  }

  @Post('verifications/:id/decision')
  async decideVerification(
    @Param('id') id: string,
    @Body() body: { decision: 'approved' | 'rejected'; reason: string },
    @Req() req: any,
  ) {
    if (!body?.decision || !['approved', 'rejected'].includes(body.decision)) {
      throw new BadRequestException('Decision must be approved or rejected.');
    }
    const reviewerId = req.userId || req.user?.id;
    if (!reviewerId) throw new ForbiddenException('Missing reviewer identity');
    const data = await this.platformService.decideAdminVerificationDocument(id, body.decision, body.reason || '', reviewerId);
    return { success: true, data };
  }

  @Get('verifications/:id/audit')
  async getVerificationAudit(@Param('id') id: string) {
    const data = await this.platformService.getAdminVerificationAudit(id);
    return { success: true, data };
  }
}
