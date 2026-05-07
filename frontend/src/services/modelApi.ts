/**
 * 模型配置 API 服务
 * 与后端 REST API 交互，替代 localStorage 存储
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

/** 模型配置接口 */
export interface ModelConfig {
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

/** 创建/更新模型配置的参数 */
export interface ModelConfigParams {
  name: string;
  provider: string;
  model: string;
  apiKey: string;
  apiUrl?: string;
  temperature?: number;
  personality?: string;
}

/**
 * 获取所有模型配置
 */
export async function fetchModels(): Promise<ModelConfig[]> {
  const res = await fetch(`${API_BASE}/models`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || '获取模型配置失败');
  return data.models;
}

/**
 * 获取单个模型配置
 */
export async function fetchModelById(id: string): Promise<ModelConfig> {
  const res = await fetch(`${API_BASE}/models/${id}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || '获取模型配置失败');
  return data.model;
}

/**
 * 添加模型配置
 */
export async function createModel(params: ModelConfigParams): Promise<ModelConfig> {
  const res = await fetch(`${API_BASE}/models`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || '添加模型配置失败');
  return data.model;
}

/**
 * 更新模型配置
 */
export async function updateModel(id: string, params: Partial<ModelConfigParams>): Promise<ModelConfig> {
  const res = await fetch(`${API_BASE}/models/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || '更新模型配置失败');
  return data.model;
}

/**
 * 删除模型配置
 */
export async function deleteModel(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/models/${id}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || '删除模型配置失败');
}
