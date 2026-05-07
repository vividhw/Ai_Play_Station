/**
 * 房间管理器
 * 管理所有游戏房间的创建、加入、离开等操作
 */

import { v4 as uuidv4 } from 'uuid';
import { GameEngine } from './GameEngine';
import { AIAgent } from '../ai/AIAgent';
import type { 
  GameRoom, 
  Player, 
  Spectator,
  GameConfig,
  AIPlayerConfig,
  GameState 
} from '../types/game';

/**
 * 房间管理器类
 */
export class RoomManager {
  private rooms: Map<string, GameRoom>;
  private gameEngines: Map<string, GameEngine>;
  private aiAgents: Map<string, AIAgent>;
  private playerRooms: Map<string, string>;
  
  constructor() {
    this.rooms = new Map();
    this.gameEngines = new Map();
    this.aiAgents = new Map();
    this.playerRooms = new Map();
  }
  
  /**
   * 创建房间
   */
  createRoom(
    name: string,
    hostId: string,
    gameConfig: GameConfig,
    aiConfigs: AIPlayerConfig[]
  ): GameRoom {
    const roomId = uuidv4();
    
    // 创建AI玩家
    const aiPlayers: Player[] = aiConfigs.map((aiConfig, index) => {
      const playerId = uuidv4();
      const player: Player = {
        id: playerId,
        name: aiConfig.name,
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${aiConfig.name}`,
        type: 'ai',
        role: null,
        isAlive: true,
        seatNumber: index + 1,
        modelConfig: aiConfig.modelConfig,
        isReady: true,
      };
      
      // 创建AI Agent
      const agent = new AIAgent(
        playerId,
        aiConfig.name,
        aiConfig.modelConfig,
        aiConfig.personality
      );
      this.aiAgents.set(playerId, agent);
      
      return player;
    });
    
    const room: GameRoom = {
      id: roomId,
      name: name || '新房間',
      hostId,
      players: aiPlayers,
      spectators: [],
      maxPlayers: gameConfig.playerCount,
      status: 'idle',
      gameState: null,
      createdAt: Date.now(),
      gameConfig,
    };
    
    this.rooms.set(roomId, room);
    
    return room;
  }
  
  /**
   * 获取房间
   */
  getRoom(roomId: string): GameRoom | undefined {
    return this.rooms.get(roomId);
  }
  
  /**
   * 获取所有房间
   */
  getAllRooms(): GameRoom[] {
    return Array.from(this.rooms.values());
  }
  
  /**
   * 加入房间
   */
  joinRoom(roomId: string, player: Player): GameRoom | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    
    // 检查房间是否已满
    if (room.players.length >= room.maxPlayers) {
      return null;
    }
    
    // 检查游戏是否已开始
    if (room.status === 'running') {
      return null;
    }
    
    // 设置座位号
    player.seatNumber = room.players.length + 1;
    // 只有非房主才设置为未准备
    if (player.id !== room.hostId) {
      player.isReady = false;
    }
    
    room.players.push(player);
    this.playerRooms.set(player.id, roomId);
    
    return room;
  }
  
  /**
   * 离开房间
   */
  leaveRoom(roomId: string, playerId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    // 从玩家列表中移除
    room.players = room.players.filter(p => p.id !== playerId);
    this.playerRooms.delete(playerId);
    
    // 如果房间为空，删除房间
    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      this.gameEngines.delete(roomId);
      return true;
    }
    
    // 如果房主离开，转让房主
    if (room.hostId === playerId && room.players.length > 0) {
      room.hostId = room.players[0].id;
    }
    
    return true;
  }
  
  /**
   * 加入观战
   */
  joinSpectate(roomId: string, spectator: Spectator): GameRoom | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    
    if (!room.gameConfig.allowSpectate) {
      return null;
    }
    
    room.spectators.push(spectator);
    
    return room;
  }
  
  /**
   * 离开观战
   */
  leaveSpectate(roomId: string, spectatorId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    room.spectators = room.spectators.filter(s => s.id !== spectatorId);
    
    return true;
  }
  
  /**
   * 设置玩家准备状态
   */
  setPlayerReady(roomId: string, playerId: string, isReady: boolean): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    const player = room.players.find(p => p.id === playerId);
    if (!player) return false;
    
    player.isReady = isReady;
    
    return true;
  }
  
  /**
   * 开始游戏
   */
  async startGame(roomId: string): Promise<GameState | null> {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    
    // 检查是否所有玩家都准备好了
    const humanPlayers = room.players.filter(p => p.type === 'human');
    console.log('人类玩家:', humanPlayers.length, '准备状态:', humanPlayers.map(p => ({ name: p.name, isReady: p.isReady })));
    if (humanPlayers.length > 0 && !humanPlayers.every(p => p.isReady)) {
      console.log('有玩家未准备');
      return null;
    }
    
    // 检查人数是否足够且为受支持的配置
    console.log('总人数:', room.players.length);
    const VALID_PLAYER_COUNTS = [6, 9, 12];
    if (!VALID_PLAYER_COUNTS.includes(room.players.length)) {
      console.log('不支持的玩家数量:', room.players.length);
      return null;
    }
    
    // 创建游戏引擎
    const engine = new GameEngine(room);
    this.gameEngines.set(roomId, engine);

    // 开始游戏（立即返回，夜晚阶段异步执行）
    const gameState = engine.start();
    
    // 更新房间状态
    room.status = 'running';
    room.gameState = gameState;
    
    // 为AI分配角色
    gameState.players.forEach(player => {
      if (player.type === 'ai') {
        const agent = this.aiAgents.get(player.id);
        if (agent && player.role) {
          agent.setRole(player.role);
        }
      }
    });
    
    return gameState;
  }
  
  /**
   * 处理玩家行动
   */
  handlePlayerAction(
    roomId: string,
    playerId: string,
    action: string,
    targetId?: string,
    message?: string
  ): boolean {
    const engine = this.gameEngines.get(roomId);
    if (!engine) return false;

    return engine.handleAction(playerId, action, targetId, message);
  }

  /**
   * 通知游戏引擎有玩家行动（用于唤醒夜间等待）
   */
  notifyEngineAction(roomId: string): void {
    const engine = this.gameEngines.get(roomId);
    if (engine) {
      engine.notifyAction();
    }
  }
  
  /**
   * 获取游戏状态
   */
  getGameState(roomId: string): GameState | null {
    const engine = this.gameEngines.get(roomId);
    if (!engine) return null;
    
    return engine.getState();
  }
  
  /**
   * 获取AI Agent
   */
  getAIAgent(playerId: string): AIAgent | undefined {
    return this.aiAgents.get(playerId);
  }
  
  /**
   * 获取玩家所在房间
   */
  getPlayerRoom(playerId: string): string | undefined {
    return this.playerRooms.get(playerId);
  }
  
  /**
   * 删除房间
   */
  deleteRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    // 清理玩家房间映射
    room.players.forEach(player => {
      this.playerRooms.delete(player.id);
      this.aiAgents.delete(player.id);
    });
    
    this.rooms.delete(roomId);
    this.gameEngines.delete(roomId);
    
    return true;
  }
  
  /**
   * 清理空闲房间
   */
  cleanupIdleRooms(maxIdleTime: number = 3600000): void {
    const now = Date.now();
    
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.status === 'finished' || now - room.createdAt > maxIdleTime) {
        this.deleteRoom(roomId);
      }
    }
  }
}
