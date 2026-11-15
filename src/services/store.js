const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('../config');

const file = (name) => path.join(DATA_DIR, name);

function read(name, fallback = []) {
  try { return JSON.parse(fs.readFileSync(file(name))); } catch { return fallback; }
}

function write(name, value) {
  fs.writeFileSync(file(name), JSON.stringify(value, null, 2));
}

const append = (name, item) => write(name, [...read(name), item]);

module.exports = { read, write, append };
