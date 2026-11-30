import React, { useState, useEffect, useMemo } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { BaseModal } from '@shared/ui';
import { extractApiErrorMessage } from '../../services/adminHttpClient';
import './EntityFormModal.css';

const buildInitialValues = (entity, mode, row) => {
  if (mode === 'edit' && row) {
    if (typeof entity.toFormValues === 'function') {
      return entity.toFormValues(row);
    }
    const vals = {};
    for (const field of entity.fields) {
      const raw = row[field.name];
      if (field.type === 'checkbox') {
        vals[field.name] = Boolean(raw);
      } else if (field.type === 'multiselect') {
        vals[field.name] = Array.isArray(raw) ? raw : [];
      } else {
        vals[field.name] = raw ?? '';
      }
    }
    return vals;
  }

  const vals = {};
  for (const field of entity.fields) {
    if (field.defaultValue !== undefined) {
      vals[field.name] = field.defaultValue;
    } else if (field.type === 'checkbox') {
      vals[field.name] = false;
    } else if (field.type === 'multiselect') {
      vals[field.name] = [];
    } else {
      vals[field.name] = '';
    }
  }
  return vals;
};

const getLookupOptions = (field, lookups, formValues) => {
  const key = field.lookupKey;
  if (!key) return [];

  if (key === 'lineas') {
    return (lookups.lineas || []).map((item) => ({
      value: item.LineId,
      label: `${item.LineId} — ${item.Nombre}${item.Activo === false ? ' (Inactiva)' : ''}`
    }));
  }

  if (key === 'turnos') {
    return (lookups.turnos || []).map((item) => ({
      value: item.TurnoId,
      label: `${item.TurnoId} — ${item.Nombre}`
    }));
  }

  if (key === 'personal') {
    return (lookups.personal || []).map((item) => ({
      value: String(item.PersonalId),
      label: `#${item.PersonalId} — ${item.Nombre} (${item.Rol})`
    }));
  }

  if (key === 'modelos') {
    return (lookups.modelos || []).map((item) => ({
      value: String(item.ModeloId),
      label: `#${item.ModeloId} — ${item.Modelo} (${item.CodigoEscaner})`
    }));
  }

  if (key === 'turnoSlots') {
    const parentVal = field.dependsOnField ? formValues[field.dependsOnField] : null;
    const slots = lookups.turnoSlots || [];
    const filtered = parentVal
      ? slots.filter((s) => String(s.TurnoId).toUpperCase() === String(parentVal).toUpperCase())
      : slots;
    return filtered.map((item) => ({
      value: item.Hora_Slot,
      label: `${item.Hora_Slot} (Turno ${item.TurnoId} · Orden ${item.Orden})`
    }));
  }

  return [];
};

