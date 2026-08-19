import { validationResult } from 'express-validator';

export function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const fieldErrors = {};
  for (const err of result.array()) {
    if (!fieldErrors[err.path]) fieldErrors[err.path] = err.msg;
  }

  return res.status(422).json({
    message: 'Please correct the highlighted fields',
    errors: fieldErrors,
  });
}
