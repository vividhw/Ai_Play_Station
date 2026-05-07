/**
 * 游戏引擎
 * 管理游戏状态、阶段转换、胜负判定
 */

import { v4 as uuidv4 } from 'uuid';
import type { 
  GameState, 
  GameRoom, 
  Player, 
  Role, 
  Camp,
  GamePhase,
  GameStatus,
  GameConfig,
  GameMessage,
  VoteRecord,
  NightAction,
  AIPlayerConfig 
} from '../types/game';

/** 角色配置 */
const ROLE_DISTRIBUTION: Record<number, Role[]> = {
  6: ['werewolf', 'werewolf', 'prophet', 'witch', 'villager', 'villager'],
  9: ['werewolf', 'werewolf', 'werewolf', 'prophet', 'witch', 'hunter', 'villager', 'villager', 'villager'],
  12: ['werewolf', 'werewolf', 'werewolf', 'werewolf', 'prophet', 'witch', 'hunter', 'villager', 'villager', 'villager', 'villager', 'villager'],
};

/** 获取角色阵营 */
function getRoleCamp(role: Role): Camp {
  return role === 'werewolf' ? 'werewolf' : 'villager';
}

/**
 * 游戏引擎类
 */
export class GameEngine {
  private gameState: GameState;
  private room: GameRoom;
  private pendingResolve: (() => void) | null = null;

  // 女巫药水使用追踪
  private witchHasAntidote = true;
  private witchHasPoison = true;

  // 夜间死亡的猎人（白天公布死亡时触发开枪）
  private pendingHunterDeaths: string[] = [];

  // 最大轮次限制，防止无限平局
  private static readonly MAX_ROUNDS = 25;

  constructor(room: GameRoom) {
    this.room = room;
    this.gameState = this.createInitialState();
  }
  
  /**
   * 创建初始游戏状态
   */
  private createInitialState(): GameState {
    return {
      id: uuidv4(),
      status: 'idle' as GameStatus,
      phase: 'waiting' as GamePhase,
      round: 0,
      players: [...this.room.players],
      votes: [],
      nightActions: [],
      messages: [],
      winner: undefined,
    };
  }
  
  /**
   * 获取当前游戏状态
   */
  getState(): GameState {
    return { ...this.gameState };
  }
  
  /**
   * 开始游戏
   * 初始化后立即返回，夜晚阶段异步执行（由计时器和AI循环驱动）
   */
  start(): GameState {
    // 分配角色
    this.assignRoles();

    // 更新状态
    this.gameState.status = 'running';
    this.gameState.phase = 'night';
    this.gameState.round = 1;

    // 添加系统消息
    this.addSystemMessage('游戏开始！第1轮夜晚降临。');

    // 异步启动夜晚阶段（不阻塞返回）
    this.startNightPhase();

    return this.getState();
  }
  
  /**
   * 分配角色
   */
  private assignRoles(): void {
    const playerCount = this.gameState.players.length;
    const roles = ROLE_DISTRIBUTION[playerCount] || ROLE_DISTRIBUTION[12];
    
    // 随机打乱角色
    const shuffledRoles = this.shuffleArray([...roles]);
    
    // 分配角色
    this.gameState.players.forEach((player, index) => {
      player.role = shuffledRoles[index];
    });
    
    // 添加系统消息
    this.addSystemMessage('角色已分配，请查看你的身份。');
  }
  
  /**
   * 开始夜晚阶段
   */
  private async startNightPhase(): Promise<void> {
    this.gameState.phase = 'night';
    this.addSystemMessage(`第${this.gameState.round}轮夜晚，请闭眼。`);
    
    // 按顺序执行夜间行动
    await this.processNightActions();
  }
  
