import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { CloudUpload, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export const CloudMigration = () => {
  const [status, setStatus] = useState('idle'); // idle, migrating, success, error
  const [logs, setLogs] = useState([]);
  const [counts, setCounts] = useState({ skus: 0, orders: 0, visits: 0, ads: 0 });

  const addLog = (msg) => setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);

  const migrateData = async () => {
    setStatus('migrating');
    setLogs(['Starting migration...']);
    
    try {
      // 1. Migrate SKUs
      const skus = JSON.parse(localStorage.getItem('milyfly_skus') || '[]');
      if (skus.length > 0) {
        addLog(`Migrating ${skus.length} SKUs...`);
        const { error: skuError } = await supabase
          .from('skus')
          .upsert(skus.map(s => ({
            id: s.id,
            name: s.name,
            image_url: s.imageUrl,
            listed_inventory: s.listedInventory || 0,
            replenish_inventory: s.replenishInventory || 0
          })), { onConflict: 'id' });
        if (skuError) throw skuError;
        setCounts(prev => ({ ...prev, skus: skus.length }));
      }

      // 2. Migrate Orders
      const orders = JSON.parse(localStorage.getItem('milyfly_mercado_libre_data') || '[]');
      if (orders.length > 0) {
        addLog(`Migrating ${orders.length} Orders...`);
        // Batch upload for orders
        const { error: orderError } = await supabase
          .from('mercado_libre_data')
          .upsert(orders.map(o => ({
            id: o.id,
            sku: o.sku,
            status: o.status,
            quantity: o.quantity || 1,
            sale_price: o.sale_price,
            currency: o.currency,
            order_date: o.order_date
          })), { onConflict: 'id' });
        if (orderError) throw orderError;
        setCounts(prev => ({ ...prev, orders: orders.length }));
      }

      // 3. Migrate Visits
      const visits = JSON.parse(localStorage.getItem('milyfly_sku_visits_history') || '{}');
      const visitRows = [];
      Object.entries(visits).forEach(([sku, dates]) => {
        Object.entries(dates).forEach(([date, count]) => {
          visitRows.push({ sku, visit_date: date, visits: count });
        });
      });
      if (visitRows.length > 0) {
        addLog(`Migrating ${visitRows.length} Visit records...`);
        const { error: visitError } = await supabase
          .from('sku_visits')
          .upsert(visitRows, { onConflict: 'sku,visit_date' });
        if (visitError) throw visitError;
        setCounts(prev => ({ ...prev, visits: visitRows.length }));
      }

      // 4. Migrate Ads
      const ads = JSON.parse(localStorage.getItem('milyfly_sku_ads_data') || '{}');
      const adRows = [];
      Object.entries(ads).forEach(([sku, dates]) => {
        Object.entries(dates).forEach(([date, data]) => {
          adRows.push({ 
            sku, 
            ad_date: date, 
            ad_orders: data.ad_orders || 0,
            spend: data.spend || 0
          });
        });
      });
      if (adRows.length > 0) {
        addLog(`Migrating ${adRows.length} Ads records...`);
        const { error: adError } = await supabase
          .from('sku_ads')
          .upsert(adRows, { onConflict: 'sku,ad_date' });
        if (adError) throw adError;
        setCounts(prev => ({ ...prev, ads: adRows.length }));
      }

      addLog('Migration completed successfully!');
      setStatus('success');
    } catch (err) {
      console.error(err);
      addLog(`Error: ${err.message}`);
      setStatus('error');
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="glass-card p-8 text-center space-y-6">
        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          {status === 'migrating' ? (
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          ) : status === 'success' ? (
            <CheckCircle className="w-8 h-8 text-emerald-500" />
          ) : status === 'error' ? (
            <AlertCircle className="w-8 h-8 text-red-500" />
          ) : (
            <CloudUpload className="w-8 h-8 text-blue-500" />
          )}
        </div>
        
        <h2 className="text-2xl font-bold text-white">云端数据同步工具</h2>
        <p className="text-gray-400">
          点击下方按钮，将您当前的本地浏览器数据（SKU信息、订单历史、访问量及广告数据）一键同步到 Supabase 云端。
        </p>

        {status === 'idle' && (
          <button
            onClick={migrateData}
            className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all flex items-center justify-center space-x-2 mx-auto"
          >
            <CloudUpload className="w-5 h-5" />
            <span>开始同步到云端</span>
          </button>
        )}

        {status === 'success' && (
          <div className="grid grid-cols-2 gap-4 text-left">
            <StatBox label="SKUs" count={counts.skus} />
            <StatBox label="订单记录" count={counts.orders} />
            <StatBox label="访问记录" count={counts.visits} />
            <StatBox label="广告记录" count={counts.ads} />
          </div>
        )}

        <div className="mt-8 text-left bg-black/40 rounded-lg p-4 h-48 overflow-y-auto font-mono text-xs text-gray-300 space-y-1 border border-white/5">
          {logs.map((log, i) => (
            <div key={i} className={log.includes('Error') ? 'text-red-400' : log.includes('successfully') ? 'text-emerald-400' : ''}>
              {log}
            </div>
          ))}
          {logs.length === 0 && <div className="text-gray-600">等待操作...</div>}
        </div>
      </div>
    </div>
  );
};

const StatBox = ({ label, count }) => (
  <div className="bg-white/5 rounded-lg p-4 border border-white/10 text-center">
    <div className="text-sm text-gray-500">{label}</div>
    <div className="text-xl font-bold text-white">{count}</div>
  </div>
);
