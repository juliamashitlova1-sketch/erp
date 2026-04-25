// SKU Visits Engine: Parses the "Metrics on the performance of your listings" Excel export
// Extracts only: SKU, Listing Title, State, Unique Visits, Reviews, Quality

const sanitize = (str) => String(str || '').replace(/\r\n|\n|\r/g, ' ').trim();

const parseNumber = (val) => {
    if (val === undefined || val === null || String(val).trim() === '' || val === '-') return 0;
    const cleaned = String(val).replace(/[^0-9.\-]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
};

export const processSkuVisitsData = (rawRows) => {
    if (!rawRows || rawRows.length < 7) {
        throw new Error("表格格式不正确或数据不足");
    }

    // Extract report date range from row 2
    const reportInfo = sanitize(rawRows[2]?.[0] || '');

    // Row 5 is the header
    const headers = (rawRows[5] || []).map(h => sanitize(h));
    const dataRecords = rawRows.slice(6);

    const results = [];

    for (const row of dataRecords) {
        if (!row || !Array.isArray(row) || row.length < 5) continue;

        const entry = {};
        headers.forEach((key, idx) => { entry[key] = row[idx]; });

        const sku = sanitize(entry['SKU']);
        if (!sku || sku === '') continue;

        results.push({
            sku,
            listingTitle: sanitize(entry['Listing']),
            state: sanitize(entry['Current state']),
            uniqueVisits: parseNumber(entry['Unique visits']),
            totalReviews: parseNumber(entry['Total reviews']),
            negativeReviews: parseNumber(entry['Negative reviews']),
            positiveReviews: parseNumber(entry['Positive reviews']),
            quality: sanitize(entry['Quality of Listing']),
        });
    }

    results.sort((a, b) => b.uniqueVisits - a.uniqueVisits);

    return {
        reportInfo,
        skuData: results,
    };
};

// ===== Daily Accumulation Logic =====
// Each import is stored as a snapshot with a date key.
// Structure in localStorage (milyfly_sku_visits_history):
//   { "2026-04-25": { reportInfo, skuData: [...] }, "2026-04-24": { ... } }

const STORAGE_KEY = 'milyfly_sku_visits_history';

export const saveVisitSnapshot = (dateKey, processedData) => {
    let history = {};
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) history = JSON.parse(saved);
    } catch (e) { history = {}; }

    history[dateKey] = processedData;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return history;
};

export const loadVisitHistory = () => {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {};
};

export const getVisitDataForDate = (history, dateKey) => {
    return history?.[dateKey] || null;
};

export const getLatestVisitData = (history) => {
    const keys = Object.keys(history || {}).sort().reverse();
    if (keys.length === 0) return null;
    return history[keys[0]];
};

// Aggregate all daily snapshots for a given SKU to produce a summary
export const getSkuVisitSummary = (history, skuCode) => {
    if (!history) return null;
    const dates = Object.keys(history).sort();
    const dailyData = [];

    for (const date of dates) {
        const snapshot = history[date];
        if (!snapshot?.skuData) continue;
        const skuEntry = snapshot.skuData.find(s => s.sku === skuCode);
        if (skuEntry) {
            dailyData.push({
                date,
                uniqueVisits: skuEntry.uniqueVisits,
                totalReviews: skuEntry.totalReviews,
                positiveReviews: skuEntry.positiveReviews,
                negativeReviews: skuEntry.negativeReviews,
                quality: skuEntry.quality,
            });
        }
    }

    return dailyData;
};

// Get visit info for a specific SKU on a specific date
export const getSkuVisitForDate = (history, skuCode, dateKey) => {
    const snapshot = history?.[dateKey];
    if (!snapshot?.skuData) return null;
    return snapshot.skuData.find(s => s.sku === skuCode) || null;
};