  /**
   * 处理夜间行动
   */
  private async processNightActions(): Promise<void> {
    const alivePlayers = this.gameState.players.filter(p => p.isAlive);
    const nightActions: NightAction[] = [];
    
    // 1. 狼人行动
    const werewolves = alivePlayers.filter(p => p.role === 'werewolf');
    if (werewolves.length > 0) {
      this.gameState.currentActorId = werewolves[0].id;
      this.addSystemMessage('狼人请睁眼，选择要击杀的目标。');
      
      // 等待狼人行动（AI自动处理）
      await this.waitForAction('kill', 30000);
    }
    
    // 2. 预言家行动
    const prophet = alivePlayers.find(p => p.role === 'prophet');
    if (prophet) {
      this.gameState.currentActorId = prophet.id;
      this.addSystemMessage('预言家请睁眼，选择要查验的玩家。');
      
      await this.waitForAction('check', 30000);
    }
    
    // 3. 女巫行动（仅在还有药水时）
    const witch = alivePlayers.find(p => p.role === 'witch');
    if (witch && (this.witchHasAntidote || this.witchHasPoison)) {
      this.gameState.currentActorId = witch.id;
      const options: string[] = [];
      if (this.witchHasAntidote) options.push('解药');
      if (this.witchHasPoison) options.push('毒药');
      this.addSystemMessage(`女巫请睁眼，你还有${options.join('和')}，请选择行动。`);

      await this.waitForAction('save', 30000);
    }
    
    // 处理夜晚结果
    this.processNightResult();
    
    // 切换到白天
    this.startDayPhase();
  }
  
  /**
   * 处理夜晚结果
   */
  private processNightResult(): void {
    const deaths: string[] = [];

    // 处理狼人击杀
    const killAction = this.gameState.nightActions.find(
      a => a.action === 'kill' && a.round === this.gameState.round
    );

    if (killAction) {
      const target = this.gameState.players.find(p => p.id === killAction.targetId);
      if (target && target.isAlive) {
        // 检查女巫是否救人（仅在解药可用时）
        const saveAction = this.witchHasAntidote
          ? this.gameState.nightActions.find(
              a => a.action === 'save' && a.round === this.gameState.round
            )
          : undefined;

        if (!saveAction) {
          target.isAlive = false;
          deaths.push(target.id);
          this.addDeathMessage(target.name, '被狼人杀害');
        } else {
          this.witchHasAntidote = false;
          this.addSystemMessage('女巫使用解药救活了被狼人袭击的玩家。');
        }
      }
    }

    // 处理女巫毒药（仅在毒药可用时）
    const poisonAction = this.witchHasPoison
      ? this.gameState.nightActions.find(
          a => a.action === 'poison' && a.round === this.gameState.round
        )
      : undefined;

    if (poisonAction) {
      this.witchHasPoison = false;
      const target = this.gameState.players.find(p => p.id === poisonAction.targetId);
      if (target && target.isAlive) {
        target.isAlive = false;
        deaths.push(target.id);
        this.addDeathMessage(target.name, '被女巫毒死');
      }
    }

    // 记录夜间死亡的猎人（在天亮时触发开枪）
    for (const deadId of deaths) {
      const deadPlayer = this.gameState.players.find(p => p.id === deadId);
      if (deadPlayer && deadPlayer.role === 'hunter') {
        this.pendingHunterDeaths.push(deadId);
      }
    }

    // 检查游戏是否结束
    if (this.checkGameEnd()) {
      return;
    }

    // 清除当前行动者
    this.gameState.currentActorId = undefined;
  }
  
  /**
   * 开始白天阶段
   */
  private startDayPhase(): void {
    this.gameState.phase = 'daytime';
    this.addSystemMessage(`第${this.gameState.round}轮白天，天亮了。`);

    // 公布死亡信息
    const deadPlayers = this.gameState.players.filter(p => !p.isAlive);
    if (deadPlayers.length > 0) {
      const latestDead = deadPlayers[deadPlayers.length - 1];
      this.addSystemMessage(`昨晚，${latestDead.name} 死亡。`);
    } else {
      this.addSystemMessage('昨晚是平安夜，无人死亡。');
    }

    // 处理夜间死亡的猎人开枪
    for (const hunterId of this.pendingHunterDeaths) {
      this.processHunterShoot(hunterId);
    }
    this.pendingHunterDeaths = [];
    
    // 开始发言
    this.startSpeaking();
  }
  
