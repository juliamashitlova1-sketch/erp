import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, TrendingUp, Target, Save, DollarSign, Activity, Percent, Box, Check, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export const SkuAdsDashboard = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [expandedSku, setExpandedSku] = useState(null);
  
  // Data State
  const [skus, setSkus] = useState([]);
  const [mlData, setMlData] = useState({ validSales: [] });
  const [adsData, setAdsData] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch SKUs
      const { data: skusData, error: skusError } = await supabase.from('skus').select('*');
      if (skusError) throw skusError;
      const mappedSkus = (skusData || []).map(s => ({ 
        sku: s.sku, 
        productName: s.product_name, 
        imageUrl: s.image_url, 
        priceMXN: s.price_mxn, 
        inventory: s.inventory, 
        replenishInventory: s.replenish_inventory 
      }));
      setSkus(mappedSkus);
      if (mappedSkus.length > 0) setExpandedSku(mappedSkus[0].sku);

      // 2. Fetch Orders
      const { data: sales, error: salesError } = await supabase.from('sales_data').select('*');
      if (salesError) throw salesError;
      setMlData({
        validSales: sales.filter(s => s.type === 'valid').map(s => ({ ...s.raw_data, _sku: s.sku, _date: s.date, _units: s.units, _totalUSD: s.loss_usd /* placeholder */ }))
      });

      // 3. Fetch Ads
      const { data: ads, error: adsError } = await supabase.from('sku_ads').select('*');
      if (adsError) throw adsError;
      const adsObj = {};
      ads.forEach(a => {
        if (!adsObj[a.date]) adsObj[a.date] = {};
        adsObj[a.date][a.sku] = { adOrders: a.ad_orders, adSpend: a.ad_spend };
      });
      setAdsData(adsObj);

    } catch (err) {
      console.error('Error fetching ads dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const saveAdsEntry = async (skuCode, data) => {
    try {
      const payload = {
        sku: skuCode,
        date: selectedDate,
        ad_orders: parseInt(data.adOrders, 10) || 0,
        ad_spend: parseFloat(data.adSpend) || 0
      };

      const { error } = await supabase
        .from('sku_ads')
        .upsert(payload, { onConflict: 'sku,date' });

      if (error) throw error;
      
      await fetchInitialData();
      setToast('数据已保存云端');
      setTimeout(() => setToast(null), 2000);
    } catch (err) {
      alert('保存失败: ' + err.message);
    }
  };

  // Pre-calculate daily sales & avg daily sales from ML data to feed auto-calculations
  const skuMetrics = useMemo(() => {
    const metrics = {};
    
    // Find absolute date range in ML data to guess "days" for averaging
    let minDate = new Date();
    let maxDate = new Date('2000-01-01');
    let hasDates = false;

    mlData.validSales.forEach(order => {
      const sku = order._sku;
      if (!metrics[sku]) metrics[sku] = { dailySalesUsd: {}, totalUnits: 0 };
      
      const u = parseInt(order._units, 10) || 1;
      const usd = parseFloat(order._totalUSD) || 0;
      metrics[sku].totalUnits += u;
      
      let dateKey = String(order._date).trim();
      const d = new Date(dateKey);
      if (!isNaN(d.getTime())) {
        hasDates = true;
        if (d < minDate) minDate = d;
        if (d > maxDate) maxDate = d;
        dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      } else {
        dateKey = dateKey.replace(/\s+\d{1,2}:\d{2}.*/, '').trim();
      }
      
      if (!metrics[sku].dailySalesUsd[dateKey]) metrics[sku].dailySalesUsd[dateKey] = 0;
      metrics[sku].dailySalesUsd[dateKey] += usd;
    });

    // Approximate days span
    let spanDays = 30; // default
    if (hasDates && maxDate >= minDate) {
      spanDays = Math.max(1, Math.round((maxDate - minDate) / (1000 * 60 * 60 * 24)));
    }

    skus.forEach(item => {
      if (!metrics[item.sku]) metrics[item.sku] = { dailySalesUsd: {}, totalUnits: 0 };
      metrics[item.sku].avgDailyUnits = metrics[item.sku].totalUnits / spanDays;
    });

    return metrics;
  }, [mlData, skus]);

  return (
    <div className="flex-1 overflow-y-auto min-h-screen py-10 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pb-6 border-b border-white/10">
          <div className="flex items-center space-x-3 mb-4 md:mb-0">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-cyan-500 rounded-xl shadow-lg shadow-cyan-500/20">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">各SKU每日广告数据</h1>
              <p className="text-sm text-gray-400">Ads Performance & Turnover Dashboard</p>
            </div>
          </div>
          
          <div className="flex items-center bg-black/30 border border-white/10 rounded-lg p-2">
            <Calendar className="w-4 h-4 text-cyan-400 mr-2" />
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-none text-white text-sm outline-none focus:ring-0"
            />
          </div>
        </header>

        {/* SKU Accordion List */}
        <div className="space-y-4 pb-20">
          {skus.length === 0 ? (
            <div className="text-center py-20 text-gray-500">无法从SKU管理中加载任何数据，请先前往建立产品档案。</div>
          ) : (
            skus.map((item) => {
              const isActive = expandedSku === item.sku;
              const listedInv = parseInt(item.inventory, 10) || 0;
              const replenishInv = parseInt(item.replenishInventory, 10) || 0;
              const totalSold = skuMetrics[item.sku]?.totalUnits || 0;
              const currentInv = listedInv + replenishInv - totalSold;

              return (
                <div key={item.sku} className={`glass-panel border transition-all duration-300 overflow-hidden ${isActive ? 'border-cyan-500/40 shadow-lg shadow-cyan-500/10' : 'border-white/10 hover:border-white/20'}`}>
                  {/* Header Row */}
                  <div 
                    className={`flex items-center justify-between p-4 cursor-pointer ${isActive ? 'bg-cyan-500/5' : ''}`}
                    onClick={() => setExpandedSku(isActive ? null : item.sku)}
                  >
                    <div className="flex items-center space-x-4">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.sku} className="w-10 h-10 rounded border border-white/10 object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded border border-white/10 bg-white/5 flex items-center justify-center text-gray-500">
                          <Box className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <div className="flex items-center">
                          <h3 className="font-bold text-white text-lg mr-3">{item.sku}</h3>
                          <span className="text-sm text-gray-400 max-w-[200px] md:max-w-[400px] truncate">{item.productName}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5 flex items-center">
                          <span>售价: ${item.priceMXN} MXN</span>
                          <span className="mx-2 text-white/5">|</span>
                          <span className="flex items-center">
                            现有库存: <span className={`ml-1 font-bold ${currentInv > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{currentInv}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div>
                       {adsData[selectedDate]?.[item.sku] && (
                         <span className="px-2 py-1 text-xs font-medium bg-emerald-500/20 text-emerald-400 rounded-md border border-emerald-500/20">已记录</span>
                       )}
                    </div>
                  </div>

                  {/* Form Panel */}
                  <AnimatePresence>
                    {isActive && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }} 
                        exit={{ height: 0, opacity: 0 }}
                      >
                        <AdsFormPanel 
                          skuItem={item} 
                          selectedDate={selectedDate} 
                          metrics={skuMetrics[item.sku]} 
                          initialData={adsData[selectedDate]?.[item.sku] || { adSpend: '', impressions: '', clicks: '', adOrders: '' }}
                          onSave={(data) => saveAdsEntry(item.sku, data)}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        {/* Global Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div 
              initial={{ opacity: 0, y: 50, x: '-50%' }} 
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 50, x: '-50%' }}
              className="fixed bottom-10 left-1/2 bg-emerald-500/90 text-white px-6 py-3 rounded-full shadow-lg shadow-emerald-500/20 flex items-center space-x-2 z-50 backdrop-blur-md border border-emerald-400/30"
            >
              <Check className="w-4 h-4" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// Extracted Panel Component for cleaner state management per SKU
const AdsFormPanel = ({ skuItem, selectedDate, metrics, initialData, onSave }) => {
  const [form, setForm] = useState(initialData);

  // Sync when date or initialData changes
  useEffect(() => {
    setForm(initialData);
  }, [initialData, selectedDate]);

  const handleChange = (field, val) => {
    setForm(prev => ({ ...prev, [field]: val }));
  };

  // Calculations
  const adSpend = parseFloat(form.adSpend) || 0;
  const impressions = parseInt(form.impressions, 10) || 0;
  const clicks = parseInt(form.clicks, 10) || 0;
  const adOrders = parseInt(form.adOrders, 10) || 0;

  // Constants & Metrics
  const priceUsd = (parseFloat(skuItem.priceMXN) || 0) / 20; // Approx UXD exchange rate based on user norm
  const adSalesUsd = adOrders * priceUsd;
  const totalOrganicSalesUsd = metrics?.dailySalesUsd?.[selectedDate] || 0;
  
  // Formulas
  const cpc = clicks > 0 ? (adSpend / clicks) : 0;
  const roas = adSpend > 0 ? (adSalesUsd / adSpend) : 0;
  const acos = adSalesUsd > 0 ? ((adSpend / adSalesUsd) * 100) : 0;
  const tacos = totalOrganicSalesUsd > 0 ? ((adSpend / totalOrganicSalesUsd) * 100) : (adSpend > 0 ? 100 : 0);
  
  const avgDailyUnits = metrics?.avgDailyUnits || 0;
  const listedInv = parseInt(skuItem.inventory, 10) || 0;
  const replenishInv = parseInt(skuItem.replenishInventory, 10) || 0;
  const totalSold = metrics?.totalUnits || 0;
  const currentInv = listedInv + replenishInv - totalSold;
  const turnoverDays = avgDailyUnits > 0 ? Math.max(0, Math.round(currentInv / avgDailyUnits)) : 0;

  return (
    <div className="p-6 bg-black/20 border-t border-white/5">
      <div className="flex items-center space-x-2 mb-6">
        <div className="w-6 h-6 rounded-md bg-cyan-500/20 flex items-center justify-center border border-cyan-500/30">
          <span className="text-cyan-400 text-xs font-bold">03</span>
        </div>
        <h4 className="font-bold text-gray-200">营销与广告投放</h4>
      </div>

      {/* Manual Inputs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div>
          <label className="block text-xs text-gray-500 mb-2">广告费 (USD)</label>
          <div className="relative">
             <input type="number" value={form.adSpend} onChange={e => handleChange('adSpend', e.target.value)} placeholder="0.00" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 outline-none transition-all font-mono" />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-2">总曝光量</label>
          <input type="number" value={form.impressions} onChange={e => handleChange('impressions', e.target.value)} placeholder="0" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 outline-none transition-all font-mono" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-2">总点击量</label>
          <input type="number" value={form.clicks} onChange={e => handleChange('clicks', e.target.value)} placeholder="0" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 outline-none transition-all font-mono" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-2">广告带来订单数</label>
          <input type="number" value={form.adOrders} onChange={e => handleChange('adOrders', e.target.value)} placeholder="0" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-gray-600 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 outline-none transition-all font-mono" />
        </div>
      </div>

      <div className="flex justify-end mb-8">
        <button 
          onClick={() => onSave(form)}
          className="flex items-center space-x-2 px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg shadow-lg font-medium transition-all"
        >
          <Save className="w-4 h-4" />
          <span>保存该SKU数据</span>
        </button>
      </div>

      {/* Auto-Calculated Indicator */}
      <div className="bg-gradient-to-br from-cyan-900/20 to-blue-900/10 border border-cyan-500/20 rounded-xl p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-cyan-500 to-blue-500"></div>
        <div className="flex items-center space-x-2 mb-6">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h5 className="font-bold text-cyan-400 text-sm">系统自动计算指标</h5>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-6">
          <div>
             <label className="block text-xs text-gray-400 mb-2">单次点击成本 (CPC)</label>
             <div className="bg-black/30 border border-white/5 rounded-lg px-4 py-2.5 font-mono text-gray-200">
               {cpc.toFixed(2)} USD
             </div>
          </div>
          <div>
             <label className="block text-xs text-gray-400 mb-2">投资回报率 (ROAS)</label>
             <div className="bg-black/30 border border-white/5 rounded-lg px-4 py-2.5 font-mono text-emerald-400 font-bold">
               {roas.toFixed(2)}
             </div>
          </div>
          <div>
             <label className="block text-xs text-gray-400 mb-2">广告占比 (TACOS)</label>
             <div className="bg-black/30 border border-white/5 rounded-lg px-4 py-2.5 font-mono text-cyan-400 font-bold">
               {tacos.toFixed(2)}%
             </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
           <div>
             <label className="block text-xs text-gray-400 mb-2">广告转化成本 (ACOS)</label>
             <div className="bg-black/30 border border-white/5 rounded-lg px-4 py-2.5 font-mono text-yellow-400 font-bold flex items-center">
               {acos.toFixed(2)}%
             </div>
           </div>
        </div>

        <div className="border-t border-white/10 my-4 pt-6"></div>

        <div className="grid grid-cols-2 gap-6">
           <div>
             <label className="block text-xs text-gray-400 mb-2">现货周转 (DAYS)</label>
             <div className="bg-black/30 border border-white/5 rounded-lg px-4 py-2.5 flex items-center space-x-2">
               <span className={`font-mono font-bold ${turnoverDays > 90 ? 'text-red-400' : turnoverDays > 45 ? 'text-yellow-400' : 'text-emerald-400'}`}>{turnoverDays}</span>
               <span className="text-gray-400 text-sm">天</span>
             </div>
           </div>
           <div>
             <label className="block text-xs text-gray-400 mb-2">日均销量参考</label>
             <div className="bg-black/30 border border-white/5 rounded-lg px-4 py-2.5">
               <span className="font-mono text-gray-200">{avgDailyUnits.toFixed(2)}</span>
               <span className="text-gray-500 text-sm ml-2">/ 天</span>
             </div>
           </div>
        </div>

      </div>
    </div>
  );
};
