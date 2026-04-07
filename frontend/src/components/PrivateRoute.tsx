import { Navigate } from 'react-router-dom';

interface PrivateRouteProps {
  children: React.ReactNode;
}

/**
 * Componente que protege rutas privadas
 * Redirige a /login si no hay token de autenticación
 */
export default function PrivateRoute({ children }: PrivateRouteProps) {
  const token = localStorage.getItem('auth_token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