  /**
   * 开始发言阶段
   */
  private startSpeaking(): void {
    const alivePlayers = this.gameState.players.filter(p => p.isAlive);
    
    // 按座位顺序发言
    let currentIndex = 0;
    
    const processNextSpeaker = () => {
      if (currentIndex >= alivePlayers.length) {
        // 发言结束，进入投票
        this.startVoting();
        return;
      }
      
      const speaker = alivePlayers[currentIndex];
      this.gameState.currentSpeakerId = speaker.id;
      this.addSystemMessage(`轮到 ${speaker.name} 发言。`);
      
      currentIndex++;
      
      // 设置发言超时
      setTimeout(processNextSpeaker, this.room.gameConfig.speakTimeLimit * 1000);
    };
    
    processNextSpeaker();
  }
  
  /**
   * 开始投票阶段
   */
  private startVoting(): void {
    this.gameState.phase = 'voting';
    this.gameState.currentSpeakerId = undefined;
    this.addSystemMessage('发言结束，请投票选出要处决的玩家。');
    
    // 设置投票超时
    setTimeout(() => {
      this.processVoteResult();
    }, this.room.gameConfig.voteTimeLimit * 1000);
  }
  
  /**
   * 处理投票结果
   */
  private processVoteResult(): void {
    const votes = this.gameState.votes.filter(v => v.round === this.gameState.round);
    
    if (votes.length === 0) {
      this.addSystemMessage('无人投票，跳过处决。');
      this.nextRound();
      return;
    }
    
    // 统计票数
    const voteCount: Record<string, number> = {};
    votes.forEach(vote => {
      voteCount[vote.targetId] = (voteCount[vote.targetId] || 0) + 1;
    });
    
    // 找出最高票
    let maxVotes = 0;
    let maxTargetId = '';
    let isTie = false;
    
    for (const [targetId, count] of Object.entries(voteCount)) {
      if (count > maxVotes) {
        maxVotes = count;
        maxTargetId = targetId;
        isTie = false;
      } else if (count === maxVotes) {
        isTie = true;
      }
    }
    
    if (isTie || !maxTargetId) {
      this.addSystemMessage('投票平局，无人被处决。');
    } else {
      const target = this.gameState.players.find(p => p.id === maxTargetId);
      if (target) {
        target.isAlive = false;
        this.addDeathMessage(target.name, '被投票处决');
        
        // 检查猎人
        if (target.role === 'hunter') {
          this.processHunterShoot(target.id);
        }
      }
    }
    
    // 检查游戏是否结束
    if (this.checkGameEnd()) {
      return;
    }
    
    // 进入下一轮
    this.nextRound();
  }
  
  /**
   * 处理猎人开枪
   */
  private processHunterShoot(hunterId: string): void {
    const hunter = this.gameState.players.find(p => p.id === hunterId);
    if (!hunter) return;

    const alivePlayers = this.gameState.players.filter(
      p => p.isAlive && p.id !== hunterId
    );
    if (alivePlayers.length === 0) return;

    // 随机选择一个目标
    const target = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
    target.isAlive = false;
    this.addDeathMessage(target.name, '被猎人开枪带走');
    this.addSystemMessage(`猎人 ${hunter.name} 开枪带走了 ${target.name}。`);
  }

  /**
   * 进入下一轮
   */
  private nextRound(): void {
    this.gameState.round++;

    // 最大轮次检查，防止无限平局
    if (this.gameState.round > GameEngine.MAX_ROUNDS) {
      this.gameState.status = 'finished';
      this.gameState.phase = 'ended';
      this.addSystemMessage(`游戏达到最大轮次（${GameEngine.MAX_ROUNDS}轮），游戏结束。`);
      // 判定胜利方：存活狼人数 >= 存活好人数 → 狼人赢，否则好人赢
      const alive = this.gameState.players.filter(p => p.isAlive);
      const aliveWolves = alive.filter(p => p.role === 'werewolf');
      const aliveGood = alive.filter(p => p.role !== 'werewolf');
      this.gameState.winner = aliveWolves.length >= aliveGood.length ? 'werewolf' : 'villager';
      const winnerName = this.gameState.winner === 'werewolf' ? '狼人阵营' : '好人阵营';
      this.addSystemMessage(`游戏结束！${winnerName} 获胜！`);
      return;
    }

    this.gameState.votes = [];
    this.gameState.currentActorId = undefined;

    // 检查游戏是否结束
    if (this.checkGameEnd()) {
      return;
    }

    // 进入夜晚
    this.startNightPhase();
  }
  
