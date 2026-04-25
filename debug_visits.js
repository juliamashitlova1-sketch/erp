import XLSX from 'xlsx';

const filePath = 'C:\\Users\\Administrator\\Desktop\\sku访问量数据.xlsx';
const wb = XLSX.readFile(filePath);

console.log('Sheet names:', wb.SheetNames);

for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    console.log(`\n=== Sheet: "${name}" ===`);
    console.log('Total rows:', rawRows.length);
    
    // Print first 10 rows to understand the structure
    for (let i = 0; i < Math.min(10, rawRows.length); i++) {
        console.log(`ROW ${i}:`, JSON.stringify(rawRows[i]));
    }
    
    // If there's enough data, also print a sample data row
    if (rawRows.length > 10) {
        console.log(`ROW 10:`, JSON.stringify(rawRows[10]));
    }
}
