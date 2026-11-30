import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProductionProvider } from '@shared/components/ProductionProvider/ProductionContext';
import { DashboardView } from '@features/production-dashboard';
import { LineProductionView } from '@features/line-production';
import { AdminView } from '@features/admin';

function App() {
  return (
    <ProductionProvider>
      <Routes>
        <Route path="/Dashboard" element={<DashboardView />} />
        <Route path="/Produccion/:lineId" element={<LineProductionView />} />
        <Route path="/tabla/:lineId" element={<LineProductionView />} />
        <Route path="/admin" element={<AdminView />} />
        <Route path="*" element={<Navigate to="/Dashboard" replace />} />
      </Routes>
    </ProductionProvider>
  );
}

export default App;
