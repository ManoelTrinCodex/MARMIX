export class AppError extends Error {
  constructor(message, code = 'INTERNAL_ERROR', source = 'unknown', details = null, status = 500) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.source = source;
    this.details = details;
    this.status = status;
  }
}

export const getZodError = (validation) => {
  const firstError = validation.error.issues?.[0] || validation.error.errors?.[0];
  return firstError?.message || 'Dados inválidos fornecidos.';
}
