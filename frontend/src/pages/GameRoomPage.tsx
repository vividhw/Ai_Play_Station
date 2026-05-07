/**
 * 游戏房间页面
 * 展示游戏进行中的界面，包含玩家座位、聊天、操作面板
 */

import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useGameStore } from '../stores/gameStore'
import { useSocket } from '../hooks/useSocket'
import { 
  Send, 
  Vote, 
  Skull, 
  Eye, 
  Moon, 
  Sun, 
  MessageCircle,
  Clock,
  Users,
  LogOut
} from 'lucide-react'
import { PHASE_NAMES, ROLE_NAMES, CAMP_NAMES, ROLE_COLORS, ROLE_BG_COLORS } from '../utils/constants'

export default function GameRoomPage() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()
  const { 
    gameState, 
    currentPlayer, 
    currentPhase, 
    messages, 
    selectedPlayerId,
    countdown,
    showRole,
    spectators,
    isSpectator,
    currentRoom,
  } = useGameStore()
  const { connect, playerAction, sendMessage, startGame } = useSocket()

  const [inputMessage, setInputMessage] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  // 连接 Socket（单例模式，不会重复创建）
  useEffect(() => {
    if (roomId) {
      connect()
    }
  }, [roomId])
  
  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])
  
  const handleSendMessage = () => {
    if (!inputMessage.trim() || !roomId) return
    sendMessage(roomId, inputMessage.trim())
    setInputMessage('')
  }
  
  const handleVote = (targetId: string) => {
    if (!roomId) return
    playerAction({
      roomId,
      action: 'vote',
      targetId,
    })
  }
  
  const handleAction = (action: string, targetId?: string, message?: string) => {
    if (!roomId) return
    playerAction({
      roomId,
      action,
      targetId,
      message,
    })
  }
  
  if (!gameState) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-werewolf-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">等待游戏开始...</p>
          <p className="text-sm text-gray-500 mt-2">
            {currentRoom?.players?.length || 1} / {currentRoom?.maxPlayers || 12} 玩家已准备
          </p>
          <div className="mt-6 space-y-2">
            {currentRoom?.players?.map((player) => (
              <div key={player.id} className="flex items-center space-x-2 text-sm text-gray-300">
                <span>{player.name}</span>
                <span className="text-xs text-gray-500">
                  {player.type === 'human' ? '(人类)' : '(AI)'}
                </span>
                {player.isReady && <span className="text-green-400">已准备</span>}
              </div>
            )) || (
              <div className="text-sm text-gray-500">暂无其他玩家</div>
            )}
          </div>
          <div className="mt-6 space-x-3">
            <button 
              onClick={() => navigate('/lobby')}
              className="btn-secondary text-sm"
            >
              返回大厅
            </button>
            {currentPlayer?.type === 'human' && (
              <button 
                onClick={async () => {
                  if (roomId) {
                    const result = await startGame(roomId)
                    if (result.success) {
                      console.log('游戏开始成功')
                    } else {
                      console.error('游戏开始失败:', result.error)
                    }
                  }
                }}
                className="btn-primary text-sm"
              >
                开始游戏
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }
  
  const alivePlayers = gameState.players.filter(p => p.isAlive)
  const deadPlayers = gameState.players.filter(p => !p.isAlive)
  const currentPlayerData = gameState.players.find(p => p.id === currentPlayer?.id)
  const isPlayerTurn = gameState.currentActorId === currentPlayer?.id
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* 游戏信息栏 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <PhaseIndicator phase={currentPhase} round={gameState.round} />
          {countdown > 0 && (
            <div className="flex items-center space-x-1 text-werewolf-gold">
              <Clock className="w-4 h-4" />
              <span className="font-mono">{countdown}s</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1 text-gray-400">
            <Users className="w-4 h-4" />
            <span className="text-sm">{alivePlayers.length} 存活</span>
          </div>
          <div className="flex items-center space-x-1 text-gray-400">
            <Eye className="w-4 h-4" />
            <span className="text-sm">{spectators.length} 观战</span>
          </div>
          <button
            onClick={() => navigate('/lobby')}
            className="flex items-center space-x-1 text-gray-400 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm">离开</span>
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧：游戏区域 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 玩家座位 */}
          <div className="card">
            <h3 className="text-lg font-bold text-werewolf-light mb-4">玩家</h3>
            <div className="grid grid-cols-4 md:grid-cols-6 gap-4">
              {gameState.players.map((player) => (
                <PlayerSeat
                  key={player.id}
                  player={player}
                  isCurrentPlayer={player.id === currentPlayer?.id}
                  isSelected={player.id === selectedPlayerId}
                  isCurrentTurn={player.id === gameState.currentActorId}
                  showRole={showRole || !player.isAlive || player.id === currentPlayer?.id}
                  onClick={() => {
                    if (player.isAlive && player.id !== currentPlayer?.id) {
                      useGameStore.getState().setSelectedPlayerId(player.id)
                    }
                  }}
                />
              ))}
            </div>
          </div>
          
          {/* 操作面板 */}
          {isPlayerTurn && !isSpectator && (
            <ActionPanel
              phase={currentPhase}
              role={currentPlayerData?.role}
              selectedPlayerId={selectedPlayerId}
              onAction={handleAction}
              onVote={handleVote}
            />
          )}
          
          {/* 聊天区域 */}
          <div className="card">
            <h3 className="text-lg font-bold text-werewolf-light mb-4">聊天记录</h3>
            <div className="h-64 overflow-y-auto space-y-2 mb-4">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} isSelf={msg.playerId === currentPlayer?.id} />
              ))}
              <div ref={messagesEndRef} />
            </div>
            
            {!isSpectator && (
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="输入消息..."
                  className="flex-1 input-field"
                />
                <button
                  onClick={handleSendMessage}
                  className="btn-primary p-3"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
        
        {/* 右侧：信息面板 */}
        <div className="space-y-6">
          {/* 我的角色 */}
          {currentPlayerData?.role && (
            <div className="card">
              <h3 className="text-lg font-bold text-werewolf-light mb-4">我的角色</h3>
              <div className={`p-4 rounded-lg border ${ROLE_BG_COLORS[currentPlayerData.role]}`}>
                <div className={`text-2xl font-bold ${ROLE_COLORS[currentPlayerData.role]} mb-2`}>
                  {ROLE_NAMES[currentPlayerData.role]}
                </div>
                <div className="text-sm text-gray-300">
                  阵营：{CAMP_NAMES[currentPlayerData.role === 'werewolf' ? 'werewolf' : 'villager']}
                </div>
              </div>
            </div>
          )}
          
          {/* 存活玩家 */}
          <div className="card">
            <h3 className="text-lg font-bold text-werewolf-light mb-4">
              存活玩家 ({alivePlayers.length})
            </h3>
            <div className="space-y-2">
              {alivePlayers.map((player) => (
                <div key={player.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full" />
                    <span className="text-sm text-werewolf-light">{player.name}</span>
                  </div>
                  {player.type === 'ai' && (
                    <Bot className="w-3 h-3 text-gray-500" />
                  )}
                </div>
              ))}
            </div>
          </div>
          
          {/* 死亡玩家 */}
          {deadPlayers.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-bold text-werewolf-light mb-4">
                死亡玩家 ({deadPlayers.length})
              </h3>
              <div className="space-y-2">
                {deadPlayers.map((player) => (
                  <div key={player.id} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Skull className="w-3 h-3 text-red-400" />
                      <span className="text-sm text-gray-400">{player.name}</span>
                    </div>
                    {showRole && player.role && (
                      <span className={`text-xs ${ROLE_COLORS[player.role]}`}>
                        {ROLE_NAMES[player.role]}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* 观战者 */}
          {spectators.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-bold text-werewolf-light mb-4">
                观战者 ({spectators.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {spectators.map((spectator) => (
                  <span key={spectator.id} className="text-xs text-gray-400 bg-werewolf-dark/50 px-2 py-1 rounded">
                    {spectator.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * 阶段指示器组件
 */
function PhaseIndicator({ phase, round }: { phase: string; round: number }) {
  const isNight = phase === 'night'
  
  return (
    <div className="flex items-center space-x-3">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
        isNight ? 'bg-indigo-500/20 text-indigo-400' : 'bg-yellow-500/20 text-yellow-400'
      }`}>
        {isNight ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
      </div>
      <div>
        <div className="text-sm text-gray-400">第 {round} 轮</div>
        <div className="font-bold text-werewolf-light">{PHASE_NAMES[phase] || phase}</div>
      </div>
    </div>
  )
}

/**
 * 玩家座位组件
 */
function PlayerSeat({ 
  player, 
  isCurrentPlayer, 
  isSelected, 
  isCurrentTurn,
  showRole,
  onClick 
}: { 
  player: any
  isCurrentPlayer: boolean
  isSelected: boolean
  isCurrentTurn: boolean
  showRole: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`relative p-3 rounded-lg border transition-all duration-200 ${
        isSelected 
          ? 'border-werewolf-accent bg-werewolf-accent/10' 
          : isCurrentTurn
            ? 'border-werewolf-gold bg-werewolf-gold/10 animate-pulse-glow'
            : player.isAlive
              ? 'border-werewolf-blue/30 hover:border-werewolf-blue/50'
              : 'border-gray-700 opacity-50'
      }`}
    >
      {isCurrentPlayer && (
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-werewolf-accent rounded-full flex items-center justify-center">
          <span className="text-xs text-white">我</span>
        </div>
      )}
      
      <div className={`w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-lg font-bold ${
        player.isAlive 
          ? 'bg-werewolf-accent/20 text-werewolf-accent' 
          : 'bg-gray-700 text-gray-500'
      }`}>
        {player.name.charAt(0)}
      </div>
      
      <div className="text-xs text-werewolf-light truncate">{player.name}</div>
      
      {showRole && player.role && (
        <div className={`text-xs mt-1 ${ROLE_COLORS[player.role]}`}>
          {ROLE_NAMES[player.role]}
        </div>
      )}
      
      {!player.isAlive && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Skull className="w-6 h-6 text-red-500/50" />
        </div>
      )}
    </button>
  )
}

/**
 * 聊天消息组件
 */
function ChatMessage({ message, isSelf }: { message: any; isSelf: boolean }) {
  const getMessageClass = () => {
    switch (message.type) {
      case 'system':
        return 'chat-message system'
      case 'death':
        return 'chat-message system border-red-500/30 bg-red-500/10'
      default:
        return isSelf ? 'chat-message self' : 'chat-message other'
    }
  }
  
  return (
    <div className={getMessageClass()}>
      {message.playerName && message.type !== 'system' && (
        <div className="text-xs text-gray-400 mb-1">{message.playerName}</div>
      )}
      <div className="text-sm">{message.content}</div>
    </div>
  )
}

/**
 * 操作面板组件
 */
function ActionPanel({
  phase,
  role,
  selectedPlayerId,
  onAction,
  onVote
}: {
  phase: string
  role?: string | null
  selectedPlayerId: string | null
  onAction: (action: string, targetId?: string, message?: string) => void
  onVote: (targetId: string) => void
}) {
  const [speakMessage, setSpeakMessage] = useState('')
  const actions = []

  if (phase === 'night') {
    switch (role) {
      case 'werewolf':
        actions.push({ label: '杀人', action: 'kill', icon: <Skull className="w-4 h-4" /> })
        break
      case 'prophet':
        actions.push({ label: '查验', action: 'check', icon: <Eye className="w-4 h-4" /> })
        break
      case 'witch':
        actions.push({ label: '救人', action: 'save', icon: <Sun className="w-4 h-4" /> })
        actions.push({ label: '毒人', action: 'poison', icon: <Skull className="w-4 h-4" /> })
        break
    }
  } else if (phase === 'daytime') {
    actions.push({ label: '发言', action: 'speak', icon: <MessageCircle className="w-4 h-4" /> })
  } else if (phase === 'voting') {
    actions.push({ label: '投票', action: 'vote', icon: <Vote className="w-4 h-4" /> })
  }

  return (
    <div className="card">
      <h3 className="text-lg font-bold text-werewolf-light mb-4">操作面板</h3>

      {/* 发言输入框 */}
      {phase === 'daytime' && (
        <div className="flex items-center space-x-2 mb-4">
          <input
            type="text"
            value={speakMessage}
            onChange={(e) => setSpeakMessage(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && speakMessage.trim()) {
                onAction('speak', undefined, speakMessage.trim())
                setSpeakMessage('')
              }
            }}
            placeholder="输入你的发言内容..."
            className="flex-1 input-field"
          />
          <button
            onClick={() => {
              if (speakMessage.trim()) {
                onAction('speak', undefined, speakMessage.trim())
                setSpeakMessage('')
              }
            }}
            disabled={!speakMessage.trim()}
            className="btn-primary flex items-center space-x-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>发言</span>
          </button>
        </div>
      )}

      <div className="flex items-center space-x-3">
        {actions
          .filter(a => a.action !== 'speak')
          .map((action) => (
            <button
              key={action.action}
              onClick={() => {
                if (action.action === 'vote') {
                  if (selectedPlayerId) onVote(selectedPlayerId)
                } else {
                  onAction(action.action, selectedPlayerId || undefined)
                }
              }}
              disabled={!selectedPlayerId}
              className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          ))}

        <button
          onClick={() => onAction('pass')}
          className="btn-secondary"
        >
          跳过
        </button>
      </div>

      {!selectedPlayerId && phase !== 'daytime' && (
        <p className="text-sm text-gray-400 mt-2">请先选择一个目标玩家</p>
      )}
    </div>
  )
}

// 导入缺失的组件
import { Bot } from 'lucide-react'
