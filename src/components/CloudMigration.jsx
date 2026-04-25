import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { CloudUpload, CheckCircle, AlertCircle, Loader2, Database } from 'lucide-react';

export const CloudMigration = () => {
  const [status, setStatus] = useState('idle'); // idle, migrating, success, error
  const [logs, setLogs] = useState([]);
  const [counts, setCounts] = useState({ skus: 0, orders: 0, visits: 0, ads: 0 });
  const [generatedSql, setGeneratedSql] = useState('');

  const addLog = (msg) => setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);

  const generateFullSql = () => {
    let sql = `-- MILYFLY 数据迁移脚本\n-- 生成时间: ${new Date().toLocaleString()}\n\n`;
    
    // 预处理：移除可能导致报错的外键约束
    sql += `-- 预处理：移除外键约束以确保顺利导入历史数据\n`;
    sql += `ALTER TABLE public.sku_visits DROP CONSTRAINT IF EXISTS sku_visits_sku_fkey;\n`;
    sql += `ALTER TABLE public.sku_ads DROP CONSTRAINT IF EXISTS sku_ads_sku_fkey;\n\n`;

    // 1. SKUs
    const skus = JSON.parse(localStorage.getItem('milyfly_skus') || '[]');
    if (skus.length > 0) {
      sql += `-- 迁移 SKUs (${skus.length} 条)\n`;
      const skuSeen = new Set();
      skus.forEach(s => {
        if (s.sku && !skuSeen.has(s.sku)) {
          skuSeen.add(s.sku);
          const name = (s.productName || s.name || 'Unnamed').replace(/'/g, "''");
          sql += `INSERT INTO public.skus (id, name, image_url, listed_inventory, replenish_inventory) VALUES ('${s.sku}', '${name}', '${s.imageUrl || ''}', ${s.inventory || 0}, ${s.replenishInventory || 0}) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, listed_inventory = EXCLUDED.listed_inventory, replenish_inventory = EXCLUDED.replenish_inventory;\n`;
        }
      });
      sql += '\n';
    }

    // 2. Orders
    const orderData = JSON.parse(localStorage.getItem('milyfly_mercado_libre_data') || '{}');
    const orders = orderData.validSales || [];
    if (orders.length > 0) {
      sql += `-- 迁移订单数据 (${orders.length} 条)\n`;
      const orderSeen = new Set();
      orders.forEach(o => {
        const id = o.id || Math.floor(Math.random() * 1000000000);
        if (!orderSeen.has(id)) {
          orderSeen.add(id);
          const sku = (o._sku || o.sku || '').replace(/'/g, "''");
          const date = o.order_date || o._full_date;
          if (sku && date) {
            sql += `INSERT INTO public.mercado_libre_data (id, sku, status, quantity, sale_price, currency, order_date) VALUES (${id}, '${sku}', '${o.status || 'Paid'}', ${parseInt(o._units || 1)}, ${parseFloat(o._price || 0)}, 'MXN', '${date}') ON CONFLICT (id) DO NOTHING;\n`;
          }
        }
      });
      sql += '\n';
    }

    // 3. Visits
    const visits = JSON.parse(localStorage.getItem('milyfly_sku_visits_history') || '{}');
    sql += `-- 迁移访问量数据\n`;
    const visitSeen = new Set();
    Object.entries(visits).forEach(([date, data]) => {
      if (data && data.skuData) {
        data.skuData.forEach(v => {
          const key = `${v.sku}_${date}`;
          if (v.sku && !visitSeen.has(key)) {
            visitSeen.add(key);
            sql += `INSERT INTO public.sku_visits (sku, visit_date, visits) VALUES ('${v.sku}', '${date}', ${parseInt(v.visits || 0)}) ON CONFLICT (sku, visit_date) DO UPDATE SET visits = EXCLUDED.visits;\n`;
          }
        });
      }
    });
    sql += '\n';

    // 4. Ads
    const ads = JSON.parse(localStorage.getItem('milyfly_sku_ads_data') || '{}');
    sql += `-- 迁移广告数据\n`;
    const adSeen = new Set();
    Object.entries(ads).forEach(([date, skuMap]) => {
      Object.entries(skuMap).forEach(([sku, data]) => {
        const key = `${sku}_${date}`;
        if (sku && data && !adSeen.has(key)) {
          adSeen.add(key);
          sql += `INSERT INTO public.sku_ads (sku, ad_date, ad_orders, spend) VALUES ('${sku}', '${date}', ${parseInt(data.ad_orders || 0)}, ${parseFloat(data.spend || 0)}) ON CONFLICT (sku, ad_date) DO UPDATE SET ad_orders = EXCLUDED.ad_orders, spend = EXCLUDED.spend;\n`;
        }
      });
    });

    setGeneratedSql(sql);
    addLog('SQL 脚本已生成！请复制下方代码到 Supabase SQL Editor 执行。');
  };

  const migrateData = async () => {
    setStatus('migrating');
    setLogs(['开始尝试自动同步...']);
    
    try {
      // 1. Migrate SKUs
      const skus = JSON.parse(localStorage.getItem('milyfly_skus') || '[]');
      const skuMap = new Map();
      skus.forEach(s => {
        if (s.sku) {
          skuMap.set(s.sku, {
            id: s.sku,
            name: s.productName || s.name || 'Unnamed',
            image_url: s.imageUrl || '',
            listed_inventory: s.listedInventory || s.inventory || 0,
            replenish_inventory: s.replenishInventory || 0
          });
        }
      });
      const validSkus = Array.from(skuMap.values());
      if (validSkus.length > 0) {
        addLog(`正在同步 ${validSkus.length} 个 SKU...`);
        const { error: skuError } = await supabase.from('skus').upsert(validSkus, { onConflict: 'id' });
        if (skuError) throw skuError;
        setCounts(prev => ({ ...prev, skus: validSkus.length }));
      }

      // 2. Migrate Orders
      const orderData = JSON.parse(localStorage.getItem('milyfly_mercado_libre_data') || '{}');
      const rawOrders = orderData.validSales || [];
      const orderMap = new Map();
      rawOrders.forEach(o => {
        const id = o.id || Math.floor(Math.random() * 1000000000);
        orderMap.set(id, {
          id,
          sku: o._sku || o.sku,
          status: o.status || 'Paid',
          quantity: parseInt(o._units || o.quantity || 1, 10),
          sale_price: parseFloat(o._price || o.sale_price || 0),
          currency: o.currency || 'MXN',
          order_date: o.order_date || o._full_date
        });
      });
      const orders = Array.from(orderMap.values());
      if (orders.length > 0) {
        addLog(`正在同步 ${orders.length} 条订单...`);
        const { error: orderError } = await supabase.from('mercado_libre_data').upsert(orders, { onConflict: 'id' });
        if (orderError) throw orderError;
        setCounts(prev => ({ ...prev, orders: orders.length }));
      }

      // 3. Migrate Visits
      const visits = JSON.parse(localStorage.getItem('milyfly_sku_visits_history') || '{}');
      const visitMap = new Map();
      Object.entries(visits).forEach(([date, data]) => {
        if (data && data.skuData) {
          data.skuData.forEach(v => {
            if (v.sku) {
              const key = `${v.sku}_${date}`;
              visitMap.set(key, { sku: v.sku, visit_date: date, visits: parseInt(v.visits || 0, 10) });
            }
          });
        }
      });
      const visitRows = Array.from(visitMap.values());
      if (visitRows.length > 0) {
        addLog(`正在同步 ${visitRows.length} 条访问记录...`);
        const { error: visitError } = await supabase.from('sku_visits').upsert(visitRows, { onConflict: 'sku,visit_date' });
        if (visitError) throw visitError;
        setCounts(prev => ({ ...prev, visits: visitRows.length }));
      }

      // 4. Migrate Ads
      const ads = JSON.parse(localStorage.getItem('milyfly_sku_ads_data') || '{}');
      const adMap = new Map();
      Object.entries(ads).forEach(([date, skuMap]) => {
        Object.entries(skuMap).forEach(([sku, data]) => {
          if (sku && data) {
            const key = `${sku}_${date}`;
            adMap.set(key, { 
              sku, 
              ad_date: date, 
              ad_orders: parseInt(data.ad_orders || 0, 10),
              spend: parseFloat(data.spend || 0)
            });
          }
        });
      });
      const adRows = Array.from(adMap.values());
      if (adRows.length > 0) {
        addLog(`正在同步 ${adRows.length} 条广告记录...`);
        const { error: adError } = await supabase.from('sku_ads').upsert(adRows, { onConflict: 'sku,ad_date' });
        if (adError) throw adError;
        setCounts(prev => ({ ...prev, ads: adRows.length }));
      }

      addLog('同步成功！');
      setStatus('success');
    } catch (err) {
      console.error(err);
      addLog(`同步失败: ${err.message}`);
      setStatus('error');
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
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
        
        <h2 className="text-2xl font-bold text-white">云端数据迁移方案</h2>
        <p className="text-gray-400">
          如果您的一键同步遇到冲突，请使用下方的 **“生成完整 SQL”** 功能，手动在 Supabase 中导入数据。
        </p>

        <div className="flex justify-center gap-4">
          <button
            onClick={generateFullSql}
            className="px-6 py-2 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-lg font-medium hover:bg-emerald-600/30 transition-all flex items-center space-x-2"
          >
            <Database className="w-4 h-4" />
            <span>生成完整 SQL 脚本</span>
          </button>
          
          <button
            onClick={migrateData}
            className="px-6 py-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-lg font-medium hover:bg-blue-600/30 transition-all flex items-center space-x-2"
          >
            <CloudUpload className="w-4 h-4" />
            <span>尝试一键静默同步</span>
          </button>
        </div>

        {generatedSql && (
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-300">生成的 SQL 脚本:</span>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(generatedSql);
                  addLog('代码已复制到剪贴板！');
                }}
                className="text-xs bg-white/10 hover:bg-white/20 px-2 py-1 rounded text-white transition-colors"
              >
                复制全部代码
              </button>
            </div>
            <textarea
              readOnly
              value={generatedSql}
              className="w-full h-64 bg-black/60 border border-white/10 rounded-lg p-4 font-mono text-xs text-blue-300 focus:outline-none"
            />
          </div>
        )}

        <div className="mt-8 text-left bg-black/40 rounded-lg p-4 h-32 overflow-y-auto font-mono text-xs text-gray-300 space-y-1 border border-white/5">
          {logs.map((log, i) => (
            <div key={i} className={log.includes('Error') ? 'text-red-400' : log.includes('成') ? 'text-emerald-400' : ''}>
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
