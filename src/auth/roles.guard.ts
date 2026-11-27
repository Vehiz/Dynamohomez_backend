import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class RolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const req = request as unknown as Record<string, unknown>;
    const role = typeof req.userRole === 'string' ? req.userRole : '';
    const rolesFromToken = Array.isArray(req.userRoles)
      ? (req.userRoles as unknown[]).map((item) => String(item))
      : [];

    const userRoles = new Set<string>([role, ...rolesFromToken].filter(Boolean));
    const url = String((req as { originalUrl?: string }).originalUrl || (request as { url?: string }).url || '');

    if (url.startsWith('/api/admin')) {
      if (!userRoles.has('admin')) {
        throw new ForbiddenException('You do not have permission to perform this action.');
      }
      return true;
    }

    if (url.includes('/api/listings') && String((request as { method?: string }).method || '').toUpperCase() === 'DELETE') {
      const allowed = ['admin', 'property-owner', 'landlord'].some((item) => userRoles.has(item));
      if (!allowed) throw new ForbiddenException('You do not have permission to perform this action.');
      return true;
    }

    return true;
  }
}
