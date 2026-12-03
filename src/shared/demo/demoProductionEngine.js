import { getFormattedDate } from '@shared/utils/dateUtils';
import { horasEsperadas, normalizeShiftCode } from '@shared/utils/shiftUtils';

const resolveActiveShiftsSet = (rawTurnosActivos) => {
  if (!Array.isArray(rawTurnosActivos)) {
    return new Set(['D', 'E', 'F']);
  }
  const activeSet = new Set();
  for (const entry of rawTurnosActivos) {
    const code = normalizeShiftCode(entry);
    if (code) activeSet.add(code);
  }
  return activeSet;
};

/**
 * Genera un número entero determinista entre min y max (por defecto 2 a 5)
 * a partir de una semilla (lineId + fecha + turno/slot).
 * Así cada línea y cada hora tienen variaciones distintas, pero Dashboard,
 * gráfica horaria y tabla muestran exactamente los mismos valores.
 */
const getDeterministicRandomInt = (seed, min = 2, max = 5) => {
  const str = String(seed ?? '');
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const span = max - min + 1;
  return min + (Math.abs(hash) % span);
};

/**
 * Convierte "HH:MM" a minutos desde el inicio del día de producción (07:00 = 0, 07:00 +1d = 1440).
 */
const toProductionDayMinutes = (timeStr, isEnd = false) => {
  const [h = 0, m = 0] = timeStr.trim().split(':').map(Number);
  const raw = h * 60 + m;
  let offset = raw >= 420 ? raw - 420 : raw + (1440 - 420);
  if (isEnd && offset === 0) {
    offset = 1440;
  }
  return offset;
};

/**
 * Devuelve los minutos transcurridos del día de producción cuantizados en pasos de 30 segundos.
 */
const getQuantizedNowMinutes = (now = new Date()) => {
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const halfMinuteStep = s >= 30 ? 0.5 : 0;
  const rawMinutes = h * 60 + m + halfMinuteStep;
  return rawMinutes >= 420 ? rawMinutes - 420 : rawMinutes + (1440 - 420);
};

const round2 = (value) => Number(value.toFixed(2));

const computeEfficiency = (produccion, meta) => {
  if (!meta || meta <= 0) return produccion > 0 ? 100 : 0;
  return round2((produccion / meta) * 100);
};

const extractRealShift = (turnosObj, shiftKey) => {
  if (!turnosObj || typeof turnosObj !== 'object') return null;
  if (shiftKey === 'T1') return turnosObj.T1 ?? turnosObj.t1 ?? turnosObj.D ?? turnosObj.d ?? turnosObj['1'] ?? null;
  if (shiftKey === 'T2') return turnosObj.T2 ?? turnosObj.t2 ?? turnosObj.E ?? turnosObj.e ?? turnosObj['2'] ?? null;
  if (shiftKey === 'T3') return turnosObj.T3 ?? turnosObj.t3 ?? turnosObj.F ?? turnosObj.f ?? turnosObj['3'] ?? null;
  return null;
};

/**
 * Calcula la producción simulada de un slot horario a partir de su meta real + aleatorio (2..5),
 * aplicando avance progresivo cada 30s para la hora actual (Opción A).
 */
const computeSlotDemoProduction = ({
  realMeta,
  slotStr,
  lineId,
  fecha,
  isPast,
  isFuture,
  nowMinutes
}) => {
  if (isFuture || realMeta <= 0) return 0;

  const bonus = getDeterministicRandomInt(`${lineId}|${fecha}|${slotStr}`, 2, 5);
  const fullTargetProd = realMeta + bonus;

  if (isPast) {
    return fullTargetProd;
  }

  if (!slotStr || !slotStr.includes('-')) {
    return fullTargetProd;
  }

  const [startStr = '07:00', endStr = '08:00'] = slotStr.split('-');
  const startMin = toProductionDayMinutes(startStr, false);
  const endMin = toProductionDayMinutes(endStr, true);
  const durationMin = Math.max(1, endMin - startMin);

  if (nowMinutes >= endMin) {
    return fullTargetProd;
  }

  if (nowMinutes > startMin) {
    const ratio = Math.min(1, Math.max(0, (nowMinutes - startMin) / durationMin));
    const metaEnCurso = Math.round(realMeta * ratio);
    const prodEnCurso = Math.round(fullTargetProd * ratio);
    // Garantiza producción positiva sobre la meta progresiva del intervalo
    return Math.min(fullTargetProd, Math.max(metaEnCurso + 2, prodEnCurso));
  }

  return 0;
};

