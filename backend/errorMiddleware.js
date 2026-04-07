/**
 * Middleware global de manejo de errores para Express
 * Captura todos los errores no manejados y los convierte en respuestas JSON apropiadas
 */

/**
 * Sanitizar mensaje de error para no exponer información sensible
 */
function sanitizeErrorMessage(message) {
  // No exponer tokens, API keys, o passwords en logs
  const sensitivePatterns = [
    /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    /sk-[a-zA-Z0-9]{48}/gi,
    /password["\s:=]+[^\s"]+/gi,
    /token["\s:=]+[^\s"]+/gi,
  ];

  let sanitized = message;
  sensitivePatterns.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  });

  return sanitized;
}

/**
 * Middleware de manejo de errores global
 */
export function errorMiddleware(err, req, res, next) {
  // Log del error (sanitizado)
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.path;
  const sanitizedMessage = sanitizeErrorMessage(err.message || 'Unknown error');
  
  console.error(`[${timestamp}] ${method} ${path} - Error:`, {
    message: sanitizedMessage,
    stack: err.stack?.split('\n').slice(0, 3).join('\n'), // Solo primeras 3 líneas del stack
  });

  // Determinar código de estado
  const statusCode = err.statusCode || err.status || 500;

  // Mensaje de error apropiado
  let errorMessage = sanitizedMessage;
  
  // En producción, no exponer detalles internos
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    errorMessage = 'Error interno del servidor';
  }

  // Respuesta JSON estandarizada
  res.status(statusCode).json({
    success: false,
    error: errorMessage,
    code: err.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV !== 'production' && {
      stack: err.stack?.split('\n').slice(0, 5), // Stack trace solo en dev
    }),
  });
}

/**
 * Middleware para capturar errores async/await
 * Envuelve funciones async para que los errores se propaguen correctamente
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
