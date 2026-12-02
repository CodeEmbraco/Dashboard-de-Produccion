import httpClient from '@shared/api/httpClient';
import linesCatalogService from '@shared/api/linesCatalogService';
import { isDemoModeEnabled } from '@shared/demo/demoModeStore';
import {
  buildFallbackDashboardProduction,
  buildFallbackDailyProduction,
  extractDemoHourlyChartSeries,
  mergeRealDailyProductionWithDemo,
  mergeRealDashboardProductionWithDemo
} from '@shared/demo/demoProductionEngine';

export const dashboardService = {
  getDashboardProduction: async (date) => {
    const params = { fecha: date };
    if (isDemoModeEnabled()) {
      try {
        const response = await httpClient.get('api/dashboard/production', { params });
        if (Array.isArray(response.data) && response.data.length > 0) {
          return mergeRealDashboardProductionWithDemo(response.data, date);
        }
      } catch (err) {
        console.warn('Modo Demo: usando catálogo de líneas como respaldo para Dashboard:', err);
      }
      const catalogLines = await linesCatalogService.getLinesCatalog();
      return buildFallbackDashboardProduction(date, catalogLines);
    }
    const response = await httpClient.get('api/dashboard/production', { params });
    return response.data;
  },

  getDashboardHourlyChart: async (lineId, date) => {
    if (isDemoModeEnabled()) {
      try {
        const response = await httpClient.get(`api/${lineId}/production`, {
          params: { fecha: date }
        });
        if (response.data?.produccion) {
          const merged = mergeRealDailyProductionWithDemo(response.data, date, lineId);
          return extractDemoHourlyChartSeries(merged);
        }
      } catch (err) {
        console.warn(`Modo Demo: usando respaldo horario para la línea ${lineId}:`, err);
      }
      return extractDemoHourlyChartSeries(buildFallbackDailyProduction(date, lineId));
    }
    const params = { fecha: date, lineId };
    const response = await httpClient.get('api/dashboard/hourly-production', { params });
    return response.data;
  },

  postShiftToggle: async (fecha, turno, nuevoEstado, lineId, lineNo = null) => {
    const response = await httpClient.post('api/utils/shift-toggle', {
      fecha,
      lineId,
      turno,
      nuevoEstado,
      lineNo
    });
    return response.data;
  }
};

export default dashboardService;
