import React, { useState, useEffect } from 'react';
import { Lock, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { BaseModal } from '@shared/ui';
import adminAuthService from '../../services/adminAuthService';
import { extractApiErrorMessage } from '../../services/adminHttpClient';
import './AdminLoginModal.css';

const AdminLoginModal = ({ isOpen, onClose, onSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setUsername('');
      setPassword('');
      setShowPassword(false);
      setErrorMsg('');
      setSubmitting(false);
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg('Ingresa tu usuario y contraseña de administrador.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const session = await adminAuthService.login({
        username: username.trim(),
        password
      });
      onClose?.();
      onSuccess?.(session);
    } catch (err) {
      setErrorMsg(
        extractApiErrorMessage(err, 'No se pudo iniciar sesión. Verifica tus credenciales.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title="Acceso Administrador BD"
      width="390px"
      showCloseIcon={!submitting}
      closeOnOverlayClick={!submitting}
    >
      <div className="db-admin-login-header-badge">
        <Lock size={16} />
        <span>Autenticación contra servidor</span>
      </div>

      <p className="db-admin-login-desc">
        Inicia sesión con las credenciales de administrador configuradas en el backend para
        gestionar las entidades de la base de datos.
      </p>

      {errorMsg && (
        <div className="db-admin-login-error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form className="db-admin-login-form" onSubmit={handleSubmit}>
        <div className="db-admin-login-field">
          <label htmlFor="db-admin-username">Usuario</label>
          <input
            id="db-admin-username"
            type="text"
            autoComplete="username"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Usuario administrador"
            disabled={submitting}
          />
        </div>

        <div className="db-admin-login-field">
          <label htmlFor="db-admin-password">Contraseña</label>
          <div className="db-admin-password-wrapper">
            <input
              id="db-admin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={submitting}
            />
            <button
              type="button"
              className="db-admin-password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              tabIndex={-1}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="db-admin-login-actions">
          <button
            type="button"
            className="db-admin-btn-cancel"
            onClick={onClose}
            disabled={submitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="db-admin-btn-submit"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="db-admin-spin" />
                Verificando...
              </>
            ) : (
              'Ingresar'
            )}
          </button>
        </div>
      </form>
    </BaseModal>
  );
};

export default AdminLoginModal;
