/**
 * AI Agent
 * 管理AI玩家的决策流程，包括提示词构建、记忆管理、响应解析
 */

import { IAIModelAdapter, AIModelAdapterFactory } from './AIModelAdapter';
import type { 
  Player, 
  Role, 
  GamePhase, 
  GameMessage, 
  AIDecisionRequest, 
  AIDecisionResponse,
  AIModelConfig,
  ActionType 
} from '../types/game';

/**
 * AI记忆
 */
interface AIMemory {
  /** 已确认的玩家身份 */
  knownRoles: Record<string, Role>;
  /** 怀疑度 (-10 ~ 10) */
  suspicions: Record<string, number>;
  /** 信任度 (-10 ~ 10) */
  trustLevels: Record<string, number>;
  /** 关键事件 */
  gameEvents: Array<{
    round: number;
    phase: GamePhase;
    event: string;
    targetId?: string;
  }>;
}

/**
 * AI Agent类
 */
export class AIAgent {
  private playerId: string;
  private playerName: string;
  private role: Role | null;
  private modelAdapter: IAIModelAdapter;
  private memory: AIMemory;
  private personality: string;
  
  constructor(
    playerId: string,
    playerName: string,
    modelConfig: AIModelConfig,
    personality: string = 'analytical'
  ) {
    this.playerId = playerId;
    this.playerName = playerName;
    this.role = null;
    this.modelAdapter = AIModelAdapterFactory.createAdapter(modelConfig);
    this.personality = personality;
    this.memory = {
      knownRoles: {},
      suspicions: {},
      trustLevels: {},
      gameEvents: [],
    };
  }
  
  /**
   * 设置角色
   */
  setRole(role: Role): void {
    this.role = role;
  }
  
  /**
   * 获取角色
   */
  getRole(): Role | null {
    return this.role;
  }
  
  /**
   * 获取玩家ID
   */
  getPlayerId(): string {
    return this.playerId;
  }
  
  /**
   * 获取玩家名称
   */
  getPlayerName(): string {
    return this.playerName;
  }
  
  /**
   * 更新记忆
   */
  updateMemory(event: {
    round: number;
    phase: GamePhase;
    event: string;
    targetId?: string;
  }): void {
    this.memory.gameEvents.push(event);
    
    // 更新怀疑度和信任度
    if (event.targetId) {
      // 根据事件类型更新
      if (event.event.includes('投票')) {
        this.memory.suspicions[event.targetId] = (this.memory.suspicions[event.targetId] || 0) + 1;
      }
    }
  }
  
  /**
   * 做出决策
   */
  async makeDecision(request: AIDecisionRequest): Promise<AIDecisionResponse> {
    if (!this.role) {
      return { action: 'pass' };
    }
    
    // 构建提示词
    const prompt = this.buildPrompt(request);
    
    try {
      // 调用AI模型
      const response = await this.modelAdapter.chat([
        { role: 'system', content: this.getSystemPrompt() },
        { role: 'user', content: prompt },
      ]);
      
      // 解析响应
      return this.parseResponse(response, request);
    } catch (error) {
      console.error('AI决策失败:', error);
      // 返回默认决策
      return this.getDefaultDecision(request);
    }
  }
  
  /**
   * 构建提示词
   */
  private buildPrompt(request: AIDecisionRequest): string {
    const { phase, alivePlayers, gameHistory, availableActions } = request;
    
    let prompt = `你正在玩狼人杀游戏。\n\n`;
    prompt += `你的角色是：${this.getRoleName(this.role!)}\n`;
    prompt += `你的阵营是：${this.getCampName(this.role!)}\n`;
    prompt += `你的昵称是：${this.playerName}\n\n`;
    
    prompt += `【游戏信息】\n`;
    prompt += `当前阶段：${this.getPhaseName(phase)}\n`;
    prompt += `当前轮次：第${request.gameHistory[request.gameHistory.length - 1]?.round || 1}轮\n\n`;
    
    prompt += `【存活玩家】\n`;
    alivePlayers.forEach(player => {
      const isSelf = player.id === this.playerId;
      prompt += `- ${player.name}${isSelf ? '（你）' : ''}\n`;
    });
    prompt += `\n`;
    
    prompt += `【游戏历史】\n`;
    const recentHistory = gameHistory.slice(-20);
    recentHistory.forEach(msg => {
      if (msg.playerName) {
        prompt += `${msg.playerName}: ${msg.content}\n`;
      } else {
        prompt += `[系统] ${msg.content}\n`;
      }
    });
    prompt += `\n`;
    
    prompt += `【你的记忆】\n`;
    this.memory.gameEvents.slice(-10).forEach(event => {
      prompt += `- ${event.event}\n`;
    });
    prompt += `\n`;
    
    prompt += `【可用行动】\n`;
    availableActions.forEach(action => {
      prompt += `- ${action.type}: ${action.description}\n`;
    });
    prompt += `\n`;
    
    prompt += `【性格特点】\n`;
    prompt += `${this.getPersonalityDescription()}\n\n`;
    
    prompt += `请根据以上信息做出决策。回复格式：\n`;
    prompt += `行动: [行动类型]\n`;
    prompt += `目标: [目标玩家名称（如果需要）]\n`;
    prompt += `理由: [你的推理过程]\n`;
    prompt += `发言: [如果是发言阶段，填写发言内容]\n`;
    
    return prompt;
  }
  