const mergeShiftWithDemo = (
  realShift,
  { lineId, fecha, shiftKey, isPast, isFuture, isActive = true }
) => {
  const realMeta =
    realShift?.metaTotal !== undefined
      ? Number(realShift.metaTotal)
      : realShift?.meta !== undefined
        ? Number(realShift.meta)
        : 0;

  if (!isActive) {
    return {
      produccion: 0,
      meta: realMeta,
      metaEfectiva: 0,
      eficiencia: 0,
      perdidaJustificada: 0,
      perdidaNoJustificada: 0
    };
  }

  const realMetaEfectiva =
    realShift?.metaEfectiva !== undefined
      ? Number(realShift.metaEfectiva)
      : realShift?.metaAcumulada !== undefined
        ? Number(realShift.metaAcumulada)
        : isPast
          ? realMeta
          : 0;

  const baseMeta = isPast ? (realMeta > 0 ? realMeta : realMetaEfectiva) : realMetaEfectiva;
  const bonus = getDeterministicRandomInt(`${lineId}|${fecha}|${shiftKey}`, 2, 5);
  const produccion = !isFuture && baseMeta > 0 ? baseMeta + bonus : 0;
  const metaRef = realMetaEfectiva > 0 ? realMetaEfectiva : realMeta;

  return {
    produccion,
    meta: realMeta,
    metaEfectiva: realMetaEfectiva,
    eficiencia: produccion > 0 ? computeEfficiency(produccion, metaRef) : 0,
    perdidaJustificada: 0,
    perdidaNoJustificada: 0
  };
};

const mergeTotalDiaWithDemo = (realTotalDia, mergedTurnos, { lineId, fecha, isPast, isFuture }) => {
  const realMeta =
    realTotalDia?.metaTotal !== undefined
      ? Number(realTotalDia.metaTotal)
      : realTotalDia?.meta !== undefined
        ? Number(realTotalDia.meta)
        : mergedTurnos.T1.meta + mergedTurnos.T2.meta + mergedTurnos.T3.meta;

  const realMetaEfectiva =
    realTotalDia?.metaEfectiva !== undefined
      ? Number(realTotalDia.metaEfectiva)
      : realTotalDia?.metaAcumulada !== undefined
        ? Number(realTotalDia.metaAcumulada)
        : mergedTurnos.T1.metaEfectiva + mergedTurnos.T2.metaEfectiva + mergedTurnos.T3.metaEfectiva;

  const sumTurnosProd =
    mergedTurnos.T1.produccion + mergedTurnos.T2.produccion + mergedTurnos.T3.produccion;

  let produccion = sumTurnosProd;
  if (produccion === 0 && !isFuture) {
    const baseMeta = isPast ? (realMeta > 0 ? realMeta : realMetaEfectiva) : realMetaEfectiva;
    if (baseMeta > 0) {
      produccion = baseMeta + getDeterministicRandomInt(`${lineId}|${fecha}|TOTAL`, 2, 5);
    }
  } else if (produccion > 0 && realMetaEfectiva > 0 && produccion < realMetaEfectiva) {
    produccion = realMetaEfectiva + getDeterministicRandomInt(`${lineId}|${fecha}|TOTAL`, 2, 5);
  }

  const metaRef = realMetaEfectiva > 0 ? realMetaEfectiva : realMeta;

  return {
    produccion,
    meta: realMeta,
    metaEfectiva: realMetaEfectiva,
    eficiencia: produccion > 0 ? computeEfficiency(produccion, metaRef) : 0,
    perdidaJustificada: 0,
    perdidaNoJustificada: 0
  };
};

/**
 * Construye una respuesta de respaldo basada en los slots estándar de shiftUtils
 * en caso de que el backend no devuelva datos.
 */
