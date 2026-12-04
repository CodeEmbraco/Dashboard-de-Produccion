import {
  getFormattedDate,
  getCurrentShift,
  generateHourSlots,
  getMetaPorHoraIndividual
} from '@shared/utils/dateUtils';

const SHIFT_ORDER = ['1', '2', '3'];

const SHIFT_START_TIMES = {
  '1': 6,
  '2': 14,
  '3': 23
};

export const getShiftStartHour = (shiftId) => {
  return SHIFT_START_TIMES[shiftId] || 6;
};

export const getFullShiftMeta = (config) => {
  const { metaPorHora } = config;
  const shiftId = config.selectedShift || config.shiftId;
  if (!shiftId) return 0;

  return generateHourSlots(shiftId).reduce((acc, slot) => {
    const start = parseInt(slot.split(':')[0], 10);
    return acc + getMetaPorHoraIndividual(start, shiftId, metaPorHora);
  }, 0);
};

export const calculateShiftMeta = (config) => {
  const {
    selectedDate,
    currentClientMinute,
    currentClientHour,
    metaPorHora
  } = config;

  const shiftId = config.shiftId || config.selectedShift;

  if (!shiftId) return 0;
  if (selectedDate < getFormattedDate()) return getFullShiftMeta({ selectedShift: shiftId, metaPorHora });
  if (selectedDate > getFormattedDate()) return 0;

  const currentShift = getCurrentShift();
  const currentIndex = SHIFT_ORDER.indexOf(currentShift);
  const targetIndex = SHIFT_ORDER.indexOf(shiftId);

  if (targetIndex < currentIndex) return getFullShiftMeta({ selectedShift: shiftId, metaPorHora });
  if (targetIndex > currentIndex) return 0;

  const slots = generateHourSlots(shiftId);
  let metaAcum = 0;

  for (const slot of slots) {
    const startHour = parseInt(slot.split(':')[0], 10);
    const hourlyMeta = getMetaPorHoraIndividual(startHour, shiftId, metaPorHora);

    if (startHour === currentClientHour) {
      const quarter = hourlyMeta / 4;
      if (currentClientMinute >= 45) metaAcum += hourlyMeta;
      else if (currentClientMinute >= 30) metaAcum += quarter * 2;
      else if (currentClientMinute >= 15) metaAcum += quarter;
      break;
    } else {
      metaAcum += hourlyMeta;
    }
  }
  return metaAcum;
};

export const calcularMetaDiaAcumulada = (config, shiftFilter = null) => {
  const { selectedDate, metaPorHora, currentClientHour, currentClientMinute } = config;
  const today = getFormattedDate();

  if (selectedDate > today) return 0;

  const currentShift = getCurrentShift();
  const currentShiftIdx = SHIFT_ORDER.indexOf(currentShift);
  let totalAcc = 0;

  for (let i = 0; i < SHIFT_ORDER.length; i++) {
    const shiftId = SHIFT_ORDER[i];

    let isShiftActive = true;
    if (shiftFilter) {
      if (Array.isArray(shiftFilter)) {
        if (shiftFilter.length === 0) {
          isShiftActive = true;
        } else if (typeof shiftFilter[0] === 'object') {
          const found = shiftFilter.find((s) => String(s?.Turno ?? s?.id ?? '') === String(shiftId));
          isShiftActive = found ? Boolean(found.Activo) : true;
        } else {
          isShiftActive = shiftFilter.map(String).includes(String(shiftId));
        }
      } else if (shiftFilter.activeShifts && Array.isArray(shiftFilter.activeShifts)) {
        isShiftActive = shiftFilter.activeShifts.map(String).includes(String(shiftId));
      }
    }

    if (!isShiftActive) continue;

    if (selectedDate === today) {
      const targetIndex = SHIFT_ORDER.indexOf(shiftId);
      if (targetIndex < currentShiftIdx) {
        totalAcc += getFullShiftMeta({ selectedShift: shiftId, metaPorHora });
      } else if (targetIndex === currentShiftIdx) {
        totalAcc += calculateShiftMeta({
          shiftId,
          selectedDate,
          currentClientMinute,
          currentClientHour,
          metaPorHora
        });
        break;
      }
    } else {
      totalAcc += getFullShiftMeta({ selectedShift: shiftId, metaPorHora });
    }
  }
  return totalAcc;
};

