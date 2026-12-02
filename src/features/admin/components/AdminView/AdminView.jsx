import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Factory,
  FlaskConical,
  GitBranch,
  Layers,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  Target,
  ToggleRight,
  Trash2,
  Users,
  XCircle
} from 'lucide-react';
import { ADMIN_ENTITIES, getEntityByKey } from '../../config/entitiesConfig';
import { useProduction } from '@shared/components/ProductionProvider/ProductionContext';
import adminAuthService from '../../services/adminAuthService';
import adminApiService from '../../services/adminApiService';
import { extractApiErrorMessage } from '../../services/adminHttpClient';
import AdminLoginModal from '../AdminLoginModal/AdminLoginModal';
import EntityFormModal from '../EntityFormModal/EntityFormModal';
import DeleteConfirmModal from '../DeleteConfirmModal/DeleteConfirmModal';
import './AdminView.css';

const ENTITY_ICONS = {
  Factory,
  Users,
  Link2,
  AlertTriangle,
  Cpu,
  Layers,
  Clock,
  CalendarClock,
  GitBranch,
  Target,
  Sliders,
  ToggleRight
};

const LOOKUP_ENTITY_KEYS = new Set(['lineas', 'turnos', 'turno-slots', 'personal', 'modelos']);

const getSummaryCount = (summary, entityKey) => {
  if (!summary) return null;
  if (entityKey === 'lineas') return summary.lineas?.total ?? null;
  if (entityKey === 'personal') return summary.personal?.total ?? null;
  if (entityKey === 'motivos') return summary.motivos ?? null;
  if (entityKey === 'modelos') return summary.modelos ?? null;
  if (entityKey === 'turnos') return summary.turnos?.total ?? null;
  if (entityKey === 'metas-default') return summary.metasDefault ?? null;
  return null;
};

const getSearchableText = (row, entity) => {
  const parts = [];
  for (const col of entity.columns) {
    if (col.type === 'chips' && typeof col.getChips === 'function') {
      parts.push(...col.getChips(row));
    } else if (typeof col.format === 'function') {
      parts.push(col.format(row[col.key], row));
    } else {
      parts.push(row[col.key]);
    }
  }
  return parts
    .filter((v) => v !== null && v !== undefined)
    .map((v) => String(v).toLowerCase())
    .join(' ');
};