  /**
   * 获取系统提示词
   */
  private getSystemPrompt(): string {
    return `你是一个狼人杀游戏玩家。你需要根据游戏规则和你的角色做出最佳决策。

游戏规则：
1. 狼人阵营需要杀光所有好人或让狼人数量等于好人数量
2. 好人阵营需要找出所有狼人并投票处决
3. 白天可以发言和投票，夜晚不同角色有不同能力
4. 你需要隐藏自己的真实身份，同时找出其他人的身份

请用中文回复，保持简洁。`;
  }
  
  /**
   * 解析AI响应
   */
  private parseResponse(response: string, request: AIDecisionRequest): AIDecisionResponse {
    const lines = response.split('\n');
    let action: ActionType = 'pass';
    let target: string | undefined;
    let message: string | undefined;
    let reasoning: string | undefined;
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('行动:') || trimmed.startsWith('行动：')) {
        const actionStr = trimmed.split(/[:：]/)[1]?.trim().toLowerCase();
        if (actionStr && this.isValidAction(actionStr)) {
          action = actionStr as ActionType;
        }
      } else if (trimmed.startsWith('目标:') || trimmed.startsWith('目标：')) {
        const targetName = trimmed.split(/[:：]/)[1]?.trim();
        if (targetName) {
          const targetPlayer = request.alivePlayers.find(p => p.name === targetName);
          if (targetPlayer) {
            target = targetPlayer.id;
          }
        }
      } else if (trimmed.startsWith('发言:') || trimmed.startsWith('发言：')) {
        message = trimmed.split(/[:：]/)[1]?.trim();
      } else if (trimmed.startsWith('理由:') || trimmed.startsWith('理由：')) {
        reasoning = trimmed.split(/[:：]/)[1]?.trim();
      }
    }
    
    // 如果没有解析到行动，使用默认决策
    if (action === 'pass' && !target && !message) {
      return this.getDefaultDecision(request);
    }
    
    return { action, target, message, reasoning };
  }
  
  /**
   * 获取默认决策
   */
  private getDefaultDecision(request: AIDecisionRequest): AIDecisionResponse {
    const { phase, alivePlayers } = request;
    
    // 随机选择一个目标（排除自己）
    const otherPlayers = alivePlayers.filter(p => p.id !== this.playerId);
    const randomTarget = otherPlayers[Math.floor(Math.random() * otherPlayers.length)];
    
    switch (phase) {
      case 'night':
        if (this.role === 'werewolf') {
          return { action: 'kill', target: randomTarget?.id };
        } else if (this.role === 'prophet') {
          return { action: 'check', target: randomTarget?.id };
        }
        return { action: 'pass' };
        
      case 'daytime':
        return { 
          action: 'speak', 
          message: '我是好人，请大家相信我。' 
        };
        
      case 'voting':
        return { action: 'vote', target: randomTarget?.id };
        
      default:
        return { action: 'pass' };
    }
  }
  
  /**
   * 检查行动是否有效
   */
  private isValidAction(action: string): boolean {
    const validActions: ActionType[] = ['speak', 'vote', 'kill', 'check', 'save', 'poison', 'shoot', 'pass'];
    return validActions.includes(action as ActionType);
  }
  
  /**
   * 获取角色名称
   */
  private getRoleName(role: Role): string {
    const names: Record<string, string> = {
      werewolf: '狼人',
      prophet: '预言家',
      witch: '女巫',
      hunter: '猎人',
      villager: '平民',
    };
    return names[role] || role;
  }
  
  /**
   * 获取阵营名称
   */
  private getCampName(role: Role): string {
    return role === 'werewolf' ? '狼人阵营' : '好人阵营';
  }
  
  /**
   * 获取阶段名称
   */
  private getPhaseName(phase: GamePhase): string {
    const names: Record<string, string> = {
      waiting: '等待',
      assigning: '角色分配',
      night: '夜晚',
      daytime: '白天',
      voting: '投票',
      ended: '结束',
    };
    return names[phase] || phase;
  }
  
  /**
   * 获取性格描述
   */
  private getPersonalityDescription(): string {
    const descriptions: Record<string, string> = {
      aggressive: '激进型：积极发言，主动带节奏，敢于质疑他人',
      calm: '冷静型：理性分析，谨慎投票，不轻易表态',
      deceptive: '诡诈型：善于伪装，迷惑对手，演技高超',
      analytical: '分析型：逻辑严密，善于推理，注重证据',
      emotional: '感性型：情绪化发言，容易被带动，直觉敏锐',
    };
    return descriptions[this.personality] || descriptions.analytical;
  }
}
