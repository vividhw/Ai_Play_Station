/**
 * 游戏核心类型定义
 * 与前端类型保持一致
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
  provider: AIProvider;
  model: string;
  apiKey: string;
  apiUrl?: string;
  temperature?: number;
}

/** 玩家信息 */
export interface Player {
  id: string;
  name: string;
  avatar: string;
  type: PlayerType;
  role: Role | null;
  isAlive: boolean;
  seatNumber: number;
  modelConfig?: AIModelConfig;
  isReady: boolean;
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
  id: string;
  status: GameStatus;
  phase: GamePhase;
  round: number;
  players: Player[];
  votes: VoteRecord[];
  nightActions: NightAction[];
  messages: GameMessage[];
  winner?: Camp;
  currentSpeakerId?: string;
  currentActorId?: string;
}

/** 游戏配置 */
export interface GameConfig {
  playerCount: number;
  werewolfCount: number;
  prophetCount: number;
  witchCount: number;
  hunterCount: number;
  allowSpectate: boolean;
  speakTimeLimit: number;
  voteTimeLimit: number;
  nightTimeLimit: number;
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
  | 'speak' 
  | 'vote' 
  | 'kill' 
  | 'check' 
  | 'save' 
  | 'poison' 
  | 'shoot' 
  | 'pass';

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
