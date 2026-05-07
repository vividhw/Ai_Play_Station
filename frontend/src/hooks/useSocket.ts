/**
 * Socket.IO 连接 Hook
 * 管理与服务端的实时通信
 * 使用模块级单例，避免页面切换时断开重连导致 socketId 变化
 */

import { useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useGameStore } from '../stores/gameStore';
import type { ServerToClientEvents, ClientToServerEvents } from '../types/socket';

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

/** 模块级单例 Socket 实例 */
let socketInstance: GameSocket | null = null;
/** 标记是否已设置全局事件监听 */
let listenersInitialized = false;

/**
 * 获取单例 Socket 实例
 */
function getSocketInstance(): GameSocket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socketInstance;
}

/**
 * 设置全局事件监听（只执行一次）
 */
function setupGlobalListeners(socket: GameSocket) {
  if (listenersInitialized) return;
  listenersInitialized = true;

  socket.on('connect', () => {
    console.log('Socket 已连接, id:', socket.id);
    const store = useGameStore.getState();
    store.setConnectionStatus('connected');
    store.setError(null);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket 断开连接:', reason);
    const store = useGameStore.getState();
    store.setConnectionStatus('disconnected');
  });

  socket.on('connect_error', (error) => {
    console.error('Socket 连接错误:', error);
    const store = useGameStore.getState();
    store.setConnectionStatus('error');
    store.setError('连接服务器失败，请检查网络');
  });

  socket.on('room:state', (data) => {
    const store = useGameStore.getState();
    if (store.currentRoom) {
      store.setCurrentRoom({
        ...store.currentRoom,
        players: data.players,
        spectators: data.spectators,
        status: data.status as any,
      });
    }
  });

  socket.on('game:state', (data) => {
    const store = useGameStore.getState();
    if (store.gameState) {
      store.setGameState({
        ...store.gameState,
        players: data.players,
        status: data.status as any,
        phase: data.phase as any,
        round: data.round,
        currentActorId: data.currentActorId,
        currentSpeakerId: data.currentSpeakerId,
      });
      store.setCurrentPhase(data.phase as any);
      store.setSpectators(data.spectators);
    }
    // 同时更新房间信息
    if (store.currentRoom) {
      store.setCurrentRoom({
        ...store.currentRoom,
        players: data.players,
        spectators: data.spectators,
        status: data.status as any,
      });
    }
  });

  socket.on('player:joined', (data) => {
    const store = useGameStore.getState();
    store.addMessage({
      id: Date.now().toString(),
      type: 'system',
      content: data.message,
      timestamp: Date.now(),
      round: store.gameState?.round || 0,
      phase: store.currentPhase,
    });
  });

  socket.on('player:left', (data) => {
    const store = useGameStore.getState();
    store.addMessage({
      id: Date.now().toString(),
      type: 'system',
      content: data.message,
      timestamp: Date.now(),
      round: store.gameState?.round || 0,
      phase: store.currentPhase,
    });
  });

  socket.on('game:started', (data) => {
    const store = useGameStore.getState();
    store.setGameState(data.gameState);
    store.setCurrentPhase(data.gameState.phase);
    store.addMessage({
      id: Date.now().toString(),
      type: 'system',
      content: data.message,
      timestamp: Date.now(),
      round: 1,
      phase: 'night',
    });
  });

  socket.on('phase:changed', (data) => {
    const store = useGameStore.getState();
    store.setCurrentPhase(data.phase as any);
    store.addMessage({
      id: Date.now().toString(),
      type: 'system',
      content: data.message,
      timestamp: Date.now(),
      round: data.round,
      phase: data.phase as any,
    });
  });

  socket.on('player:speak', (data) => {
    const store = useGameStore.getState();
    store.addMessage({
      id: Date.now().toString(),
      type: 'speak',
      playerId: data.playerId,
      playerName: data.playerName,
      content: data.message,
      timestamp: data.timestamp,
      round: store.gameState?.round || 0,
      phase: store.currentPhase,
    });
  });

  socket.on('player:voted', (data) => {
    const store = useGameStore.getState();
    store.addMessage({
      id: Date.now().toString(),
      type: 'vote',
      playerId: data.voterId,
      playerName: data.voterName,
      content: `投票给 ${data.targetName}`,
      timestamp: Date.now(),
      round: store.gameState?.round || 0,
      phase: store.currentPhase,
    });
  });

  socket.on('vote:result', (data) => {
    const store = useGameStore.getState();
    const content = data.isTie
      ? '投票平局，无人被处决'
      : `${data.eliminatedName} 被投票处决`;
    store.addMessage({
      id: Date.now().toString(),
      type: 'system',
      content,
      timestamp: Date.now(),
      round: store.gameState?.round || 0,
      phase: store.currentPhase,
    });
  });

  socket.on('night:result', (data) => {
    const store = useGameStore.getState();
    data.messages.forEach((msg) => {
      store.addMessage({
        id: Date.now().toString(),
        type: 'system',
        content: msg,
        timestamp: Date.now(),
        round: store.gameState?.round || 0,
        phase: store.currentPhase,
      });
    });
  });

  socket.on('player:died', (data) => {
    const store = useGameStore.getState();
    store.addMessage({
      id: Date.now().toString(),
      type: 'death',
      playerId: data.playerId,
      playerName: data.playerName,
      content: `${data.playerName} ${data.reason}`,
      timestamp: Date.now(),
      round: store.gameState?.round || 0,
      phase: store.currentPhase,
    });
  });

  socket.on('game:ended', (data) => {
    const store = useGameStore.getState();
    store.addMessage({
      id: Date.now().toString(),
      type: 'system',
      content: `游戏结束！${data.winnerName} 获胜！`,
      timestamp: Date.now(),
      round: store.gameState?.round || 0,
      phase: 'ended',
    });
  });

  socket.on('game:message', (data) => {
    const store = useGameStore.getState();
    store.addMessage(data);
  });

  socket.on('turn:player', (data) => {
    const store = useGameStore.getState();
    store.addMessage({
      id: Date.now().toString(),
      type: 'system',
      content: `轮到 ${data.playerName} 行动`,
      timestamp: Date.now(),
      round: store.gameState?.round || 0,
      phase: store.currentPhase,
    });
  });

  socket.on('role:revealed', () => {
    const store = useGameStore.getState();
    store.setShowRole(true);
  });

  socket.on('spectator:joined', (data) => {
    const store = useGameStore.getState();
    store.setSpectators([...store.spectators, data.spectator]);
  });

  socket.on('spectator:left', (data) => {
    const store = useGameStore.getState();
    store.setSpectators(store.spectators.filter(s => s.id !== data.spectatorId));
  });

  socket.on('spectator:count', () => {});

  socket.on('spectate:sync', (data) => {
    const store = useGameStore.getState();
    store.setGameState(data.gameState);
    store.setMessages(data.messages);
  });

  socket.on('error', (data) => {
    const store = useGameStore.getState();
    store.setError(data.message);
  });
}

