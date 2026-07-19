// One-time migration: run with `node scripts/migrate-add-pending-adjustment.js`
const fs = require('fs');
const path = require('path');

const filePath = path.join(process.cwd(), 'data', 'accounts.json');
const accounts = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

const migrated = accounts.map(a =>
  'pendingAdjustment' in a ? a : { ...a, pendingAdjustment: 0 }
);

fs.writeFileSync(filePath, JSON.stringify(migrated, null, 2), 'utf-8');
console.log(`Migrated ${migrated.length} accounts.`);
