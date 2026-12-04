import * as XLSX from 'xlsx';
import { construirEsqueletoTabla } from '@features/line-production';
import { getLossDescription } from '@shared/config/lossCatalog';

const SHIFT_CODES = ['D', 'E', 'F'];

const sanitizeFileName = (value) =>
  String(value || 'Linea')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_');

const roundToOneDecimal = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Number(numeric.toFixed(1));
};

const extractLineConfigEntry = (rawConfig, lineId) => {
  if (!rawConfig) return null;
  if (Array.isArray(rawConfig)) {
    return (
      rawConfig.find((item) => String(item?.LineId ?? item?.lineId ?? item?.id) === String(lineId)) ||
      rawConfig[0] ||
      null
    );
  }
  return rawConfig;
};

const buildLookupMap = (items = [], idKey, valueFormatter) => {
  const map = new Map();
  if (!Array.isArray(items)) return map;
  for (const item of items) {
    const key = String(item?.[idKey] ?? '').trim();
    if (key) {
      map.set(key, valueFormatter(item));
    }
  }
  return map;
};

const resolvePersonName = (rawId, personMap) => {
  const key = String(rawId ?? '').trim();
  if (!key || key === '0') return '-';
  return personMap.get(key) || key;
};

const resolveMotivoLabel = (detail, motivosMap) => {
  const codeOrId = String(detail.idMotivo ?? detail.motivo ?? '').trim();
  return (
    motivosMap.get(codeOrId) ||
    (codeOrId ? getLossDescription(codeOrId) : 'Sin motivo')
  );
};

const formatLossDetails = (detalles = [], motivosMap) => {
  if (!Array.isArray(detalles) || detalles.length === 0) return '-';

  return detalles
    .map((detail) => {
      const motivoLabel = resolveMotivoLabel(detail, motivosMap);
      const mins = Number(detail.minutos ?? 0);
      const machinePart = detail.maquina ? ` (${detail.maquina})` : '';
      const obsPart = detail.observacion ? ` - ${detail.observacion}` : '';
      return `${motivoLabel}: ${mins} min${machinePart}${obsPart}`;
    })
    .join(' | ');
};

