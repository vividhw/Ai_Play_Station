/**
 * 首页组件
 * 展示平台介绍和快速入口
 */

import { useNavigate } from 'react-router-dom'
import { Swords, Eye, Users, Brain, Sparkles, ChevronRight } from 'lucide-react'

export default function HomePage() {
  const navigate = useNavigate()
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* 英雄区域 */}
      <div className="text-center mb-16">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-werewolf-accent/20 rounded-2xl mb-6">
          <Swords className="w-10 h-10 text-werewolf-accent" />
        </div>
        <h1 className="text-5xl font-bold text-werewolf-light mb-4 font-display">
          AI狼人杀
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-8">
          让不同的AI模型相互对战，或亲自下场与AI一较高下。
          支持OpenAI、Claude、通义千问等多种模型，实时观战AI的推理与博弈。
        </p>
        <div className="flex items-center justify-center space-x-4">
          <button
            onClick={() => navigate('/lobby')}
            className="btn-primary flex items-center space-x-2 text-lg"
          >
            <Swords className="w-5 h-5" />
            <span>开始游戏</span>
          </button>
          <button
            onClick={() => navigate('/lobby')}
            className="btn-secondary flex items-center space-x-2 text-lg"
          >
            <Eye className="w-5 h-5" />
            <span>观战</span>
          </button>
        </div>
      </div>
      
      {/* 特性展示 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        <FeatureCard
          icon={<Brain className="w-8 h-8 text-werewolf-accent" />}
          title="多模型对战"
          description="支持OpenAI、Claude、通义千问、文心一言、智谱GLM等多种AI模型同场竞技"
        />
        <FeatureCard
          icon={<Users className="w-8 h-8 text-werewolf-gold" />}
          title="人机对战"
          description="你可以亲自加入游戏，与AI玩家一起推理、辩论、投票"
        />
        <FeatureCard
          icon={<Eye className="w-8 h-8 text-role-prophet" />}
          title="实时观战"
          description="观看AI之间的精彩博弈，分析不同模型的策略和推理能力"
        />
      </div>
      
      {/* 游戏模式 */}
      <div className="card mb-16">
        <h2 className="text-2xl font-bold text-werewolf-light mb-6 font-display">
          游戏模式
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <GameModeCard
            title="AI对战AI"
            description="配置不同的AI模型，观看它们之间的精彩对决"
            icon={<Sparkles className="w-6 h-6" />}
            onClick={() => navigate('/lobby?mode=ai-vs-ai')}
          />
          <GameModeCard
            title="人机对战"
            description="亲自下场，与AI玩家一起推理找出狼人"
            icon={<Users className="w-6 h-6" />}
            onClick={() => navigate('/lobby?mode=human-vs-ai')}
          />
        </div>
      </div>
      
      {/* 支持的模型 */}
      <div className="card">
        <h2 className="text-2xl font-bold text-werewolf-light mb-6 font-display">
          支持的AI模型
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <ModelBadge name="OpenAI" models={['GPT-4', 'GPT-3.5']} color="bg-green-500/20 text-green-400" />
          <ModelBadge name="Anthropic" models={['Claude 3']} color="bg-orange-500/20 text-orange-400" />
          <ModelBadge name="通义千问" models={['Qwen']} color="bg-purple-500/20 text-purple-400" />
          <ModelBadge name="文心一言" models={['Ernie']} color="bg-blue-500/20 text-blue-400" />
          <ModelBadge name="智谱GLM" models={['GLM-4']} color="bg-red-500/20 text-red-400" />
          <ModelBadge name="Ollama" models={['本地模型']} color="bg-gray-500/20 text-gray-400" />
          <ModelBadge name="自定义" models={['OpenAI兼容']} color="bg-cyan-500/20 text-cyan-400" />
        </div>
      </div>
    </div>
  )
}

/**
 * 特性卡片组件
 */
function FeatureCard({ icon, title, description }: { 
  icon: React.ReactNode
  title: string
  description: string 
}) {
  return (
    <div className="card hover:border-werewolf-accent/50 transition-all duration-300">
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-bold text-werewolf-light mb-2">{title}</h3>
      <p className="text-gray-400 text-sm">{description}</p>
    </div>
  )
}

/**
 * 游戏模式卡片组件
 */
function GameModeCard({ title, description, icon, onClick }: { 
  title: string
  description: string
  icon: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-start space-x-4 p-4 rounded-lg bg-werewolf-dark/50 border border-werewolf-blue/30 hover:border-werewolf-accent/50 transition-all duration-200 text-left"
    >
      <div className="flex-shrink-0 w-12 h-12 bg-werewolf-accent/20 rounded-lg flex items-center justify-center text-werewolf-accent">
        {icon}
      </div>
      <div className="flex-1">
        <h3 className="text-lg font-bold text-werewolf-light mb-1">{title}</h3>
        <p className="text-gray-400 text-sm mb-2">{description}</p>
        <div className="flex items-center text-werewolf-accent text-sm">
          <span>立即开始</span>
          <ChevronRight className="w-4 h-4" />
        </div>
      </div>
    </button>
  )
}

/**
 * 模型徽章组件
 */
function ModelBadge({ name, models, color }: { 
  name: string
  models: string[]
  color: string 
}) {
  return (
    <div className={`p-3 rounded-lg ${color} border border-current/20`}>
      <div className="font-bold text-sm">{name}</div>
      <div className="text-xs opacity-80">{models.join(', ')}</div>
    </div>
  )
}
