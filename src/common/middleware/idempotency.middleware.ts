import { Injectable, NestMiddleware, BadRequestException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';

interface IdempotencyRequest extends Request {
  idempotencyKey?: string;
  idempotencyResponse?: any;
}

@Injectable()
export class IdempotencyMiddleware implements NestMiddleware {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async use(req: IdempotencyRequest, res: Response, next: NextFunction) {
    const idempotencyKey = req.headers['idempotency-key'] as string;
    
    if (!idempotencyKey) {
      return next();
    }

    // Check if we've already processed this request
    const existingLog = await this.auditLogRepository.findOne({
      where: {
        meta: { idempotencyKey },
      },
    });

    if (existingLog) {
      // Return cached response
      req.idempotencyKey = idempotencyKey;
      req.idempotencyResponse = existingLog.meta?.response;
      
      return res.status(200).json(existingLog.meta?.response);
    }

    // Store idempotency key for later use
    req.idempotencyKey = idempotencyKey;
    
    next();
  }
}