export const calcularMetaProgresiva = (horasData, metaTurnoDB) => {
  if (!horasData || horasData.length === 0) return 0;

  const ahora = new Date();
  const horaActual = ahora.getHours();
  const minutosActuales = ahora.getMinutes();

  let metaAcumulada = 0;

  for (let i = 0; i < horasData.length; i++) {
    const fila = horasData[i];
    const metaDeEstaHora = Number(fila.MetaEfectiva) || 0;
    const horaInt = Number(fila.Hora);

    if (horaInt === horaActual) {
      const cuartosPasados = Math.floor(minutosActuales / 15);
      metaAcumulada += metaDeEstaHora * (cuartosPasados / 4);
      break;
    } else {
      metaAcumulada += metaDeEstaHora;
    }
  }

  metaAcumulada = Math.round(metaAcumulada);
  return metaTurnoDB > 0 && metaAcumulada > metaTurnoDB ? metaTurnoDB : metaAcumulada;
};

const SHIFT_CODE_MAP = {
  '1': 'D',
  '2': 'E',
  '3': 'F',
  D: 'D',
  E: 'E',
  F: 'F',
  T1: 'D',
  T2: 'E',
  T3: 'F'
};

export const normalizeShiftCode = (turno) => {
  const key = String(turno ?? '').trim().toUpperCase();
  return SHIFT_CODE_MAP[key] || key;
};

export const horasEsperadas = (turno) => {
  const code = normalizeShiftCode(turno);
  if (code === 'D') {
    return [
      '07:00 - 08:00',
      '08:00 - 09:00',
      '09:00 - 10:00',
      '10:00 - 11:00',
      '11:00 - 12:00',
      '12:00 - 13:00',
      '13:00 - 14:00',
      '14:00 - 15:00',
      '15:00 - 15:30'
    ];
  }
  if (code === 'E') {
    return [
      '15:30 - 16:00',
      '16:00 - 17:00',
      '17:00 - 18:00',
      '18:00 - 19:00',
      '19:00 - 20:00',
      '20:00 - 21:00',
      '21:00 - 22:00',
      '22:00 - 23:00',
      '23:00 - 23:30'
    ];
  }
  if (code === 'F') {
    return [
      '23:30 - 00:00',
      '00:00 - 01:00',
      '01:00 - 02:00',
      '02:00 - 03:00',
      '03:00 - 04:00',
      '04:00 - 05:00',
      '05:00 - 06:00',
      '06:00 - 07:00'
    ];
  }
  return [];
};

const getSlotTimeRange = (fecha, horaSlotOrInt, turno) => {
  const [year, month, day] = fecha.split('-').map(Number);
  const rowStart = new Date(year, month - 1, day);
  const rowEnd = new Date(year, month - 1, day);
  const shiftCode = normalizeShiftCode(turno);

  if (typeof horaSlotOrInt === 'string' && horaSlotOrInt.includes('-')) {
    const [startPart, endPart] = horaSlotOrInt.split('-').map((s) => s.trim());
    const [startHour = 0, startMin = 0] = startPart.split(':').map(Number);
    const [endHour = 0, endMin = 0] = endPart.split(':').map(Number);

    // El día de producción inicia a las 07:00 AM; cualquier inicio/cierre después de medianoche
    // (o del turno F después de las 00:00) corresponde al día calendario siguiente.
    const startAfterMidnight = startHour < 7;
    if (startAfterMidnight) {
      rowStart.setDate(rowStart.getDate() + 1);
    }
    rowStart.setHours(startHour, startMin, 0, 0);

    const crossesMidnight =
      shiftCode === 'F' &&
      (startHour < 7 || endHour < 7 || (endHour === 7 && endMin === 0));

    if (crossesMidnight || startHour < 7 || (endHour === 0 && startHour >= 23)) {
      rowEnd.setDate(rowEnd.getDate() + 1);
    }
    rowEnd.setHours(endHour, endMin, 0, 0);
  } else {
    const horaFija = Number(horaSlotOrInt) || 0;
    if (shiftCode === 'F' && horaFija < 7) {
      rowStart.setDate(rowStart.getDate() + 1);
      rowEnd.setDate(rowEnd.getDate() + 1);
    }
    rowStart.setHours(horaFija, 0, 0, 0);
    rowEnd.setHours(horaFija + 1, 0, 0, 0);
  }

  return { rowStart, rowEnd };
};

export const esHoraTerminada = (fecha, horaSlotOrInt, turno) => {
  if (!fecha) return true;
  const { rowEnd } = getSlotTimeRange(fecha, horaSlotOrInt, turno);
  return new Date() >= rowEnd;
};

export const esHoraEnCurso = (fecha, horaSlotOrInt, turno) => {
  if (!fecha) return false;
  const { rowStart, rowEnd } = getSlotTimeRange(fecha, horaSlotOrInt, turno);
  const now = new Date();
  return now >= rowStart && now < rowEnd;
};
