/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext } from 'react';

interface ApiContextType {
  apiUrl: string;
}

const ApiContext = createContext<ApiContextType | undefined>(undefined);

export const ApiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

  return (
    <ApiContext.Provider value={{ apiUrl }}>
      {children}
    </ApiContext.Provider>
  );
};

export const useApi = () => {
  const context = useContext(ApiContext);
  if (!context) {
    throw new Error('useApi must be used within an ApiProvider');
  }
  return context;
};
