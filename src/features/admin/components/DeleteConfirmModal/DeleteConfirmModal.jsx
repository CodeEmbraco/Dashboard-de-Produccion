import React, { useState, useEffect } from 'react';
import { AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { BaseModal } from '@shared/ui';
import { extractApiErrorMessage } from '../../services/adminHttpClient';
import '../EntityFormModal/EntityFormModal.css';

const DeleteConfirmModal = ({ isOpen, entity, row, onClose, onConfirm }) => {
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setDeleting(false);
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!entity || !row) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    setErrorMsg('');
    try {
      await onConfirm(row);
      onClose();
    } catch (err) {
      setErrorMsg(
        extractApiErrorMessage(err, 'No se pudo eliminar el registro seleccionado.')
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={deleting ? undefined : onClose}
      title={`Eliminar de ${entity.label}`}
      width="430px"
      showCloseIcon={!deleting}
      closeOnOverlayClick={false}
    >
      <div className="delete-confirm-box">
        ¿Estás seguro de dar de baja este registro de la tabla{' '}
        <strong>{entity.tableName}</strong>? Esta acción no se puede deshacer.
        <span className="delete-confirm-target">{entity.getRowLabel(row)}</span>
      </div>

      {errorMsg && (
        <div className="entity-form-error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="entity-form-actions">
        <button
          type="button"
          className="entity-btn-cancel"
          onClick={onClose}
          disabled={deleting}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="entity-btn-danger"
          onClick={handleConfirm}
          disabled={deleting}
        >
          {deleting ? (
            <>
              <Loader2 size={15} className="db-admin-spin" />
              Eliminando...
            </>
          ) : (
            <>
              <Trash2 size={15} />
              Eliminar
            </>
          )}
        </button>
      </div>
    </BaseModal>
  );
};

export default DeleteConfirmModal;
