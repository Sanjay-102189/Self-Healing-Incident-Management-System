const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const adapter = new FileSync(path.join(__dirname, 'shims-db.json'));
const db = low(adapter);

// Initialize default structure
db.defaults({
  users: [],
  incidents: [],
  automation_rules: [],
  automation_logs: [],
  comments: [],
  _meta: { initialized: false }
}).write();

module.exports = db;
