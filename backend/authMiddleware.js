import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'reporter-secret-key-change-in-production';

/**
 * Middleware de autenticación JWT
 * Valida el token en el header Authorization: Bearer <token>
 */
export function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'No se proporcionó token de autenticación'
      });
    }

    const token = authHeader.substring(7); // Remover "Bearer "

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded; // Agregar datos del usuario al request
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expirado',
          code: 'TOKEN_EXPIRED'
        });
      }
      return res.status(401).json({
        success: false,
        error: 'Token inválido'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Error interno del servidor'
    });
  }
}

/**
 * Generar JWT para un usuario
 */
export function generateToken(user) {
  return jwt.sign(
    {
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' } // Token válido por 7 días
  );
}

export { JWT_SECRET };
