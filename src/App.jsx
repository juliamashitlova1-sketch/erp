import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { MercadoLibreDashboard } from './components/MercadoLibreDashboard';
import { SkuManagement } from './components/SkuManagement';
import { OperationsLog } from './components/OperationsLog';
import { PricingCalculator } from './components/PricingCalculator';
import { DataSourceGuide } from './components/DataSourceGuide';
import { SkuVisitsDashboard } from './components/SkuVisitsDashboard';
import { SkuAdsDashboard } from './components/SkuAdsDashboard';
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
        return (
          <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
            <div className="p-8 glass-panel text-center max-w-md">
              <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/30">
                <div className="w-4 h-4 bg-emerald-500 rounded-full animate-pulse" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">云端同步已激活</h2>
              <p className="text-gray-400">所有数据已通过 Supabase 实时同步。Git + Vercel 自动化部署流程已就绪。</p>
            </div>
          </div>
        );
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