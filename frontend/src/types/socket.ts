/**
 * Socket.IO 事件类型定义
 * 定义服务端与客户端之间的所有通信事件
 */

import type { GameState, GameMessage, Player, Spectator, VoteRecord, NightAction } from './game';

// ==================== 服务端 → 客户端 事件 ====================

/** 连接成功 */
export interface ServerToClientEvents {
  /** 连接确认 */
  connect: () => void;
  
  /** 断开连接 */
  disconnect: (reason: string) => void;
  
  /** 连接错误 */
  connect_error: (error: Error) => void;
  
  // ----- 房间事件 -----
  
  /** 房间状态更新 */
  'room:state': (data: {
    roomId: string;
    players: Player[];
    spectators: Spectator[];
    status: string;
  }) => void;

  /** 游戏状态同步（服务端主动推送） */
  'game:state': (data: {
    roomId: string;
    players: Player[];
    spectators: Spectator[];
    status: string;
    phase: string;
    round: number;
    currentActorId?: string;
    currentSpeakerId?: string;
  }) => void;
  
  /** 玩家加入 */
  'player:joined': (data: {
    player: Player;
    message: string;
  }) => void;
  
  /** 玩家离开 */
  'player:left': (data: {
    playerId: string;
    message: string;
  }) => void;
  
  /** 玩家准备状态变化 */
  'player:ready': (data: {
    playerId: string;
    isReady: boolean;
  }) => void;
  
  // ----- 游戏事件 -----
  
  /** 游戏开始 */
  'game:started': (data: {
    gameState: GameState;
    message: string;
  }) => void;
  
  /** 阶段变化 */
  'phase:changed': (data: {
    phase: string;
    round: number;
    message: string;
    timeout?: number;
  }) => void;
  
  /** 玩家发言 */
  'player:speak': (data: {
    playerId: string;
    playerName: string;
    message: string;
    timestamp: number;
  }) => void;
  
  /** 玩家投票 */
  'player:voted': (data: {
    voterId: string;
    voterName: string;
    targetId: string;
    targetName: string;
  }) => void;
  
  /** 投票结果 */
  'vote:result': (data: {
    votes: VoteRecord[];
    eliminatedId?: string;
    eliminatedName?: string;
    isTie: boolean;
  }) => void;
  
  /** 夜间行动 */
  'night:action': (data: {
    action: NightAction;
    message: string;
  }) => void;
  
  /** 夜间结果 */
  'night:result': (data: {
    deaths: string[];
    messages: string[];
  }) => void;
  
  /** 玩家死亡 */
  'player:died': (data: {
    playerId: string;
    playerName: string;
    reason: string;
    canSpeak?: boolean;
  }) => void;
  
  /** 游戏结束 */
  'game:ended': (data: {
    winner: string;
    winnerName: string;
    players: Player[];
    messages: string[];
  }) => void;
  
  /** 游戏消息 */
  'game:message': (data: GameMessage) => void;
  
  /** 轮到玩家行动 */
  'turn:player': (data: {
    playerId: string;
    playerName: string;
    action: string;
    timeout: number;
  }) => void;
  
  /** 角色揭示（仅发给对应玩家） */
  'role:revealed': (data: {
    role: string;
    camp: string;
    description: string;
    teammates?: string[];
  }) => void;
  
  // ----- 观战事件 -----
  
  /** 观战者加入 */
  'spectator:joined': (data: {
    spectator: Spectator;
    count: number;
  }) => void;
  
  /** 观战者离开 */
  'spectator:left': (data: {
    spectatorId: string;
    count: number;
  }) => void;
  
  /** 观战人数更新 */
  'spectator:count': (data: {
    count: number;
  }) => void;
  
  /** 观战状态同步（观战者收到） */
  'spectate:sync': (data: {
    gameState: GameState;
    messages: GameMessage[];
  }) => void;
  
  // ----- 错误事件 -----
  
  /** 错误提示 */
  'error': (data: {
    code: string;
    message: string;
  }) => void;
}

// ==================== 客户端 → 服务端 事件 ====================

/** 客户端发送的事件 */
export interface ClientToServerEvents {
  // ----- 房间操作 -----
  
  /** 创建房间 */
  'room:create': (data: {
    name: string;
    playerName: string;
    gameConfig: any;
    aiConfigs: any[];
  }, callback: (response: { success: boolean; roomId?: string; error?: string }) => void) => void;
  
  /** 加入房间 */
  'room:join': (data: {
    roomId: string;
    playerName: string;
    playerType: string;
  }, callback: (response: { success: boolean; room?: any; error?: string }) => void) => void;
  
  /** 离开房间 */
  'room:leave': (data: {
    roomId: string;
  }) => void;
  
  /** 准备 */
  'room:ready': (data: {
    roomId: string;
    isReady: boolean;
  }) => void;
  
  /** 开始游戏 */
  'game:start': (data: {
    roomId: string;
  }, callback: (response: { success: boolean; error?: string }) => void) => void;
  
  // ----- 游戏操作 -----
  
  /** 玩家行动 */
  'player:action': (data: {
    roomId: string;
    action: string;
    targetId?: string;
    message?: string;
  }, callback: (response: { success: boolean; error?: string }) => void) => void;
  
  /** 发送消息 */
  'message:send': (data: {
    roomId: string;
    content: string;
  }) => void;
  
  // ----- 观战操作 -----
  
  /** 加入观战 */
  'spectate:join': (data: {
    roomId: string;
    spectatorName: string;
  }, callback: (response: { success: boolean; gameState?: any; error?: string }) => void) => void;
  
  /** 离开观战 */
  'spectate:leave': (data: {
    roomId: string;
  }) => void;
  
  // ----- 其他 -----
  
  /** 获取房间列表 */
  'rooms:list': (callback: (response: { rooms: any[] }) => void) => void;
  
  /** 心跳 */
  'ping': (callback: (timestamp: number) => void) => void;
}

// ==================== Socket 数据类型 ====================

/** Socket 连接配置 */
export interface SocketConfig {
  /** 服务器地址 */
  url: string;
  /** 是否自动连接 */
  autoConnect?: boolean;
  /** 重连次数 */
  reconnectionAttempts?: number;
  /** 重连延迟 */
  reconnectionDelay?: number;
  /** 认证信息 */
  auth?: {
    token?: string;
    playerId?: string;
  };
}

/** 连接状态 */
export type ConnectionStatus = 
  | 'connecting' 
  | 'connected' 
  | 'disconnected' 
  | 'reconnecting' 
  | 'error';
