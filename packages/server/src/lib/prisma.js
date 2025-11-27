const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

// Provide sane defaults so local development works without a .env file.
if (!process.env.DATABASE_PROVIDER) {
  process.env.DATABASE_PROVIDER = 'sqlite';
}

if (!process.env.DATABASE_URL) {
  const dataDir = path.resolve(__dirname, '../../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const defaultDbPath = path.join(dataDir, 'dev.db');
  process.env.DATABASE_URL = `file:${defaultDbPath}`;
}

let prisma;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient();
  }
  prisma = global.__prisma;
}

module.exports = { prisma };
