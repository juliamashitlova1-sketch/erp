import React from 'react';
import { motion } from 'framer-motion';
import { Link, Download, FileText, ExternalLink, Info } from 'lucide-react';

export const DataSourceGuide = () => {
  const sources = [
    {
      title: '主销售报表 (Ventas)',
      description: '记录了历史所有的出单、取消和退款数据，用于每日出单统计、利润核算及亏损剥离。',
      path: 'Mercado Libre 后台 > Ventas (销售) > Listado de ventas (销售列表) > 点击右上方 "Descargar" (下载) 选择 Excel',
      icon: <FileText className="w-6 h-6 text-blue-400" />,
      color: 'blue'
    },
    {
      title: '商品上架报表 (Publicaciones)',
      description: '记录了所有链接的最新售价信息。在后期版本可用于自动拉取实时价格对比。',
      path: 'Mercado Libre 后台 > Publicaciones (上架管理) > 点击右侧齿轮 > Descargar Excel',
      icon: <FileText className="w-6 h-6 text-emerald-400" />,
      color: 'emerald'
    },
    {
      title: '广告消费报表 (Ads / Product Ads)',
      description: '详细记录了每个 SKU 的广告花费 (Ad Spend)、转化率和广告 ROAS。',
      path: 'Mercado Libre 后台 > Publicidad (广告) > Cuentas > Reportes (报表) > 下载特定日期的花费情况',
      icon: <FileText className="w-6 h-6 text-purple-400" />,
      color: 'purple'
    },
    {
      title: 'Full 仓库存报表 (Stock en Full)',
      description: '用于动态同步目前的海外仓滞销库存和在售库存。',
      path: 'Mercado Libre 后台 > Stock (库存) > Gestión de stock Full > Descargar reporte',
      icon: <FileText className="w-6 h-6 text-orange-400" />,
      color: 'orange'
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto min-h-screen py-10 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-4xl mx-auto">
        <header className="flex justify-between items-center mb-8 pb-6 border-b border-white/10">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2 flex items-center">
              <Link className="w-6 h-6 mr-3 text-indigo-400" />
              数据来源与报表下载路径
            </h1>
            <p className="text-sm text-gray-400">
              这里汇总了 MILYFLY 系统依赖的所有原始表格在美客多后台的具体下载位置。
            </p>
          </div>
        </header>

        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-8 flex items-start">
          <Info className="w-5 h-5 text-blue-400 mr-3 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-200">
            <strong>核心提示：</strong> 目前最关键的表格是 <strong>主销售报表 (Ventas)</strong>。只需要将下载好的含有 "Order date", "SKU" 和 "Status" 的 Excel 直接拖入【数据清洗】模块即可自动完成整个系统的串联联动。
          </p>
        </div>

        <div className="space-y-4">
          {sources.map((source, index) => (
            <motion.div 
              key={index}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white/5 border border-white/10 rounded-xl p-6 hover:bg-white/10 transition-colors"
            >
              <div className="flex items-start">
                <div className={`p-3 rounded-lg bg-${source.color}-500/10 border border-${source.color}-500/20 mr-4`}>
                  {source.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-200 mb-2">{source.title}</h3>
                  <p className="text-sm text-gray-400 mb-4">{source.description}</p>
                  
                  <div className="bg-black/30 rounded-lg p-4 flex items-start">
                    <Download className="w-4 h-4 text-gray-500 mr-2 shrink-0 mt-0.5" />
                    <div className="text-sm text-gray-300 font-mono flex-1">
                      {source.path}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};
