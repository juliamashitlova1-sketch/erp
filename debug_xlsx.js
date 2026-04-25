import XLSX from 'xlsx';

const filePath = 'C:\\Users\\Administrator\\Desktop\\20260424_Orders_US_Mercado_Libre_2026-04-24_23-04hs_3110103283.xlsx';

const wb = XLSX.readFile(filePath);
const sheet = wb.Sheets[wb.SheetNames[0]];

// Step 1: Get ALL raw rows as arrays to find the real header row
const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

// Step 2: Find the header row that contains "Units"
let headerRowIdx = -1;
for (let i = 0; i < Math.min(rawRows.length, 15); i++) {
    const row = rawRows[i] || [];
    const hasUnits = row.some(cell => String(cell).trim().toLowerCase() === 'units');
    if (hasUnits) {
        headerRowIdx = i;
        console.log('FOUND "Units" IN ROW', i);
        // Find all columns containing "units"
        row.forEach((cell, colIdx) => {
            if (String(cell).trim().toLowerCase().includes('unit')) {
                console.log('  >>> UNITS-like column at COL ' + colIdx + ': "' + cell + '"');
            }
        });
        break;
    }
}

if (headerRowIdx < 0) {
    console.log('NO HEADER ROW WITH "Units" FOUND, trying all rows...');
    for (let i = 0; i < Math.min(rawRows.length, 15); i++) {
        const row = rawRows[i] || [];
        row.forEach((cell, colIdx) => {
            if (cell && String(cell).trim().toLowerCase().includes('unit')) {
                console.log('  ROW ' + i + ' COL ' + colIdx + ': "' + cell + '"');
            }
        });
    }
}

// Step 3: Parse using sheet_to_json with the correct range
const parseRange = headerRowIdx >= 0 ? headerRowIdx : 5;
const data = XLSX.utils.sheet_to_json(sheet, { range: parseRange });
console.log('\nTOTAL PARSED ROWS:', data.length);

// Find all keys that contain "unit" (case insensitive)
const allKeys = Object.keys(data[0] || {});
const unitKeys = allKeys.filter(k => String(k).toLowerCase().includes('unit'));
console.log('ALL KEYS containing "unit":', JSON.stringify(unitKeys));
console.log('TOTAL KEYS:', allKeys.length);

// Find our target order
const targetOrder = data.find(r => {
    return Object.values(r).some(v => String(v).includes('2000016014487866'));
});

if (targetOrder) {
    console.log('\n=== ORDER 2000016014487866 ===');
    unitKeys.forEach(k => {
        console.log('  "' + k + '" = "' + targetOrder[k] + '" (type: ' + typeof targetOrder[k] + ')');
    });
    console.log('  Order #:', targetOrder['Order #']);
    console.log('  Pack #:', targetOrder['Pack #']);
    console.log('  SKU:', targetOrder['SKU']);
} else {
    console.log('TARGET ORDER NOT FOUND');
}

// Show rows where any unit-like key > 1
console.log('\n=== ROWS WHERE key value > 1 for any unit-like key ===');
let count = 0;
for (const row of data) {
    for (const uk of unitKeys) {
        const val = parseInt(row[uk], 10);
        if (!isNaN(val) && val > 1 && count < 10) {
            console.log('  Order: ' + (row['Order #'] || row['Pack #']) + ', Key="' + uk + '", Value=' + row[uk] + ', SKU=' + row['SKU']);
            count++;
        }
    }
}
if (count === 0) {
    console.log('  No rows found with value > 1 in unit keys');
    // Print first 3 rows unit values for reference
    console.log('\n=== SAMPLE: First 3 rows unit values ===');
    for (let i = 0; i < Math.min(3, data.length); i++) {
        unitKeys.forEach(k => {
            console.log('  Row ' + i + ', "' + k + '": ' + JSON.stringify(data[i][k]) + ' (type: ' + typeof data[i][k] + ')');
        });
    }
}
