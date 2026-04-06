

import { body, param, query } from 'express-validator';
import { UserRole, UserStatus, TransactionType } from '../types';


export const validateRegister = [
  body('email')
    .isEmail().withMessage('Must be a valid email address')
    .normalizeEmail(),

  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),

  body('full_name')
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be 2-100 characters'),

  body('role')
    .optional()
    .isIn(Object.values(UserRole)).withMessage(`Role must be one of: ${Object.values(UserRole).join(', ')}`),
];

export const validateLogin = [
  body('email')
    .isEmail().withMessage('Must be a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required'),
];


export const validateUpdateUser = [
  param('id').isUUID().withMessage('User ID must be a valid UUID'),

  body('full_name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be 2-100 characters'),

  body('role')
    .optional()
    .isIn(Object.values(UserRole)).withMessage(`Role must be one of: ${Object.values(UserRole).join(', ')}`),

  body('status')
    .optional()
    .isIn(Object.values(UserStatus)).withMessage(`Status must be one of: ${Object.values(UserStatus).join(', ')}`),
];

export const validateUserId = [
  param('id').isUUID().withMessage('User ID must be a valid UUID'),
];


export const validateCreateTransaction = [
  body('amount')
    .isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),

  body('type')
    .isIn(Object.values(TransactionType))
    .withMessage(`Type must be one of: ${Object.values(TransactionType).join(', ')}`),

  body('category')
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('Category must be 1-100 characters'),

  body('date')
    .isISO8601().withMessage('Date must be in ISO 8601 format (YYYY-MM-DD)')
    .toDate(),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Notes must not exceed 500 characters'),
];

export const validateUpdateTransaction = [
  param('id').isUUID().withMessage('Transaction ID must be a valid UUID'),

  body('amount')
    .optional()
    .isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),

  body('type')
    .optional()
    .isIn(Object.values(TransactionType))
    .withMessage(`Type must be one of: ${Object.values(TransactionType).join(', ')}`),

  body('category')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('Category must be 1-100 characters'),

  body('date')
    .optional()
    .isISO8601().withMessage('Date must be in ISO 8601 format (YYYY-MM-DD)'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Notes must not exceed 500 characters'),
];

export const validateTransactionId = [
  param('id').isUUID().withMessage('Transaction ID must be a valid UUID'),
];


export const validateDateRange = [
  query('date_from')
    .optional()
    .isISO8601().withMessage('date_from must be a valid date (YYYY-MM-DD)'),

  query('date_to')
    .optional()
    .isISO8601().withMessage('date_to must be a valid date (YYYY-MM-DD)'),
];
