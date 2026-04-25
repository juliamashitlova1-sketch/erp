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
      const { data: sales, error } = await supabase
        .from('mercado_libre_data')
        .select('*')
        .order('order_date', { ascending: false });

      if (error) throw error;
      if (sales && sales.length > 0) {
        // Reconstruct the data structure expected by the components
        const processed = reconstructDashboardData(sales);
        setData(processed);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const reconstructDashboardData = (sales) => {
    const validSales = sales.filter(s => s.status === 'Paid').map(mapToUi);
    const refunds = sales.filter(s => s.status?.includes('Refunded') || s.status?.includes('Return')).map(mapToUi);
    const cancellations = sales.filter(s => s.status?.includes('Cancel')).map(mapToUi);

    const totalSold = validSales.reduce((acc, curr) => acc + (curr._price || 0) * (curr._units || 1), 0);
    const refundLoss = refunds.reduce((acc, curr) => acc + (curr._price || 0) * (curr._units || 1), 0);
    const cancelLoss = cancellations.reduce((acc, curr) => acc + (curr._price || 0) * (curr._units || 1), 0);

    return {
      metrics: {
        totalRevenueUSD: totalSold,
        totalRevenueMXN: totalSold * 17.5, // Generic rate if not stored
        totalOrders: validSales.length,
        refundLossUSD: refundLoss,
        cancelLossUSD: cancelLoss,
        refundCount: refunds.length,
        cancelCount: cancellations.length
      },
      validSales,
      refunds,
      cancellations
    };
  };

  const mapToUi = (s) => {
    const isMxn = s.currency === 'MXN';
    const rate = isMxn ? 1/17.5 : 1;
    const price = s.sale_price || 0;
    const units = s.quantity || 1;
    const totalUsd = price * units * rate;
    const isRefundOrCancel = s.status && (s.status.includes('Refunded') || s.status.includes('Return') || s.status.includes('Cancel'));
    
    return {
      id: s.id,
      _orderId: s.id,
      _sku: s.sku,
      status: s.status,
      Status: s.status || 'Unknown',
      _units: units,
      _price: price,
      currency: s.currency,
      _full_date: s.order_date,
      _date: s.order_date ? String(s.order_date).substring(0, 10) : 'N/A',
      _exactLossUSD: isRefundOrCancel ? totalUsd : 0,
      _totalUSD: totalUsd
    };
  };

  const handleDataProcessed = async (processedData) => {
    setData(processedData);
    // Sync to Supabase
    try {
      const payload = processedData.validSales.concat(processedData.refunds, processedData.cancellations).map(o => ({
        id: o.id,
        sku: o._sku,
        status: o.status,
        quantity: o._units,
        sale_price: o._price,
        currency: o.currency || 'USD',
        order_date: o._full_date
      }));

      const { error } = await supabase
        .from('mercado_libre_data')
        .upsert(payload, { onConflict: 'id' });
      
      if (error) throw error;
    } catch (err) {
      console.error('Sync to cloud failed:', err);
    }
  };

  const clearData = async () => {
    if (window.confirm('确定要清空云端所有订单吗？此操作无法撤销。')) {
      try {
        const { error } = await supabase.from('mercado_libre_data').delete().neq('id', 0); // Delete all
        if (error) throw error;
        setData(null);
      } catch (err) {
        alert('清空失败: ' + err.message);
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
