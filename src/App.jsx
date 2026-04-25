import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { MercadoLibreDashboard } from './components/MercadoLibreDashboard';
import { SkuManagement } from './components/SkuManagement';
import { OperationsLog } from './components/OperationsLog';
import { PricingCalculator } from './components/PricingCalculator';
import { DataSourceGuide } from './components/DataSourceGuide';
import { SkuVisitsDashboard } from './components/SkuVisitsDashboard';
import { SkuAdsDashboard } from './components/SkuAdsDashboard';
import { CloudMigration } from './components/CloudMigration';
import { motion, AnimatePresence } from 'framer-motion';

function App() {
  const [activeTab, setActiveTab] = useState('ml');

  const renderContent = () => {
    switch (activeTab) {
      case 'ml':
      case 'ml_group':
        return <MercadoLibreDashboard />;
      case 'ml-visits':
        return <SkuVisitsDashboard />;
      case 'ml-ads':
        return <SkuAdsDashboard />;
      case 'sku':
        return <SkuManagement />;
      case 'operations':
        return <OperationsLog />;
      case 'pricing':
        return <PricingCalculator />;
      case 'cloud_sync':
        return <CloudMigration />;
      case 'datasources':
        return <DataSourceGuide />;
      case 'analytics':
      case 'settings':
        return (
          <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
            <h2 className="text-2xl font-bold text-gray-400 mb-2">板块正在开发中...</h2>
            <p className="text-gray-500">Module under construction</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-900 overflow-hidden relative">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full w-full absolute inset-0 overflow-y-auto"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;