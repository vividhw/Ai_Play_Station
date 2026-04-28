/**
 * 观战页面
 * 允许用户观看正在进行的游戏
 */

import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useGameStore } from '../stores/gameStore'
import { useSocket } from '../hooks/useSocket'
import { 
  Eye, 
  Users, 
  Clock, 
  LogOut,
  Skull,
  Moon,
  Sun
} from 'lucide-react'
import { PHASE_NAMES, ROLE_NAMES, ROLE_COLORS } from '../utils/constants'

export default function SpectatePage() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()
  const { 
    gameState, 
    currentPhase, 
    messages, 
    spectators,
    setIsSpectator,
  } = useGameStore()
  const { connect, spectateRoom, leaveSpectate } = useSocket()
  
  const [spectatorName, setSpectatorName] = useState(`观战者${Math.floor(Math.random() * 1000)}`)
  const [hasJoined, setHasJoined] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  // 连接并加入观战
  useEffect(() => {
    if (roomId && !hasJoined) {
      connect()
      joinSpectate()
    }
    
    return () => {
      if (roomId && hasJoined) {
        leaveSpectate(roomId)
      }
    }
  }, [roomId, hasJoined])
  
  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])
  
  const joinSpectate = async () => {
    if (!roomId) return
    
    try {
      const result = await spectateRoom(roomId, spectatorName)
      if (result.success) {
        setIsSpectator(true)
        setHasJoined(true)
        if (result.gameState) {
          useGameStore.getState().setGameState(result.gameState)
        }
      }
    } catch (err) {
      console.error('加入观战失败:', err)
    }
  }
  
  const handleLeave = () => {
    if (roomId) {
      leaveSpectate(roomId)
    }
    setIsSpectator(false)
    navigate('/lobby')
  }
  
  if (!gameState) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-werewolf-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">连接游戏中...</p>
        </div>
      </div>
    )
  }
  
  const alivePlayers = gameState.players.filter(p => p.isAlive)
  const deadPlayers = gameState.players.filter(p => !p.isAlive)
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* 观战信息栏 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 text-werewolf-accent">
            <Eye className="w-5 h-5" />
            <span className="font-bold">观战模式</span>
          </div>
          <PhaseIndicator phase={currentPhase} round={gameState.round} />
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
            onClick={handleLeave}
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
                <div
                  key={player.id}
                  className={`relative p-3 rounded-lg border ${
                    player.isAlive
                      ? 'border-werewolf-blue/30'
                      : 'border-gray-700 opacity-50'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-lg font-bold ${
                    player.isAlive 
                      ? 'bg-werewolf-accent/20 text-werewolf-accent' 
                      : 'bg-gray-700 text-gray-500'
                  }`}>
                    {player.name.charAt(0)}
                  </div>
                  <div className="text-xs text-werewolf-light truncate text-center">{player.name}</div>
                  
                  {/* 观战者看不到角色，只能看到是否存活 */}
                  <div className="text-xs text-center mt-1">
                    {player.isAlive ? (
                      <span className="text-green-400">存活</span>
                    ) : (
                      <span className="text-red-400">已死亡</span>
                    )}
                  </div>
                  
                  {!player.isAlive && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Skull className="w-6 h-6 text-red-500/50" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          {/* 聊天记录 */}
          <div className="card">
            <h3 className="text-lg font-bold text-werewolf-light mb-4">聊天记录</h3>
            <div className="h-96 overflow-y-auto space-y-2">
              {messages.map((msg) => (
                <div key={msg.id} className={`chat-message ${msg.type === 'system' ? 'system' : 'other'}`}>
                  {msg.playerName && msg.type !== 'system' && (
                    <div className="text-xs text-gray-400 mb-1">{msg.playerName}</div>
                  )}
                  <div className="text-sm">{msg.content}</div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>
        
        {/* 右侧：信息面板 */}
        <div className="space-y-6">
          {/* 观战提示 */}
          <div className="card bg-werewolf-accent/5 border-werewolf-accent/20">
            <div className="flex items-start space-x-3">
              <Eye className="w-5 h-5 text-werewolf-accent flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-werewolf-light mb-1">观战提示</h4>
                <p className="text-sm text-gray-400">
                  作为观战者，你可以看到所有玩家的发言和投票，但无法看到夜间行动细节和角色身份。
                </p>
              </div>
            </div>
          </div>
          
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
                    <span className="text-xs text-gray-500">AI</span>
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
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* 观战者列表 */}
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
          
          {/* 游戏统计 */}
          <div className="card">
            <h3 className="text-lg font-bold text-werewolf-light mb-4">游戏统计</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">总玩家</span>
                <span className="text-werewolf-light">{gameState.players.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">存活</span>
                <span className="text-green-400">{alivePlayers.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">死亡</span>
                <span className="text-red-400">{deadPlayers.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">当前轮次</span>
                <span className="text-werewolf-light">{gameState.round}</span>
              </div>
            </div>
          </div>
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
