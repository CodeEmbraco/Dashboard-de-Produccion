import { getFormattedDate } from '@shared/utils/dateUtils';

export const REPORT_SHIFT_OPTIONS = [
  {
    value: 'ALL',
    label: 'Todos los turnos (Día completo)',
    shortLabel: 'TODOS',
    shiftCode: 'ALL',
    durationHours: 24
  },
  {
    value: 'D',
    label: 'D - 07:00 a 15:30',
    shortLabel: 'D',
    shiftCode: 'D',
    startMinutes: 7 * 60,
    endMinutes: 15 * 60 + 30,
    durationHours: 8.5
  },
  {
    value: 'E',
    label: 'E - 15:30 a 23:30',
    shortLabel: 'E',
    shiftCode: 'E',
    startMinutes: 15 * 60 + 30,
    endMinutes: 23 * 60 + 30,
    durationHours: 8
  },
  {
    value: 'F',
    label: 'F - 23:30 a 07:00',
    shortLabel: 'F',
    shiftCode: 'F',
    startMinutes: 23 * 60 + 30,
    endMinutes: 31 * 60, // 07:00 del día siguiente
    durationHours: 7.5
  }
];

const SHIFT_KEYS = ['D', 'E', 'F'];

const SHIFT_OPTION_MAP = Object.fromEntries(
  REPORT_SHIFT_OPTIONS.map((option) => [option.value, option])
);

export const mapCurrentShiftToReportShift = (shiftId) => {
  const normalized = String(shiftId ?? '').trim().toUpperCase();
  if (normalized === '1' || normalized === 'D' || normalized === 'T1') return 'D';
  if (normalized === '2' || normalized === 'E' || normalized === 'T2') return 'E';
  if (normalized === '3' || normalized === 'F' || normalized === 'T3') return 'F';
  if (normalized === 'ALL') return 'ALL';
  return 'D';
};

export const getReportShiftOption = (shiftValue) => {
  return SHIFT_OPTION_MAP[shiftValue] || REPORT_SHIFT_OPTIONS[0];
};

const buildProductionDayDate = (selectedDate, offsetMinutes) => {
  const [year, month, day] = String(selectedDate).split('-').map(Number);
  const base = new Date(year, (month || 1) - 1, day || 1, 0, 0, 0, 0);
  base.setMinutes(offsetMinutes);
  return base;
};

const getShiftElapsedHours = (shiftKey, selectedDate, todayFormatted, now) => {
  const option = SHIFT_OPTION_MAP[shiftKey];
  if (!option || !option.durationHours) return 0;

  if (!selectedDate || selectedDate < todayFormatted) {
    return option.durationHours;
  }

  if (selectedDate > todayFormatted) {
    return 0;
  }

  const start = buildProductionDayDate(selectedDate, option.startMinutes);
  const end = buildProductionDayDate(selectedDate, option.endMinutes);

  if (now <= start) return 0;
  if (now >= end) return option.durationHours;

  return (now.getTime() - start.getTime()) / (1000 * 60 * 60);
};

export const calculateElapsedHours = (selectedDate, selectedShift, line) => {
  const todayFormatted = getFormattedDate();
  const now = new Date();

  if (selectedShift !== 'ALL') {
    return getShiftElapsedHours(selectedShift, selectedDate, todayFormatted, now);
  }

  const activeKeys = SHIFT_KEYS.filter((key) => line?.turnos?.[key]?.activo !== false);
  const keysToSum = activeKeys.length > 0 ? activeKeys : SHIFT_KEYS;

  return keysToSum.reduce(
    (acc, key) => acc + getShiftElapsedHours(key, selectedDate, todayFormatted, now),
    0
  );
};

const roundToOneDecimal = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Number(numeric.toFixed(1));
};

