import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import AdminLoginModal from '@features/admin/components/AdminLoginModal/AdminLoginModal';
import adminAuthService from '@features/admin/services/adminAuthService';
import './AppFooter.css';

const AppFooter = () => {
  const navigate = useNavigate();
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [checkingSession, setCheckingSession] = useState(false);

  const handleAdminTriggerClick = async () => {
    if (checkingSession) return;
    setCheckingSession(true);
    try {
      const user = await adminAuthService.getMe();
      if (user) {
        navigate('/admin');
        return;
      }
      setIsLoginOpen(true);
    } catch {
      setIsLoginOpen(true);
    } finally {
      setCheckingSession(false);
    }
  };

  return (
    <>
      <footer className="dashboard-footer-main">
        <button
          type="button"
          className="footer-admin-trigger"
          onClick={handleAdminTriggerClick}
          title="Administración de Base de Datos"
          aria-label="Abrir acceso de administrador"
          disabled={checkingSession}
        >
          <Lock size={13} strokeWidth={2.2} />
        </button>

        <p>
          © 2026 Nidec ACIM. Todos los derechos reservados. | Tablas de Productividad | Departamento TI COLD MÉXICO
        </p>
      </footer>

      <AdminLoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onSuccess={() => navigate('/admin')}
      />
    </>
  );
};

export default AppFooter;