export const buildFallbackDailyProduction = (fecha, lineId = 'default', now = new Date()) => {
  const today = getFormattedDate();
  const targetDate = fecha || today;
  const isPast = targetDate < today;
  const isFuture = targetDate > today;
  const nowMinutes = getQuantizedNowMinutes(now);

  const shifts = ['D', 'E', 'F'];
  const shiftTotals = {
    D: { produccion: 0, meta: 0, metaEfectiva: 0 },
    E: { produccion: 0, meta: 0, metaEfectiva: 0 },
    F: { produccion: 0, meta: 0, metaEfectiva: 0 }
  };

  let orden = 1;
  const porHora = [];

  for (const turnoCode of shifts) {
    for (const slotStr of horasEsperadas(turnoCode)) {
      const duracionMinutos = slotStr.includes(':30') ? 30 : 60;
      const fallbackMeta = duracionMinutos === 30 ? 50 : 100;
      const produccionActual = computeSlotDemoProduction({
        realMeta: fallbackMeta,
        slotStr,
        lineId,
        fecha: targetDate,
        isPast,
        isFuture,
        nowMinutes
      });

      const [startStr = '07:00', endStr = '08:00'] = slotStr.split('-');
      const startMin = toProductionDayMinutes(startStr, false);
      const endMin = toProductionDayMinutes(endStr, true);
      const durationMin = Math.max(1, endMin - startMin);

      let metaEfectivaEnCurso = 0;
      if (isPast || (!isFuture && nowMinutes >= endMin)) {
        metaEfectivaEnCurso = fallbackMeta;
      } else if (!isFuture && nowMinutes > startMin) {
        metaEfectivaEnCurso = Math.round(fallbackMeta * ((nowMinutes - startMin) / durationMin));
      }

      shiftTotals[turnoCode].produccion += produccionActual;
      shiftTotals[turnoCode].meta += fallbackMeta;
      shiftTotals[turnoCode].metaEfectiva += metaEfectivaEnCurso;

      porHora.push({
        Turno: turnoCode,
        Hora: slotStr,
        Hora_Slot: slotStr,
        DuracionMinutos: duracionMinutos,
        Orden: orden++,
        ProduccionTotal: produccionActual,
        Modelos: '',
        MetaEfectiva: fallbackMeta,
        Eficiencia: produccionActual > 0 ? computeEfficiency(produccionActual, fallbackMeta) : 0,
        Perdidas: {
          MinutosCalculados: 0,
          RegistroDB: null
        }
      });
    }
  }

  const formatShift = (acc) => ({
    produccion: acc.produccion,
    meta: acc.meta,
    metaEfectiva: acc.metaEfectiva,
    eficiencia:
      acc.produccion > 0
        ? computeEfficiency(acc.produccion, acc.metaEfectiva > 0 ? acc.metaEfectiva : acc.meta)
        : 0,
    perdidaJustificada: 0,
    perdidaNoJustificada: 0
  });

  const T1 = formatShift(shiftTotals.D);
  const T2 = formatShift(shiftTotals.E);
  const T3 = formatShift(shiftTotals.F);
  const totalProd = T1.produccion + T2.produccion + T3.produccion;
  const totalMeta = T1.meta + T2.meta + T3.meta;
  const totalMetaEfectiva = T1.metaEfectiva + T2.metaEfectiva + T3.metaEfectiva;

  return {
    produccion: {
      totalDia: {
        produccion: totalProd,
        meta: totalMeta,
        metaEfectiva: totalMetaEfectiva,
        eficiencia:
          totalProd > 0
            ? computeEfficiency(totalProd, totalMetaEfectiva > 0 ? totalMetaEfectiva : totalMeta)
            : 0,
        perdidaJustificada: 0,
        perdidaNoJustificada: 0
      },
      turnos: { T1, T2, T3 },
      porHora
    }
  };
};

/**
 * Combina la respuesta real de GET api/${lineID}/production (conservando metas y modelos reales)
 * calculando la producción simulada como Meta + número aleatorio (2 a 5) sin pérdidas.
 */
export const mergeRealDailyProductionWithDemo = (
  realMegaData,
  fecha,
  lineId = 'default',
  now = new Date()
) => {
  const realProd = realMegaData?.produccion;
  if (!realProd) {
    return buildFallbackDailyProduction(fecha, lineId, now);
  }

  const today = getFormattedDate();
  const targetDate = fecha || today;
  const isPast = targetDate < today;
  const isFuture = targetDate > today;
  const nowMinutes = getQuantizedNowMinutes(now);

  const activeShiftsSet = resolveActiveShiftsSet(realProd.turnosActivos);
  const realPorHora = Array.isArray(realProd.porHora) ? realProd.porHora : [];

  const mergedPorHora = realPorHora.map((realSlot) => {
    const slotStr = realSlot.Hora_Slot || realSlot.Hora || '';
    const realMeta = Number(realSlot.MetaEfectiva ?? 0);
    const slotShiftCode = normalizeShiftCode(realSlot.Turno);
    const isSlotShiftActive = !slotShiftCode || activeShiftsSet.has(slotShiftCode);

    const demoProd = isSlotShiftActive
      ? computeSlotDemoProduction({
          realMeta,
          slotStr,
          lineId,
          fecha: targetDate,
          isPast,
          isFuture,
          nowMinutes
        })
      : 0;

    return {
      ...realSlot,
      MetaEfectiva: realMeta,
      Modelos: realSlot.Modelos ?? '',
      ProduccionTotal: demoProd,
      Eficiencia: demoProd > 0 ? computeEfficiency(demoProd, realMeta) : 0,
      Perdidas: {
        MinutosCalculados: 0,
        RegistroDB: null
      }
    };
  });

  const realTurnos = realProd.turnos || {};
  const mergedTurnos = {
    T1: mergeShiftWithDemo(extractRealShift(realTurnos, 'T1'), {
      lineId,
      fecha: targetDate,
      shiftKey: 'T1',
      isPast,
      isFuture,
      isActive: activeShiftsSet.has('D')
    }),
    T2: mergeShiftWithDemo(extractRealShift(realTurnos, 'T2'), {
      lineId,
      fecha: targetDate,
      shiftKey: 'T2',
      isPast,
      isFuture,
      isActive: activeShiftsSet.has('E')
    }),
    T3: mergeShiftWithDemo(extractRealShift(realTurnos, 'T3'), {
      lineId,
      fecha: targetDate,
      shiftKey: 'T3',
      isPast,
      isFuture,
      isActive: activeShiftsSet.has('F')
    })
  };

  const mergedTotalDia = mergeTotalDiaWithDemo(realProd.totalDia, mergedTurnos, {
    lineId,
    fecha: targetDate,
    isPast,
    isFuture
  });

  return {
    ...realMegaData,
    produccion: {
      ...realProd,
      totalDia: mergedTotalDia,
      turnos: mergedTurnos,
      porHora: mergedPorHora
    }
  };
};

