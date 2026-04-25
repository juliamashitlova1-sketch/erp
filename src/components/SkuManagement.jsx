import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, X, Save, Image as ImageIcon, ChevronDown, ChevronUp, TrendingUp, AlertTriangle, Activity, Eye, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export const SkuManagement = () => {
  const [skus, setSkus] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCloudData();
    fetchAuxiliaryData();
  }, []);

  const fetchCloudData = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('skus')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Map database fields to form field names if they differ
      const mappedData = (data || []).map(item => ({
        ...item,
        costRMB: item.cost_rmb,
        priceMXN: item.price_mxn,
        productName: item.product_name,
        imageUrl: item.image_url,
        replenishInventory: item.replenish_inventory,
        listedDate: item.listed_date
      }));
      
      setSkus(mappedData);
    } catch (err) {
      console.error('Error fetching cloud SKUs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [expandedIndex, setExpandedIndex] = useState(null); // Tracks the currently expanded SKU row
  
  // Load Mercado Libre Data for Analytics
  const [mlData, setMlData] = useState({ validSales: [] });
  const [opsData, setOpsData] = useState([]);
  const [visitsHistory, setVisitsHistory] = useState({});
  const [adsHistory, setAdsHistory] = useState({});
  const [isLoadingAux, setIsLoadingAux] = useState(true);

  const fetchAuxiliaryData = async () => {
    setIsLoadingAux(true);
    try {
      // 1. Fetch Sales Data
      const { data: sales, error: salesError } = await supabase.from('sales_data').select('*');
      if (salesError) throw salesError;
      
      const formattedMlData = {
        validSales: sales.filter(s => s.type === 'valid').map(s => ({ ...s.raw_data, _sku: s.sku, _date: s.date, _units: s.units })),
        cancellations: sales.filter(s => s.type === 'cancel').map(s => ({ ...s.raw_data, _sku: s.sku, _date: s.date, _units: s.units })),
        refunds: sales.filter(s => s.type === 'refund').map(s => ({ ...s.raw_data, _sku: s.sku, _date: s.date, _units: s.units }))
      };
      setMlData(formattedMlData);

      // 2. Fetch Visits
      const { data: visits, error: visitsError } = await supabase.from('sku_visits').select('*');
      if (visitsError) throw visitsError;
      // Convert flat array to date-keyed object for component logic
      const visitsObj = {};
      visits.forEach(v => {
        if (!visitsObj[v.date]) visitsObj[v.date] = { skuData: [] };
        visitsObj[v.date].skuData.push({ sku: v.sku, uniqueVisits: v.unique_visits });
      });
      setVisitsHistory(visitsObj);

      // 3. Fetch Ads
      const { data: ads, error: adsError } = await supabase.from('sku_ads').select('*');
      if (adsError) throw adsError;
      const adsObj = {};
      ads.forEach(a => {
        if (!adsObj[a.date]) adsObj[a.date] = {};
        adsObj[a.date][a.sku] = { adOrders: a.ad_orders, adSpend: a.ad_spend };
      });
      setAdsHistory(adsObj);

      // 4. Fetch Operations
      const { data: ops, error: opsError } = await supabase.from('operations_log').select('*');
      if (opsError) throw opsError;
      setOpsData(ops);

    } catch (err) {
      console.error('Error fetching local aux data:', err);
    } finally {
      setIsLoadingAux(false);
    }
  };

  const getSkuVisitForDate = (skuCode, dateKey) => {
    const snapshot = visitsHistory?.[dateKey];
    if (!snapshot?.skuData) return null;
    return snapshot.skuData.find(v => v.sku === skuCode) || null;
  };

  const getSkuAdsForDate = (skuCode, dateKey) => {
    return adsHistory?.[dateKey]?.[skuCode] || null;
  };

  const [selectedVisitDate, setSelectedVisitDate] = useState(null);

  // Precompute overall metrics per SKU for inventory calculations
  const globalSkuMetrics = useMemo(() => {
    const metrics = {};
    if (!mlData?.validSales) return metrics;
    mlData.validSales.forEach(entry => {
      const sku = entry._sku;
      if (!sku) return;
      if (!metrics[sku]) metrics[sku] = { totalUnits: 0 };
      metrics[sku].totalUnits += parseInt(entry._units, 10) || 1;
    });
    return metrics;
  }, [mlData]);

  // Helper Memoized function to get daily analytics for a SKU
  const getSkuDailyAnalytics = (skuCode) => {
    if (!mlData) return [];
    
    const dailyMap = {};
    
    // Group helper
    const processEntries = (entries, type) => {
      if (!entries) return;
      entries.forEach(entry => {
        if (entry._sku === skuCode) {
          let rawDate = String(entry._date || 'Unknown Date').trim();
          let dateKey = rawDate;
          
          if (rawDate !== 'Unknown Date') {
             const d = new Date(rawDate);
             if (!isNaN(d.getTime())) {
               dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
             } else {
               // Fallback: strip time roughly
               dateKey = rawDate.replace(/\s+\d{1,2}:\d{2}.*/, '').trim() || rawDate;
             }
          }
          if (!dailyMap[dateKey]) {
            dailyMap[dateKey] = { date: dateKey, salesCount: 0, unitsCount: 0, salesMxn: 0, cancelCount: 0, cancelUnits: 0, refundCount: 0, refundUnits: 0, lossUsd: 0 };
          }
          
          const u = parseInt(entry._units, 10) || 1;
          
          if (type === 'valid') {
            dailyMap[dateKey].salesCount++;
            dailyMap[dateKey].unitsCount += u;
            dailyMap[dateKey].salesMxn += parseFloat(entry['Total (Local currency)']) || 0;
          } else if (type === 'cancel') {
            dailyMap[dateKey].cancelCount++;
            dailyMap[dateKey].cancelUnits += u;
            dailyMap[dateKey].lossUsd += parseFloat(entry._exactLossUSD) || 0;
          } else if (type === 'refund') {
            dailyMap[dateKey].refundCount++;
            dailyMap[dateKey].refundUnits += u;
            dailyMap[dateKey].lossUsd += parseFloat(entry._exactLossUSD) || 0;
          }
        }
      });
    };

    processEntries(mlData.validSales, 'valid');
    processEntries(mlData.cancellations, 'cancel');
    processEntries(mlData.refunds, 'refund');
    
    // Convert to sorted array
    return Object.values(dailyMap).sort((a, b) => new Date(b.date) - new Date(a.date));
  };
  
  const initialFormState = {
    sku: '',
    productName: '',
    imageUrl: '',
    costRMB: '',
    priceMXN: '',
    inventory: '',
    replenishInventory: '', // Added replenishment inventory
    listedDate: new Date().toISOString().split('T')[0]
  };
  
  const [formData, setFormData] = useState(initialFormState);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openForm = (index = null) => {
    if (index !== null) {
      setEditingIndex(index);
      setFormData(skus[index]);
    } else {
      setEditingIndex(null);
      setFormData(initialFormState);
    }
    setIsModalOpen(true);
  };

  const closeForm = () => {
    setIsModalOpen(false);
    setEditingIndex(null);
    setFormData(initialFormState);
  };

  const saveSku = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        sku: formData.sku,
        product_name: formData.productName,
        image_url: formData.imageUrl,
        cost_rmb: formData.costRMB,
        price_mxn: formData.priceMXN,
        inventory: formData.inventory,
        replenish_inventory: formData.replenishInventory || 0,
        listed_date: formData.listedDate
      };

      const { error } = await supabase
        .from('skus')
        .upsert(payload, { onConflict: 'sku' });

      if (error) throw error;
      
      await fetchCloudData();
      closeForm();
    } catch (err) {
      alert('保存失败: ' + err.message);
    }
  };

  const deleteSku = async (index) => {
    if (window.confirm('确定要删除这个产品档案吗？相关数据分析可能会受影响。')) {
      try {
        const skuToDelete = skus[index].sku;
        const { error } = await supabase
          .from('skus')
          .delete()
          .eq('sku', skuToDelete);

        if (error) throw error;
        
        await fetchCloudData();
      } catch (err) {
        alert('删除失败: ' + err.message);
      }
    }
  };

  return (
    <div className="flex-1 overflow-y-auto min-h-screen py-10 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <header className="flex justify-between items-center mb-8 pb-6 border-b border-white/10">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">SKU 档案管理</h1>
            <p className="text-sm text-gray-400">管理产品图文、成本售价及库存信息</p>
          </div>
          <button 
            onClick={() => openForm()}
            className="glass-button flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>新增 SKU</span>
          </button>
        </header>

        {/* Table Display */}
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-black/20 text-gray-400">
                <tr>
                  <th className="px-6 py-4 font-medium">主图</th>
                  <th className="px-6 py-4 font-medium">SKU</th>
                  <th className="px-6 py-4 font-medium">产品名称</th>
                  <th className="px-6 py-4 font-medium">成本 (RMB)</th>
                  <th className="px-6 py-4 font-medium">售价 (MXN)</th>
                  <th className="px-6 py-4 font-medium">上架库存</th>
                  <th className="px-6 py-4 font-medium">补货库存</th>
                  <th className="px-6 py-4 font-medium text-emerald-400">现有库存</th>
                  <th className="px-6 py-4 font-medium">上架时间</th>
                  <th className="px-6 py-4 font-medium text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-gray-200">
                {skus.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="px-6 py-12 text-center text-gray-500">
                      暂无数据，点击右上角新建 SKU
                    </td>
                  </tr>
                ) : (
                  skus.map((item, index) => {
                    const isExpanded = expandedIndex === index;
                    const listedInv = parseInt(item.inventory, 10) || 0;
                    const replenishInv = parseInt(item.replenishInventory, 10) || 0;
                    const totalSales = globalSkuMetrics[item.sku]?.totalUnits || 0;
                    const currentInv = listedInv + replenishInv - totalSales;
                    
                    return (
                    <React.Fragment key={index}>
                      <tr 
                        className={`hover:bg-white/5 transition-colors group cursor-pointer ${isExpanded ? 'bg-white/5' : ''}`} 
                        onClick={() => {
                          setExpandedIndex(isExpanded ? null : index);
                          setSelectedVisitDate(null);
                        }}
                      >
                        <td className="px-6 py-3 border-l-4 border-transparent group-hover:border-blue-500 transition-all">
                          {item.imageUrl ? (
                            <div className="w-12 h-12 rounded-lg border border-white/10 overflow-hidden bg-white/5 flex items-center justify-center">
                              <img 
                                src={item.imageUrl} 
                                alt="SKU Preview" 
                                className="w-full h-full object-cover object-center"
                                loading="lazy"
                                onError={(e) => {
                                  e.target.onerror = null; 
                                  e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%239ca3af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
                                }}
                              />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-lg border border-white/10 bg-white/5 flex items-center justify-center text-gray-500">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-3 font-semibold text-white">
                          <div className="flex items-center space-x-2">
                            <span>{item.sku}</span>
                            {isExpanded ? <ChevronUp className="w-4 h-4 text-blue-400" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                          </div>
                        </td>
                        <td className="px-6 py-3 max-w-[200px] truncate" title={item.productName}>{item.productName}</td>
                        <td className="px-6 py-3 text-emerald-400">¥ {item.costRMB}</td>
                        <td className="px-6 py-3 text-blue-400">$ {item.priceMXN}</td>
                        <td className="px-6 py-3">{listedInv}</td>
                        <td className="px-6 py-3 text-purple-400">{replenishInv > 0 ? `+${replenishInv}` : '-'}</td>
                        <td className="px-6 py-3 font-bold text-emerald-400 bg-emerald-500/10 rounded-lg">{currentInv}</td>
                        <td className="px-6 py-3 text-gray-400">{item.listedDate}</td>
                        <td className="px-6 py-3 text-right">
                          <div className="flex justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                            <button onClick={() => openForm(index)} className="p-2 text-gray-400 hover:text-blue-400 hover:bg-white/10 rounded-lg transition-colors">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => deleteSku(index)} className="p-2 text-gray-400 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {/* Nested Analytics Row */}
                      <AnimatePresence>
                        {isExpanded && (
                          <tr className="bg-black/20 border-b border-white/5 relative">
                            <td colSpan="8" className="p-0">
                              <motion.div 
                                initial={{ height: 0, opacity: 0 }} 
                                animate={{ height: 'auto', opacity: 1 }} 
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="p-6">
                                  <div className="bg-white/5 border border-white/10 rounded-xl p-5 shadow-inner">
                                    <div className="flex items-center justify-between mb-4">
                                      <h4 className="text-sm font-bold text-gray-300 flex items-center">
                                        <TrendingUp className="w-4 h-4 mr-2 text-indigo-400" /> 
                                        销量引擎追踪看板 
                                        <span className="ml-3 text-xs font-normal text-gray-500 px-2 py-0.5 rounded bg-black/40">基于左侧【数据清洗】模块同步分析</span>
                                      </h4>
                                    </div>
                                    
                                    {(() => {
                                      const analytics = getSkuDailyAnalytics(item.sku);
                                      if (!analytics || analytics.length === 0) {
                                        return <div className="text-center py-6 text-sm text-gray-500">无法从清洗引擎中找到该 SKU 的流水 (可能暂未在引擎中导入相关报表)</div>;
                                      }

                                      const totalSalesCount = analytics.reduce((acc, curr) => acc + curr.salesCount, 0);
                                      const totalUnitsCount = analytics.reduce((acc, curr) => acc + (curr.unitsCount || 0), 0);
                                      const totalSalesMxn = analytics.reduce((acc, curr) => acc + curr.salesMxn, 0);
                                      const totalCancelCount = analytics.reduce((acc, curr) => acc + curr.cancelCount, 0);
                                      const totalCancelUnits = analytics.reduce((acc, curr) => acc + (curr.cancelUnits || 0), 0);
                                      const totalRefundCount = analytics.reduce((acc, curr) => acc + curr.refundCount, 0);
                                      const totalRefundUnits = analytics.reduce((acc, curr) => acc + (curr.refundUnits || 0), 0);
                                      const totalLossUsd = analytics.reduce((acc, curr) => acc + curr.lossUsd, 0);

                                      const totalVisits = analytics.reduce((acc, curr) => {
                                        const v = getSkuVisitForDate(item.sku, curr.date);
                                        return acc + (v ? v.uniqueVisits : 0);
                                      }, 0);

                                      const totalAdUnits = analytics.reduce((acc, curr) => {
                                        const ads = getSkuAdsForDate(item.sku, curr.date);
                                        return acc + (ads ? (parseInt(ads.adOrders, 10) || 0) : 0);
                                      }, 0);

                                      const totalOrganicUnits = Math.max(0, totalUnitsCount - totalAdUnits);
                                      const overallOrganicRate = totalVisits > 0 ? ((totalOrganicUnits / totalVisits) * 100).toFixed(2) : 0;

                                      return (
                                        <div className="overflow-x-auto">
                                          <table className="w-full text-left text-xs whitespace-nowrap">
                                            <thead className="text-gray-500 border-b border-white/10">
                                              <tr>
                                                <th className="pb-2 px-2 font-medium text-left">业务日期</th>
                                                <th className="pb-2 px-2 font-medium text-center">独立访问量</th>
                                                <th className="pb-2 px-2 font-medium text-center">销量拆分 (总件数 / 广告单 / 自然单)</th>
                                                <th className="pb-2 px-2 font-medium text-center">自然转化率</th>
                                                <th className="pb-2 px-2 font-medium text-center">取消量 (单/件)</th>
                                                <th className="pb-2 px-2 font-medium text-center">退货量 (单/件)</th>
                                                <th className="pb-2 px-2 font-medium text-right text-red-400">绝对亏损 (USD)</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                              {/* 顶部总计汇总行 */}
                                              <tr className="bg-blue-500/10 font-bold border-b-2 border-white/10 text-center">
                                                <td className="py-3 px-2 text-blue-300 text-left">全局汇总</td>
                                                <td className="py-3 px-2 text-purple-400">
                                                  {totalVisits > 0 ? totalVisits.toLocaleString() : '-'}
                                                </td>
                                                <td className="py-3 px-2 text-emerald-400">
                                                  总 {totalUnitsCount} 件 <span className="text-cyan-400 text-[10px] ml-1">(广告单 {totalAdUnits} / 自然单 {totalOrganicUnits})</span>
                                                </td>
                                                <td className="py-3 px-2 text-yellow-400">
                                                  {totalVisits > 0 ? `${overallOrganicRate}%` : '-'}
                                                </td>
                                                <td className="py-3 px-2 text-gray-400">{totalCancelCount > 0 ? `${totalCancelCount}单 / ${totalCancelUnits}件` : '-'}</td>
                                                <td className="py-3 px-2 text-orange-400">{totalRefundCount > 0 ? `${totalRefundCount}单 / ${totalRefundUnits}件` : '-'}</td>
                                                <td className="py-3 px-2 text-right font-mono text-red-400">
                                                  {totalLossUsd > 0 ? 
                                                    <span className="flex items-center justify-end"><AlertTriangle className="w-3 h-3 mr-1" />- ${totalLossUsd.toFixed(2)}</span> : 
                                                    <span className="text-gray-600">-</span>
                                                  }
                                                </td>
                                              </tr>
                                              
                                              {/* 逐日明细行 */}
                                              {analytics.map((row, rIdx) => {
                                                const hasVisitData = !!getSkuVisitForDate(item.sku, row.date);
                                                const isSelected = selectedVisitDate === row.date;
                                                
                                                // Calculate breakdown
                                                const adsD = getSkuAdsForDate(item.sku, row.date);
                                                const adUnits = adsD ? (parseInt(adsD.adOrders, 10) || 0) : 0;
                                                const totalUnits = row.unitsCount || 0;
                                                const organicUnits = Math.max(0, totalUnits - adUnits);
                                                
                                                const visitInfo = getSkuVisitForDate(item.sku, row.date);
                                                const organicRate = visitInfo && visitInfo.uniqueVisits > 0 ? ((organicUnits / visitInfo.uniqueVisits) * 100).toFixed(2) : 0;
                                                
                                                return (
                                                  <tr 
                                                    key={rIdx} 
                                                    className="transition-colors hover:bg-white/5 text-center"
                                                  >
                                                    <td className="py-2.5 px-2 text-gray-300 text-left">
                                                      {row.date}
                                                    </td>
                                                    <td className="py-2.5 px-2 font-bold text-purple-400">
                                                      {visitInfo ? visitInfo.uniqueVisits.toLocaleString() : '-'}
                                                    </td>
                                                    <td className="py-2.5 px-2">
                                                      <div className={`px-2 py-1 rounded inline-block ${row.salesCount > 0 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'text-gray-500'}`}>
                                                        总 {totalUnits} 件 <span className="text-cyan-400 text-[10px] ml-1">(广告单 {adUnits} / 自然单 {organicUnits})</span>
                                                      </div>
                                                    </td>
                                                    <td className="py-2.5 px-2 font-bold">
                                                      {visitInfo && visitInfo.uniqueVisits > 0 ? (
                                                        <span className={organicRate >= 5 ? 'text-emerald-400' : organicRate >= 3 ? 'text-yellow-400' : 'text-red-400'}>
                                                          {organicRate}%
                                                        </span>
                                                      ) : '-'}
                                                    </td>
                                                    <td className="py-2.5 px-2 text-gray-400">{row.cancelCount > 0 ? `${row.cancelCount}单 / ${row.cancelUnits || 0}件` : '-'}</td>
                                                    <td className="py-2.5 px-2 text-orange-400">{row.refundCount > 0 ? `${row.refundCount}单 / ${row.refundUnits || 0}件` : '-'}</td>
                                                    <td className="py-2.5 px-2 text-right font-mono">
                                                      {row.lossUsd > 0 ? (
                                                        <span className="text-red-400 flex items-center justify-end">
                                                          <AlertTriangle className="w-3 h-3 mr-1" />
                                                          - ${row.lossUsd.toFixed(2)}
                                                        </span>
                                                      ) : (
                                                        <span className="text-gray-600">-</span>
                                                      )}
                                                    </td>
                                                  </tr>
                                                );
                                              })}
                                            </tbody>
                                          </table>
                                        </div>
                                      );
                                    })()}
                                  </div>


                                  
                                  {/* Operation Actions Nested Panel */}
                                  <div className="bg-white/5 border border-white/10 rounded-xl p-5 shadow-inner mt-4">
                                    <div className="flex items-center justify-between mb-4">
                                      <h4 className="text-sm font-bold text-gray-300 flex items-center">
                                        <Activity className="w-4 h-4 mr-2 text-orange-400" /> 
                                        运营动作与策略跟踪
                                        <span className="ml-3 text-xs font-normal text-gray-500 px-2 py-0.5 rounded bg-black/40">全局【运营动作】同步</span>
                                      </h4>
                                    </div>
                                    
                                    {(() => {
                                      const skuOps = (opsData || []).filter(op => op.sku === item.sku);
                                      if (skuOps.length === 0) {
                                        return <div className="text-center py-4 text-sm text-gray-500">该 SKU 暂无相关的运营打卡记录</div>;
                                      }

                                      const getCategoryColor = (cat) => {
                                        switch(cat) {
                                          case '广告': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
                                          case '调价': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
                                          case '改图': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
                                          case '标题': return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
                                          case '库存': return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30';
                                          default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
                                        }
                                      };

                                      return (
                                        <div className="overflow-x-auto">
                                          <table className="w-full text-left text-xs whitespace-nowrap">
                                            <thead className="text-gray-500 border-b border-white/10">
                                              <tr>
                                                <th className="pb-2 font-medium w-32">业务日期</th>
                                                <th className="pb-2 font-medium w-24">打卡时间</th>
                                                <th className="pb-2 font-medium w-24">动作类别</th>
                                                <th className="pb-2 font-medium">调整内容</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                              {skuOps.map((op, oIdx) => (
                                                <tr key={oIdx} className="hover:bg-white/5 transition-colors">
                                                  <td className="py-2.5 text-gray-300">{op.date}</td>
                                                  <td className="py-2.5 text-gray-500">{op.timestamp || '-'}</td>
                                                  <td className="py-2.5">
                                                    <span className={`px-2 py-0.5 rounded border text-[10px] ${getCategoryColor(op.category)}`}>
                                                      {op.category}
                                                    </span>
                                                  </td>
                                                  <td className="py-2.5 text-gray-400 whitespace-normal min-w-[300px]">
                                                    {op.action}
                                                  </td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Form */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={closeForm}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-slate-800 border border-white/10 shadow-2xl rounded-2xl overflow-hidden"
            >
              <div className="flex justify-between items-center p-6 border-b border-white/10 bg-white/5">
                <h3 className="text-xl font-bold text-white">
                  {editingIndex !== null ? '修改 SKU' : '新增 SKU'}
                </h3>
                <button onClick={closeForm} className="text-gray-400 hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={saveSku} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-sm font-medium text-gray-400 mb-1">SKU</label>
                    <input required type="text" name="sku" value={formData.sku} onChange={handleInputChange} className="glass-input w-full" placeholder="例如: MILY-A01" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-sm font-medium text-gray-400 mb-1">上架时间</label>
                    <input required type="date" name="listedDate" value={formData.listedDate} onChange={handleInputChange} className="glass-input w-full" />
                  </div>
                  
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-400 mb-1">产品名称</label>
                    <input required type="text" name="productName" value={formData.productName} onChange={handleInputChange} className="glass-input w-full" placeholder="输入完整的商品标题" />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-400 mb-1">图片 URL (网络地址)</label>
                    <div className="flex gap-4 items-start">
                      <input type="url" name="imageUrl" value={formData.imageUrl} onChange={handleInputChange} className="glass-input flex-1" placeholder="https://example.com/image.png" />
                      {formData.imageUrl && (
                        <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-lg overflow-hidden shrink-0">
                           <img src={formData.imageUrl} className="w-full h-full object-cover object-center" alt="Preview" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-sm font-medium text-gray-400 mb-1">成本 (RMB)</label>
                    <input required type="number" step="0.01" name="costRMB" value={formData.costRMB} onChange={handleInputChange} className="glass-input w-full" placeholder="0.00" />
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-sm font-medium text-gray-400 mb-1">售价 (MXN)</label>
                    <input required type="number" step="0.01" name="priceMXN" value={formData.priceMXN} onChange={handleInputChange} className="glass-input w-full" placeholder="0.00" />
                  </div>

                  <div className="col-span-2 grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">上架库存</label>
                      <input required type="number" name="inventory" value={formData.inventory} onChange={handleInputChange} className="glass-input w-full" placeholder="库房库存" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">补货库存 (在途/采购)</label>
                      <input type="number" name="replenishInventory" value={formData.replenishInventory || ''} onChange={handleInputChange} className="glass-input w-full" placeholder="0" />
                    </div>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-white/10 flex justify-end space-x-3">
                  <button type="button" onClick={closeForm} className="px-6 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition">
                    取消
                  </button>
                  <button type="submit" className="glass-button flex items-center space-x-2">
                    <Save className="w-4 h-4" />
                    <span>保存档案</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
