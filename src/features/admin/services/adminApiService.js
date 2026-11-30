import adminHttpClient from './adminHttpClient';

const enc = (val) => encodeURIComponent(String(val ?? ''));

const unwrap = (response) => response.data?.data;

export const adminApiService = {
  getSummary: async () => unwrap(await adminHttpClient.get('/api/admin/summary')),

  // 1. Líneas
  listLineas: async (params = {}) => unwrap(await adminHttpClient.get('/api/admin/lineas', { params })),
  createLinea: async (data) => unwrap(await adminHttpClient.post('/api/admin/lineas', data)),
  updateLinea: async (lineId, data) =>
    unwrap(await adminHttpClient.put(`/api/admin/lineas/${enc(lineId)}`, data)),
  toggleLineaStatus: async (lineId, Activo) =>
    unwrap(await adminHttpClient.patch(`/api/admin/lineas/${enc(lineId)}/status`, { Activo })),
  deleteLinea: async (lineId) =>
    unwrap(await adminHttpClient.delete(`/api/admin/lineas/${enc(lineId)}`)),

  // 2. Personal
  listPersonal: async (params = {}) => unwrap(await adminHttpClient.get('/api/admin/personal', { params })),
  createPersonal: async (data) => unwrap(await adminHttpClient.post('/api/admin/personal', data)),
  updatePersonal: async (personalId, data) =>
    unwrap(await adminHttpClient.put(`/api/admin/personal/${enc(personalId)}`, data)),
  togglePersonalStatus: async (personalId, Activo) =>
    unwrap(await adminHttpClient.patch(`/api/admin/personal/${enc(personalId)}/status`, { Activo })),
  deletePersonal: async (personalId) =>
    unwrap(await adminHttpClient.delete(`/api/admin/personal/${enc(personalId)}`)),

  // 3. Personal_Linea
  listPersonalLinea: async (params = {}) =>
    unwrap(await adminHttpClient.get('/api/admin/personal-linea', { params })),
  createPersonalLinea: async (data) =>
    unwrap(await adminHttpClient.post('/api/admin/personal-linea', data)),
  deletePersonalLinea: async (personalId, lineId) =>
    unwrap(await adminHttpClient.delete(`/api/admin/personal-linea/${enc(personalId)}/${enc(lineId)}`)),

  // 4. Motivos
  listMotivos: async (params = {}) => unwrap(await adminHttpClient.get('/api/admin/motivos', { params })),
  createMotivo: async (data) => unwrap(await adminHttpClient.post('/api/admin/motivos', data)),
  updateMotivo: async (idMotivo, data) =>
    unwrap(await adminHttpClient.put(`/api/admin/motivos/${enc(idMotivo)}`, data)),
  deleteMotivo: async (idMotivo) =>
    unwrap(await adminHttpClient.delete(`/api/admin/motivos/${enc(idMotivo)}`)),

  // 5. Modelos
  listModelos: async (params = {}) => unwrap(await adminHttpClient.get('/api/admin/modelos', { params })),
  createModelo: async (data) => unwrap(await adminHttpClient.post('/api/admin/modelos', data)),
  updateModelo: async (modeloId, data) =>
    unwrap(await adminHttpClient.put(`/api/admin/modelos/${enc(modeloId)}`, data)),
  deleteModelo: async (modeloId) =>
    unwrap(await adminHttpClient.delete(`/api/admin/modelos/${enc(modeloId)}`)),

  // 6. Modelo_Linea
  listModeloLinea: async (params = {}) =>
    unwrap(await adminHttpClient.get('/api/admin/modelo-linea', { params })),
  createModeloLinea: async (data) =>
    unwrap(await adminHttpClient.post('/api/admin/modelo-linea', data)),
  deleteModeloLinea: async (lineaId, modeloId) =>
    unwrap(await adminHttpClient.delete(`/api/admin/modelo-linea/${enc(lineaId)}/${enc(modeloId)}`)),

  // 7. Turnos
  listTurnos: async (params = {}) => unwrap(await adminHttpClient.get('/api/admin/turnos', { params })),
  createTurno: async (data) => unwrap(await adminHttpClient.post('/api/admin/turnos', data)),
  updateTurno: async (turnoId, data) =>
    unwrap(await adminHttpClient.put(`/api/admin/turnos/${enc(turnoId)}`, data)),
  toggleTurnoStatus: async (turnoId, Activo) =>
    unwrap(await adminHttpClient.patch(`/api/admin/turnos/${enc(turnoId)}/status`, { Activo })),
  deleteTurno: async (turnoId) =>
    unwrap(await adminHttpClient.delete(`/api/admin/turnos/${enc(turnoId)}`)),

  // 8. Turno_Slot
  listTurnoSlots: async (params = {}) =>
    unwrap(await adminHttpClient.get('/api/admin/turno-slots', { params })),
  createTurnoSlot: async (data) =>
    unwrap(await adminHttpClient.post('/api/admin/turno-slots', data)),
  updateTurnoSlot: async (turnoId, horaSlot, data) =>
    unwrap(await adminHttpClient.put(`/api/admin/turno-slots/${enc(turnoId)}/${enc(horaSlot)}`, data)),
  deleteTurnoSlot: async (turnoId, horaSlot) =>
    unwrap(await adminHttpClient.delete(`/api/admin/turno-slots/${enc(turnoId)}/${enc(horaSlot)}`)),

  // 9. Linea_Turno
  listLineaTurno: async (params = {}) =>
    unwrap(await adminHttpClient.get('/api/admin/linea-turno', { params })),
  createLineaTurno: async (data) =>
    unwrap(await adminHttpClient.post('/api/admin/linea-turno', data)),
  updateLineaTurno: async (lineId, turnoId, data) =>
    unwrap(await adminHttpClient.patch(`/api/admin/linea-turno/${enc(lineId)}/${enc(turnoId)}`, data)),
  deleteLineaTurno: async (lineId, turnoId) =>
    unwrap(await adminHttpClient.delete(`/api/admin/linea-turno/${enc(lineId)}/${enc(turnoId)}`)),

  // 10. MetaDefault
  listMetaDefault: async (params = {}) =>
    unwrap(await adminHttpClient.get('/api/admin/metas-default', { params })),
  upsertMetaDefault: async (data) =>
    unwrap(await adminHttpClient.put('/api/admin/metas-default', data)),
  updateMetaDefault: async (lineId, turnoId, horaSlot, data) =>
    unwrap(
      await adminHttpClient.put(
        `/api/admin/metas-default/${enc(lineId)}/${enc(turnoId)}/${enc(horaSlot)}`,
        data
      )
    ),
  deleteMetaDefault: async (lineId, turnoId, horaSlot) =>
    unwrap(
      await adminHttpClient.delete(
        `/api/admin/metas-default/${enc(lineId)}/${enc(turnoId)}/${enc(horaSlot)}`
      )
    ),

  // 11. MetaCustom
  listMetaCustom: async (params = {}) =>
    unwrap(await adminHttpClient.get('/api/admin/metas-custom', { params })),
  upsertMetaCustom: async (data) =>
    unwrap(await adminHttpClient.put('/api/admin/metas-custom', data)),
  updateMetaCustom: async (lineId, fecha, turnoId, horaSlot, data) =>
    unwrap(
      await adminHttpClient.put(
        `/api/admin/metas-custom/${enc(lineId)}/${enc(fecha)}/${enc(turnoId)}/${enc(horaSlot)}`,
        data
      )
    ),
  deleteMetaCustom: async (lineId, fecha, turnoId, horaSlot) =>
    unwrap(
      await adminHttpClient.delete(
        `/api/admin/metas-custom/${enc(lineId)}/${enc(fecha)}/${enc(turnoId)}/${enc(horaSlot)}`
      )
    ),

  // 12. EstadoTurno
  listEstadoTurno: async (params = {}) =>
    unwrap(await adminHttpClient.get('/api/admin/estado-turno', { params })),
  upsertEstadoTurno: async (data) =>
    unwrap(await adminHttpClient.put('/api/admin/estado-turno', data)),
  updateEstadoTurno: async (fecha, lineId, turnoId, data) =>
    unwrap(
      await adminHttpClient.patch(
        `/api/admin/estado-turno/${enc(fecha)}/${enc(lineId)}/${enc(turnoId)}`,
        data
      )
    ),
  deleteEstadoTurno: async (fecha, lineId, turnoId) =>
    unwrap(
      await adminHttpClient.delete(
        `/api/admin/estado-turno/${enc(fecha)}/${enc(lineId)}/${enc(turnoId)}`
      )
    )
};

export default adminApiService;