const EntityFormModal = ({
  isOpen,
  mode = 'create',
  entity,
  row = null,
  lookups = {},
  onClose,
  onSubmit
}) => {
  const [values, setValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen && entity) {
      setValues(buildInitialValues(entity, mode, row));
      setErrorMsg('');
      setSubmitting(false);
    }
  }, [isOpen, mode, entity, row]);

  const title = useMemo(() => {
    if (!entity) return '';
    return mode === 'edit'
      ? `Editar ${entity.label}`
      : `Nuevo registro — ${entity.label}`;
  }, [entity, mode]);

  if (!entity) return null;

  const handleFieldChange = (field, nextValue) => {
    setValues((prev) => {
      const updated = { ...prev, [field.name]: nextValue };
      // Reset dependent fields (e.g. Hora_Slot when TurnoId changes)
      for (const f of entity.fields) {
        if (f.dependsOnField === field.name) {
          updated[f.name] = '';
        }
      }
      return updated;
    });
  };

  const handleMultiToggle = (fieldName, optionValue) => {
    setValues((prev) => {
      const current = Array.isArray(prev[fieldName]) ? prev[fieldName] : [];
      const exists = current.includes(optionValue);
      return {
        ...prev,
        [fieldName]: exists
          ? current.filter((v) => v !== optionValue)
          : [...current, optionValue]
      };
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    for (const field of entity.fields) {
      const isDisabled = mode === 'edit' && field.disableOnEdit;
      if (isDisabled || !field.required) continue;

      const val = values[field.name];
      if (field.type === 'number') {
        if (val === '' || val === null || val === undefined || Number.isNaN(Number(val))) {
          setErrorMsg(`El campo "${field.label}" es obligatorio y debe ser un número válido.`);
          return;
        }
      } else if (field.type !== 'checkbox' && field.type !== 'multiselect') {
        if (!String(val ?? '').trim()) {
          setErrorMsg(`El campo "${field.label}" es obligatorio.`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err, 'No se pudo guardar el registro.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={title}
      width="500px"
      showCloseIcon={!submitting}
      closeOnOverlayClick={false}
    >
      <p className="entity-form-subtitle">
        Tabla: <code>{entity.tableName}</code>
      </p>

      {errorMsg && (
        <div className="entity-form-error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form className="entity-form" onSubmit={handleFormSubmit}>
        {entity.fields.map((field) => {
          const isDisabled = submitting || (mode === 'edit' && field.disableOnEdit);
          const fieldId = `admin-field-${entity.key}-${field.name}`;

          if (field.type === 'checkbox') {
            return (
              <label key={field.name} className="entity-form-checkbox">
                <input
                  id={fieldId}
                  type="checkbox"
                  checked={Boolean(values[field.name])}
                  onChange={(e) => handleFieldChange(field, e.target.checked)}
                  disabled={isDisabled}
                />
                <span>{field.label}</span>
              </label>
            );
          }

          if (field.type === 'multiselect') {
            const options = getLookupOptions(field, lookups, values);
            const selectedList = Array.isArray(values[field.name]) ? values[field.name] : [];
            return (
              <div key={field.name} className="entity-form-group">
                <label>{field.label}</label>
                <div className="entity-multiselect-box">
                  {options.length === 0 ? (
                    <span className="entity-multiselect-empty">
                      No hay líneas disponibles para asignar.
                    </span>
                  ) : (
                    options.map((opt) => (
                      <label key={opt.value} className="entity-multiselect-item">
                        <input
                          type="checkbox"
                          checked={selectedList.includes(opt.value)}
                          onChange={() => handleMultiToggle(field.name, opt.value)}
                          disabled={isDisabled}
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            );
          }

          if (field.type === 'select') {
            const options = getLookupOptions(field, lookups, values);
            const waitingParent =
              Boolean(field.dependsOnField) && !values[field.dependsOnField];
            return (
              <div key={field.name} className="entity-form-group">
                <label htmlFor={fieldId}>
                  {field.label}
                  {field.required && <span className="entity-required">*</span>}
                </label>
                <select
                  id={fieldId}
                  value={values[field.name] ?? ''}
                  onChange={(e) => handleFieldChange(field, e.target.value)}
                  disabled={isDisabled || waitingParent}
                  required={field.required}
                >
                  <option value="">
                    {waitingParent
                      ? `Primero selecciona ${field.dependsOnField}...`
                      : 'Seleccionar...'}
                  </option>
                  {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (field.type === 'textarea') {
            return (
              <div key={field.name} className="entity-form-group">
                <label htmlFor={fieldId}>
                  {field.label}
                  {field.required && <span className="entity-required">*</span>}
                </label>
                <textarea
                  id={fieldId}
                  rows={2}
                  value={values[field.name] ?? ''}
                  onChange={(e) => handleFieldChange(field, e.target.value)}
                  maxLength={field.maxLength}
                  placeholder={field.placeholder}
                  disabled={isDisabled}
                  required={field.required}
                />
              </div>
            );
          }

          const datalistId = field.suggestions ? `${fieldId}-datalist` : undefined;

          return (
            <div key={field.name} className="entity-form-group">
              <label htmlFor={fieldId}>
                {field.label}
                {field.required && <span className="entity-required">*</span>}
              </label>
              <input
                id={fieldId}
                type={field.type || 'text'}
                value={values[field.name] ?? ''}
                onChange={(e) => handleFieldChange(field, e.target.value)}
                maxLength={field.maxLength}
                min={field.min}
                max={field.max}
                placeholder={field.placeholder}
                disabled={isDisabled}
                required={field.required}
                list={datalistId}
              />
              {datalistId && (
                <datalist id={datalistId}>
                  {field.suggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              )}
            </div>
          );
        })}

        <div className="entity-form-actions">
          <button
            type="button"
            className="entity-btn-cancel"
            onClick={onClose}
            disabled={submitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="entity-btn-save"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="db-admin-spin" />
                Guardando...
              </>
            ) : mode === 'edit' ? (
              'Guardar cambios'
            ) : (
              'Crear registro'
            )}
          </button>
        </div>
      </form>
    </BaseModal>
  );
};

export default EntityFormModal;
