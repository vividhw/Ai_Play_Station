/**
 * 服务器入口文件
 * 初始化Express和Socket.IO服务
 */

import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { RoomManager } from './game/RoomManager';
import { AIAgent } from './ai/AIAgent';
import type { Player, Spectator, GameAction, ActionType } from './types/game';
import { v4 as uuidv4 } from 'uuid';
import * as ModelStorage from './storage/ModelStorage';

// 初始化应用
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// 中间件
app.use(cors());
app.use(express.json());

// 房间管理器
const roomManager = new RoomManager();

// 定期清理空闲房间
setInterval(() => {
  roomManager.cleanupIdleRooms();
}, 60000);

// ===== HTTP 路由 =====

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// ===== 模型配置 API =====

/** 获取所有模型配置 */
app.get('/api/models', (_req, res) => {
  try {
    const models = ModelStorage.loadModels();
    res.json({ success: true, models });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/** 获取单个模型配置 */
app.get('/api/models/:id', (req, res) => {
  try {
    const model = ModelStorage.getModelById(req.params.id);
    if (!model) {
      res.status(404).json({ success: false, error: '模型不存在' });
      return;
    }
    res.json({ success: true, model });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/** 添加模型配置 */
app.post('/api/models', (req, res) => {
  try {
    const { name, provider, model, apiKey, apiUrl, temperature, personality } = req.body;
    if (!name || !provider || !model || !apiKey) {
      res.status(400).json({ success: false, error: '缺少必填字段' });
      return;
    }
    const newModel = ModelStorage.addModel({
      name,
      provider,
      model,
      apiKey,
      apiUrl: apiUrl || '',
      temperature: temperature ?? 0.7,
      personality: personality || 'analytical',
    });
    res.json({ success: true, model: newModel });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/** 更新模型配置 */
app.put('/api/models/:id', (req, res) => {
  try {
    const updated = ModelStorage.updateModel(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ success: false, error: '模型不存在' });
      return;
    }
    res.json({ success: true, model: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/** 删除模型配置 */
app.delete('/api/models/:id', (req, res) => {
  try {
    const deleted = ModelStorage.deleteModel(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, error: '模型不存在' });
      return;
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取房间列表
app.get('/api/rooms', (req, res) => {
  const rooms = roomManager.getAllRooms().map(room => ({
    id: room.id,
    name: room.name,
    players: room.players.length,
    maxPlayers: room.maxPlayers,
    status: room.status,
    spectators: room.spectators.length,
  }));
  res.json({ rooms });
});

// ===== Socket.IO 事件处理 =====

io.on('connection', (socket) => {
  console.log('客户端连接:', socket.id);
  
  // ----- 房间操作 -----
  
  /**
   * 创建房间
   */
  socket.on('room:create', (data, callback) => {
    try {
      const { name, playerName, gameConfig, aiConfigs } = data;
      
      // 创建人类玩家
      const hostPlayer: Player = {
        id: uuidv4(),
        name: playerName || '房主',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${playerName}`,
        type: 'human',
        role: null,
        isAlive: true,
        seatNumber: 0,
        isReady: true, // 房主默认准备
        socketId: socket.id,
      };
      
      // 创建房间
      const room = roomManager.createRoom(name, hostPlayer.id, gameConfig, aiConfigs);
      console.log('房间创建 - hostId:', hostPlayer.id, '房主名称:', hostPlayer.name);
      
      // 房主加入房间
      roomManager.joinRoom(room.id, hostPlayer);
      console.log('房主加入房间 - 玩家列表:', room.players.map(p => ({ id: p.id, name: p.name, type: p.type })));
      
      // 加入Socket房间
      socket.join(room.id);
      
      console.log(`房间创建: ${room.id}`);
      
      callback({ success: true, roomId: room.id, room });
    } catch (error: any) {
      console.error('创建房间失败:', error);
      callback({ success: false, error: error.message });
    }
  });
  
  /**
   * 加入房间
   */
  socket.on('room:join', (data, callback) => {
    try {
      const { roomId, playerName, playerType } = data;
      
      const player: Player = {
        id: uuidv4(),
        name: playerName || '玩家',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${playerName}`,
        type: playerType as any,
        role: null,
        isAlive: true,
        seatNumber: 0,
        isReady: false,
        socketId: socket.id,
      };
      
      const room = roomManager.joinRoom(roomId, player);
      if (!room) {
        callback({ success: false, error: '房间不存在或已满' });
        return;
      }
      
      // 加入Socket房间
      socket.join(roomId);
      
      // 通知其他玩家
      socket.to(roomId).emit('player:joined', {
        player,
        message: `${player.name} 加入了房间`,
      });
      
      // 发送房间状态
      callback({ success: true, room });
      
      console.log(`玩家加入: ${player.name} -> ${roomId}`);
    } catch (error: any) {
      console.error('加入房间失败:', error);
      callback({ success: false, error: error.message });
    }
  });
  
  /**
   * 离开房间
   */
  socket.on('room:leave', (data) => {
    try {
      const { roomId } = data;
      
      // 查找玩家
      const room = roomManager.getRoom(roomId);
      if (!room) return;
      
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player) return;
      
      // 离开房间
      roomManager.leaveRoom(roomId, player.id);
      
      // 离开Socket房间
      socket.leave(roomId);
      
      // 通知其他玩家
      socket.to(roomId).emit('player:left', {
        playerId: player.id,
        message: `${player.name} 离开了房间`,
      });
      
      console.log(`玩家离开: ${player.name} -> ${roomId}`);
    } catch (error) {
      console.error('离开房间失败:', error);
    }
  });
  
  /**
   * 准备
   */
  socket.on('room:ready', (data) => {
    try {
      const { roomId, isReady } = data;
      
      const room = roomManager.getRoom(roomId);
      if (!room) return;
      
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player) return;
      
      roomManager.setPlayerReady(roomId, player.id, isReady);
      
      // 通知其他玩家
      io.to(roomId).emit('player:ready', {
        playerId: player.id,
        isReady,
      });
    } catch (error) {
      console.error('准备失败:', error);
    }
  });
  
  /**
   * 开始游戏
   * 通过 socket.id 动态匹配房间内的人类玩家，解决页面切换导致 socketId 变化的问题
   */
  socket.on('game:start', async (data, callback) => {
    try {
      const { roomId } = data;
      
      const room = roomManager.getRoom(roomId);
      if (!room) {
        callback({ success: false, error: '房间不存在' });
        return;
      }
      
      // 通过 socket.id 查找当前连接的人类玩家
      // 如果找不到，则更新第一个人类玩家的 socketId（页面切换后 socketId 会变）
      let player = room.players.find(p => p.socketId === socket.id && p.type === 'human');
      
      if (!player) {
        // socketId 可能因为页面切换而变化，尝试匹配第一个没有 socketId 或 socketId 不匹配的人类玩家
        player = room.players.find(p => p.type === 'human');
        if (player) {
          console.log('更新玩家 socketId:', player.name, '旧:', player.socketId, '新:', socket.id);
          player.socketId = socket.id;
        }
      }
      
      if (!player) {
        callback({ success: false, error: '没有人类玩家在房间中' });
        return;
      }
      
      // 开始游戏
      const gameState = await roomManager.startGame(roomId);
      if (!gameState) {
        callback({ success: false, error: '开始游戏失败，请检查人数是否足够（至少6人）' });
        return;
      }
      
      // 通知所有玩家游戏开始
      io.to(roomId).emit('game:started', {
        gameState,
        message: '游戏开始！',
      });
      
      // 发送角色信息给每个玩家
      gameState.players.forEach(p => {
        if (p.socketId) {
          const teammates = p.role === 'werewolf' 
            ? gameState.players.filter(other => other.role === 'werewolf' && other.id !== p.id).map(other => other.name)
            : undefined;
          
          io.to(p.socketId).emit('role:revealed', {
            role: p.role,
            camp: p.role === 'werewolf' ? 'werewolf' : 'villager',
            description: `你是${p.role}`,
            teammates,
          });
        }
      });
      
      // 启动AI决策循环
      startAIActionLoop(roomId);
      
      callback({ success: true });
      
      console.log(`游戏开始: ${roomId}`);
    } catch (error: any) {
      console.error('开始游戏失败:', error);
      callback({ success: false, error: error.message });
    }
  });
  
  /**
   * 玩家行动
   */
  socket.on('player:action', (data, callback) => {
    try {
      const { roomId, action, targetId, message } = data;
      
      const room = roomManager.getRoom(roomId);
      if (!room) {
        callback({ success: false, error: '房间不存在' });
        return;
      }
      
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player) {
        callback({ success: false, error: '玩家不在房间中' });
        return;
      }
      
      // 处理行动
      const success = roomManager.handlePlayerAction(roomId, player.id, action, targetId, message);
      
      if (success) {
        // 广播行动
        if (action === 'speak' && message) {
          io.to(roomId).emit('player:speak', {
            playerId: player.id,
            playerName: player.name,
            message,
            timestamp: Date.now(),
          });
        } else if (action === 'vote' && targetId) {
          const target = room.players.find(p => p.id === targetId);
          io.to(roomId).emit('player:voted', {
            voterId: player.id,
            voterName: player.name,
            targetId,
            targetName: target?.name || '未知',
          });
        }
        
        // 更新游戏状态
        const gameState = roomManager.getGameState(roomId);
        if (gameState) {
          io.to(roomId).emit('game:state', {
            roomId,
            players: gameState.players,
            spectators: room.spectators,
            status: gameState.status,
            phase: gameState.phase,
            round: gameState.round,
            currentActorId: gameState.currentActorId,
            currentSpeakerId: gameState.currentSpeakerId,
          });
        }
      }

      callback({ success });
    } catch (error: any) {
      console.error('玩家行动失败:', error);
      callback({ success: false, error: error.message });
    }
  });
  
  /**
   * 发送消息
   */
  socket.on('message:send', (data) => {
    try {
      const { roomId, content } = data;
      
      const room = roomManager.getRoom(roomId);
      if (!room) return;
      
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player) return;
      
      // 广播消息
      io.to(roomId).emit('player:speak', {
        playerId: player.id,
        playerName: player.name,
        message: content,
        timestamp: Date.now(),
      });
    } catch (error) {
      console.error('发送消息失败:', error);
    }
  });
  
  // ----- 观战操作 -----
  
  /**
   * 加入观战
   */
  socket.on('spectate:join', (data, callback) => {
    try {
      const { roomId, spectatorName } = data;
      
      const spectator: Spectator = {
        id: uuidv4(),
        name: spectatorName || '观战者',
        socketId: socket.id,
        joinedAt: Date.now(),
      };
      
      const room = roomManager.joinSpectate(roomId, spectator);
      if (!room) {
        callback({ success: false, error: '房间不存在或不允许观战' });
        return;
      }
      
      // 加入Socket房间
      socket.join(roomId);
      
      // 通知其他观战者
      socket.to(roomId).emit('spectator:joined', {
        spectator,
        count: room.spectators.length,
      });
      
      // 发送当前游戏状态
      const gameState = roomManager.getGameState(roomId);
      
      callback({ 
        success: true, 
        gameState: gameState || undefined,
      });
      
      console.log(`观战者加入: ${spectator.name} -> ${roomId}`);
    } catch (error: any) {
      console.error('加入观战失败:', error);
      callback({ success: false, error: error.message });
    }
  });
  
  /**
   * 离开观战
   */
  socket.on('spectate:leave', (data) => {
    try {
      const { roomId } = data;
      
      const room = roomManager.getRoom(roomId);
      if (!room) return;
      
      const spectator = room.spectators.find(s => s.socketId === socket.id);
      if (!spectator) return;
      
      roomManager.leaveSpectate(roomId, spectator.id);
      
      // 离开Socket房间
      socket.leave(roomId);
      
      // 通知其他观战者
      socket.to(roomId).emit('spectator:left', {
        spectatorId: spectator.id,
        count: room.spectators.length,
      });
      
      console.log(`观战者离开: ${spectator.name} -> ${roomId}`);
    } catch (error) {
      console.error('离开观战失败:', error);
    }
  });
  
  // ----- 其他操作 -----
  
  /**
   * 获取房间列表
   */
  socket.on('rooms:list', (callback) => {
    const rooms = roomManager.getAllRooms().map(room => ({
      id: room.id,
      name: room.name,
      players: room.players,
      spectators: room.spectators,
      maxPlayers: room.maxPlayers,
      status: room.status,
    }));
    
    callback({ rooms });
  });
  
  /**
   * 断开连接
   */
  socket.on('disconnect', () => {
    console.log('客户端断开连接:', socket.id);
    
    // 查找玩家所在的房间
    const rooms = roomManager.getAllRooms();
    for (const room of rooms) {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player) {
        roomManager.leaveRoom(room.id, player.id);
        socket.to(room.id).emit('player:left', {
          playerId: player.id,
          message: `${player.name} 离开了房间`,
        });
        break;
      }
      
      const spectator = room.spectators.find(s => s.socketId === socket.id);
      if (spectator) {
        roomManager.leaveSpectate(room.id, spectator.id);
        socket.to(room.id).emit('spectator:left', {
          spectatorId: spectator.id,
          count: room.spectators.length,
        });
        break;
      }
    }
  });
});

/**
 * AI行动循环
 * 持续监控游戏阶段变化，驱动AI玩家自动做出决策
 */
function startAIActionLoop(roomId: string) {
  // 跟踪已处理的轮次+阶段，避免重复处理
  let lastProcessedKey = '';

  const intervalId = setInterval(async () => {
    try {
      const room = roomManager.getRoom(roomId);
      if (!room) {
        clearInterval(intervalId);
        return;
      }

      const gameState = roomManager.getGameState(roomId);
      if (!gameState) {
        clearInterval(intervalId);
        return;
      }

      // 游戏结束时停止循环
      if (gameState.status === 'finished' || gameState.phase === 'ended') {
        // 发送最终状态
        io.to(roomId).emit('game:state', {
          roomId,
          players: gameState.players,
          spectators: room.spectators,
          status: gameState.status,
          phase: gameState.phase,
          round: gameState.round,
          currentActorId: gameState.currentActorId,
          currentSpeakerId: gameState.currentSpeakerId,
        });
        clearInterval(intervalId);
        return;
      }

      // 用轮次+阶段作为去重键，确保每个阶段只处理一次
      const phaseKey = `${gameState.round}-${gameState.phase}`;
      if (phaseKey === lastProcessedKey) {
        return; // 已处理过，跳过
      }
      lastProcessedKey = phaseKey;

      console.log(`AI循环: 开始处理 ${phaseKey}`);

      // 获取存活的AI玩家
      const aiPlayers = gameState.players.filter(
        p => p.type === 'ai' && p.isAlive
      );

      // 按角色排序：狼人 → 预言家 → 女巫 → 猎人 → 平民
      const roleOrder = ['werewolf', 'prophet', 'witch', 'hunter', 'villager'];
      aiPlayers.sort((a, b) => {
        const orderA = roleOrder.indexOf(a.role || 'villager');
        const orderB = roleOrder.indexOf(b.role || 'villager');
        return orderA - orderB;
      });

      for (const aiPlayer of aiPlayers) {
        const agent = roomManager.getAIAgent(aiPlayer.id);
        if (!agent || !aiPlayer.role) continue;

        // 检查该角色在当前阶段是否有可用的非pass行动
        const availableActions = getAvailableActions(aiPlayer.role, gameState.phase);
        const hasNonPassAction = availableActions.some(a => a.type !== 'pass');

        // 如果只有pass可用，跳到下一个玩家
        if (!hasNonPassAction) continue;

        // 构建决策请求
        const alivePlayers = gameState.players.filter(p => p.isAlive);
        const knownInfo = {
          checkedPlayers: {},
          ownRole: aiPlayer.role,
          teammates: aiPlayer.role === 'werewolf'
            ? alivePlayers
                .filter(p => p.role === 'werewolf' && p.id !== aiPlayer.id)
                .map(p => p.id)
            : undefined,
        };

        const request = {
          playerId: aiPlayer.id,
          role: aiPlayer.role,
          phase: gameState.phase,
          gameHistory: gameState.messages,
          alivePlayers,
          knownInfo,
          availableActions,
        };

        try {
          const decision = await agent.makeDecision(request);

          if (decision.action !== 'pass') {
            roomManager.handlePlayerAction(
              roomId,
              aiPlayer.id,
              decision.action,
              decision.target,
              decision.message
            );

            // 广播AI发言
            if (decision.action === 'speak' && decision.message) {
              io.to(roomId).emit('player:speak', {
                playerId: aiPlayer.id,
                playerName: aiPlayer.name,
                message: decision.message,
                timestamp: Date.now(),
              });
            }
          }

          // 更新AI记忆
          agent.updateMemory({
            round: gameState.round,
            phase: gameState.phase,
            event: `${decision.action}: ${decision.reasoning || ''}`,
            targetId: decision.target,
          });

          // 延迟让游戏更有节奏感
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
          console.error(`AI决策失败: ${aiPlayer.name}`, error);
        }
      }

      // 更新游戏状态到所有客户端
      const updatedState = roomManager.getGameState(roomId);
      if (updatedState) {
        io.to(roomId).emit('game:state', {
          roomId,
          players: updatedState.players,
          spectators: room.spectators,
          status: updatedState.status,
          phase: updatedState.phase,
          round: updatedState.round,
          currentActorId: updatedState.currentActorId,
          currentSpeakerId: updatedState.currentSpeakerId,
        });
      }
    } catch (error) {
      console.error('AI循环错误:', error);
    }
  }, 3000); // 每3秒检查一次阶段变化
}

/**
 * 获取可用行动
 */
function getAvailableActions(role: string, phase: string): GameAction[] {
  const actions: GameAction[] = [];

  if (phase === 'night') {
    switch (role) {
      case 'werewolf':
        actions.push({ type: 'kill' as ActionType, description: '选择要击杀的目标', targetRequired: true });
        break;
      case 'prophet':
        actions.push({ type: 'check' as ActionType, description: '选择要查验的玩家', targetRequired: true });
        break;
      case 'witch':
        actions.push({ type: 'save' as ActionType, description: '使用解药救人', targetRequired: false });
        actions.push({ type: 'poison' as ActionType, description: '使用毒药毒人', targetRequired: true });
        break;
    }
  } else if (phase === 'daytime') {
    actions.push({ type: 'speak' as ActionType, description: '发表你的观点', targetRequired: false });
  } else if (phase === 'voting') {
    actions.push({ type: 'vote' as ActionType, description: '投票处决一名玩家', targetRequired: true });
  }

  actions.push({ type: 'pass' as ActionType, description: '跳过', targetRequired: false });

  return actions;
}

// 启动服务器
const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
  console.log(`WebSocket 服务已启动`);
});
