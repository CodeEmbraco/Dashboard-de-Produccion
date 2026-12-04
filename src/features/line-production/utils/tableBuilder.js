import {
  horasEsperadas,
  esHoraTerminada,
  esHoraEnCurso,
  normalizeShiftCode
} from '@shared/utils/shiftUtils';

export const construirEsqueletoTabla = (fecha, turno, porHoraBD = []) => {
  const turnoCodigo = normalizeShiftCode(turno);

  // Filtramos los registros correspondientes al turno seleccionado (ej. 'D', 'E', 'F')
  const registrosDelTurno = Array.isArray(porHoraBD)
    ? porHoraBD
      .filter((item) => {
        if (!item?.Turno) return true;
        return normalizeShiftCode(item.Turno) === turnoCodigo;
      })
      .sort((a, b) => Number(a.Orden ?? 0) - Number(b.Orden ?? 0))
    : [];

  // Si el backend ya devuelve los slots horarios del turno, los usamos directamente;
  // de lo contrario, generamos el esqueleto base de respaldo para el turno.
  const baseSlots =
    registrosDelTurno.length > 0
      ? registrosDelTurno
      : horasEsperadas(turnoCodigo).map((slotStr, idx) => ({
        Turno: turnoCodigo,
        Hora: slotStr,
        Hora_Slot: slotStr,
        DuracionMinutos: slotStr.includes(':30') ? 30 : 60,
        Orden: idx + 1,
        ProduccionTotal: 0,
        Modelos: '',
        MetaEfectiva: 0,
        Eficiencia: 0,
        Perdidas: {
          MinutosCalculados: 0,
          RegistroDB: null
        }
      }));

  return baseSlots.map((item, idx) => {
    const horaSlot = item?.Hora_Slot || item?.Hora || '';
    const duracionMinutos = Number(item?.DuracionMinutos) || 60;
    const finalizada = esHoraTerminada(fecha, horaSlot, turnoCodigo);
    const enCurso = esHoraEnCurso(fecha, horaSlot, turnoCodigo);
    const perdidasDB = item?.Perdidas?.RegistroDB || null;

    const baseCalculada = finalizada
      ? Number(item?.Perdidas?.MinutosCalculados) || 0
      : 0;
    const justificada = Number(perdidasDB?.PerdidaJustificada) || 0;
    const noJustificada = finalizada ? Math.max(0, baseCalculada - justificada) : 0;

    return {
      hora: horaSlot,
      horaSlot,
      turno: item?.Turno || turnoCodigo,
      orden: Number(item?.Orden ?? idx + 1),
      duracionMinutos,
      eficiencia: Number(item?.Eficiencia ?? 0),
      finalizada,
      enCurso,
      real: Number(item?.ProduccionTotal ?? 0),
      meta: Number(item?.MetaEfectiva ?? 0),
      modelos: item?.Modelos || '',
      perdidaCalculada: finalizada ? baseCalculada : 0,
      perdidaJustificada: justificada,
      perdidaNoJustificada: finalizada ? noJustificada : 0,
      minutosPerdida: justificada,
      detalles: Array.isArray(perdidasDB?.PerdidaDetalle)
        ? perdidasDB.PerdidaDetalle.map((d) => ({
          IdDetalle: d.IdDetalle,
          minutos: d.Minutos,
          idMotivo: d.IdMotivo ?? d.Motivo,
          motivo: d.IdMotivo ?? d.Motivo,
          maquina: d.Maquina || '',
          observacion: d.Observacion || d.Observaciones || d.Detalle || ''
        }))
        : [],
      supervisor: perdidasDB?.Supervisor ?? '0',
      lider: perdidasDB?.Lider ?? '0'
    };
  });
};
