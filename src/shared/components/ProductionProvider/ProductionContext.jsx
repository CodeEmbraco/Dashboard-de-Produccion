import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getCurrentShift, getFormattedDate } from '@shared/utils/dateUtils';
import {
  isDemoModeEnabled,
  setDemoModeEnabled,
  subscribeDemoMode
} from '@shared/demo/demoModeStore';

const ProductionContext = createContext();

export const ProductionProvider = ({ children }) => {
  const [selectedShift, setSelectedShift] = useState(getCurrentShift());
  const [selectedDate, setSelectedDate] = useState(getFormattedDate());
  const [isDemoMode, setIsDemoModeState] = useState(() => isDemoModeEnabled());

  useEffect(() => {
    return subscribeDemoMode((nextValue) => {
      setIsDemoModeState(nextValue);
    });
  }, []);

  const setDemoMode = useCallback((enabled) => {
    setDemoModeEnabled(enabled);
  }, []);

  const toggleDemoMode = useCallback(() => {
    setDemoModeEnabled(!isDemoModeEnabled());
  }, []);

  const values = {
    selectedShift,
    setSelectedShift,
    selectedDate,
    setSelectedDate,
    isDemoMode,
    setDemoMode,
    toggleDemoMode
  };

  return (
    <ProductionContext.Provider value={values}>
      {children}
    </ProductionContext.Provider>
  );
};

export const useProduction = () => {
  const context = useContext(ProductionContext);
  if (!context) {
    throw new Error('useProduction debe usarse dentro de ProductionProvider');
  }
  return context;
};
