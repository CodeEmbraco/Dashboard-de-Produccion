import React, { useState, useMemo, useEffect, useRef } from 'react';
import { dashboardService, adaptDashboardData } from '@features/production-dashboard';
import { lineProductionService } from '@features/line-production';
import { useLinesCatalog } from '@shared/hooks/useLinesCatalog';
import { useProduction } from '@shared/components/ProductionProvider/ProductionContext';
import { DEMO_REFRESH_INTERVAL_MS } from '@shared/demo/demoModeStore';
import { getCurrentShift, getFormattedDate } from '@shared/utils/dateUtils';
import {
  REPORT_SHIFT_OPTIONS,
  mapCurrentShiftToReportShift,
  getReportShiftOption,
  adaptDashboardLinesToReportRows,
  calculateReportTotals
} from '../adapters/reportAdapter';
import { exportReportToExcel } from '../utils/exportReportToExcel';
import { exportLineDetailToExcel } from '../utils/exportLineDetailToExcel';
import ReportFiltersBar from './ReportFiltersBar';
import ReportTable from './ReportTable';
import './ConsolidatedReport.css';

const ConsolidatedReportView = ({ linesList }) => {
  const { selectedDate: dashboardContextDate, isDemoMode } = useProduction();
  const { lines: catalogLines } = useLinesCatalog();

  const [selectedShift, setSelectedShift] = useState(() =>
    mapCurrentShiftToReportShift(getCurrentShift())
  );
  const [rawDashboardData, setRawDashboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exportingLineId, setExportingLineId] = useState(null);
  const [selectedLines, setSelectedLines] = useState([]);
  const hasInitializedLinesRef = useRef(false);

  const selectedDate = dashboardContextDate || getFormattedDate();
  const useLiveDashboardList = Array.isArray(linesList) && linesList.length > 0;

  useEffect(() => {
    if (useLiveDashboardList) {
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    const isToday = selectedDate === getFormattedDate();

    const loadReportData = async (isPoll = false) => {
      if (!isPoll) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await dashboardService.getDashboardProduction(selectedDate);
        if (!active) return;
        setRawDashboardData(Array.isArray(data) ? data : []);
        setError(null);
      } catch (err) {
        if (!active) return;
        console.error('Error cargando datos del reporte consolidado:', err);
        if (!isPoll) {
          setRawDashboardData([]);
          setError('No se pudo cargar la información de producción para la fecha seleccionada.');
        }
      } finally {
        if (active && !isPoll) {
          setLoading(false);
        }
      }
    };

    loadReportData(false);

    if (isToday) {
      const interval = setInterval(() => {
        loadReportData(true);
      }, DEMO_REFRESH_INTERVAL_MS);

      return () => {
        active = false;
        clearInterval(interval);
      };
    }

    return () => {
      active = false;
    };
  }, [selectedDate, isDemoMode, useLiveDashboardList]);

  const adaptedDashboardLines = useMemo(() => {
    if (useLiveDashboardList) {
      return linesList;
    }
    return adaptDashboardData(rawDashboardData, catalogLines);
  }, [useLiveDashboardList, linesList, rawDashboardData, catalogLines]);

  const reportRows = useMemo(
    () => adaptDashboardLinesToReportRows(adaptedDashboardLines, selectedShift, selectedDate),
    [adaptedDashboardLines, selectedShift, selectedDate]
  );

  useEffect(() => {
    if (reportRows.length === 0) return;

    const availableIds = reportRows.map((row) => row.id);

    if (!hasInitializedLinesRef.current) {
      setSelectedLines(availableIds);
      hasInitializedLinesRef.current = true;
      return;
    }

    setSelectedLines((prev) => {
      const validSelection = prev.filter((id) => availableIds.includes(id));
      return validSelection.length > 0 ? validSelection : availableIds;
    });
  }, [reportRows]);

  const lineOptions = useMemo(
    () =>
      reportRows.map((line) => ({
        id: line.id,
        value: line.id,
        label: line.name
      })),
    [reportRows]
  );

  const toggleLineSelect = (lineId) => {
    setSelectedLines((prev) =>
      prev.includes(lineId)
        ? prev.filter((item) => item !== lineId)
        : [...prev, lineId]
    );
  };

  const filteredData = useMemo(
    () => reportRows.filter((item) => selectedLines.includes(item.id)),
    [reportRows, selectedLines]
  );

  const totals = useMemo(() => calculateReportTotals(filteredData), [filteredData]);

  const selectedShiftOption = useMemo(
    () => getReportShiftOption(selectedShift),
    [selectedShift]
  );

  const handleExportExcel = () => {
    if (filteredData.length === 0) return;
    exportReportToExcel({
      filteredData,
      totals,
      selectedShift: selectedShiftOption.label,
      shiftShortLabel: selectedShiftOption.shortLabel,
      selectedDate
    });
  };

  const handleExportLine = async (row) => {
    if (!row?.lineId || exportingLineId) return;

    setExportingLineId(row.id);
    setError(null);
    try {
      const [productionResponse, lineConfig] = await Promise.all([
        lineProductionService.getDailyProduction(row.lineId, selectedDate),
        lineProductionService.getLinesConfig(row.lineId).catch(() => null)
      ]);

      exportLineDetailToExcel({
        lineRow: row,
        productionResponse,
        lineConfig,
        selectedShift,
        selectedShiftLabel: selectedShiftOption.label,
        shiftShortLabel: selectedShiftOption.shortLabel,
        selectedDate
      });
    } catch (err) {
      console.error(`Error exportando el reporte individual de ${row.name}:`, err);
      setError(`No se pudo exportar el reporte detallado de ${row.name}.`);
    } finally {
      setExportingLineId(null);
    }
  };

  return (
    <div className="report-card-container">
      <div className="report-header-top">
        <h2 className="report-title">REPORTE DEL DÍA</h2>

        <button
          className="export-excel-btn"
          onClick={handleExportExcel}
          disabled={loading || filteredData.length === 0}
        >
          <span className="excel-icon">📊</span>
          Exportar a Excel
        </button>
      </div>

      <ReportFiltersBar
        selectedShift={selectedShift}
        onShiftChange={setSelectedShift}
        shiftOptions={REPORT_SHIFT_OPTIONS}
        lineOptions={lineOptions}
        selectedLines={selectedLines}
        onToggleLineSelect={toggleLineSelect}
      />

      {error && <div className="report-error-banner">{error}</div>}

      <ReportTable
        filteredData={filteredData}
        totals={totals}
        loading={loading}
        exportingLineId={exportingLineId}
        onExportLine={handleExportLine}
      />

      <div className="report-footer-note">
        ● Los tiempos están expresados en minutos. UPH: Unidades por hora.
      </div>
    </div>
  );
};

export default ConsolidatedReportView;
