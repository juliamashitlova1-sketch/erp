import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Plus, Trash2, Edit2, X, Save, MessageSquareText } from 'lucide-react';

export const OperationsLog = () => {
  const initialData = [
    { id: 1, date: "2026-04-25", sku: "A05", category: "广告", action: "由于自然流转化率在百分之10左右，所以正式开启广告增量，广告设置roas为系统建议的3.33X，预算8", timestamp: "04/25 14:09" },
    { id: 2, date: "2026-04-24", sku: "A09", category: "调价", action: "从203比索涨到214比索，涨幅5%", timestamp: "04/25 13:55" },
    { id: 3, date: "2026-04-24", sku: "A12", category: "广告", action: "近7天广告数据roas 3.53，Tacos 24.78%，将roas从3调整到4.5", timestamp: "04/24 17:50" },
    { id: 4, date: "2026-04-24", sku: "A11", category: "广告", action: "主图也改了 价格也降了 ，浏览量还是没办法冷启动，开广告尝试一下，rosa定4.5 ，预算5", timestamp: "04/25 09:00" },
    { id: 5, date: "2026-04-24", sku: "A10", category: "广告", action: "近7天roas 10.95，tacos 5.86，将广告roas 从8→10", timestamp: "04/24 17:53" },
    { id: 6, date: "2026-04-24", sku: "A16", category: "广告", action: "近7天rosa 8.5 ，Tacos 10.05，将roas从8.5调整到9.5", timestamp: "04/24 17:51" },
    { id: 7, date: "2026-04-24", sku: "A03", category: "改图", action: "广告ctr太低只有0.1%，将首图更换，观察近三天的ctr该表情况", timestamp: "04/25 09:26" },
    { id: 8, date: "2026-04-23", sku: "A11", category: "调价", action: "调整了主图以后流量还是没有任何反应，价格继续降到98.94比索，现在利润为17%", timestamp: "04/24 09:03" },
    { id: 9, date: "2026-04-23", sku: "A03", category: "广告", action: "仅七天广告roas为3.72，Tacos 20.14% acos26.86%，将广告roas从3→4，从10预算变成7", timestamp: "04/23 17:38" },
    { id: 10, date: "2026-04-22", sku: "A12", category: "改图", action: "更换首图", timestamp: "04/22 16:16" },
    { id: 11, date: "2026-04-22", sku: "A07", category: "广告", action: "投诉申诉成功后体验分回归１００分，但是前一天还是没有浏览量，之前整体转化不错，再开广告试试，ROAS设置成１，预算５美元每天", timestamp: "04/22 14:28" },
    { id: 12, date: "2026-04-22", sku: "A14", category: "标题", action: "针对自然流量转化率不错但是流量词较小的行为，在描述的第一段加上一段流量词和属性中ｍｏｄｅｌ词，观察整体自然流量会不会上去", timestamp: "04/22 15:37" },
    { id: 13, date: "2026-04-22", sku: "A12", category: "广告", action: "ｒｏａｓ从４调回到３", timestamp: "04/22 16:17" },
    { id: 14, date: "2026-04-22", sku: "A05", category: "改图", action: "流量有上涨但是没有转化，将卖点图RGB与一键静音两张图前置到２ ３ 位置", timestamp: "04/22 16:20" },
    { id: 15, date: "2026-04-22", sku: "A11", category: "改图", action: "更换首图，看看流量能否突破", timestamp: "04/22 16:21" },
    { id: 16, date: "2026-04-22", sku: "A02", category: "改图", action: "平台提醒首图有问题，这几天一直没出单，将首图调整回来以后看看会不会出单，流量会不会变好", timestamp: "04/22 16:25" },
    { id: 17, date: "2026-04-22", sku: "A09", category: "广告", action: "库存不够，预算从２０→５，ｒｏａｓ从６→4.55", timestamp: "04/22 17:28" },
    { id: 18, date: "2026-04-22", sku: "A11", category: "改图", action: "麦克风图片位置调整后流量有上涨，也出单了。将这个工具包的使用人群图前置到第二位，看看是否有流量上涨", timestamp: "04/23 09:06" },
    { id: 19, date: "2026-04-22", sku: "A11", category: "调价", action: "竞品连接：比较价格是142.99...近期销量一般...所以将价格降到１２０，保持２７的利润，再观察一下看看流量是否有上涨", timestamp: "04/23 09:33" },
    { id: 20, date: "2026-04-22", sku: "A02", category: "改图", action: "更改了第一张白底图，增加第二张竞品对比图以及第三张产品功能图，观察其流量变化", timestamp: "04/23 11:50" },
    { id: 21, date: "2026-04-21", sku: "A16", category: "广告", action: "近７天的ｒｏａｓ是9.09，ｔａｃｏｓ是9.43，库存也不多，所以将ｒｏｓａ从7调整成8.5", timestamp: "04/21 16:49" },
    { id: 22, date: "2026-04-21", sku: "A10", category: "广告", action: "近７天的广告ｒｏａｓ7.84，库存也不多了，所以将ｒｏａｓ调整成8", timestamp: "04/21 16:46" },
    { id: 23, date: "2026-04-20", sku: "A10", category: "调价", action: "价格从231.12上涨到244.72，利润从8％涨到12％", timestamp: "04/21 09:00" },
    { id: 24, date: "2026-04-20", sku: "A11", category: "调价", action: "从160.98降价到141.18，先含广告退货利润为23％，观察流量是否有上涨，无上涨则调整主图", timestamp: "04/21 09:23" },
    { id: 25, date: "2026-04-19", sku: "A08", category: "调价", action: "从1261比索降价成1191比索", timestamp: "04/20 09:30" },
    { id: 26, date: "2026-04-19", sku: "A07", category: "调价", action: "受质量分６５分影响，将价格下调，从1277比索调为1183", timestamp: "04/20 09:33" },
    { id: 27, date: "2026-04-18", sku: "A09", category: "广告", action: "ROSA从５调成６", timestamp: "04/19 10:36" },
    { id: 28, date: "2026-04-18", sku: "A02", category: "改图", action: "首图 卖点图重做", timestamp: "04/18 14:46" },
    { id: 29, date: "2026-04-18", sku: "A12", category: "广告", action: "ｒｏｓａ从３调整到４", timestamp: "04/19 10:44" },
    { id: 30, date: "2026-04-18", sku: "A08", category: "广告", action: "关闭了广告", timestamp: "04/18 18:13" },
    { id: 31, date: "2026-04-17", sku: "A02", category: "其他", action: "刷单，文字+图片", timestamp: "04/18 14:46" },
    { id: 32, date: "2026-04-17", sku: "A11", category: "调价", action: "新品开促销，价格定位160比索", timestamp: "04/18 09:45" },
    { id: 33, date: "2026-04-17", sku: "A11", category: "其他", action: "刷了一单纯文字", timestamp: "04/18 09:46" },
    { id: 34, date: "2026-04-16", sku: "A08", category: "调价", action: "价格上涨百分之5", timestamp: "04/17 17:01" },
    { id: 35, date: "2026-04-16", sku: "A13", category: "广告", action: "广告roas调成8", timestamp: "04/17 17:01" }
  ];

  const [ops, setOps] = useState(() => {
    const saved = localStorage.getItem('milyfly_operations');
    if (saved) {
      try { 
        const parsed = JSON.parse(saved); 
        if (parsed && parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return initialData;
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ date: '', sku: '', category: '调价', action: '', timestamp: '' });

  useEffect(() => {
    localStorage.setItem('milyfly_operations', JSON.stringify(ops));
  }, [ops]);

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

  const saveOp = (e) => {
    e.preventDefault();
    if (editingId) {
      setOps(ops.map(o => o.id === editingId ? { ...formData, id: editingId } : o));
    } else {
      const newOp = { ...formData, id: Date.now() };
      // Keep sorted by date descending roughly, here we just insert at top
      setOps([newOp, ...ops].sort((a, b) => new Date(b.date) - new Date(a.date)));
    }
    closeForm();
  };

  const deleteOp = (id) => {
    if (window.confirm("确认删除这条行动记录吗？")) {
      setOps(ops.filter(o => o.id !== id));
    }
  };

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