export const adaptLineToReportRow = (line, selectedShift = 'D', selectedDate = getFormattedDate()) => {
  const todayFormatted = getFormattedDate();
  const isToday = selectedDate === todayFormatted;
  const lineId = String(line?.lineId ?? line?.id ?? '');
  const name = line?.title || line?.name || `Línea ${lineId}`;

  let plan = 0;
  let real = 0;
  let perdidaJustificada = 0;
  let perdidaNoJustificada = 0;
  let hasActiveShift = true;

  if (selectedShift === 'ALL') {
    const metaTotalDia = Number(
      line?.produccion?.totalDia?.meta ?? line?.metaTotal ?? line?.meta ?? 0
    );
    const metaEnCurso = Number(line?.metaAcumulada ?? line?.metaEfectiva ?? 0);

    plan = isToday && metaEnCurso > 0 ? metaEnCurso : metaTotalDia;
    real = Number(line?.total ?? 0);
    perdidaJustificada = Number(
      line?.perdidaJustificada ?? line?.downtime?.perdidaJustificada ?? 0
    );
    perdidaNoJustificada = Number(
      line?.perdidaNoJustificada ?? line?.downtime?.perdidaNoJustificada ?? 0
    );
    hasActiveShift = line?.hasActiveShifts !== false;
  } else {
    const turnoData = line?.turnos?.[selectedShift] || {};
    const metaTurno = Number(turnoData.meta ?? 0);
    const metaTurnoEfectiva = Number(turnoData.metaEfectiva ?? turnoData.metaAcumulada ?? 0);

    plan = isToday && metaTurnoEfectiva > 0 ? metaTurnoEfectiva : metaTurno;
    real = Number(turnoData.produccion ?? 0);
    perdidaJustificada = Number(turnoData.perdidaJustificada ?? 0);
    perdidaNoJustificada = Number(turnoData.perdidaNoJustificada ?? 0);
    hasActiveShift = turnoData.activo !== false;
  }

  const perdidaCalculada = roundToOneDecimal(perdidaJustificada + perdidaNoJustificada);
  const delta = Math.round(real - plan);
  const pct = plan > 0 ? roundToOneDecimal((real / plan) * 100) : 0;

  const elapsedHours = calculateElapsedHours(selectedDate, selectedShift, line);
  const uph = elapsedHours > 0 && real > 0 ? roundToOneDecimal(real / elapsedHours) : 0;

  return {
    id: lineId,
    lineId,
    name,
    plan: Math.round(plan),
    real: Math.round(real),
    pct,
    delta,
    uph,
    perdidaCalculada,
    perdidaJustificada: roundToOneDecimal(perdidaJustificada),
    perdidaNoJustificada: roundToOneDecimal(perdidaNoJustificada),
    hasActiveShift
  };
};

export const adaptDashboardLinesToReportRows = (
  adaptedLines = [],
  selectedShift = 'D',
  selectedDate = getFormattedDate()
) => {
  if (!Array.isArray(adaptedLines) || adaptedLines.length === 0) {
    return [];
  }

  return adaptedLines.map((line) => adaptLineToReportRow(line, selectedShift, selectedDate));
};

export const calculateReportTotals = (rows = []) => {
  const safeRows = Array.isArray(rows) ? rows : [];

  const totalPlan = safeRows.reduce((acc, curr) => acc + (Number(curr.plan) || 0), 0);
  const totalReal = safeRows.reduce((acc, curr) => acc + (Number(curr.real) || 0), 0);
  const totalPct = totalPlan > 0 ? roundToOneDecimal((totalReal / totalPlan) * 100) : 0;
  const totalDelta = totalReal - totalPlan;
  const avgUph =
    safeRows.length > 0
      ? roundToOneDecimal(
          safeRows.reduce((acc, curr) => acc + (Number(curr.uph) || 0), 0) / safeRows.length
        )
      : 0;
  const totalPerdidaCalculada = roundToOneDecimal(
    safeRows.reduce((acc, curr) => acc + (Number(curr.perdidaCalculada) || 0), 0)
  );
  const totalPerdidaJustificada = roundToOneDecimal(
    safeRows.reduce((acc, curr) => acc + (Number(curr.perdidaJustificada) || 0), 0)
  );
  const totalPerdidaNoJustificada = roundToOneDecimal(
    safeRows.reduce((acc, curr) => acc + (Number(curr.perdidaNoJustificada) || 0), 0)
  );

  return {
    totalPlan,
    totalReal,
    totalPct,
    totalDelta,
    avgUph,
    totalPerdidaCalculada,
    totalPerdidaJustificada,
    totalPerdidaNoJustificada
  };
};
