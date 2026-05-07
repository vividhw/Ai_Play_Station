/**
 * 游戏大厅页面
 * 展示房间列表，创建房间，加入房间
 */

import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useGameStore } from '../stores/gameStore'
import { useSocket } from '../hooks/useSocket'
import {
  Plus,
  Users,
  Eye,
  Play,
  X,
  Bot,
  User,
  ChevronRight
} from 'lucide-react'
import { AI_PROVIDERS, AI_PERSONALITIES, DEFAULT_AI_CONFIGS, DEFAULT_GAME_CONFIG } from '../utils/constants'
import * as modelApi from '../services/modelApi'
import type { AIProvider, GameConfig } from '../types/game'

export default function LobbyPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { roomList, setRoomList, setError, setCurrentRoom, setCurrentPlayer } = useGameStore()
  const { getRoomList, createRoom, connect } = useSocket()

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [gameMode] = useState<'ai-vs-ai' | 'human-vs-ai'>(() => {
    const mode = searchParams.get('mode')
    return mode === 'human-vs-ai' ? 'human-vs-ai' : 'ai-vs-ai'
  })
  
  // 连接socket并获取房间列表
  useEffect(() => {
    connect()
    fetchRooms()
    const interval = setInterval(fetchRooms, 5000)
    return () => clearInterval(interval)
  }, [])
  
  const fetchRooms = async () => {
    try {
      const rooms = await getRoomList()
      setRoomList(rooms)
    } catch (err) {
      console.error('获取房间列表失败:', err)
    }
  }
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 页面标题 */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-werewolf-light font-display">
            游戏大厅
          </h1>
          <p className="text-gray-400 mt-1">创建或加入游戏房间</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>创建房间</span>
        </button>
      </div>
      
      {/* 房间列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roomList.length === 0 ? (
          <div className="col-span-full card text-center py-12">
            <Users className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">暂无房间，创建一个吧！</p>
          </div>
        ) : (
          roomList.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))
        )}
      </div>
      
      {/* 创建房间弹窗 */}
      {showCreateModal && (
        <CreateRoomModal
          gameMode={gameMode}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRoom}
        />
      )}
    </div>
  )
  
  async function handleCreateRoom(data: {
    name: string
    playerName: string
    gameConfig: GameConfig
    aiConfigs: any[]
  }) {
    console.log('handleCreateRoom 被调用', data)
    try {
      const result = await createRoom(data)
      console.log('createRoom 结果:', result)
      if (result.success && result.roomId) {
        // 使用后端返回的房间信息
        if (result.room) {
          setCurrentRoom(result.room)
        }
        setCurrentPlayer({
          id: '',
          name: data.playerName,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.playerName}`,
          type: 'human',
          role: null,
          isAlive: true,
          seatNumber: 0,
          isReady: false,
        })
        
        navigate(`/room/${result.roomId}`)
      } else {
        setError(result.error || '创建房间失败')
      }
    } catch (err) {
      setError('创建房间失败')
    }
  }
}

/**
 * 房间卡片组件
 */
function RoomCard({ room }: { room: any }) {
  const navigate = useNavigate()
  const { joinRoom } = useSocket()
  const { setCurrentRoom, setCurrentPlayer, setError } = useGameStore()
  const [isJoining, setIsJoining] = useState(false)
  
  const isFull = room.players.length >= room.maxPlayers
  const isPlaying = room.status === 'running'
  
  const handleJoin = async () => {
    if (isFull || isPlaying) return
    
    setIsJoining(true)
    try {
      const playerName = `玩家${Math.floor(Math.random() * 1000)}`
      const result = await joinRoom({
        roomId: room.id,
        playerName,
        playerType: 'human',
      })
      
      if (result.success) {
        setCurrentRoom(result.room)
        const player = result.room.players.find((p: any) => p.name === playerName)
        if (player) setCurrentPlayer(player)
        navigate(`/room/${room.id}`)
      } else {
        setError(result.error || '加入房间失败')
      }
    } catch (err) {
      setError('加入房间失败')
    } finally {
      setIsJoining(false)
    }
  }
  
  const handleSpectate = () => {
    navigate(`/spectate/${room.id}`)
  }
  
  return (
    <div className="card hover:border-werewolf-accent/30 transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-werewolf-light">{room.name}</h3>
          <p className="text-sm text-gray-400">ID: {room.id}</p>
        </div>
        <div className={`px-2 py-1 rounded text-xs font-medium ${
          isPlaying 
            ? 'bg-green-500/20 text-green-400' 
            : 'bg-yellow-500/20 text-yellow-400'
        }`}>
          {isPlaying ? '进行中' : '等待中'}
        </div>
      </div>
      
      <div className="flex items-center space-x-4 mb-4 text-sm text-gray-400">
        <div className="flex items-center space-x-1">
          <Users className="w-4 h-4" />
          <span>{room.players.length}/{room.maxPlayers}</span>
        </div>
        <div className="flex items-center space-x-1">
          <Eye className="w-4 h-4" />
          <span>{room.spectators?.length || 0} 观战</span>
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        {!isPlaying && !isFull && (
          <button
            onClick={handleJoin}
            disabled={isJoining}
            className="flex-1 btn-primary flex items-center justify-center space-x-1 py-2 text-sm"
          >
            <Play className="w-4 h-4" />
            <span>{isJoining ? '加入中...' : '加入游戏'}</span>
          </button>
        )}
        {isPlaying && (
          <button
            onClick={handleSpectate}
            className="flex-1 btn-secondary flex items-center justify-center space-x-1 py-2 text-sm"
          >
            <Eye className="w-4 h-4" />
            <span>观战</span>
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * 创建房间弹窗组件
 */
function CreateRoomModal({ 
  gameMode: initialGameMode, 
  onClose, 
  onCreate 
}: { 
  gameMode: 'ai-vs-ai' | 'human-vs-ai'
  onClose: () => void
  onCreate: (data: any) => void
}) {
  const [gameMode, setGameMode] = useState(initialGameMode)
  const [step, setStep] = useState(1)
  const [roomName, setRoomName] = useState('')
  const [playerName, setPlayerName] = useState('')
  const [gameConfig, setGameConfig] = useState<GameConfig>(DEFAULT_GAME_CONFIG)
  const [aiConfigs, setAiConfigs] = useState<any[]>([])
  
  // 初始化AI配置
  useEffect(() => {
    const initialAiConfigs = DEFAULT_AI_CONFIGS.slice(0, gameMode === 'ai-vs-ai' ? 12 : 11).map((config, index) => ({
      ...config,
      id: `ai-${index}`,
      provider: 'openai' as AIProvider,
      model: 'gpt-3.5-turbo',
      apiKey: '',
      apiUrl: '',
      temperature: 0.7,
    }))
    setAiConfigs(initialAiConfigs)
  }, [gameMode])
  
  const handleCreate = () => {
    console.log('handleCreate 被调用')
    console.log('aiConfigs:', aiConfigs)
    
    const validAiConfigs = aiConfigs.filter(ai => ai.provider && ai.apiKey)
    console.log('validAiConfigs:', validAiConfigs)
    
    // 转换为后端期望的格式
    const formattedAiConfigs = validAiConfigs.map(ai => ({
      name: ai.name,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${ai.name}`,
      modelConfig: {
        provider: ai.provider,
        model: ai.model,
        apiKey: ai.apiKey,
        apiUrl: ai.apiUrl || '',
        temperature: ai.temperature ?? 0.7,
      },
      personality: ai.personality || 'analytical',
    }))
    
    console.log('formattedAiConfigs:', formattedAiConfigs)
    
    onCreate({
      name: roomName || '新房間',
      playerName: playerName || '玩家',
      gameConfig,
      aiConfigs: formattedAiConfigs,
    })
  }
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="card w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-werewolf-light font-display">
            创建房间
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-werewolf-light">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        {/* 步骤指示器 */}
        <div className="flex items-center space-x-4 mb-8">
          <StepIndicator step={1} current={step} label="基本信息" />
          <div className="flex-1 h-px bg-werewolf-blue/30" />
          <StepIndicator step={2} current={step} label="AI配置" />
          <div className="flex-1 h-px bg-werewolf-blue/30" />
          <StepIndicator step={3} current={step} label="确认" />
        </div>
        
        {/* 步骤内容 */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                房间名称
              </label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="输入房间名称"
                className="input-field"
              />
            </div>
            
            {gameMode === 'human-vs-ai' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  你的昵称
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="输入你的昵称"
                  className="input-field"
                />
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                游戏模式
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setGameMode('ai-vs-ai')}
                  className={`p-4 rounded-lg border text-left transition-all ${
                    gameMode === 'ai-vs-ai'
                      ? 'border-werewolf-accent bg-werewolf-accent/10'
                      : 'border-werewolf-blue/30 hover:border-werewolf-blue/50'
                  }`}
                >
                  <Bot className="w-6 h-6 text-werewolf-accent mb-2" />
                  <div className="font-medium text-werewolf-light">AI对战AI</div>
                  <div className="text-sm text-gray-400">纯AI自动对战</div>
                </button>
                <button
                  onClick={() => setGameMode('human-vs-ai')}
                  className={`p-4 rounded-lg border text-left transition-all ${
                    gameMode === 'human-vs-ai'
                      ? 'border-werewolf-accent bg-werewolf-accent/10'
                      : 'border-werewolf-blue/30 hover:border-werewolf-blue/50'
                  }`}
                >
                  <User className="w-6 h-6 text-werewolf-gold mb-2" />
                  <div className="font-medium text-werewolf-light">人机对战</div>
                  <div className="text-sm text-gray-400">你与AI同场竞技</div>
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  玩家数量
                </label>
                <select
                  value={gameConfig.playerCount}
                  onChange={(e) => setGameConfig({...gameConfig, playerCount: parseInt(e.target.value)})}
                  className="input-field"
                >
                  <option value={6}>6 人局</option>
                  <option value={9}>9 人局</option>
                  <option value={12}>12 人局</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  狼人数量
                </label>
                <input
                  type="number"
                  value={gameConfig.werewolfCount}
                  onChange={(e) => setGameConfig({...gameConfig, werewolfCount: parseInt(e.target.value)})}
                  min={1}
                  max={6}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  发言时间(秒)
                </label>
                <input
                  type="number"
                  value={gameConfig.speakTimeLimit}
                  onChange={(e) => setGameConfig({...gameConfig, speakTimeLimit: parseInt(e.target.value)})}
                  min={30}
                  max={300}
                  className="input-field"
                />
              </div>
            </div>
          </div>
        )}
        
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-werewolf-light">AI玩家配置</h3>
              <span className="text-sm text-gray-400">
                已配置 {aiConfigs.filter(ai => ai.provider && ai.apiKey).length} 个AI
              </span>
            </div>
            
            <div className="grid grid-cols-1 gap-4 max-h-96 overflow-y-auto">
              {aiConfigs.map((ai, index) => (
                <AIConfigCard
                  key={ai.id}
                  index={index}
                  config={ai}
                  onChange={(updated) => {
                    const newConfigs = [...aiConfigs]
                    newConfigs[index] = { ...newConfigs[index], ...updated }
                    setAiConfigs(newConfigs)
                  }}
                />
              ))}
            </div>
          </div>
        )}
        
        {step === 3 && (
          <div className="space-y-6">
            <div className="bg-werewolf-dark/50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">房间名称</span>
                <span className="text-werewolf-light">{roomName || '新房間'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">游戏模式</span>
                <span className="text-werewolf-light">
                  {gameMode === 'ai-vs-ai' ? 'AI对战AI' : '人机对战'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">玩家数量</span>
                <span className="text-werewolf-light">{gameConfig.playerCount}人</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">AI数量</span>
                <span className="text-werewolf-light">
                  {aiConfigs.filter(ai => ai.provider && ai.apiKey).length}个
                </span>
              </div>
            </div>
            
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
              <p className="text-yellow-400 text-sm">
                提示：请确保所有AI的API Key有效，否则AI将无法正常参与游戏。
              </p>
            </div>
          </div>
        )}
        
        {/* 底部按钮 */}
        <div className="flex items-center justify-between mt-8">
          <button
            onClick={step > 1 ? () => setStep(step - 1) : onClose}
            className="btn-secondary"
          >
            {step > 1 ? '上一步' : '取消'}
          </button>
          
          {step < 3 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="btn-primary flex items-center space-x-2"
            >
              <span>下一步</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleCreate}
              className="btn-primary flex items-center space-x-2"
            >
              <Play className="w-4 h-4" />
              <span>创建房间</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * 步骤指示器组件
 */
function StepIndicator({ step, current, label }: { step: number; current: number; label: string }) {
  const isActive = step === current
  const isCompleted = step < current
  
  return (
    <div className="flex items-center space-x-2">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
        isActive 
          ? 'bg-werewolf-accent text-white' 
          : isCompleted 
            ? 'bg-green-500/20 text-green-400' 
            : 'bg-werewolf-blue/30 text-gray-400'
      }`}>
        {isCompleted ? '✓' : step}
      </div>
      <span className={`text-sm ${isActive ? 'text-werewolf-light' : 'text-gray-400'}`}>
        {label}
      </span>
    </div>
  )
}

/**
 * AI配置卡片组件
 * 支持从已保存的模型配置中快速选择
 */
function AIConfigCard({ index: _index, config, onChange }: {
  index: number
  config: any
  onChange: (updated: any) => void
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const provider = AI_PROVIDERS.find(p => p.value === config.provider)
  
  // 从后端加载已保存的模型配置
  const [savedModels, setSavedModels] = useState<modelApi.ModelConfig[]>([])
  
  useEffect(() => {
    modelApi.fetchModels().then(setSavedModels).catch(() => {})
  }, [])
  
  // 应用已保存的模型配置
  const handleApplySavedModel = (model: any) => {
    onChange({
      provider: model.provider,
      model: model.model,
      apiKey: model.apiKey,
      apiUrl: model.apiUrl || '',
      temperature: model.temperature ?? 0.7,
      savedModelId: model.id,
    })
  }
  
  return (
    <div className="bg-werewolf-dark/50 rounded-lg border border-werewolf-blue/30 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4"
      >
        <div className="flex items-center space-x-3">
          <Bot className="w-5 h-5 text-werewolf-accent" />
          <span className="font-medium text-werewolf-light">{config.name}</span>
          {config.provider && config.apiKey && (
            <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded">
              已配置
            </span>
          )}
        </div>
        <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
      </button>
      
      {isExpanded && (
        <div className="px-4 pb-4 space-y-4">
          {/* 快速选择已保存的模型 */}
          {savedModels.length > 0 && (
            <div>
              <label className="block text-sm text-gray-400 mb-2">快速选择已保存的模型</label>
              <div className="flex flex-wrap gap-2">
                {savedModels.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => handleApplySavedModel(model)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                      config.savedModelId === model.id
                        ? 'border-werewolf-accent bg-werewolf-accent/20 text-werewolf-accent'
                        : 'border-werewolf-blue/30 hover:border-werewolf-blue/50 text-gray-300'
                    }`}
                  >
                    {model.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">提供商</label>
              <select
                value={config.provider}
                onChange={(e) => onChange({ provider: e.target.value })}
                className="input-field"
              >
                <option value="">选择提供商</option>
                {AI_PROVIDERS.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">模型</label>
              <select
                value={config.model}
                onChange={(e) => onChange({ model: e.target.value })}
                className="input-field"
              >
                <option value="">选择模型</option>
                {provider?.models.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          
          <div>
            <label className="block text-sm text-gray-400 mb-1">API Key</label>
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => onChange({ apiKey: e.target.value })}
              placeholder="输入API Key"
              className="input-field"
            />
          </div>
          
          {config.provider === 'ollama' || config.provider === 'custom' ? (
            <div>
              <label className="block text-sm text-gray-400 mb-1">API地址</label>
              <input
                type="text"
                value={config.apiUrl}
                onChange={(e) => onChange({ apiUrl: e.target.value })}
                placeholder="http://localhost:11434"
                className="input-field"
              />
            </div>
          ) : null}
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">性格</label>
              <select
                value={config.personality}
                onChange={(e) => onChange({ personality: e.target.value })}
                className="input-field"
              >
                {AI_PERSONALITIES.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">温度</label>
              <input
                type="number"
                value={config.temperature}
                onChange={(e) => onChange({ temperature: parseFloat(e.target.value) })}
                min={0}
                max={2}
                step={0.1}
                className="input-field"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
