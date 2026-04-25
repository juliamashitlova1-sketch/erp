import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Plus, Trash2, Edit2, X, Save, MessageSquareText } from 'lucide-react';
import { supabase } from '../lib/supabase';

export const OperationsLog = () => {
  const [ops, setOps] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchOps();
  }, []);

  const fetchOps = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('operations')
        .select('*')
        .order('date', { ascending: false });
      
      if (error) throw error;
      setOps(data || []);
    } catch (err) {
      console.error('Error fetching ops:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ date: '', sku: '', category: '调价', action: '', timestamp: '' });

  const saveOp = async (e) => {
    e.preventDefault();
    const id = editingId || Date.now();
    const payload = { ...formData, id };

    try {
      const { error } = await supabase
        .from('operations')
        .upsert(payload, { onConflict: 'id' });

      if (error) throw error;

      if (editingId) {
        setOps(ops.map(o => o.id === editingId ? payload : o));
      } else {
        setOps([payload, ...ops].sort((a, b) => new Date(b.date) - new Date(a.date)));
      }
      closeForm();
    } catch (err) {
      alert('保存失败: ' + err.message);
    }
  };

  const deleteOp = async (id) => {
    if (window.confirm("确认删除这条行动记录吗？")) {
      try {
        const { error } = await supabase
          .from('operations')
          .delete()
          .eq('id', id);
        
        if (error) throw error;
        setOps(ops.filter(o => o.id !== id));
      } catch (err) {
        alert('删除失败: ' + err.message);
      }
    }
  };

  const handleInput = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const openForm = (op = null) => {
    if (op) {
      setEditingId(op.id);
      setFormData(op);
    } else {
      setEditingId(null);
      setFormData({ 
        date: new Date().toISOString().split('T')[0], 
        sku: '', 
        category: '调价', 
        action: '', 
        timestamp: new Date().toLocaleString('zh-CN', {month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'}).replace(/\//g,'-') 
      });
    }
    setIsModalOpen(true);
  };

  const closeForm = () => setIsModalOpen(false);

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
    <div className="flex-1 overflow-y-auto min-h-screen py-10 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <header className="flex justify-between items-center mb-6 pb-6 border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl shadow-lg shadow-blue-500/20">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">运营动作复盘大盘</h1>
              <p className="text-sm text-gray-400">Operations and Tuning History</p>
            </div>
          </div>
          <button onClick={() => openForm()} className="glass-button flex items-center space-x-2">
            <Plus className="w-4 h-4" /><span>新增动作</span>
          </button>
        </header>

        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-black/40 text-gray-400 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4 font-medium w-32">业务日期</th>
                  <th className="px-6 py-4 font-medium w-24">打卡时间</th>
                  <th className="px-6 py-4 font-medium w-24">SKU</th>
                  <th className="px-6 py-4 font-medium w-24">动作类别</th>
                  <th className="px-6 py-4 font-medium">详细策略与调整内容</th>
                  <th className="px-6 py-4 font-medium text-right w-24">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-gray-200">
                {ops.map((item) => (
                  <tr key={item.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-3.5 text-gray-400">{item.date}</td>
                    <td className="px-6 py-3.5 text-gray-500 text-xs">{item.timestamp}</td>
                    <td className="px-6 py-3.5 font-bold text-white">{item.sku}</td>
                    <td className="px-6 py-3.5">
                      <span className={`px-2 py-1 rounded text-xs border ${getCategoryColor(item.category)}`}>
                        {item.category}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-gray-300 whitespace-normal">
                      <div className="max-w-2xl flex items-start space-x-2">
                        <MessageSquareText className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" />
                        <span>{item.action}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openForm(item)} className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-white/10 rounded-lg transition-colors">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteOp(item.id)} className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeForm}/>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-lg bg-slate-800 border border-white/10 shadow-2xl rounded-2xl overflow-hidden">
              <div className="flex justify-between items-center p-6 border-b border-white/10 bg-white/5">
                <h3 className="text-xl font-bold text-white">{editingId ? '编辑动作日志' : '记录新动作'}</h3>
                <button onClick={closeForm} className="text-gray-400 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={saveOp} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-400 mb-1">日期</label>
                    <input required type="date" name="date" value={formData.date} onChange={handleInput} className="glass-input w-full" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-400 mb-1">打卡时间 (可选)</label>
                    <input type="text" name="timestamp" value={formData.timestamp} onChange={handleInput} className="glass-input w-full" placeholder="例如 04/25 14:09" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-400 mb-1">关联 SKU</label>
                    <input required type="text" name="sku" value={formData.sku} onChange={handleInput} className="glass-input w-full uppercase" placeholder="例如 A05" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-400 mb-1">调整类别</label>
                    <select required name="category" value={formData.category} onChange={handleInput} className="glass-input w-full text-white bg-slate-800">
                      <option value="广告">广告优化</option>
                      <option value="调价">价格调整</option>
                      <option value="改图">首图/卖点图更换</option>
                      <option value="标题">标题/文案修改</option>
                      <option value="库存">库存更新</option>
                      <option value="其他">其他动作</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-400 mb-1">运营策略与详细内容</label>
                    <textarea required name="action" value={formData.action} onChange={handleInput} rows={3} className="glass-input w-full py-2 resize-none" placeholder="描述原因、操作和预期目标..." />
                  </div>
                </div>
                <div className="pt-6 mt-6 border-t border-white/10 flex justify-end space-x-3">
                  <button type="button" onClick={closeForm} className="px-5 py-2 rounded-lg text-sm text-gray-300 hover:bg-white/10">取消</button>
                  <button type="submit" className="glass-button flex items-center space-x-2 text-sm">
                    <Save className="w-4 h-4" /><span>保存入库</span>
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
