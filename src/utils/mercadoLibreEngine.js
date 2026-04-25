// Mercado Libre Engine: Separates Valid Sales, Cancellations, and Refunds

const parseFinancial = (val) => {
    if (!val || val === '-' || String(val).trim() === '') return 0.00;
    const num = parseFloat(String(val).replace(/[^\d.-]/g, ''));
    return isNaN(num) ? 0.00 : Math.round(num * 100) / 100;
};

const sanitizeString = (str) => String(str || '').replace(/\r\n|\n|\r/g, ' ').trim();

// Target fields to ensure they are handled as numbers
const targetNumberFields = [
    'Income per products (USD)', 'Selling fee (USD)', 
    'Shipping cost based on the declared weight (USD)', 
    'Taxes (USD)', 'Total (USD)', 'Total (Local currency)',
    'Cancellations and refunds (USD)'
];

export const processMercadoLibreOrders = (rawRows) => {
    if (!rawRows || rawRows.length < 6) {
        throw new Error("表格格式不正确或数据不足 (需包含前5行元数据和至少1行表头)");
    }

    // Deduplicate headers: ML exports have duplicate column names (e.g. 3x "Units").
    // Without deduplication, later columns overwrite earlier ones in the orderEntry object.
    // We keep the FIRST occurrence as-is and suffix duplicates with _1, _2, etc.
    const rawHeaders = rawRows[5].map(h => sanitizeString(h));
    const headerCount = {};
    const headers = rawHeaders.map(h => {
        if (headerCount[h] === undefined) {
            headerCount[h] = 0;
            return h;
        } else {
            headerCount[h]++;
            return h + '_' + headerCount[h];
        }
    });
    const dataRecords = rawRows.slice(6);

    const dashboardData = {
        validSales: [],
        cancellations: [],
        refunds: [],
        metrics: {
            totalValidUSD: 0,
            totalValidMXN: 0,
            totalCanceledLossUSD: 0,
            totalRefundedLossUSD: 0,
            countValid: 0,
            countCanceled: 0,
            countRefunded: 0
        }
    };

    for (const row of dataRecords) {
        // Skip empty or malformed rows securely
        if (!row || typeof row !== 'object') continue;
        const rowValues = Array.isArray(row) ? row : Object.values(row);
        if (rowValues.length < Math.max(5, headers.length * 0.5)) continue;

        const orderEntry = {};
        if (Array.isArray(row)) {
             headers.forEach((key, index) => {
                 orderEntry[key] = sanitizeString(row[index]);
             });
        } else {
             headers.forEach(key => {
                 orderEntry[key] = sanitizeString(row[key]);
             });
        }

        // Parse financials
        targetNumberFields.forEach(field => {
            if (orderEntry[field] !== undefined) {
                orderEntry[field] = parseFinancial(orderEntry[field]);
            }
        });

        // Some Mercado Libre exports might not map Total (USD) for cancellations correctly
        const totalUsd = orderEntry['Total (USD)'] || 0;
        const totalMxn = orderEntry['Total (Local currency)'] || 0;
        const refundsUsd = orderEntry['Cancellations and refunds (USD)'] || 0;
        
        // 核心逻辑: 区分正常、取消、退款
        // 退款通常表示在交货后或过程中发生, cancellations and refunds < 0
        // 如果 Status 含有 cancel 字样，或者有退款/取消金额：
        const statusStr = (orderEntry['Status'] || '').toLowerCase();
        const hasRefundValue = refundsUsd < 0;
        const isCanceledByStatus = statusStr.includes('cancel');
        
        // 进一步细分：退款 vs 取消
        // 如果包裹已经生成费用，或者状态明确是返回/退款 (return/refund)
        const isReturnOrRefund = statusStr.includes('return') || statusStr.includes('refund') || (hasRefundValue && !isCanceledByStatus);
        
        // 我们计算这笔订单为您带来的具体的损失金额（或者说被扣掉的钱）
        // 很多时候退单的总计 (Total USD) 会变成负数或者接近0，我们要提取精确的损失
        const exactLoss = hasRefundValue ? Math.abs(refundsUsd) : (totalUsd < 0 ? Math.abs(totalUsd) : 0);
        
        // 为了方便前端展示，我们提取几个核心字段放入根节点
        // Bulletproof key extractor to handle trailing spaces or slight variations
        const getVal = (obj, keywords) => {
            if (!obj) return undefined;
            const matchedKey = Object.keys(obj).find(k => keywords.some(kw => String(k).toLowerCase().includes(kw.toLowerCase())));
            return matchedKey ? obj[matchedKey] : undefined;
        };

        const _dateStr = getVal(orderEntry, ['order date', 'fecha', 'date of sale', 'date']) || 'Unknown Date';
        
        let finalUnits = 1;
        // ML exports have 3 "Units" columns. XLSX renames duplicates to Units_1, Units_2.
        // The REAL product quantity is always in the first "Units" column (exact key match).
        const exactUnits = orderEntry['Units'] ?? orderEntry['Quantity'] ?? orderEntry['Unidades'] ?? orderEntry['Cantidad'];
        if (exactUnits !== undefined && exactUnits !== null && String(exactUnits).trim() !== '') {
            const parsed = parseInt(exactUnits, 10);
            if (!isNaN(parsed) && parsed > 0) {
                finalUnits = parsed;
            }
        }
        
        const enrichedEntry = {
            ...orderEntry,
            _orderId: getVal(orderEntry, ['order #', 'pack #', 'número de empaque']) || 'N/A',
            _sku: getVal(orderEntry, ['sku']) || 'N/A',
            _date: _dateStr,
            _units: finalUnits,
            _exactLossUSD: exactLoss,
            _totalUSD: totalUsd
        };

        if (isReturnOrRefund) {
            dashboardData.refunds.push(enrichedEntry);
            // 如果总计已经是负的，那就说明是实质亏损。如果没有负的 refund field，默认Total即为所亏
            dashboardData.metrics.totalRefundedLossUSD += exactLoss || (totalUsd < 0 ? Math.abs(totalUsd) : 0);
            dashboardData.metrics.countRefunded++;
        } else if (isCanceledByStatus || hasRefundValue) {
            dashboardData.cancellations.push(enrichedEntry);
            dashboardData.metrics.totalCanceledLossUSD += exactLoss || (totalUsd < 0 ? Math.abs(totalUsd) : 0);
            dashboardData.metrics.countCanceled++;
        } else {
            dashboardData.validSales.push(enrichedEntry);
            dashboardData.metrics.totalValidUSD += totalUsd;
            dashboardData.metrics.totalValidMXN += totalMxn;
            dashboardData.metrics.countValid++;
        }
    }

    // Fix precision issues
    Object.keys(dashboardData.metrics).forEach(key => {
        if (key.includes('USD') || key.includes('MXN')) {
            dashboardData.metrics[key] = Math.round(dashboardData.metrics[key] * 100) / 100;
        }
    });

    return dashboardData;
};