export const exportLineDetailToExcel = ({
  lineRow,
  productionResponse,
  lineConfig = null,
  selectedShift = 'D',
  selectedShiftLabel = 'D',
  shiftShortLabel = 'D',
  selectedDate
}) => {
  const porHora = productionResponse?.produccion?.porHora || [];
  const configEntry = extractLineConfigEntry(lineConfig, lineRow?.lineId || lineRow?.id);

  const supervisorsMap = buildLookupMap(
    configEntry?.Supervisores,
    'PersonalId',
    (item) => item?.Nombre || String(item?.PersonalId)
  );
  const leadersMap = buildLookupMap(
    configEntry?.Lideres,
    'PersonalId',
    (item) => item?.Nombre || String(item?.PersonalId)
  );
  const motivosMap = new Map();
  if (Array.isArray(configEntry?.Motivos)) {
    for (const motivo of configEntry.Motivos) {
      const label = motivo?.Codigo
        ? `${motivo.Codigo} - ${motivo.Descripcion || ''}`.trim()
        : motivo?.Descripcion || '';
      if (motivo?.IdMotivo !== undefined && motivo?.IdMotivo !== null) {
        motivosMap.set(String(motivo.IdMotivo), label);
      }
      if (motivo?.Codigo) {
        motivosMap.set(String(motivo.Codigo), label);
      }
    }
  }

  const shiftsToExport = selectedShift === 'ALL' ? SHIFT_CODES : [selectedShift];
  const hourlySkeleton = shiftsToExport.flatMap((shiftCode) =>
    construirEsqueletoTabla(selectedDate, shiftCode, porHora)
  );

  const detailRows = hourlySkeleton.map((slot) => {
    const plan = Math.round(Number(slot.meta ?? 0));
    const real = Math.round(Number(slot.real ?? 0));
    const delta = real - plan;
    const pct = plan > 0 ? roundToOneDecimal((real / plan) * 100) : roundToOneDecimal(slot.eficiencia);

    return {
      'Turno': slot.turno,
      'Hora': slot.horaSlot,
      'Plan': plan,
      'Real': real,
      'Delta': delta,
      '% Eficiencia': `${pct}%`,
      'Modelos': slot.modelos || '-',
      'Pérdida Calculada (min)': roundToOneDecimal(slot.perdidaCalculada),
      'Pérdida Justificada (min)': roundToOneDecimal(slot.perdidaJustificada),
      'Pérdida No Justificada (min)': roundToOneDecimal(slot.perdidaNoJustificada),
      'Supervisor': resolvePersonName(slot.supervisor, supervisorsMap),
      'Líder': resolvePersonName(slot.lider, leadersMap),
      'Motivos / Observaciones': formatLossDetails(slot.detalles, motivosMap)
    };
  });

  const detailTotalPlan = detailRows.reduce((acc, r) => acc + r['Plan'], 0);
  const detailTotalReal = detailRows.reduce((acc, r) => acc + r['Real'], 0);
  const detailTotalDelta = detailTotalReal - detailTotalPlan;
  const detailTotalPct =
    detailTotalPlan > 0 ? roundToOneDecimal((detailTotalReal / detailTotalPlan) * 100) : 0;
  const detailTotalCalc = roundToOneDecimal(
    detailRows.reduce((acc, r) => acc + r['Pérdida Calculada (min)'], 0)
  );
  const detailTotalJust = roundToOneDecimal(
    detailRows.reduce((acc, r) => acc + r['Pérdida Justificada (min)'], 0)
  );
  const detailTotalNoJust = roundToOneDecimal(
    detailRows.reduce((acc, r) => acc + r['Pérdida No Justificada (min)'], 0)
  );

  detailRows.push({
    'Turno': shiftShortLabel,
    'Hora': 'TOTAL',
    'Plan': detailTotalPlan,
    'Real': detailTotalReal,
    'Delta': detailTotalDelta,
    '% Eficiencia': `${detailTotalPct}%`,
    'Modelos': '-',
    'Pérdida Calculada (min)': detailTotalCalc,
    'Pérdida Justificada (min)': detailTotalJust,
    'Pérdida No Justificada (min)': detailTotalNoJust,
    'Supervisor': '-',
    'Líder': '-',
    'Motivos / Observaciones': '-'
  });

  const summaryRows = [
    {
      'Línea de Producción': lineRow?.name || `Línea ${lineRow?.lineId || lineRow?.id || ''}`,
      'Fecha': selectedDate,
      'Turno': selectedShiftLabel,
      'Plan': lineRow?.plan ?? detailTotalPlan,
      'Real': lineRow?.real ?? detailTotalReal,
      '% Cumplimiento': `${lineRow?.pct ?? detailTotalPct}%`,
      'Delta': lineRow?.delta ?? detailTotalDelta,
      'UPH': lineRow?.uph ?? 0,
      'Pérdidas Calculadas (min)': lineRow?.perdidaCalculada ?? detailTotalCalc,
      'Pérdidas Justificadas (min)': lineRow?.perdidaJustificada ?? detailTotalJust,
      'Pérdidas No Justificadas (min)': lineRow?.perdidaNoJustificada ?? detailTotalNoJust
    }
  ];

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [
    { wch: 24 },
    { wch: 12 },
    { wch: 28 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 10 },
    { wch: 10 },
    { wch: 24 },
    { wch: 24 },
    { wch: 26 }
  ];

  const detailSheet = XLSX.utils.json_to_sheet(detailRows);
  detailSheet['!cols'] = [
    { wch: 8 },
    { wch: 16 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 14 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 24 },
    { wch: 20 },
    { wch: 20 },
    { wch: 48 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen_Turno');
  XLSX.utils.book_append_sheet(workbook, detailSheet, 'Desglose_Horario');

  const lossDetailRows = hourlySkeleton.flatMap((slot) => {
    if (!Array.isArray(slot.detalles) || slot.detalles.length === 0) {
      return [];
    }

    const supervisorName = resolvePersonName(slot.supervisor, supervisorsMap);
    const leaderName = resolvePersonName(slot.lider, leadersMap);

    return slot.detalles.map((detail) => ({
      'Turno': slot.turno,
      'Hora': slot.horaSlot,
      'Motivo': resolveMotivoLabel(detail, motivosMap),
      'Minutos': roundToOneDecimal(detail.minutos ?? 0),
      'Máquina': detail.maquina || '-',
      'Observación': detail.observacion || '-',
      'Supervisor': supervisorName,
      'Líder': leaderName
    }));
  });

  if (lossDetailRows.length > 0) {
    const totalLossDetailMinutes = roundToOneDecimal(
      lossDetailRows.reduce((acc, item) => acc + item['Minutos'], 0)
    );

    lossDetailRows.push({
      'Turno': shiftShortLabel,
      'Hora': 'TOTAL',
      'Motivo': `${lossDetailRows.length} registro(s)`,
      'Minutos': totalLossDetailMinutes,
      'Máquina': '-',
      'Observación': '-',
      'Supervisor': '-',
      'Líder': '-'
    });

    const lossDetailSheet = XLSX.utils.json_to_sheet(lossDetailRows);
    lossDetailSheet['!cols'] = [
      { wch: 8 },
      { wch: 16 },
      { wch: 32 },
      { wch: 12 },
      { wch: 20 },
      { wch: 42 },
      { wch: 20 },
      { wch: 20 }
    ];

    XLSX.utils.book_append_sheet(workbook, lossDetailSheet, 'Detalle_Perdidas');
  }

  const safeLineName = sanitizeFileName(lineRow?.name || `Linea_${lineRow?.id}`);
  XLSX.writeFile(
    workbook,
    `Reporte_Linea_${safeLineName}_${selectedDate}_${shiftShortLabel}.xlsx`
  );
};
