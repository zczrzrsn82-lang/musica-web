import React, { useEffect, useRef } from 'react';
import { FirebaseProvider, useFirebase } from '../context/FirebaseContext';
import { NavigateFn } from '../types/navigation';
import { AdminPage } from './AdminPage';

const ADMIN_SESSION_FLAG = 'musica_admin_active';

interface AdminRouteProps {
  onNavigate: NavigateFn;
}

const AdminSessionGuard: React.FC<AdminRouteProps> = ({ onNavigate }) => {
  const { user, signOut } = useFirebase();
  const hasSignedInRef = useRef(false);

  useEffect(() => {
    if (user) {
      hasSignedInRef.current = true;
      try {
        window.sessionStorage.setItem(ADMIN_SESSION_FLAG, '1');
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (hasSignedInRef.current) {
        try {
          window.sessionStorage.removeItem(ADMIN_SESSION_FLAG);
        } catch {
          // Ignore storage restrictions
        }
        void signOut();
      }
    };
  }, [signOut]);

  return <AdminPage onNavigate={onNavigate} />;
};

export const AdminRoute: React.FC<AdminRouteProps> = ({ onNavigate }) => {
  return (
    <FirebaseProvider>
      <AdminSessionGuard onNavigate={onNavigate} />
    </FirebaseProvider>
  );
};

export default AdminRoute;
