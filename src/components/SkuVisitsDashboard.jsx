import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, FileType, Eye, Trash2, Calendar, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { processSkuVisitsData } from '../utils/visitEngine';

export const SkuVisitsDashboard = () => {
  const [history, setHistory] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [importDate, setImportDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('sku_visits')
        .select('*')
        .order('visit_date', { ascending: false });
      
      if (error) throw error;
      
      const hMap = {};
      data.forEach(v => {
        if (!hMap[v.visit_date]) hMap[v.visit_date] = { skuData: [] };
        hMap[v.visit_date].skuData.push({
          sku: v.sku,
          listingTitle: v.listing_title || '',
          state: v.state || '',
          uniqueVisits: v.visits || 0,
          positiveReviews: v.positive_reviews || 0,
          negativeReviews: v.negative_reviews || 0,
          quality: v.quality || ''
        });
      });
      setHistory(hMap);
    } catch (err) {
      console.error('Error fetching visits:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true);
    else if (e.type === 'dragleave') setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files?.[0]) processFile(e.target.files[0]);
  };

  const processFile = (file) => {
    setError('');
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const arrBuf = new Uint8Array(e.target.result);
        const workbook = XLSX.read(arrBuf, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        const processed = processSkuVisitsData(rawRows);
        const skuData = processed.skuData || [];
        
        // Save to Supabase - try full payload first, fallback to core fields only
        const fullPayload = skuData.map(v => ({
          sku: v.sku,
          visit_date: importDate,
          visits: v.uniqueVisits,
          listing_title: v.listingTitle,
          state: v.state,
          positive_reviews: v.positiveReviews,
          negative_reviews: v.negativeReviews,
          quality: v.quality
        }));

        let saveError = null;
        const { error: fullError } = await supabase
          .from('sku_visits')
          .upsert(fullPayload, { onConflict: 'sku,visit_date' });

        if (fullError) {
          // Fallback: table might be missing extra columns, use core fields only
          const corePayload = skuData.map(v => ({
            sku: v.sku,
            visit_date: importDate,
            visits: v.uniqueVisits
          }));
          const { error: coreError } = await supabase
            .from('sku_visits')
            .upsert(corePayload, { onConflict: 'sku,visit_date' });
          saveError = coreError;
        }

        if (saveError) throw saveError;
        
        fetchHistory(); // Refresh
      } catch (err) {
        setError(err.message || '解析或上传文件时发生错误');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const deleteSnapshot = async (dateKey) => {
    if (window.confirm(`确定要删除 ${dateKey} 的所有数据吗？`)) {
      try {
        const { error } = await supabase
          .from('sku_visits')
          .delete()
          .eq('visit_date', dateKey);
        
        if (error) throw error;
        fetchHistory();
      } catch (err) {
        alert('删除失败: ' + err.message);
      }
    }
  };

  const sortedDates = Object.keys(history).sort().reverse();
  const [selectedDate, setSelectedDate] = useState(null);
  const activeDate = selectedDate || sortedDates[0] || null;
  const activeData = activeDate ? history[activeDate] : null;

  return (
    <div className="flex-1 overflow-y-auto min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center space-x-3 mb-8 pb-6 border-b border-white/10">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-xl shadow-lg shadow-purple-500/20">
            <Eye className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">各SKU访问数据引擎</h1>
            <p className="text-sm text-gray-400">每日导入积累 · 已积累 {sortedDates.length} 天数据</p>
          </div>
        </header>

        {/* Upload Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-2">
            <motion.div
              className={`glass-panel p-6 border-2 border-dashed transition-all duration-300 ${isDragging ? 'border-purple-400 bg-purple-500/10' : 'border-white/20'}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <div className="flex flex-col items-center justify-center text-center space-y-3">
                <UploadCloud className={`w-12 h-12 ${isDragging ? 'text-purple-400' : 'text-gray-400'}`} />
                <h3 className="text-lg font-medium text-white">拖拽SKU访问量报表上传</h3>
                <div className="flex items-center space-x-3">
                  <label className="text-xs text-gray-400">导入日期:</label>
                  <input 
                    type="date" 
                    value={importDate} 
                    onChange={(e) => setImportDate(e.target.value)}
                    className="bg-black/30 border border-white/10 rounded px-2 py-1 text-sm text-white"
                  />
                </div>
                {error && <div className="text-red-400 bg-red-400/10 px-4 py-2 rounded-md text-sm">{error}</div>}
                <label className="cursor-pointer inline-flex items-center gap-2 glass-button text-sm">
                  <FileType className="w-4 h-4" />
                  <span>选择文件</span>
                  <input type="file" className="hidden" accept=".xlsx,.xls" onChange={handleChange} />
                </label>
              </div>
            </motion.div>
          </div>

          {/* History Sidebar */}
          <div className="glass-panel p-4">
            <h4 className="text-sm font-bold text-gray-300 mb-3 flex items-center">
              <Calendar className="w-4 h-4 mr-2 text-purple-400" /> 历史导入记录
            </h4>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {sortedDates.length === 0 && <p className="text-xs text-gray-500 text-center py-4">暂无历史数据</p>}
              {sortedDates.map(date => (
                <div 
                  key={date} 
                  className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all text-sm ${activeDate === date ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'hover:bg-white/5 text-gray-400'}`}
                  onClick={() => setSelectedDate(date)}
                >
                  <span>{date}</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-500">{history[date]?.skuData?.length || 0}个SKU</span>
                    <button onClick={(e) => { e.stopPropagation(); deleteSnapshot(date); }} className="text-gray-600 hover:text-red-400 transition-colors">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Data Table for selected date */}
        {activeData && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white">
                {activeDate} 各SKU访问明细 ({activeData.skuData?.length || 0} 个链接)
              </h3>
              <span className="text-xs text-gray-500">{activeData.reportInfo}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="text-xs uppercase bg-black/20 text-gray-400">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">SKU</th>
                    <th className="px-4 py-3">链接标题</th>
                    <th className="px-4 py-3">状态</th>
                    <th className="px-4 py-3 text-right">访问量</th>
                    <th className="px-4 py-3 text-center">评论</th>
                    <th className="px-4 py-3 rounded-tr-lg text-center">品质</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeData.skuData || []).map((row, idx) => (
                    <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 font-bold text-white">{row.sku}</td>
                      <td className="px-4 py-3 text-xs max-w-[250px] truncate" title={row.listingTitle}>{row.listingTitle}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs ${row.state === 'Active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-500/20 text-gray-400'}`}>
                          {row.state}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-purple-400 font-bold">{row.uniqueVisits.toLocaleString()}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-green-400">{row.positiveReviews}</span>
                        {row.negativeReviews > 0 && <span className="text-red-400 ml-1">/ {row.negativeReviews}</span>}
                      </td>
                      <td className="px-4 py-3 text-center text-xs text-gray-400">{row.quality}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
