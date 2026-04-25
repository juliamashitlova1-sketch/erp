import React, { useState, useEffect } from 'react';
import { FileUpload } from './FileUpload';
import { MetricsGrid } from './MetricsGrid';
import { DataTable } from './DataTable';
import { Database, Download, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';

export const MercadoLibreDashboard = () => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCloudData();
  }, []);

  const fetchCloudData = async () => {
    setIsLoading(true);
    try {
      const { data: sales, error } = await supabase.from('sales_data').select('*');
      if (error) throw error;
      
      if (sales && sales.length > 0) {
        const valid = sales.filter(s => s.type === 'valid');
        const cancels = sales.filter(s => s.type === 'cancel');
        const refunds = sales.filter(s => s.type === 'refund');

        const metrics = {
          totalRevenueUSD: valid.reduce((acc, curr) => acc + (curr.raw_data?._totalUSD || 0), 0),
          totalRevenueMXN: valid.reduce((acc, curr) => acc + (curr.amount_local || 0), 0),
          totalOrders: valid.length,
          refundLossUSD: refunds.reduce((acc, curr) => acc + (curr.loss_usd || 0), 0),
          refundCount: refunds.length,
          cancelLossUSD: cancels.reduce((acc, curr) => acc + (curr.loss_usd || 0), 0),
          cancelCount: cancels.length
        };

        const processedData = {
          validSales: valid.map(s => ({ ...s.raw_data, _sku: s.sku, _date: s.date, _units: s.units })),
          cancellations: cancels.map(s => ({ ...s.raw_data, _sku: s.sku, _date: s.date, _units: s.units })),
          refunds: refunds.map(s => ({ ...s.raw_data, _sku: s.sku, _date: s.date, _units: s.units })),
          metrics
        };
        setData(processedData);
      }
    } catch (err) {
      console.error('Error fetching cloud dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDataProcessed = async (processedData) => {
    setData(processedData);
    setIsLoading(true);
    try {
      // 1. Prepare bulk insert data
      const allSales = [
        ...processedData.validSales.map(s => ({ sku: s._sku, date: s._date, type: 'valid', units: s._units, amount_local: parseFloat(s['Total (Local currency)']) || 0, raw_data: s })),
        ...processedData.cancellations.map(s => ({ sku: s._sku, date: s._date, type: 'cancel', units: s._units, loss_usd: parseFloat(s._exactLossUSD) || 0, raw_data: s })),
        ...processedData.refunds.map(s => ({ sku: s._sku, date: s._date, type: 'refund', units: s._units, loss_usd: parseFloat(s._exactLossUSD) || 0, raw_data: s }))
      ];

      // 2. Clear old data (optional, but requested by "覆盖" logic)
      await supabase.from('sales_data').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

      // 3. Batch insert (Supabase handles up to a few thousand rows well)
      const { error } = await supabase.from('sales_data').insert(allSales);
      if (error) throw error;

    } catch (err) {
      alert('同步云端并保存失败: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const clearData = async () => {
    if (window.confirm('确定要清空云端所有订单数据吗？此操作无法撤销。')) {
      setIsLoading(true);
      try {
        const { error } = await supabase.from('sales_data').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        if (error) throw error;
        setData(null);
      } catch (err) {
        alert('清空失败: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    }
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
