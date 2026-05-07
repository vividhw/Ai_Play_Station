/**
 * 模型配置存储模块
 * 将AI模型配置（含API Key）以JSON格式存储在后端
 * API Key 使用 Base64 编码存储，读取时解码
 */

import fs from 'fs';
import path from 'path';

/** 存储的模型配置接口 */
export interface StoredModelConfig {
  id: string;
  name: string;
  provider: string;
  model: string;
  apiKey: string;
  apiUrl: string;
  temperature: number;
  personality: string;
  createdAt: number;
  updatedAt: number;
}

/** 数据文件路径 */
const DATA_DIR = path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'models.json');

/**
 * 确保 data 目录和文件存在
 */
function ensureDataFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

/**
 * 读取所有模型配置
 * API Key 从 Base64 解码后返回
 */
export function loadModels(): StoredModelConfig[] {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const models: StoredModelConfig[] = JSON.parse(raw);
    return models.map(m => ({
      ...m,
      apiKey: decodeApiKey(m.apiKey),
    }));
  } catch {
    return [];
  }
}

/**
 * 保存所有模型配置
 * API Key 使用 Base64 编码后存储
 */
export function saveModels(models: StoredModelConfig[]): void {
  ensureDataFile();
  const encoded = models.map(m => ({
    ...m,
    apiKey: encodeApiKey(m.apiKey),
  }));
  fs.writeFileSync(DATA_FILE, JSON.stringify(encoded, null, 2), 'utf-8');
}

/**
 * 获取单个模型配置
 */
export function getModelById(id: string): StoredModelConfig | undefined {
  const models = loadModels();
  return models.find(m => m.id === id);
}

/**
 * 添加模型配置
 */
export function addModel(model: Omit<StoredModelConfig, 'id' | 'createdAt' | 'updatedAt'>): StoredModelConfig {
  const models = loadModels();
  const now = Date.now();
  const newModel: StoredModelConfig = {
    ...model,
    id: now.toString(),
    createdAt: now,
    updatedAt: now,
  };
  models.push(newModel);
  saveModels(models);
  return newModel;
}

/**
 * 更新模型配置
 */
export function updateModel(id: string, updates: Partial<StoredModelConfig>): StoredModelConfig | null {
  const models = loadModels();
  const index = models.findIndex(m => m.id === id);
  if (index === -1) return null;

  models[index] = {
    ...models[index],
    ...updates,
    id,
    updatedAt: Date.now(),
  };
  saveModels(models);
  return models[index];
}

/**
 * 删除模型配置
 */
export function deleteModel(id: string): boolean {
  const models = loadModels();
  const filtered = models.filter(m => m.id !== id);
  if (filtered.length === models.length) return false;
  saveModels(filtered);
  return true;
}

/**
 * Base64 编码 API Key
 */
function encodeApiKey(apiKey: string): string {
  return Buffer.from(apiKey, 'utf-8').toString('base64');
}

/**
 * Base64 解码 API Key
 */
function decodeApiKey(encoded: string): string {
  try {
    return Buffer.from(encoded, 'base64').toString('utf-8');
  } catch {
    return encoded;
  }
}
