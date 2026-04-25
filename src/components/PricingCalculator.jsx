import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calculator, Anchor, Plane, DollarSign, Package, Percent, AlertCircle } from 'lucide-react';

export const PricingCalculator = () => {
  const [params, setParams] = useState(() => {
    const saved = localStorage.getItem('milyfly_pricing_params');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      purchasePrice: 35,
      restockQty: 500,
      itemsPerCarton: 50,
      length: 60, width: 40, height: 40,
      actualWeight: 18,
      seaRate: 1500, airRate: 50,
      sellPrice: 499,
      commissionRate: 16, adRate: 5, returnRate: 3, taxRate: 8,
      fixedFee: 25, lastMileFee: 95,
      exchangeRate: 0.355,
    };
  });

  useEffect(() => {
    localStorage.setItem('milyfly_pricing_params', JSON.stringify(params));
  }, [params]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setParams(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const {
    purchasePrice, restockQty,
    itemsPerCarton, length, width, height, actualWeight, seaRate, airRate,
    sellPrice, commissionRate, adRate, returnRate, taxRate, fixedFee, lastMileFee, exchangeRate
  } = params;

  // 1. Math
  const cartonCount = Math.ceil(restockQty / (itemsPerCarton || 1));
  const cbmPerCarton = (length * width * height) / 1000000;
  const volWeightPerCarton = (length * width * height) / 6000;
  const billingWeightPerCarton = Math.max(actualWeight, volWeightPerCarton);
  const totalVolume = cbmPerCarton * cartonCount;
  const totalBillingWeight = billingWeightPerCarton * cartonCount;

  const seaFreightTotal = totalVolume * seaRate;
  const seaFreightPerItem = seaFreightTotal / (restockQty || 1);
  
  const airFreightTotal = totalBillingWeight * airRate;
  const airFreightPerItem = airFreightTotal / (restockQty || 1);

  const totalRatePct = (commissionRate + adRate + returnRate + taxRate) / 100;
  const totalFeesMXN = (sellPrice * totalRatePct) + fixedFee + lastMileFee;

  const netPayoutMXN = sellPrice - totalFeesMXN;
  const netPayoutCNY = netPayoutMXN * exchangeRate;

  const profitSea = netPayoutCNY - purchasePrice - seaFreightPerItem;
  const marginSea = (profitSea / (sellPrice * exchangeRate)) * 100;
  const roiSea = (profitSea / (purchasePrice + seaFreightPerItem)) * 100;

  const profitAir = netPayoutCNY - purchasePrice - airFreightPerItem;
  const marginAir = (profitAir / (sellPrice * exchangeRate)) * 100;
  const roiAir = (profitAir / (purchasePrice + airFreightPerItem)) * 100;

  const breakevenSea = ((purchasePrice + seaFreightPerItem) / exchangeRate + fixedFee + lastMileFee) / (1 - totalRatePct);
  const breakevenAir = ((purchasePrice + airFreightPerItem) / exchangeRate + fixedFee + lastMileFee) / (1 - totalRatePct);

  // Compact input component
  const CompactInput = ({ label, name, unit }) => (
    <div className="flex justify-between items-center py-[6px] border-b border-white/5 hover:bg-white/5 px-2 -mx-2 rounded transition-colors">
      <label className="text-xs text-gray-400 drop-shadow-md">{label}</label>
      <div className="flex items-center space-x-2">
        <input
          type="number" step="any" name={name} value={params[name]} onChange={handleChange}
          className="w-20 bg-black/30 border border-white/10 rounded px-2 py-0.5 text-right text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/50 shadow-inner transition-all"
        />
        <span className="text-[10px] text-gray-500 w-6">{unit}</span>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-full flex flex-col p-4 overflow-hidden relative">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none" />
      
      {/* Header (Very Compact) */}
      <header className="flex items-center space-x-3 mb-4 shrink-0 relative z-10 px-2">
        <div className="p-2 bg-white/5 border border-white/10 rounded-lg shadow-xl backdrop-blur-md">
          <Calculator className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-wide shadow-black drop-shadow-lg">高级智能核价中心</h1>
        </div>
      </header>

      {/* Main Grid - 100% Height */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 relative z-10 min-h-0">
        
        {/* Col 1: Logistics Inputs */}
        <div className="lg:col-span-3 glass-panel p-4 flex flex-col overflow-hidden bg-white/5 border border-white/10 shadow-2xl backdrop-blur-xl">
          <h2 className="text-sm font-bold text-blue-300 mb-3 flex items-center shadow-black drop-shadow"><Package className="w-4 h-4 mr-1.5"/> 采购与物流规格</h2>
          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar space-y-1">
            <CompactInput label="采购单价" name="purchasePrice" unit="¥" />
            <CompactInput label="补货数量" name="restockQty" unit="个" />
            <div className="h-2"></div>
            <CompactInput label="每箱装箱量" name="itemsPerCarton" unit="个" />
            <CompactInput label="外箱 长" name="length" unit="cm" />
            <CompactInput label="外箱 宽" name="width" unit="cm" />
            <CompactInput label="外箱 高" name="height" unit="cm" />
            <CompactInput label="单箱实重" name="actualWeight" unit="kg" />
            <div className="h-2"></div>
            <CompactInput label="海运运价" name="seaRate" unit="¥/方" />
            <CompactInput label="空运运价" name="airRate" unit="¥/kg" />
          </div>
          
          <div className="pt-3 mt-2 border-t border-white/10 rounded bg-black/20 p-2 shadow-inner">
             <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div>
                   <p className="text-gray-500 mb-0.5">总体积</p>
                   <p className="text-white font-mono">{totalVolume.toFixed(2)} <span className="text-[10px]">CBM</span></p>
                </div>
                <div>
                   <p className="text-gray-500 mb-0.5">总计费重</p>
                   <p className="text-white font-mono">{totalBillingWeight.toFixed(2)} <span className="text-[10px]">KG</span></p>
                </div>
             </div>
          </div>
        </div>

        {/* Col 2: Platform Fees */}
        <div className="lg:col-span-3 glass-panel p-4 flex flex-col overflow-hidden bg-white/5 border border-white/10 shadow-2xl backdrop-blur-xl">
          <h2 className="text-sm font-bold text-orange-300 mb-3 flex items-center shadow-black drop-shadow"><Percent className="w-4 h-4 mr-1.5"/> 平台与财务费率</h2>
          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar space-y-1">
            <CompactInput label="预估售价" name="sellPrice" unit="$" />
            <CompactInput label="实时汇率" name="exchangeRate" unit="" />
            <div className="h-2"></div>
            <CompactInput label="平台佣金率" name="commissionRate" unit="%" />
            <CompactInput label="单笔固定手续费" name="fixedFee" unit="$" />
            <CompactInput label="尾程派送费" name="lastMileFee" unit="$" />
            <div className="h-2"></div>
            <CompactInput label="广告费率" name="adRate" unit="%" />
            <CompactInput label="退货损耗率" name="returnRate" unit="%" />
            <CompactInput label="政府增值税率" name="taxRate" unit="%" />
          </div>
          
          <div className="pt-3 mt-2 border-t border-white/10 rounded bg-black/20 p-2 shadow-inner">
             <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500">平台平台打款预估</span>
                <span className="text-blue-400 font-mono font-bold">+ {netPayoutMXN.toFixed(2)} $</span>
             </div>
             <div className="flex justify-between items-center text-xs mt-1">
                <span className="text-gray-500">回国结汇到账</span>
                <span className="text-emerald-400 font-mono font-bold">+ {netPayoutCNY.toFixed(2)} ¥</span>
             </div>
          </div>
        </div>

        {/* Col 3: Results Area (Sea & Air side by side or stacked) */}
        <div className="lg:col-span-6 flex flex-col gap-4 min-h-0">
          
          {/* Top Panel: Sea Freight */}
          <div className="flex-1 glass-panel border border-white/10 relative overflow-hidden bg-gradient-to-br from-[#0f172a]/80 to-[#1e1b4b]/80 shadow-2xl flex flex-col">
            <div className="absolute top-[-50px] right-[-20px] opacity-10 pointer-events-none">
              <Anchor className="w-40 h-40 text-blue-500" />
            </div>
            
            <div className="p-4 flex flex-col h-full z-10">
              <div className="flex justify-between items-center border-b border-white/10 pb-3 mb-3">
                <h3 className="text-base font-bold text-cyan-400 flex items-center shadow-black drop-shadow-md">
                  <Anchor className="w-5 h-5 mr-2" /> 海运测算逻辑
                </h3>
                <span className="text-xs bg-cyan-900/40 text-cyan-300 px-2 py-1 rounded-full border border-cyan-500/30">头程分摊: ¥{seaFreightPerItem.toFixed(2)}/件</span>
              </div>
              
              <div className="flex-1 grid grid-cols-3 gap-4 items-center">
                <div className="col-span-1 text-center bg-black/30 border border-white/5 rounded-xl py-4 shadow-inner">
                  <p className="text-xs text-gray-400 mb-1">净利润 (CNY)</p>
                  <p className={`text-3xl font-black font-mono tracking-tighter ${profitSea > 0 ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'text-red-400'}`}>
                    {profitSea > 0 ? '+' : ''}{profitSea.toFixed(1)} <span className="text-base">¥</span>
                  </p>
                </div>
                
                <div className="col-span-2 grid grid-cols-2 gap-3">
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                    <p className="text-xs text-gray-400 mb-0.5 whitespace-nowrap">极致毛利率</p>
                    <p className="text-lg font-bold text-white font-mono">{marginSea.toFixed(1)}%</p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                    <p className="text-xs text-gray-400 mb-0.5 whitespace-nowrap">投资回报率 ROI</p>
                    <p className="text-lg font-bold text-white font-mono">{roiSea.toFixed(1)}%</p>
                  </div>
                  <div className="col-span-2 bg-orange-900/20 p-3 rounded-lg border border-orange-500/20 flex justify-between items-center">
                    <span className="text-xs text-orange-400 flex items-center"><AlertCircle className="w-3 h-3 mr-1"/> 海运保本卖价 (0利润基线)</span>
                    <span className="text-lg font-bold text-orange-300 font-mono tracking-wider">{breakevenSea.toFixed(2)}$</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Panel: Air Freight */}
          <div className="flex-1 glass-panel border border-white/10 relative overflow-hidden bg-gradient-to-br from-[#0f172a]/80 to-[#2e1065]/80 shadow-2xl flex flex-col">
            <div className="absolute top-[-40px] right-[-20px] opacity-10 pointer-events-none">
              <Plane className="w-40 h-40 text-purple-500" />
            </div>
            
            <div className="p-4 flex flex-col h-full z-10">
              <div className="flex justify-between items-center border-b border-white/10 pb-3 mb-3">
                <h3 className="text-base font-bold text-purple-400 flex items-center shadow-black drop-shadow-md">
                  <Plane className="w-5 h-5 mr-2" /> 空运直发逻辑
                </h3>
                <span className="text-xs bg-purple-900/40 text-purple-300 px-2 py-1 rounded-full border border-purple-500/30">头程分摊: ¥{airFreightPerItem.toFixed(2)}/件</span>
              </div>
              
              <div className="flex-1 grid grid-cols-3 gap-4 items-center">
                <div className="col-span-1 text-center bg-black/30 border border-white/5 rounded-xl py-4 shadow-inner">
                  <p className="text-xs text-gray-400 mb-1">净利润 (CNY)</p>
                  <p className={`text-3xl font-black font-mono tracking-tighter ${profitAir > 0 ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'text-red-400'}`}>
                    {profitAir > 0 ? '+' : ''}{profitAir.toFixed(1)} <span className="text-base">¥</span>
                  </p>
                </div>
                
                <div className="col-span-2 grid grid-cols-2 gap-3">
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                    <p className="text-xs text-gray-400 mb-0.5 whitespace-nowrap">极致毛利率</p>
                    <p className="text-lg font-bold text-white font-mono">{marginAir.toFixed(1)}%</p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                    <p className="text-xs text-gray-400 mb-0.5 whitespace-nowrap">投资回报率 ROI</p>
                    <p className="text-lg font-bold text-white font-mono">{roiAir.toFixed(1)}%</p>
                  </div>
                  <div className="col-span-2 bg-orange-900/20 p-3 rounded-lg border border-orange-500/20 flex justify-between items-center">
                    <span className="text-xs text-orange-400 flex items-center"><AlertCircle className="w-3 h-3 mr-1"/> 空运保本卖价 (0利润基线)</span>
                    <span className="text-lg font-bold text-orange-300 font-mono tracking-wider">{breakevenAir.toFixed(2)}$</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