  /**
   * 检查游戏是否结束
   */
  private checkGameEnd(): boolean {
    const alivePlayers = this.gameState.players.filter(p => p.isAlive);
    const aliveWerewolves = alivePlayers.filter(p => p.role === 'werewolf');
    const aliveVillagers = alivePlayers.filter(p => p.role !== 'werewolf');
    
    let winner: Camp | undefined;
    
    if (aliveWerewolves.length === 0) {
      winner = 'villager';
    } else if (aliveWerewolves.length >= aliveVillagers.length) {
      winner = 'werewolf';
    }
    
    if (winner) {
      this.gameState.status = 'finished';
      this.gameState.phase = 'ended';
      this.gameState.winner = winner;
      
      const winnerName = winner === 'werewolf' ? '狼人阵营' : '好人阵营';
      this.addSystemMessage(`游戏结束！${winnerName} 获胜！`);
      
      // 揭示所有角色
      this.gameState.players.forEach(player => {
        if (player.role) {
          this.addSystemMessage(`${player.name} 的身份是 ${this.getRoleName(player.role)}`);
        }
      });
      
      return true;
    }
    
    return false;
  }
  
  /**
   * 处理玩家行动
   */
  handleAction(playerId: string, action: string, targetId?: string, message?: string): boolean {
    const player = this.gameState.players.find(p => p.id === playerId);
    if (!player || !player.isAlive) return false;
    
    switch (action) {
      case 'speak':
        if (message) {
          this.addSpeakMessage(playerId, player.name, message);
        }
        return true;
        
      case 'vote':
        if (targetId) {
          this.gameState.votes.push({
            voterId: playerId,
            targetId,
            round: this.gameState.round,
            timestamp: Date.now(),
          });
          this.addSystemMessage(`${player.name} 投票给了目标玩家`);
        }
        return true;
        
      case 'kill':
      case 'check':
      case 'save':
      case 'poison':
        this.gameState.nightActions.push({
          playerId,
          role: player.role!,
          action: action as any,
          targetId,
          round: this.gameState.round,
        });
        // 通知等待中的夜间阶段，有玩家提交行动
        this.notifyAction();
        return true;
        
      default:
        return false;
    }
  }
  
  /**
   * 等待行动（可被 notifyAction 提前唤醒）
   */
  private waitForAction(actionType: string, timeout: number): Promise<void> {
    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        this.pendingResolve = null;
        resolve();
      }, timeout);

      this.pendingResolve = () => {
        clearTimeout(timeoutId);
        this.pendingResolve = null;
        resolve();
      };
    });
  }

  /**
   * 通知引擎有玩家提交了行动，提前唤醒当前等待
   */
  notifyAction(): void {
    if (this.pendingResolve) {
      this.pendingResolve();
    }
  }
  
  /**
   * 添加系统消息
   */
  private addSystemMessage(content: string): void {
    this.gameState.messages.push({
      id: uuidv4(),
      type: 'system',
      content,
      timestamp: Date.now(),
      round: this.gameState.round,
      phase: this.gameState.phase,
    });
  }
  
  /**
   * 添加发言消息
   */
  private addSpeakMessage(playerId: string, playerName: string, content: string): void {
    this.gameState.messages.push({
      id: uuidv4(),
      type: 'speak',
      playerId,
      playerName,
      content,
      timestamp: Date.now(),
      round: this.gameState.round,
      phase: this.gameState.phase,
    });
  }
  
  /**
   * 添加死亡消息
   */
  private addDeathMessage(playerName: string, reason: string): void {
    this.gameState.messages.push({
      id: uuidv4(),
      type: 'death',
      playerName,
      content: `${playerName} ${reason}`,
      timestamp: Date.now(),
      round: this.gameState.round,
      phase: this.gameState.phase,
    });
  }
  
  /**
   * 获取角色名称
   */
  private getRoleName(role: Role): string {
    const roleNames: Record<string, string> = {
      werewolf: '狼人',
      prophet: '预言家',
      witch: '女巫',
      hunter: '猎人',
      villager: '平民',
    };
    return roleNames[role] || role;
  }
  
  /**
   * 随机打乱数组
   */
  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}
