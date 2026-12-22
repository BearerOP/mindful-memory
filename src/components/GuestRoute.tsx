import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface GuestRouteProps {
  children: React.ReactNode;
}

/** For pages that only make sense signed out, such as the login page: a signed-in person is sent to their brain. */
export function GuestRoute({ children }: GuestRouteProps) {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/brain" replace />;
  }

  return <>{children}</>;
}
