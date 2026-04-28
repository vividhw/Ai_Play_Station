/**
 * 游戏状态管理 Store
 * 使用 Zustand 管理全局游戏状态
 */

import { create } from 'zustand';
import type { 
  GameState, 
  GameRoom, 
  Player, 
  GameMessage, 
  GamePhase,
  Spectator,
  ConnectionStatus 
} from '../types/game';

interface GameStore {
  // ===== 连接状态 =====
  connectionStatus: ConnectionStatus;
  setConnectionStatus: (status: ConnectionStatus) => void;
  
  // ===== 房间信息 =====
  currentRoom: GameRoom | null;
  setCurrentRoom: (room: GameRoom | null) => void;
  
  // ===== 游戏状态 =====
  gameState: GameState | null;
  setGameState: (state: GameState | null) => void;
  
  // ===== 玩家信息 =====
  currentPlayer: Player | null;
  setCurrentPlayer: (player: Player | null) => void;
  
  // ===== 消息列表 =====
  messages: GameMessage[];
  addMessage: (message: GameMessage) => void;
  setMessages: (messages: GameMessage[]) => void;
  
  // ===== 选中玩家 =====
  selectedPlayerId: string | null;
  setSelectedPlayerId: (id: string | null) => void;
  
  // ===== 当前阶段 =====
  currentPhase: GamePhase;
  setCurrentPhase: (phase: GamePhase) => void;
  
  // ===== 是否观战模式 =====
  isSpectator: boolean;
  setIsSpectator: (value: boolean) => void;
  
  // ===== 观战者列表 =====
  spectators: Spectator[];
  setSpectators: (spectators: Spectator[]) => void;
  
  // ===== 倒计时 =====
  countdown: number;
  setCountdown: (count: number) => void;
  
  // ===== 是否显示角色 =====
  showRole: boolean;
  setShowRole: (show: boolean) => void;
  
  // ===== 错误信息 =====
  error: string | null;
  setError: (error: string | null) => void;
  
  // ===== 加载状态 =====
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  
  // ===== 房间列表 =====
  roomList: GameRoom[];
  setRoomList: (rooms: GameRoom[]) => void;
  
  // ===== 重置状态 =====
  reset: () => void;
}

const initialState = {
  connectionStatus: 'disconnected' as ConnectionStatus,
  currentRoom: null,
  gameState: null,
  currentPlayer: null,
  messages: [],
  selectedPlayerId: null,
  currentPhase: 'waiting' as GamePhase,
  isSpectator: false,
  spectators: [],
  countdown: 0,
  showRole: false,
  error: null,
  isLoading: false,
  roomList: [],
};

export const useGameStore = create<GameStore>((set) => ({
  ...initialState,
  
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  
  setCurrentRoom: (room) => set({ currentRoom: room }),
  
  setGameState: (state) => set({ gameState: state }),
  
  setCurrentPlayer: (player) => set({ currentPlayer: player }),
  
  addMessage: (message) => set((state) => ({ 
    messages: [...state.messages, message] 
  })),
  
  setMessages: (messages) => set({ messages }),
  
  setSelectedPlayerId: (id) => set({ selectedPlayerId: id }),
  
  setCurrentPhase: (phase) => set({ currentPhase: phase }),
  
  setIsSpectator: (value) => set({ isSpectator: value }),
  
  setSpectators: (spectators) => set({ spectators }),
  
  setCountdown: (count) => set({ countdown: count }),
  
  setShowRole: (show) => set({ showRole: show }),
  
  setError: (error) => set({ error }),
  
  setIsLoading: (loading) => set({ isLoading: loading }),
  
  setRoomList: (rooms) => set({ roomList: rooms }),
  
  reset: () => set(initialState),
}));
