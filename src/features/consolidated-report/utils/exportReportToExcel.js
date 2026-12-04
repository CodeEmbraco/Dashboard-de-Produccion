import * as XLSX from 'xlsx';

export const exportReportToExcel = ({
  filteredData = [],
  totals,
  selectedShift,
  shiftShortLabel,
  selectedDate
}) => {
  if (!Array.isArray(filteredData) || filteredData.length === 0) return;

  const excelRows = filteredData.map((row) => ({
    'Turno': selectedShift,
    'Fecha': selectedDate,
    'Línea de Producción': row.name,
    'Plan': row.plan,
    'Real': row.real,
    '% Cumplimiento': `${row.pct}%`,
    'Delta': row.delta,
    'UPH': row.uph,
    'Pérdidas Calculadas (min)': row.perdidaCalculada,
    'Pérdidas Justificadas (min)': row.perdidaJustificada,
    'Pérdidas No Justificadas (min)': row.perdidaNoJustificada
  }));

  excelRows.push({
    'Turno': selectedShift,
    'Fecha': selectedDate,
    'Línea de Producción': 'TOTAL',
    'Plan': totals.totalPlan,
    'Real': totals.totalReal,
    '% Cumplimiento': `${totals.totalPct}%`,
    'Delta': totals.totalDelta,
    'UPH': totals.avgUph,
    'Pérdidas Calculadas (min)': totals.totalPerdidaCalculada,
    'Pérdidas Justificadas (min)': totals.totalPerdidaJustificada,
    'Pérdidas No Justificadas (min)': totals.totalPerdidaNoJustificada
  });

  const worksheet = XLSX.utils.json_to_sheet(excelRows);
  worksheet['!cols'] = [
    { wch: 28 },
    { wch: 12 },
    { wch: 24 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 10 },
    { wch: 10 },
    { wch: 24 },
    { wch: 24 },
    { wch: 26 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Reporte_Consolidado');

  const shiftTag = shiftShortLabel || String(selectedShift || 'TODOS').split(' ')[0];
  XLSX.writeFile(workbook, `Reporte_Produccion_${selectedDate}_${shiftTag}.xlsx`);
};
