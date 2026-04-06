
import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { sendValidationError } from '../utils/response';
import logger from '../utils/logger';

export function validate(req: Request, res: Response, next: NextFunction): void {
  logger.debug(` [Validate Middleware] Running validation check for ${req.method} ${req.path}`);

  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorArray = errors.array();
    logger.warn(' [Validate Middleware] Validation FAILED:', { errors: errorArray });
    sendValidationError(res, errorArray);
    return;
  }

  logger.debug(' [Validate Middleware] Validation PASSED');
  next();
}
