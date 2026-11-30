import { createHash, randomBytes } from 'node:crypto';
import { link, mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { siteAdmin } from '../config/siteAdmin.js';
import User from '../models/User.js';

const defaultDirectory = fileURLToPath(new URL('../.auth-data/', import.meta.url));
let accountMutation = Promise.resolve();

function isDbReady() {
  return mongoose.connection.readyState === 1;
}

function toAccountObject(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: obj.id,
    name: obj.name,
    email: obj.email,
    role: 'user',
    salt: obj.salt,
    passwordHash: obj.passwordHash,
    status: obj.status,
    createdAt: obj.createdAt,
    accessUpdatedAt: obj.accessUpdatedAt,
  };
}

function dataDirectory() {
  return process.env.AUTH_DATA_DIR || (process.env.VERCEL ? '/tmp/mini-canvas-auth' : defaultDirectory);
}

function accountPath(email) {
  const key = createHash('sha256').update(email).digest('hex');
  return join(dataDirectory(), key + '.json');
}

async function readAccount(path) {
  try {
    const account = JSON.parse(await readFile(path, 'utf8'));
    return { ...account, role: 'user' };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function findAccount(email) {
  if (isDbReady()) {
    const doc = await User.findOne({ email }).lean();
    return toAccountObject(doc);
  }
  return readAccount(accountPath(email));
}

export async function createAccount(account) {
  if (isDbReady()) {
    try {
      await User.create(account);
      return true;
    } catch (error) {
      if (error.code === 11000) return false;
      throw error;
    }
  }
  const directory = dataDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporaryPath = join(directory, randomBytes(16).toString('hex') + '.tmp');
  await writeFile(temporaryPath, JSON.stringify(account), { flag: 'wx', mode: 0o600 });
  try {
    // Publish a complete record without replacing one created by a concurrent signup.
    await link(temporaryPath, accountPath(account.email));
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  } finally {
    await unlink(temporaryPath);
  }
}

export async function listAccounts() {
  if (isDbReady()) {
    const docs = await User.find({ email: { $ne: siteAdmin.email } }).lean();
    return docs.map(toAccountObject);
  }
  const directory = dataDirectory();
  let files;
  try {
    files = await readdir(directory);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const accounts = await Promise.all(files.filter((file) => /^[a-f0-9]{64}\.json$/.test(file))
    .map((file) => readAccount(join(directory, file))));
  return accounts.filter((account) => account && account.email !== siteAdmin.email);
}

function modifyUser(id, mutation) {
  // Serialize administrative edits so an access change cannot recreate a deleted account.
  const result = accountMutation.then(async () => {
    const account = (await listAccounts()).find((item) => item.id === id);
    return account ? mutation(account) : null;
  });
  accountMutation = result.catch(() => {});
  return result;
}

export async function updateUserAccess(id, status) {
  if (isDbReady()) {
    const existing = await User.findOne({ id });
    if (!existing) return null;
    if (existing.status !== status) {
      existing.status = status;
      existing.accessUpdatedAt = new Date().toISOString();
      await existing.save();
    }
    return toAccountObject(existing);
  }
  return modifyUser(id, async (account) => {
    if (account.status === status) return account;

    const updated = { ...account, status, accessUpdatedAt: new Date().toISOString() };
    const temporaryPath = join(dataDirectory(), randomBytes(16).toString('hex') + '.tmp');
    await writeFile(temporaryPath, JSON.stringify(updated), { flag: 'wx', mode: 0o600 });
    try {
      await rename(temporaryPath, accountPath(account.email));
    } catch (error) {
      await unlink(temporaryPath);
      throw error;
    }
    return updated;
  });
}

export async function deleteUserAccount(id) {
  if (isDbReady()) {
    const res = await User.deleteOne({ id });
    return res.deletedCount > 0 ? true : null;
  }
  return modifyUser(id, async (account) => {
    await unlink(accountPath(account.email));
    return true;
  });
}

function adminPasswordPath() {
  return join(dataDirectory(), 'admin-password.txt');
}

export async function readAdminPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  try {
    return (await readFile(adminPasswordPath(), 'utf8')).trim();
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
}

export async function createAdminPassword() {
  if (process.env.ADMIN_PASSWORD) return null;
  await mkdir(dataDirectory(), { recursive: true, mode: 0o700 });
  const path = adminPasswordPath();
  try {
    await writeFile(path, randomBytes(24).toString('base64url') + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  return path;
}
