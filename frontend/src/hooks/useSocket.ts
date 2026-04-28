/**
 * Socket.IO 连接 Hook
 * 管理与服务端的实时通信
 */

import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useGameStore } from '../stores/gameStore';
import type { ServerToClientEvents, ClientToServerEvents } from '../types/socket';

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

export function useSocket() {
  const socketRef = useRef<GameSocket | null>(null);
  const store = useGameStore();
  
  // 获取 socket 实例
  const getSocket = useCallback(() => {
    if (!socketRef.current) {
      socketRef.current = io(SOCKET_URL, {
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });
      
      setupEventListeners(socketRef.current);
    }
    return socketRef.current;
  }, []);
  
  // 设置事件监听
  const setupEventListeners = (socket: GameSocket) => {
    // 连接事件
    socket.on('connect', () => {
      console.log('Socket 已连接');
      store.setConnectionStatus('connected');
      store.setError(null);
    });
    
    socket.on('disconnect', (reason) => {
      console.log('Socket 断开连接:', reason);
      store.setConnectionStatus('disconnected');
    });
    
    socket.on('connect_error', (error) => {
      console.error('Socket 连接错误:', error);
      store.setConnectionStatus('error');
      store.setError('连接服务器失败，请检查网络');
    });
    
    // 房间事件
    socket.on('room:state', (data) => {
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
      store.addMessage({
        id: Date.now().toString(),
        type: 'system',
        content: data.message,
        timestamp: Date.now(),
        round: store.gameState?.round || 0,
        phase: store.currentPhase,
      });
    });
    
    // 游戏事件
    socket.on('game:started', (data) => {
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
      store.addMessage(data);
    });
    
    socket.on('turn:player', (data) => {
      store.addMessage({
        id: Date.now().toString(),
        type: 'system',
        content: `轮到 ${data.playerName} 行动`,
        timestamp: Date.now(),
        round: store.gameState?.round || 0,
        phase: store.currentPhase,
      });
    });
    
    socket.on('role:revealed', (data) => {
      store.setShowRole(true);
    });
    
    // 观战事件
    socket.on('spectator:joined', (data) => {
      store.setSpectators([...store.spectators, data.spectator]);
    });
    
    socket.on('spectator:left', (data) => {
      store.setSpectators(store.spectators.filter(s => s.id !== data.spectatorId));
    });
    
    socket.on('spectator:count', (data) => {
      // 观战人数更新
    });
    
    socket.on('spectate:sync', (data) => {
      store.setGameState(data.gameState);
      store.setMessages(data.messages);
    });
    
    // 错误事件
    socket.on('error', (data) => {
      store.setError(data.message);
    });
  };
  
  // 连接 socket
  const connect = useCallback(() => {
    const socket = getSocket();
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }, [getSocket]);
  
  // 断开 socket
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  }, []);
  
  // 创建房间
  const createRoom = useCallback((data: {
    name: string;
    playerName: string;
    gameConfig: any;
    aiConfigs: any[];
  }) => {
    return new Promise<{ success: boolean; roomId?: string; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('room:create', data, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);
  
  // 加入房间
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
  
  // 离开房间
  const leaveRoom = useCallback((roomId: string) => {
    const socket = getSocket();
    socket.emit('room:leave', { roomId });
  }, [getSocket]);
  
  // 准备
  const setReady = useCallback((roomId: string, isReady: boolean) => {
    const socket = getSocket();
    socket.emit('room:ready', { roomId, isReady });
  }, [getSocket]);
  
  // 开始游戏
  const startGame = useCallback((roomId: string) => {
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('game:start', { roomId }, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);
  
  // 玩家行动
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
  
  // 发送消息
  const sendMessage = useCallback((roomId: string, content: string) => {
    const socket = getSocket();
    socket.emit('message:send', { roomId, content });
  }, [getSocket]);
  
  // 加入观战
  const spectateRoom = useCallback((roomId: string, spectatorName: string) => {
    return new Promise<{ success: boolean; gameState?: any; error?: string }>((resolve) => {
      const socket = getSocket();
      socket.emit('spectate:join', { roomId, spectatorName }, (response) => {
        resolve(response);
      });
    });
  }, [getSocket]);
  
  // 离开观战
  const leaveSpectate = useCallback((roomId: string) => {
    const socket = getSocket();
    socket.emit('spectate:leave', { roomId });
  }, [getSocket]);
  
  // 获取房间列表
  const getRoomList = useCallback(() => {
    return new Promise<any[]>((resolve) => {
      const socket = getSocket();
      socket.emit('rooms:list', (response) => {
        resolve(response.rooms);
      });
    });
  }, [getSocket]);
  
  // 清理
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);
  
  return {
    socket: socketRef.current,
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
