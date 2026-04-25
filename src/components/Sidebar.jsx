import React from 'react';
import { motion } from 'framer-motion';
import { LayoutDashboard, Settings, ShoppingBag, BarChart3, Database, Calculator, Activity, Link, CloudUpload } from 'lucide-react';

export const Sidebar = ({ activeTab, setActiveTab }) => {
  const menuItems = [
    { 
      id: 'ml_group', 
      label: '数据清洗', 
      icon: <Database className="w-5 h-5" />,
      subItems: [
        { id: 'ml', label: '订单及销售数量' },
        { id: 'ml-visits', label: '各SKU访问数据' },
        { id: 'ml-ads', label: '各sku每日广告数据' }
      ]
    },
    { id: 'sku', label: 'SKU管理', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'operations', label: '运营动作', icon: <Activity className="w-5 h-5" /> },
    { id: 'analytics', label: '销售分析', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'pricing', label: '核价计算', icon: <Calculator className="w-5 h-5" /> },
    { id: 'settings', label: '系统设置', icon: <Settings className="w-5 h-5" /> },
    { id: 'cloud_sync', label: '数据云同步', icon: <CloudUpload className="w-5 h-5" /> },
    { id: 'datasources', label: '数据来源', icon: <Link className="w-5 h-5" /> },
  ];

  return (
    <div className="w-64 border-r border-white/10 glass-panel !rounded-none !border-t-0 !border-b-0 !border-l-0 flex flex-col pt-8">
      <div className="px-6 mb-10">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/20 flex items-center justify-center">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-300">
            MILYFLY SaaS
          </span>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {menuItems.map((item) => {
          if (item.subItems) {
            const isGroupActive = item.subItems.some(sub => activeTab === sub.id) || activeTab === item.id;
            return (
              <div key={item.id} className="space-y-1 mb-2">
                <div className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-400 font-medium">
                  <div className={`${isGroupActive ? 'text-blue-400' : 'text-gray-500'}`}>
                    {item.icon}
                  </div>
                  <span className={isGroupActive ? 'text-white' : ''}>{item.label}</span>
                </div>
                <div className="pl-11 space-y-1 relative">
                  <div className="absolute left-6 top-2 bottom-4 w-px bg-white/10" />
                  {item.subItems.map((sub) => {
                    const isSubActive = activeTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        onClick={() => setActiveTab(sub.id)}
                        className={`w-full flex items-center px-4 py-2 rounded-lg transition-all duration-200 text-sm ${
                          isSubActive 
                            ? 'bg-white/10 text-white shadow-inner font-medium' 
                            : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'
                        }`}
                      >
                        <span className="relative z-10">{sub.label}</span>
                        {isSubActive && (
                          <motion.div
                            layoutId="sidebarIndicator"
                            className="absolute left-0 w-1 h-6 bg-blue-500 rounded-r-full z-20"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.2 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive 
                  ? 'bg-white/10 text-white shadow-inner font-medium' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'
              }`}
            >
              <div className={`${isActive ? 'text-blue-400' : 'text-gray-500'}`}>
                {item.icon}
              </div>
              <span>{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="sidebarIndicator"
                  className="absolute left-0 w-1 h-8 bg-blue-500 rounded-r-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </button>
          )
        })}
      </nav>

      <div className="p-6 border-t border-white/10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-gray-700 to-gray-600 flex items-center justify-center text-sm font-medium text-white">
            MF
          </div>
          <div>
            <div className="text-sm font-medium text-white">Administrator</div>
            <div className="text-xs text-gray-500">Premium Plan</div>
          </div>
        </div>
      </div>
    </div>
  );
};