/**
 * Combina la respuesta real de GET api/dashboard/production (conservando metas reales por línea y turno)
 * calculando la producción simulada de cada línea como Meta + número aleatorio (2 a 5) sin pérdidas.
 */
export const mergeRealDashboardProductionWithDemo = (
  realDashboardData,
  fecha,
  now = new Date()
) => {
  const today = getFormattedDate();
  const targetDate = fecha || today;
  const isPast = targetDate < today;
  const isFuture = targetDate > today;
  const lines = Array.isArray(realDashboardData) ? realDashboardData : [];

  return lines.map((line, index) => {
    const lineId = String(line?.LineId ?? line?.lineId ?? line?.id ?? index + 1);
    const realProd = line?.produccion || {};
    const realTurnos = realProd.turnos || line?.turnos || {};
    const activeShiftsSet = resolveActiveShiftsSet(
      realProd.turnosActivos ?? line?.turnosActivos
    );

    const mergedTurnos = {
      T1: mergeShiftWithDemo(extractRealShift(realTurnos, 'T1'), {
        lineId,
        fecha: targetDate,
        shiftKey: 'T1',
        isPast,
        isFuture,
        isActive: activeShiftsSet.has('D')
      }),
      T2: mergeShiftWithDemo(extractRealShift(realTurnos, 'T2'), {
        lineId,
        fecha: targetDate,
        shiftKey: 'T2',
        isPast,
        isFuture,
        isActive: activeShiftsSet.has('E')
      }),
      T3: mergeShiftWithDemo(extractRealShift(realTurnos, 'T3'), {
        lineId,
        fecha: targetDate,
        shiftKey: 'T3',
        isPast,
        isFuture,
        isActive: activeShiftsSet.has('F')
      })
    };

    const mergedTotalDia = mergeTotalDiaWithDemo(
      realProd.totalDia || line?.totalDia,
      mergedTurnos,
      { lineId, fecha: targetDate, isPast, isFuture }
    );

    return {
      ...line,
      produccion: {
        ...realProd,
        totalDia: mergedTotalDia,
        turnos: mergedTurnos
      }
    };
  });
};

/**
 * Respaldo para GET api/dashboard/production usando el catálogo real de líneas
 * cuando el backend no responde.
 */
export const buildFallbackDashboardProduction = (fecha, catalogLines = [], now = new Date()) => {
  const lines = Array.isArray(catalogLines) ? catalogLines : [];
  return lines.map((line) => {
    const lineId = line.lineId || line.id;
    const fallback = buildFallbackDailyProduction(fecha, lineId, now);
    return {
      LineId: lineId,
      Nombre: line.name || line.Nombre || lineId,
      ImageUrl: line.imgURL || line.ImageUrl || null,
      produccion: {
        totalDia: fallback.produccion.totalDia,
        turnos: fallback.produccion.turnos
      }
    };
  });
};

/**
 * Convierte el arreglo porHora simulado al formato esperado por GET api/dashboard/hourly-production.
 */
export const extractDemoHourlyChartSeries = (mergedDailyData) => {
  const porHora = mergedDailyData?.produccion?.porHora;
  if (!Array.isArray(porHora)) return [];
  return porHora.map((slot) => ({
    Orden: slot.Orden,
    Turno: slot.Turno,
    Hora_Slot: slot.Hora_Slot || slot.Hora,
    ProduccionTotal: slot.ProduccionTotal
  }));
};
