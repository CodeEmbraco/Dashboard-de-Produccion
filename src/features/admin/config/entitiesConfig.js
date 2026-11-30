import adminApiService from '../services/adminApiService';
import linesCatalogService from '@shared/api/linesCatalogService';

const formatDateShort = (val) => {
  if (!val) return '—';
  const str = String(val);
  return str.length >= 10 ? str.slice(0, 10) : str;
};

export const ADMIN_ENTITIES = [
  {
    key: 'lineas',
    label: 'Líneas',
    tableName: 'Linea',
    description: 'Catálogo de líneas de producción de la planta.',
    icon: 'Factory',
    summaryKey: 'lineas',
    canUpdate: true,
    getRowKey: (row) => row.LineId,
    getRowLabel: (row) => `${row.LineId} — ${row.Nombre}`,
    columns: [
      { key: 'LineId', label: 'LineId' },
      { key: 'Nombre', label: 'Nombre' },
      { key: 'Descripcion', label: 'Descripción', format: (v) => v || '—' },
      { key: 'Activo', label: 'Activo', type: 'boolean' }
    ],
    fields: [
      {
        name: 'LineId',
        label: 'LineId',
        type: 'text',
        required: true,
        maxLength: 20,
        placeholder: 'Ej: linea14',
        disableOnEdit: true
      },
      {
        name: 'Nombre',
        label: 'Nombre',
        type: 'text',
        required: true,
        maxLength: 50,
        placeholder: 'Ej: Línea 14'
      },
      {
        name: 'Descripcion',
        label: 'Descripción',
        type: 'textarea',
        required: false,
        maxLength: 255,
        placeholder: 'Descripción opcional de la línea'
      },
      {
        name: 'Activo',
        label: 'Línea activa',
        type: 'checkbox',
        defaultValue: true
      }
    ],
    list: () => adminApiService.listLineas(),
    create: async (values) => {
      const res = await adminApiService.createLinea({
        LineId: values.LineId,
        Nombre: values.Nombre,
        Descripcion: values.Descripcion || null,
        Activo: Boolean(values.Activo)
      });
      linesCatalogService.clearCache();
      return res;
    },
    update: async (row, values) => {
      const res = await adminApiService.updateLinea(row.LineId, {
        Nombre: values.Nombre,
        Descripcion: values.Descripcion || null,
        Activo: Boolean(values.Activo)
      });
      linesCatalogService.clearCache();
      return res;
    },
    toggleStatus: async (row, nextActive) => {
      const res = await adminApiService.toggleLineaStatus(row.LineId, nextActive);
      linesCatalogService.clearCache();
      return res;
    },
    remove: async (row) => {
      const res = await adminApiService.deleteLinea(row.LineId);
      linesCatalogService.clearCache();
      return res;
    }
  },
  {
    key: 'personal',
    label: 'Personal',
    tableName: 'Personal',
    description: 'Supervisores y líderes asignados a líneas.',
    icon: 'Users',
    summaryKey: 'personal',
    canUpdate: true,
    getRowKey: (row) => String(row.PersonalId),
    getRowLabel: (row) => `#${row.PersonalId} — ${row.Nombre} (${row.Rol})`,
    columns: [
      { key: 'PersonalId', label: 'ID' },
      { key: 'Nombre', label: 'Nombre' },
      { key: 'Rol', label: 'Rol' },
      {
        key: 'Personal_Linea',
        label: 'Líneas asignadas',
        type: 'chips',
        getChips: (row) =>
          (row.Personal_Linea || []).map((pl) => pl.Linea?.Nombre || pl.LineId)
      },
      { key: 'Activo', label: 'Activo', type: 'boolean' }
    ],
    fields: [
      {
        name: 'Nombre',
        label: 'Nombre completo',
        type: 'text',
        required: true,
        maxLength: 100,
        placeholder: 'Ej: Juan Pérez'
      },
      {
        name: 'Rol',
        label: 'Rol',
        type: 'text',
        required: true,
        maxLength: 20,
        placeholder: 'Ej: Supervisor o Lider',
        suggestions: ['Supervisor', 'Lider']
      },
      {
        name: 'LineIds',
        label: 'Líneas asignadas',
        type: 'multiselect',
        lookupKey: 'lineas',
        required: false
      },
      {
        name: 'Activo',
        label: 'Personal activo',
        type: 'checkbox',
        defaultValue: true
      }
    ],
    toFormValues: (row) => ({
      Nombre: row.Nombre ?? '',
      Rol: row.Rol ?? '',
      LineIds: (row.Personal_Linea || []).map((pl) => pl.LineId),
      Activo: Boolean(row.Activo)
    }),
    list: () => adminApiService.listPersonal(),
    create: (values) =>
      adminApiService.createPersonal({
        Nombre: values.Nombre,
        Rol: values.Rol,
        Activo: Boolean(values.Activo),
        LineIds: values.LineIds || []
      }),
    update: (row, values) =>
      adminApiService.updatePersonal(row.PersonalId, {
        Nombre: values.Nombre,
        Rol: values.Rol,
        Activo: Boolean(values.Activo),
        LineIds: values.LineIds || []
      }),
    toggleStatus: (row, nextActive) =>
      adminApiService.togglePersonalStatus(row.PersonalId, nextActive),
    remove: (row) => adminApiService.deletePersonal(row.PersonalId)
  },
  {
    key: 'personal-linea',
    label: 'Personal - Línea',
    tableName: 'Personal_Linea',
    description: 'Relación entre personal y líneas de producción.',
    icon: 'Link2',
    canUpdate: false,
    getRowKey: (row) => `${row.PersonalId}__${row.LineId}`,
    getRowLabel: (row) =>
      `${row.Personal?.Nombre || `Personal #${row.PersonalId}`} ↔ ${row.Linea?.Nombre || row.LineId}`,
    columns: [
      { key: 'PersonalId', label: 'PersonalId' },
      {
        key: 'Personal',
        label: 'Nombre',
        format: (_, row) => row.Personal?.Nombre || '—'
      },
      {
        key: 'Rol',
        label: 'Rol',
        format: (_, row) => row.Personal?.Rol || '—'
      },
      { key: 'LineId', label: 'LineId' },
      {
        key: 'Linea',
        label: 'Línea',
        format: (_, row) => row.Linea?.Nombre || '—'
      }
    ],
    fields: [
      {
        name: 'PersonalId',
        label: 'Personal',
        type: 'select',
        lookupKey: 'personal',
        required: true
      },
      {
        name: 'LineId',
        label: 'Línea',
        type: 'select',
        lookupKey: 'lineas',
        required: true
      }
    ],
    list: () => adminApiService.listPersonalLinea(),
    create: (values) =>
      adminApiService.createPersonalLinea({
        PersonalId: Number(values.PersonalId),
        LineId: values.LineId
      }),
    remove: (row) => adminApiService.deletePersonalLinea(row.PersonalId, row.LineId)
  },
  {
    key: 'motivos',
    label: 'Motivos',
    tableName: 'Motivo',
    description: 'Catálogo de códigos y motivos de pérdida.',
    icon: 'AlertTriangle',
    summaryKey: 'motivos',
    canUpdate: true,
    getRowKey: (row) => String(row.IdMotivo),
    getRowLabel: (row) => `[${row.Codigo}] ${row.Descripcion}`,
    columns: [
      { key: 'IdMotivo', label: 'ID' },
      { key: 'Codigo', label: 'Código' },
      { key: 'Descripcion', label: 'Descripción' }
    ],
    fields: [
      {
        name: 'Codigo',
        label: 'Código (máx. 2 caracteres)',
        type: 'text',
        required: true,
        maxLength: 2,
        placeholder: 'Ej: M1'
      },
      {
        name: 'Descripcion',
        label: 'Descripción',
        type: 'text',
        required: true,
        maxLength: 50,
        placeholder: 'Ej: Falta de material'
      }
    ],
    list: () => adminApiService.listMotivos(),
    create: (values) =>
      adminApiService.createMotivo({
        Codigo: values.Codigo,
        Descripcion: values.Descripcion
      }),
    update: (row, values) =>
      adminApiService.updateMotivo(row.IdMotivo, {
        Codigo: values.Codigo,
        Descripcion: values.Descripcion
      }),
    remove: (row) => adminApiService.deleteMotivo(row.IdMotivo)
  },
  {
    key: 'modelos',
    label: 'Modelos',
    tableName: 'Modelo',
    description: 'Catálogo de modelos y códigos de escáner.',
    icon: 'Cpu',
    summaryKey: 'modelos',
    canUpdate: true,
    getRowKey: (row) => String(row.ModeloId),
    getRowLabel: (row) => `#${row.ModeloId} — ${row.Modelo} (${row.CodigoEscaner})`,
    columns: [
      { key: 'ModeloId', label: 'ID' },
      { key: 'CodigoEscaner', label: 'Código Escáner' },
      { key: 'Modelo', label: 'Modelo' },
      { key: 'FechaDeAlta', label: 'Fecha de Alta', format: formatDateShort },
      {
        key: 'Modelo_Linea',
        label: 'Líneas asignadas',
        type: 'chips',
        getChips: (row) =>
          (row.Modelo_Linea || []).map((ml) => ml.Linea?.Nombre || ml.LineaId)
      }
    ],
    fields: [
      {
        name: 'CodigoEscaner',
        label: 'Código de Escáner',
        type: 'text',
        required: true,
        maxLength: 20,
        placeholder: 'Ej: ABC12345'
      },
      {
        name: 'Modelo',
        label: 'Nombre del Modelo',
        type: 'text',
        required: true,
        maxLength: 20,
        placeholder: 'Ej: MOD-X100'
      },
      {
        name: 'LineIds',
        label: 'Líneas asignadas',
        type: 'multiselect',
        lookupKey: 'lineas',
        required: false
      }
    ],
    toFormValues: (row) => ({
      CodigoEscaner: row.CodigoEscaner ?? '',
      Modelo: row.Modelo ?? '',
      LineIds: (row.Modelo_Linea || []).map((ml) => ml.LineaId)
    }),
    list: () => adminApiService.listModelos(),
    create: (values) =>
      adminApiService.createModelo({
        CodigoEscaner: values.CodigoEscaner,
        Modelo: values.Modelo,
        LineIds: values.LineIds || []
      }),
    update: (row, values) =>
      adminApiService.updateModelo(row.ModeloId, {
        CodigoEscaner: values.CodigoEscaner,
        Modelo: values.Modelo,
        LineIds: values.LineIds || []
      }),
    remove: (row) => adminApiService.deleteModelo(row.ModeloId)
  },
  {
    key: 'modelo-linea',
    label: 'Modelo - Línea',
    tableName: 'Modelo_Linea',
    description: 'Asignación de modelos permitidos por línea.',
    icon: 'Layers',
    canUpdate: false,
    getRowKey: (row) => `${row.LineaId}__${row.ModeloId}`,
    getRowLabel: (row) =>
      `${row.Linea?.Nombre || row.LineaId} ↔ ${row.Modelo?.Modelo || `Modelo #${row.ModeloId}`}`,
    columns: [
      { key: 'LineaId', label: 'LineaId' },
      {
        key: 'Linea',
        label: 'Línea',
        format: (_, row) => row.Linea?.Nombre || '—'
      },
      { key: 'ModeloId', label: 'ModeloId' },
      {
        key: 'Modelo',
        label: 'Modelo',
        format: (_, row) => row.Modelo?.Modelo || '—'
      },
      {
        key: 'CodigoEscaner',
        label: 'Código Escáner',
        format: (_, row) => row.Modelo?.CodigoEscaner || '—'
      }
    ],
    fields: [
      {
        name: 'LineaId',
        label: 'Línea',
        type: 'select',
        lookupKey: 'lineas',
        required: true
      },
      {
        name: 'ModeloId',
        label: 'Modelo',
        type: 'select',
        lookupKey: 'modelos',
        required: true
      }
    ],
    list: () => adminApiService.listModeloLinea(),
    create: (values) =>
      adminApiService.createModeloLinea({
        LineaId: values.LineaId,
        ModeloId: Number(values.ModeloId)
      }),
    remove: (row) => adminApiService.deleteModeloLinea(row.LineaId, row.ModeloId)
  },
  {
    key: 'turnos',
    label: 'Turnos',
    tableName: 'Turno',
    description: 'Turnos laborales y horarios de inicio/fin.',
    icon: 'Clock',
    summaryKey: 'turnos',
    canUpdate: true,
    getRowKey: (row) => row.TurnoId,
    getRowLabel: (row) => `${row.TurnoId} — ${row.Nombre}`,
    columns: [
      { key: 'TurnoId', label: 'TurnoId' },
      { key: 'Nombre', label: 'Nombre' },
      { key: 'HoraInicio', label: 'Hora Inicio' },
      { key: 'HoraFin', label: 'Hora Fin' },
      { key: 'CruzaMedianoche', label: 'Cruza Medianoche', type: 'boolean' },
      { key: 'Activo', label: 'Activo', type: 'boolean' }
    ],
    fields: [
      {
        name: 'TurnoId',
        label: 'TurnoId (máx. 5 caracteres)',
        type: 'text',
        required: true,
        maxLength: 5,
        placeholder: 'Ej: D, E, F',
        disableOnEdit: true
      },
      {
        name: 'Nombre',
        label: 'Nombre',
        type: 'text',
        required: true,
        maxLength: 50,
        placeholder: 'Ej: Turno 1 (Día)'
      },
      {
        name: 'HoraInicio',
        label: 'Hora Inicio (HH:mm)',
        type: 'time',
        required: true
      },
      {
        name: 'HoraFin',
        label: 'Hora Fin (HH:mm)',
        type: 'time',
        required: true
      },
      {
        name: 'CruzaMedianoche',
        label: 'Cruza medianoche',
        type: 'checkbox',
        defaultValue: false
      },
      {
        name: 'Activo',
        label: 'Turno activo',
        type: 'checkbox',
        defaultValue: true
      }
    ],
    list: () => adminApiService.listTurnos(),
    create: (values) =>
      adminApiService.createTurno({
        TurnoId: values.TurnoId,
        Nombre: values.Nombre,
        HoraInicio: values.HoraInicio,
        HoraFin: values.HoraFin,
        CruzaMedianoche: Boolean(values.CruzaMedianoche),
        Activo: Boolean(values.Activo)
      }),
    update: (row, values) =>
      adminApiService.updateTurno(row.TurnoId, {
        Nombre: values.Nombre,
        HoraInicio: values.HoraInicio,
        HoraFin: values.HoraFin,
        CruzaMedianoche: Boolean(values.CruzaMedianoche),
        Activo: Boolean(values.Activo)
      }),
    toggleStatus: (row, nextActive) =>
      adminApiService.toggleTurnoStatus(row.TurnoId, nextActive),
    remove: (row) => adminApiService.deleteTurno(row.TurnoId)
  },
  {
    key: 'turno-slots',
    label: 'Bloques de Turno',
    tableName: 'Turno_Slot',
    description: 'Bloques horarios (slots) pertenecientes a cada turno.',
    icon: 'CalendarClock',
    canUpdate: true,
    getRowKey: (row) => `${row.TurnoId}__${row.Hora_Slot}`,
    getRowLabel: (row) => `Turno ${row.TurnoId} | ${row.Hora_Slot}`,
    columns: [
      { key: 'TurnoId', label: 'TurnoId' },
      { key: 'Hora_Slot', label: 'Hora_Slot' },
      { key: 'HoraInicio', label: 'Inicio' },
      { key: 'HoraFin', label: 'Fin' },
      { key: 'DuracionMinutos', label: 'Duración (min)' },
      { key: 'Orden', label: 'Orden' }
    ],
    fields: [
      {
        name: 'TurnoId',
        label: 'Turno',
        type: 'select',
        lookupKey: 'turnos',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'Hora_Slot',
        label: 'Hora_Slot',
        type: 'text',
        required: true,
        maxLength: 15,
        placeholder: 'Ej: 07:00 - 08:00',
        disableOnEdit: true
      },
      {
        name: 'HoraInicio',
        label: 'Hora Inicio (HH:mm)',
        type: 'time',
        required: true
      },
      {
        name: 'HoraFin',
        label: 'Hora Fin (HH:mm)',
        type: 'time',
        required: true
      },
      {
        name: 'DuracionMinutos',
        label: 'Duración (minutos)',
        type: 'number',
        required: true,
        min: 1,
        max: 255,
        defaultValue: 60
      },
      {
        name: 'Orden',
        label: 'Orden',
        type: 'number',
        required: true,
        min: 0,
        max: 255,
        defaultValue: 1
      }
    ],
    list: () => adminApiService.listTurnoSlots(),
    create: (values) =>
      adminApiService.createTurnoSlot({
        TurnoId: values.TurnoId,
        Hora_Slot: values.Hora_Slot,
        HoraInicio: values.HoraInicio,
        HoraFin: values.HoraFin,
        DuracionMinutos: Number(values.DuracionMinutos),
        Orden: Number(values.Orden)
      }),
    update: (row, values) =>
      adminApiService.updateTurnoSlot(row.TurnoId, row.Hora_Slot, {
        HoraInicio: values.HoraInicio,
        HoraFin: values.HoraFin,
        DuracionMinutos: Number(values.DuracionMinutos),
        Orden: Number(values.Orden)
      }),
    remove: (row) => adminApiService.deleteTurnoSlot(row.TurnoId, row.Hora_Slot)
  },
  {
    key: 'linea-turno',
    label: 'Línea - Turno',
    tableName: 'Linea_Turno',
    description: 'Turnos habilitados por cada línea de producción.',
    icon: 'GitBranch',
    canUpdate: true,
    getRowKey: (row) => `${row.LineId}__${row.TurnoId}`,
    getRowLabel: (row) => `${row.Linea?.Nombre || row.LineId} — Turno ${row.TurnoId}`,
    columns: [
      { key: 'LineId', label: 'LineId' },
      {
        key: 'Linea',
        label: 'Línea',
        format: (_, row) => row.Linea?.Nombre || '—'
      },
      { key: 'TurnoId', label: 'TurnoId' },
      {
        key: 'Turno',
        label: 'Turno',
        format: (_, row) => row.Turno?.Nombre || '—'
      },
      { key: 'Activo', label: 'Activo', type: 'boolean' }
    ],
    fields: [
      {
        name: 'LineId',
        label: 'Línea',
        type: 'select',
        lookupKey: 'lineas',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'TurnoId',
        label: 'Turno',
        type: 'select',
        lookupKey: 'turnos',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'Activo',
        label: 'Asignación activa',
        type: 'checkbox',
        defaultValue: true
      }
    ],
    list: () => adminApiService.listLineaTurno(),
    create: (values) =>
      adminApiService.createLineaTurno({
        LineId: values.LineId,
        TurnoId: values.TurnoId,
        Activo: Boolean(values.Activo)
      }),
    update: (row, values) =>
      adminApiService.updateLineaTurno(row.LineId, row.TurnoId, {
        Activo: Boolean(values.Activo)
      }),
    toggleStatus: (row, nextActive) =>
      adminApiService.updateLineaTurno(row.LineId, row.TurnoId, {
        Activo: nextActive
      }),
    remove: (row) => adminApiService.deleteLineaTurno(row.LineId, row.TurnoId)
  },
  {
    key: 'metas-default',
    label: 'Metas Default',
    tableName: 'MetaDefault',
    description: 'Metas horarias estándar por línea, turno y bloque.',
    icon: 'Target',
    summaryKey: 'metasDefault',
    canUpdate: true,
    getRowKey: (row) => `${row.LineId}__${row.TurnoId}__${row.Hora_Slot}`,
    getRowLabel: (row) => `${row.LineId} | Turno ${row.TurnoId} | ${row.Hora_Slot}`,
    columns: [
      { key: 'LineId', label: 'LineId' },
      { key: 'TurnoId', label: 'TurnoId' },
      { key: 'Hora_Slot', label: 'Hora_Slot' },
      { key: 'MetaDefault', label: 'Meta Default' }
    ],
    fields: [
      {
        name: 'LineId',
        label: 'Línea',
        type: 'select',
        lookupKey: 'lineas',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'TurnoId',
        label: 'Turno',
        type: 'select',
        lookupKey: 'turnos',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'Hora_Slot',
        label: 'Bloque Horario (Hora_Slot)',
        type: 'select',
        lookupKey: 'turnoSlots',
        dependsOnField: 'TurnoId',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'MetaDefault',
        label: 'Meta Default (piezas)',
        type: 'number',
        required: true,
        min: 0,
        placeholder: 'Ej: 150'
      }
    ],
    list: () => adminApiService.listMetaDefault(),
    create: (values) =>
      adminApiService.upsertMetaDefault({
        LineId: values.LineId,
        TurnoId: values.TurnoId,
        Hora_Slot: values.Hora_Slot,
        MetaDefault: Number(values.MetaDefault)
      }),
    update: (row, values) =>
      adminApiService.updateMetaDefault(row.LineId, row.TurnoId, row.Hora_Slot, {
        MetaDefault: Number(values.MetaDefault)
      }),
    remove: (row) =>
      adminApiService.deleteMetaDefault(row.LineId, row.TurnoId, row.Hora_Slot)
  },
  {
    key: 'metas-custom',
    label: 'Metas Custom',
    tableName: 'MetaCustom',
    description: 'Metas personalizadas para fechas específicas.',
    icon: 'Sliders',
    canUpdate: true,
    getRowKey: (row) => `${row.LineId}__${row.Fecha}__${row.TurnoId}__${row.Hora_Slot}`,
    getRowLabel: (row) =>
      `${row.LineId} | ${row.Fecha} | Turno ${row.TurnoId} | ${row.Hora_Slot}`,
    columns: [
      { key: 'Fecha', label: 'Fecha' },
      { key: 'LineId', label: 'LineId' },
      { key: 'TurnoId', label: 'TurnoId' },
      { key: 'Hora_Slot', label: 'Hora_Slot' },
      { key: 'MetaCustom', label: 'Meta Custom' },
      { key: 'UsuarioModifico', label: 'Usuario', format: (v) => v || '—' }
    ],
    fields: [
      {
        name: 'Fecha',
        label: 'Fecha',
        type: 'date',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'LineId',
        label: 'Línea',
        type: 'select',
        lookupKey: 'lineas',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'TurnoId',
        label: 'Turno',
        type: 'select',
        lookupKey: 'turnos',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'Hora_Slot',
        label: 'Bloque Horario (Hora_Slot)',
        type: 'select',
        lookupKey: 'turnoSlots',
        dependsOnField: 'TurnoId',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'MetaCustom',
        label: 'Meta Custom (piezas)',
        type: 'number',
        required: true,
        min: 0,
        placeholder: 'Ej: 120'
      },
      {
        name: 'UsuarioModifico',
        label: 'Usuario que modificó (opcional)',
        type: 'text',
        required: false,
        maxLength: 50,
        placeholder: 'Se asigna automáticamente si se deja vacío'
      }
    ],
    list: () => adminApiService.listMetaCustom(),
    create: (values) =>
      adminApiService.upsertMetaCustom({
        LineId: values.LineId,
        Fecha: values.Fecha,
        TurnoId: values.TurnoId,
        Hora_Slot: values.Hora_Slot,
        MetaCustom: Number(values.MetaCustom),
        ...(values.UsuarioModifico ? { UsuarioModifico: values.UsuarioModifico } : {})
      }),
    update: (row, values) =>
      adminApiService.updateMetaCustom(row.LineId, row.Fecha, row.TurnoId, row.Hora_Slot, {
        MetaCustom: Number(values.MetaCustom),
        ...(values.UsuarioModifico ? { UsuarioModifico: values.UsuarioModifico } : {})
      }),
    remove: (row) =>
      adminApiService.deleteMetaCustom(row.LineId, row.Fecha, row.TurnoId, row.Hora_Slot)
  },
  {
    key: 'estado-turno',
    label: 'Estado de Turno',
    tableName: 'EstadoTurno',
    description: 'Activación/desactivación de turnos por fecha y línea.',
    icon: 'ToggleRight',
    canUpdate: true,
    getRowKey: (row) => `${row.Fecha}__${row.LineId}__${row.TurnoId}`,
    getRowLabel: (row) => `${row.Fecha} | ${row.LineId} | Turno ${row.TurnoId}`,
    columns: [
      { key: 'Fecha', label: 'Fecha' },
      { key: 'LineId', label: 'LineId' },
      {
        key: 'Linea',
        label: 'Línea',
        format: (_, row) => row.Linea?.Nombre || '—'
      },
      { key: 'TurnoId', label: 'TurnoId' },
      {
        key: 'Turno',
        label: 'Turno',
        format: (_, row) => row.Turno?.Nombre || '—'
      },
      { key: 'Activo', label: 'Activo', type: 'boolean' }
    ],
    fields: [
      {
        name: 'Fecha',
        label: 'Fecha',
        type: 'date',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'LineId',
        label: 'Línea',
        type: 'select',
        lookupKey: 'lineas',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'TurnoId',
        label: 'Turno',
        type: 'select',
        lookupKey: 'turnos',
        required: true,
        disableOnEdit: true
      },
      {
        name: 'Activo',
        label: 'Turno activo en esta fecha',
        type: 'checkbox',
        defaultValue: true
      }
    ],
    list: () => adminApiService.listEstadoTurno(),
    create: (values) =>
      adminApiService.upsertEstadoTurno({
        Fecha: values.Fecha,
        LineId: values.LineId,
        TurnoId: values.TurnoId,
        Activo: Boolean(values.Activo)
      }),
    update: (row, values) =>
      adminApiService.updateEstadoTurno(row.Fecha, row.LineId, row.TurnoId, {
        Activo: Boolean(values.Activo)
      }),
    toggleStatus: (row, nextActive) =>
      adminApiService.updateEstadoTurno(row.Fecha, row.LineId, row.TurnoId, {
        Activo: nextActive
      }),
    remove: (row) =>
      adminApiService.deleteEstadoTurno(row.Fecha, row.LineId, row.TurnoId)
  }
];

export const getEntityByKey = (key) =>
  ADMIN_ENTITIES.find((entity) => entity.key === key) || ADMIN_ENTITIES[0];
