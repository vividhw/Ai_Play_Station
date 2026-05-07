/**
 * 游戏核心类型定义
 * 包含角色、玩家、游戏状态等所有游戏相关类型
 */

/** 玩家类型：人类或AI */
export type PlayerType = 'human' | 'ai';

/** 游戏阵营 */
export type Camp = 'werewolf' | 'villager';

/** 游戏角色 */
export type Role = 
  | 'werewolf'    // 狼人
  | 'prophet'     // 预言家
  | 'witch'       // 女巫
  | 'hunter'      // 猎人
  | 'villager';   // 平民

/** 游戏阶段 */
export type GamePhase = 
  | 'waiting'     // 等待开始
  | 'assigning'   // 角色分配
  | 'night'       // 夜晚阶段
  | 'daytime'     // 白天阶段
  | 'voting'      // 投票阶段
  | 'ended';      // 游戏结束

/** 游戏状态 */
export type GameStatus = 'idle' | 'running' | 'paused' | 'finished';

/** 连接状态 */
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'error';

/** AI模型提供商 */
export type AIProvider = 
  | 'openai' 
  | 'anthropic' 
  | 'qwen' 
  | 'wenxin' 
  | 'glm' 
  | 'ollama' 
  | 'custom';

/** AI模型配置 */
export interface AIModelConfig {
  /** 模型提供商 */
  provider: AIProvider;
  /** 模型名称 */
  model: string;
  /** API密钥 */
  apiKey: string;
  /** 自定义API地址（可选） */
  apiUrl?: string;
  /** 温度参数（可选） */
  temperature?: number;
}

/** 玩家信息 */
export interface Player {
  /** 玩家唯一ID */
  id: string;
  /** 玩家昵称 */
  name: string;
  /** 头像URL */
  avatar: string;
  /** 玩家类型 */
  type: PlayerType;
  /** 分配的角色 */
  role: Role | null;
  /** 是否存活 */
  isAlive: boolean;
  /** 座位号 */
  seatNumber: number;
  /** AI模型配置（仅AI玩家） */
  modelConfig?: AIModelConfig;
  /** 是否已准备 */
  isReady: boolean;
  /** Socket连接ID */
  socketId?: string;
}

/** 观战者 */
export interface Spectator {
  id: string;
  name: string;
  socketId: string;
  joinedAt: number;
}

/** 投票记录 */
export interface VoteRecord {
  voterId: string;
  targetId: string;
  round: number;
  timestamp: number;
}

/** 夜间行动 */
export interface NightAction {
  playerId: string;
  role: Role;
  action: 'kill' | 'check' | 'save' | 'poison';
  targetId?: string;
  result?: string;
  round: number;
}

/** 游戏消息 */
export interface GameMessage {
  id: string;
  type: 'system' | 'speak' | 'action' | 'vote' | 'death';
  playerId?: string;
  playerName?: string;
  content: string;
  timestamp: number;
  round: number;
  phase: GamePhase;
}

/** 游戏房间 */
export interface GameRoom {
  id: string;
  name: string;
  hostId: string;
  players: Player[];
  spectators: Spectator[];
  maxPlayers: number;
  status: GameStatus;
  gameState: GameState | null;
  createdAt: number;
  gameConfig: GameConfig;
}

/** 游戏状态 */
export interface GameState {
  /** 游戏ID */
  id: string;
  /** 当前状态 */
  status: GameStatus;
  /** 当前阶段 */
  phase: GamePhase;
  /** 当前轮次 */
  round: number;
  /** 玩家列表 */
  players: Player[];
  /** 投票记录 */
  votes: VoteRecord[];
  /** 夜间行动记录 */
  nightActions: NightAction[];
  /** 游戏消息 */
  messages: GameMessage[];
  /** 获胜阵营 */
  winner?: Camp;
  /** 当前发言玩家ID */
  currentSpeakerId?: string;
  /** 当前操作玩家ID */
  currentActorId?: string;
}

/** 游戏配置 */
export interface GameConfig {
  /** 玩家数量 */
  playerCount: number;
  /** 狼人数量 */
  werewolfCount: number;
  /** 预言家数量 */
  prophetCount: number;
  /** 女巫数量 */
  witchCount: number;
  /** 猎人数量 */
  hunterCount: number;
  /** 是否允许观战 */
  allowSpectate: boolean;
  /** 发言时间限制（秒） */
  speakTimeLimit: number;
  /** 投票时间限制（秒） */
  voteTimeLimit: number;
  /** 夜间行动时间限制（秒） */
  nightTimeLimit: number;
}

/** 角色配置 */
export interface RoleConfig {
  role: Role;
  count: number;
  camp: Camp;
  description: string;
  abilities: string[];
}

/** AI决策请求 */
export interface AIDecisionRequest {
  playerId: string;
  role: Role;
  phase: GamePhase;
  gameHistory: GameMessage[];
  alivePlayers: Player[];
  knownInfo: KnownInfo;
  availableActions: GameAction[];
}

/** AI决策响应 */
export interface AIDecisionResponse {
  action: ActionType;
  target?: string;
  message?: string;
  reasoning?: string;
}

/** 已知信息 */
export interface KnownInfo {
  checkedPlayers: Record<string, Camp>;
  ownRole: Role;
  teammates?: string[];
}

/** 游戏行动 */
export interface GameAction {
  type: ActionType;
  description: string;
  targetRequired: boolean;
  validTargets?: string[];
}

/** 行动类型 */
export type ActionType = 
  | 'speak'       // 发言
  | 'vote'        // 投票
  | 'kill'        // 狼人杀人
  | 'check'       // 预言家查验
  | 'save'        // 女巫救人
  | 'poison'      // 女巫毒人
  | 'shoot'       // 猎人开枪
  | 'pass';       // 跳过

/** 创建房间请求 */
export interface CreateRoomRequest {
  name: string;
  gameConfig: GameConfig;
  aiPlayers: AIPlayerConfig[];
}

/** AI玩家配置 */
export interface AIPlayerConfig {
  name: string;
  avatar: string;
  modelConfig: AIModelConfig;
  personality?: string;
}

/** 加入房间请求 */
export interface JoinRoomRequest {
  roomId: string;
  playerName: string;
  playerType: PlayerType;
}

/** 玩家行动请求 */
export interface PlayerActionRequest {
  roomId: string;
  playerId: string;
  action: ActionType;
  targetId?: string;
  message?: string;
}
