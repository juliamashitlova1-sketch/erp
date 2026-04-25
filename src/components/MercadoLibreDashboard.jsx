import React, { useState, useEffect } from 'react';
import { FileUpload } from './FileUpload';
import { MetricsGrid } from './MetricsGrid';
import { DataTable } from './DataTable';
import { Database, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const MercadoLibreDashboard = () => {
  const [data, setData] = useState(() => {
    // Attempt to load from localStorage on initial render
    const saved = localStorage.getItem('milyfly_mercado_libre_data');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    return null;
  });

  const handleDataProcessed = (processedData) => {
    setData(processedData);
    localStorage.setItem('milyfly_mercado_libre_data', JSON.stringify(processedData));
  };

  const clearData = () => {
    setData(null);
    localStorage.removeItem('milyfly_mercado_libre_data');
  };

  return (
    <div className="flex-1 overflow-y-auto min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-center mb-10 pb-6 border-b border-white/10">
          <div className="flex items-center space-x-3 mb-4 md:mb-0">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg shadow-blue-500/20">
              <Database className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400 tracking-tight">
                美客多数据清洗引擎
              </h1>
              <p className="text-sm text-gray-400">Mercado Libre Data Processing & Analytics</p>
            </div>
          </div>
          
          {data && (
            <button onClick={clearData} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg flex items-center justify-center space-x-2">
              <Download className="w-4 h-4" />
              <span>导入新数据覆盖</span>
            </button>
          )}
        </header>

        <main>
          <AnimatePresence mode="wait">
            {!data ? (
              <motion.div 
                key="upload"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="mt-20"
              >
                <FileUpload onDataProcessed={handleDataProcessed} />
              </motion.div>
            ) : (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <MetricsGrid metrics={data.metrics} />
                
                {data.refunds.length > 0 && (
                  <DataTable 
                    data={data.refunds} 
                    title="退款订单详情 (Refunds)" 
                    type="refund" 
                  />
                )}
                
                {data.cancellations.length > 0 && (
                  <DataTable 
                    data={data.cancellations} 
                    title="取消订单详情 (Cancellations)" 
                    type="cancel" 
                  />
                )}

                <DataTable 
                  data={data.validSales} 
                  title="有效销售订单 (Valid Sales)" 
                  type="valid" 
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