export function useSocket() {
  /** 获取单例 Socket */
  const getSocket = useCallback(() => {
    const socket = getSocketInstance();
    setupGlobalListeners(socket);
    return socket;
  }, []);

  /** 连接 Socket */
  const connect = useCallback(() => {
    const socket = getSocket();
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }, [getSocket]);

  /** 断开 Socket（仅在用户主动退出时调用） */
  const disconnect = useCallback(() => {
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
      listenersInitialized = false;
    }
  }, []);

  /** 创建房间 */
  const createRoom = useCallback((data: {
    name: string;
    playerName: string;
    gameConfig: any;
    aiConfigs: any[];
  }) => {
    return new Promise<{ success: boolean; roomId?: string; room?: any; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('room:create', data, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);

  /** 加入房间 */
  const joinRoom = useCallback((data: {
    roomId: string;
    playerName: string;
    playerType: string;
  }) => {
    return new Promise<{ success: boolean; room?: any; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('room:join', data, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);

  /** 离开房间 */
  const leaveRoom = useCallback((roomId: string) => {
    const socket = getSocket();
    socket.emit('room:leave', { roomId });
  }, [getSocket]);

  /** 准备 */
  const setReady = useCallback((roomId: string, isReady: boolean) => {
    const socket = getSocket();
    socket.emit('room:ready', { roomId, isReady });
  }, [getSocket]);

  /** 开始游戏 */
  const startGame = useCallback((roomId: string) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('game:start', { roomId }, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);

  /** 玩家行动 */
  const playerAction = useCallback((data: {
    roomId: string;
    action: string;
    targetId?: string;
    message?: string;
  }) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('player:action', data, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);

  /** 发送消息 */
  const sendMessage = useCallback((roomId: string, content: string) => {
    const socket = getSocket();
    socket.emit('message:send', { roomId, content });
  }, [getSocket]);

  /** 加入观战 */
  const spectateRoom = useCallback((roomId: string, spectatorName: string) => {
    return new Promise<{ success: boolean; gameState?: any; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('spectate:join', { roomId, spectatorName }, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);

  /** 离开观战 */
  const leaveSpectate = useCallback((roomId: string) => {
    const socket = getSocket();
    socket.emit('spectate:leave', { roomId });
  }, [getSocket]);

  /** 获取房间列表 */
  const getRoomList = useCallback(() => {
    return new Promise<any[]>((resolve) => {
      const socket = getSocket();
      socket.emit('rooms:list', (response) => {
        resolve(response.rooms);
      });
    });
  }, [getSocket]);

  return {
    socket: socketInstance,
    connect,
    disconnect,
    createRoom,
    joinRoom,
    leaveRoom,
    setReady,
    startGame,
    playerAction,
    sendMessage,
    spectateRoom,
    leaveSpectate,
    getRoomList,
  };
}
