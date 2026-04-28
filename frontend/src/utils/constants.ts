/**
 * 游戏常量定义
 */

import type { RoleConfig, GameConfig } from '../types/game';

/** 默认游戏配置 */
export const DEFAULT_GAME_CONFIG: GameConfig = {
  playerCount: 12,
  werewolfCount: 4,
  prophetCount: 1,
  witchCount: 1,
  hunterCount: 1,
  allowSpectate: true,
  speakTimeLimit: 120,
  voteTimeLimit: 30,
  nightTimeLimit: 60,
};

/** 角色配置 */
export const ROLE_CONFIGS: RoleConfig[] = [
  {
    role: 'werewolf',
    count: 4,
    camp: 'werewolf',
    description: '每晚可以杀害一名玩家，白天需要隐藏身份',
    abilities: ['夜间杀人', '白天伪装'],
  },
  {
    role: 'prophet',
    count: 1,
    camp: 'villager',
    description: '每晚可以查验一名玩家的阵营',
    abilities: ['夜间查验'],
  },
  {
    role: 'witch',
    count: 1,
    camp: 'villager',
    description: '拥有一瓶解药和一瓶毒药，可以救人或毒人',
    abilities: ['解药救人', '毒药杀人'],
  },
  {
    role: 'hunter',
    count: 1,
    camp: 'villager',
    description: '死亡时可以开枪带走一名玩家',
    abilities: ['死亡开枪'],
  },
  {
    role: 'villager',
    count: 5,
    camp: 'villager',
    description: '没有特殊能力，通过发言推理找出狼人',
    abilities: ['投票处决'],
  },
];

/** 角色显示名称 */
export const ROLE_NAMES: Record<string, string> = {
  werewolf: '狼人',
  prophet: '预言家',
  witch: '女巫',
  hunter: '猎人',
  villager: '平民',
};

/** 阵营显示名称 */
export const CAMP_NAMES: Record<string, string> = {
  werewolf: '狼人阵营',
  villager: '好人阵营',
};

/** 阶段显示名称 */
export const PHASE_NAMES: Record<string, string> = {
  waiting: '等待开始',
  assigning: '角色分配',
  night: '夜晚阶段',
  daytime: '白天阶段',
  voting: '投票阶段',
  ended: '游戏结束',
};

/** 角色颜色 */
export const ROLE_COLORS: Record<string, string> = {
  werewolf: 'text-role-werewolf',
  prophet: 'text-role-prophet',
  witch: 'text-role-witch',
  hunter: 'text-role-hunter',
  villager: 'text-role-villager',
};

/** 角色背景色 */
export const ROLE_BG_COLORS: Record<string, string> = {
  werewolf: 'bg-role-werewolf/20 border-role-werewolf/50',
  prophet: 'bg-role-prophet/20 border-role-prophet/50',
  witch: 'bg-role-witch/20 border-role-witch/50',
  hunter: 'bg-role-hunter/20 border-role-hunter/50',
  villager: 'bg-role-villager/20 border-role-villager/50',
};

/** AI模型提供商配置 */
export const AI_PROVIDERS = [
  { value: 'openai', label: 'OpenAI', models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'] },
  { value: 'anthropic', label: 'Anthropic', models: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'] },
  { value: 'qwen', label: '通义千问', models: ['qwen-turbo', 'qwen-plus', 'qwen-max'] },
  { value: 'wenxin', label: '文心一言', models: ['ernie-bot', 'ernie-bot-turbo'] },
  { value: 'glm', label: '智谱GLM', models: ['glm-4', 'glm-3-turbo'] },
  { value: 'ollama', label: 'Ollama', models: ['llama3', 'qwen2', 'mistral'] },
  { value: 'custom', label: '自定义', models: ['custom'] },
] as const;

/** AI性格预设 */
export const AI_PERSONALITIES = [
  { value: 'aggressive', label: '激进型', description: '积极发言，主动带节奏' },
  { value: 'calm', label: '冷静型', description: '理性分析，谨慎投票' },
  { value: 'deceptive', label: '诡诈型', description: '善于伪装，迷惑对手' },
  { value: 'analytical', label: '分析型', description: '逻辑严密，善于推理' },
  { value: 'emotional', label: '感性型', description: '情绪化发言，容易被带动' },
] as const;

/** 默认AI玩家配置 */
export const DEFAULT_AI_CONFIGS = [
  { name: 'AI-阿尔法', personality: 'analytical' },
  { name: 'AI-贝塔', personality: 'aggressive' },
  { name: 'AI-伽马', personality: 'calm' },
  { name: 'AI-德尔塔', personality: 'deceptive' },
  { name: 'AI-艾普西隆', personality: 'emotional' },
  { name: 'AI-泽塔', personality: 'analytical' },
  { name: 'AI-伊塔', personality: 'aggressive' },
  { name: 'AI-西塔', personality: 'calm' },
  { name: 'AI-约塔', personality: 'deceptive' },
  { name: 'AI-卡帕', personality: 'emotional' },
  { name: 'AI-拉姆达', personality: 'analytical' },
];

/** 头像颜色 */
export const AVATAR_COLORS = [
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-500',
  'bg-yellow-500',
  'bg-lime-500',
  'bg-green-500',
  'bg-emerald-500',
  'bg-teal-500',
  'bg-cyan-500',
  'bg-sky-500',
  'bg-blue-500',
  'bg-indigo-500',
  'bg-violet-500',
  'bg-purple-500',
  'bg-fuchsia-500',
  'bg-pink-500',
  'bg-rose-500',
];