const AdminView = () => {
  const navigate = useNavigate();
  const { isDemoMode, setDemoMode } = useProduction();

  const [authStatus, setAuthStatus] = useState('checking'); // 'checking' | 'authenticated' | 'unauthenticated'
  const [adminUser, setAdminUser] = useState(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const [selectedEntityKey, setSelectedEntityKey] = useState(ADMIN_ENTITIES[0].key);
  const [summary, setSummary] = useState(null);
  const [entityCounts, setEntityCounts] = useState({});
  const [lookups, setLookups] = useState({
    lineas: [],
    turnos: [],
    turnoSlots: [],
    personal: [],
    modelos: []
  });

  const [rows, setRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [rowsError, setRowsError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const rowsRequestIdRef = useRef(0);

  const [formModalState, setFormModalState] = useState({
    isOpen: false,
    mode: 'create',
    row: null
  });
  const [deleteModalState, setDeleteModalState] = useState({
    isOpen: false,
    row: null
  });
  const [togglingKey, setTogglingKey] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const activeEntity = useMemo(
    () => getEntityByKey(selectedEntityKey),
    [selectedEntityKey]
  );

  const showFeedback = useCallback((type, text) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const handleAuthError = useCallback((err) => {
    if (err?.response?.status === 401) {
      setAdminUser(null);
      setAuthStatus('unauthenticated');
      setIsLoginModalOpen(true);
      return true;
    }
    return false;
  }, []);

  const loadSummaryAndLookups = useCallback(async () => {
    try {
      const [summaryRes, lineasRes, turnosRes, slotsRes, personalRes, modelosRes] =
        await Promise.all([
          adminApiService.getSummary(),
          adminApiService.listLineas(),
          adminApiService.listTurnos(),
          adminApiService.listTurnoSlots(),
          adminApiService.listPersonal(),
          adminApiService.listModelos()
        ]);

      setSummary(summaryRes || null);
      setLookups({
        lineas: Array.isArray(lineasRes) ? lineasRes : [],
        turnos: Array.isArray(turnosRes) ? turnosRes : [],
        turnoSlots: Array.isArray(slotsRes) ? slotsRes : [],
        personal: Array.isArray(personalRes) ? personalRes : [],
        modelos: Array.isArray(modelosRes) ? modelosRes : []
      });
    } catch (err) {
      handleAuthError(err);
    }
  }, [handleAuthError]);

  const loadEntityRows = useCallback(
    async (entity, { clearBeforeLoad = false } = {}) => {
      if (!entity) return;
      const requestId = ++rowsRequestIdRef.current;
      if (clearBeforeLoad) {
        setRows([]);
      }
      setLoadingRows(true);
      setRowsError('');
      try {
        const data = await entity.list();
        if (requestId !== rowsRequestIdRef.current) return;
        const list = Array.isArray(data) ? data : [];
        setRows(list);
        setEntityCounts((prev) => ({ ...prev, [entity.key]: list.length }));
      } catch (err) {
        if (requestId !== rowsRequestIdRef.current) return;
        if (!handleAuthError(err)) {
          setRowsError(
            extractApiErrorMessage(err, `No se pudo cargar el listado de ${entity.label}.`)
          );
          setRows([]);
        }
      } finally {
        if (requestId === rowsRequestIdRef.current) {
          setLoadingRows(false);
        }
      }
    },
    [handleAuthError]
  );

  // Verify existing backend session on mount
  useEffect(() => {
    let isMounted = true;
    adminAuthService
      .getMe()
      .then((user) => {
        if (!isMounted) return;
        if (user) {
          setAdminUser(user);
          setAuthStatus('authenticated');
        } else {
          setAuthStatus('unauthenticated');
          setIsLoginModalOpen(true);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setAuthStatus('unauthenticated');
        setIsLoginModalOpen(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Load summary + lookups when authenticated
  useEffect(() => {
    if (authStatus === 'authenticated') {
      loadSummaryAndLookups();
    }
  }, [authStatus, loadSummaryAndLookups]);

  // Load selected entity rows when authenticated or entity changes
  useEffect(() => {
    if (authStatus === 'authenticated' && activeEntity) {
      setSearchTerm('');
      loadEntityRows(activeEntity, { clearBeforeLoad: true });
    }
  }, [authStatus, activeEntity, loadEntityRows]);

  const handleLoginSuccess = (session) => {
    setAdminUser(session?.user || { username: 'admin', role: 'admin' });
    setAuthStatus('authenticated');
    setIsLoginModalOpen(false);
  };

  const handleToggleDemoMode = () => {
    const nextState = !isDemoMode;
    setDemoMode(nextState);
    showFeedback(
      'success',
      nextState
        ? 'Modo Demo activado: Dashboard y Tablas muestran datos simulados cada 30s.'
        : 'Modo Demo desactivado: se restableció la conexión con los datos reales de producción.'
    );
  };

  const handleLogout = async () => {
    try {
      await adminAuthService.logout();
    } finally {
      setAdminUser(null);
      setAuthStatus('unauthenticated');
      navigate('/Dashboard');
    }
  };

  const refreshAfterMutation = async (entity) => {
    await loadEntityRows(entity);
    if (LOOKUP_ENTITY_KEYS.has(entity.key) || entity.summaryKey) {
      loadSummaryAndLookups();
    }
  };

  const handleSaveForm = async (formValues) => {
    if (formModalState.mode === 'edit' && formModalState.row) {
      await activeEntity.update(formModalState.row, formValues);
      showFeedback('success', `Registro actualizado correctamente en ${activeEntity.label}.`);
    } else {
      await activeEntity.create(formValues);
      showFeedback('success', `Registro dado de alta correctamente en ${activeEntity.label}.`);
    }
    await refreshAfterMutation(activeEntity);
  };

  const handleConfirmDelete = async (row) => {
    await activeEntity.remove(row);
    showFeedback('success', `Registro eliminado correctamente de ${activeEntity.label}.`);
    await refreshAfterMutation(activeEntity);
  };

  const handleQuickToggle = async (row) => {
    if (!activeEntity.toggleStatus) return;
    const rowKey = activeEntity.getRowKey(row);
    setTogglingKey(rowKey);
    try {
      await activeEntity.toggleStatus(row, !row.Activo);
      showFeedback(
        'success',
        `Estado actualizado a ${!row.Activo ? 'Activo' : 'Inactivo'}.`
      );
      await refreshAfterMutation(activeEntity);
    } catch (err) {
      if (!handleAuthError(err)) {
        showFeedback(
          'error',
          extractApiErrorMessage(err, 'No se pudo cambiar el estado del registro.')
        );
      }
    } finally {
      setTogglingKey(null);
    }
  };

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => getSearchableText(row, activeEntity).includes(q));
  }, [rows, searchTerm, activeEntity]);

  if (authStatus === 'checking') {
    return (
      <div className="admin-guard-screen">
        <div className="admin-guard-card">
          <Loader2 size={32} className="db-admin-spin admin-guard-icon" />
          <h2>Verificando sesión de administrador...</h2>
          <p>Validando credenciales con el servidor.</p>
        </div>
      </div>
    );
  }

  if (authStatus !== 'authenticated') {
    return (
      <div className="admin-guard-screen">
        <div className="admin-guard-card">
          <div className="admin-guard-lock">
            <Lock size={28} />
          </div>
          <h2>Panel de Administración de Base de Datos</h2>
          <p>
            Esta vista requiere iniciar sesión con las credenciales de administrador del
            servidor.
          </p>
          <div className="admin-guard-actions">
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => navigate('/Dashboard')}
            >
              <ArrowLeft size={16} />
              Volver al Dashboard
            </button>
            <button
              type="button"
              className="admin-btn-primary"
              onClick={() => setIsLoginModalOpen(true)}
            >
              <Lock size={16} />
              Iniciar sesión
            </button>
          </div>
        </div>

        <AdminLoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          onSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  const ActiveIcon = ENTITY_ICONS[activeEntity.icon] || Database;

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <button
            type="button"
            className="admin-back-btn"
            onClick={() => navigate('/Dashboard')}
            title="Volver al Dashboard"
          >
            <ArrowLeft size={17} />
            <span>Dashboard</span>
          </button>

          <div className="admin-brand">
            <Database size={20} className="admin-brand-icon" />
            <div>
              <h1>Administración de Base de Datos</h1>
              <p>Gestión de entidades del sistema (excepto Producción)</p>
            </div>
          </div>
        </div>

        <div className="admin-topbar-right">
          <button
            type="button"
            className={`admin-demo-toggle-btn ${isDemoMode ? 'is-active' : ''}`}
            onClick={handleToggleDemoMode}
            role="switch"
            aria-checked={isDemoMode}
            title="Activa o desactiva datos de producción simulados en Dashboard y Tablas (mantiene activos el resto de endpoints)"
          >
            <FlaskConical size={15} />
            <span>Modo Demo: {isDemoMode ? 'ACTIVO' : 'INACTIVO'}</span>
            <span className="admin-demo-switch-track" aria-hidden="true">
              <span className="admin-demo-switch-thumb" />
            </span>
          </button>

          <span className="admin-user-pill">
            <Lock size={13} />
            {adminUser?.username || 'admin'}
          </span>
          <button
            type="button"
            className="admin-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className={`admin-feedback-toast ${feedback.type}`}
          role="status"
          aria-live="polite"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={17} />
          ) : (
            <XCircle size={17} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <main className="admin-main">
        {/* Columnas de entidades */}
        <section className="admin-entities-section" aria-label="Entidades de la base de datos">
          <div className="admin-section-header">
            <h2>Entidades de la Base de Datos</h2>
            <span className="admin-section-hint">
              Haz clic en cualquier entidad para ver y gestionar sus registros
            </span>
          </div>

          <div className="admin-entities-columns">
            {ADMIN_ENTITIES.map((entity) => {
              const IconComp = ENTITY_ICONS[entity.icon] || Database;
              const isSelected = entity.key === activeEntity.key;
              const count =
                entityCounts[entity.key] ?? getSummaryCount(summary, entity.key);

              return (
                <button
                  key={entity.key}
                  type="button"
                  className={`admin-entity-column ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedEntityKey(entity.key)}
                >
                  <div className="admin-entity-col-top">
                    <span className="admin-entity-col-icon">
                      <IconComp size={18} />
                    </span>
                    {count !== null && (
                      <span className="admin-entity-col-count">{count}</span>
                    )}
                  </div>
                  <span className="admin-entity-col-title">{entity.label}</span>
                  <span className="admin-entity-col-table">{entity.tableName}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Listado de elementos de la entidad seleccionada */}
        <section className="admin-list-panel">
          <div className="admin-list-header">
            <div className="admin-list-title-block">
              <div className="admin-list-icon-badge">
                <ActiveIcon size={20} />
              </div>
              <div>
                <div className="admin-list-title-row">
                  <h3>{activeEntity.label}</h3>
                  <code className="admin-table-tag">{activeEntity.tableName}</code>
                  <span className="admin-records-pill">
                    {filteredRows.length}
                    {searchTerm.trim() ? ` de ${rows.length}` : ''} registros
                  </span>
                </div>
                <p className="admin-list-desc">{activeEntity.description}</p>
              </div>
            </div>

            <div className="admin-list-toolbar">
              <div className="admin-search-box">
                <Search size={15} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Buscar en ${activeEntity.label}...`}
                  aria-label={`Buscar en ${activeEntity.label}`}
                />
              </div>

              <button
                type="button"
                className="admin-btn-secondary"
                onClick={() => loadEntityRows(activeEntity)}
                disabled={loadingRows}
                title="Recargar listado"
              >
                <RefreshCw size={15} className={loadingRows ? 'db-admin-spin' : ''} />
                <span>Actualizar</span>
              </button>

              <button
                type="button"
                className="admin-btn-primary"
                onClick={() =>
                  setFormModalState({ isOpen: true, mode: 'create', row: null })
                }
              >
                <Plus size={16} />
                <span>Dar de alta</span>
              </button>
            </div>
          </div>

          {rowsError && (
            <div className="admin-list-error" role="alert">
              <AlertTriangle size={17} />
              <span>{rowsError}</span>
            </div>
          )}

          <div className="admin-table-wrapper">
            {loadingRows && rows.length === 0 ? (
              <div className="admin-empty-state">
                <Loader2 size={26} className="db-admin-spin" />
                <p>Cargando elementos de {activeEntity.label}...</p>
              </div>
            ) : filteredRows.length === 0 ? (
              <div className="admin-empty-state">
                <Database size={28} />
                <p>
                  {searchTerm.trim()
                    ? 'No se encontraron registros que coincidan con tu búsqueda.'
                    : `No hay registros en ${activeEntity.label}.`}
                </p>
              </div>
            ) : (
              <table className="admin-data-table">
                <thead>
                  <tr>
                    {activeEntity.columns.map((col) => (
                      <th key={col.key}>{col.label}</th>
                    ))}
                    <th className="admin-actions-col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, index) => {
                    const rawKey = activeEntity.getRowKey(row);
                    const rowKey =
                      rawKey !== null &&
                      rawKey !== undefined &&
                      rawKey !== 'undefined' &&
                      rawKey !== ''
                        ? rawKey
                        : `${activeEntity.key}-row-${index}`;
                    return (
                      <tr key={rowKey}>
                        {activeEntity.columns.map((col) => {
                          if (col.type === 'boolean') {
                            const boolVal = Boolean(row[col.key]);
                            const canQuickToggle =
                              col.key === 'Activo' && Boolean(activeEntity.toggleStatus);

                            if (canQuickToggle) {
                              return (
                                <td key={col.key}>
                                  <button
                                    type="button"
                                    className={`admin-status-pill clickable ${
                                      boolVal ? 'is-true' : 'is-false'
                                    }`}
                                    onClick={() => handleQuickToggle(row)}
                                    disabled={togglingKey === rowKey}
                                    title="Clic para cambiar estado"
                                  >
                                    {togglingKey === rowKey
                                      ? 'Actualizando...'
                                      : boolVal
                                      ? 'Activo'
                                      : 'Inactivo'}
                                  </button>
                                </td>
                              );
                            }

                            return (
                              <td key={col.key}>
                                <span
                                  className={`admin-status-pill ${
                                    boolVal ? 'is-true' : 'is-false'
                                  }`}
                                >
                                  {boolVal ? 'Sí' : 'No'}
                                </span>
                              </td>
                            );
                          }

                          if (col.type === 'chips' && typeof col.getChips === 'function') {
                            const chips = col.getChips(row);
                            return (
                              <td key={col.key}>
                                {chips.length === 0 ? (
                                  <span className="admin-muted">Sin asignar</span>
                                ) : (
                                  <div className="admin-chips-list">
                                    {chips.map((chip) => (
                                      <span key={chip} className="admin-chip">
                                        {chip}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </td>
                            );
                          }

                          const displayVal =
                            typeof col.format === 'function'
                              ? col.format(row[col.key], row)
                              : row[col.key] ?? '—';

                          return <td key={col.key}>{displayVal}</td>;
                        })}

                        <td className="admin-actions-td">
                          <div className="admin-actions-cell">
                            {activeEntity.canUpdate && (
                              <button
                                type="button"
                                className="admin-row-btn edit"
                                onClick={() =>
                                  setFormModalState({
                                    isOpen: true,
                                    mode: 'edit',
                                    row
                                  })
                                }
                                title="Editar registro"
                              >
                                <Pencil size={14} />
                                <span>Editar</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className="admin-row-btn delete"
                              onClick={() =>
                                setDeleteModalState({
                                  isOpen: true,
                                  row
                                })
                              }
                              title="Eliminar registro"
                            >
                              <Trash2 size={14} />
                              <span>Baja</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      <EntityFormModal
        isOpen={formModalState.isOpen}
        mode={formModalState.mode}
        entity={activeEntity}
        row={formModalState.row}
        lookups={lookups}
        onClose={() => setFormModalState({ isOpen: false, mode: 'create', row: null })}
        onSubmit={handleSaveForm}
      />

      <DeleteConfirmModal
        isOpen={deleteModalState.isOpen}
        entity={activeEntity}
        row={deleteModalState.row}
        onClose={() => setDeleteModalState({ isOpen: false, row: null })}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default AdminView;
