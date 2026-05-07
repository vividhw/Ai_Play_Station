/**
 * 设置页面
 * 用户偏好设置和AI模型配置管理
 */

import { useState, useEffect } from 'react'
import {
  Settings,
  User,
  Volume2,
  Save,
  Key,
  Bot,
  X,
  ChevronDown,
  Loader2
} from 'lucide-react'
import { AI_PROVIDERS } from '../utils/constants'
import * as modelApi from '../services/modelApi'

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'general' | 'ai'>('general')
  
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center space-x-3 mb-8">
        <Settings className="w-8 h-8 text-werewolf-accent" />
        <h1 className="text-3xl font-bold text-werewolf-light font-display">设置</h1>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* 侧边栏 */}
        <div className="md:col-span-1">
          <div className="card p-4">
            <nav className="space-y-2">
              <button
                onClick={() => setActiveTab('general')}
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-all ${
                  activeTab === 'general'
                    ? 'bg-werewolf-accent/20 text-werewolf-accent'
                    : 'text-gray-400 hover:text-werewolf-light hover:bg-werewolf-blue/20'
                }`}
              >
                <User className="w-4 h-4" />
                <span className="text-sm">通用设置</span>
              </button>
              <button
                onClick={() => setActiveTab('ai')}
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-all ${
                  activeTab === 'ai'
                    ? 'bg-werewolf-accent/20 text-werewolf-accent'
                    : 'text-gray-400 hover:text-werewolf-light hover:bg-werewolf-blue/20'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span className="text-sm">AI模型</span>
              </button>
            </nav>
          </div>
        </div>
        
        {/* 内容区域 */}
        <div className="md:col-span-3">
          {activeTab === 'general' && <GeneralSettings />}
          {activeTab === 'ai' && <AISettings />}
        </div>
      </div>
    </div>
  )
}

/**
 * 通用设置
 */
function GeneralSettings() {
  const [settings, setSettings] = useState({
    playerName: '',
    theme: 'dark',
    soundEnabled: true,
    notifications: true,
  })
  
  return (
    <div className="card space-y-6">
      <h2 className="text-xl font-bold text-werewolf-light">通用设置</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            默认昵称
          </label>
          <input
            type="text"
            value={settings.playerName}
            onChange={(e) => setSettings({ ...settings, playerName: e.target.value })}
            placeholder="输入默认昵称"
            className="input-field"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            主题
          </label>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setSettings({ ...settings, theme: 'dark' })}
              className={`p-4 rounded-lg border text-left transition-all ${
                settings.theme === 'dark'
                  ? 'border-werewolf-accent bg-werewolf-accent/10'
                  : 'border-werewolf-blue/30'
              }`}
            >
              <div className="font-medium text-werewolf-light">深色模式</div>
              <div className="text-sm text-gray-400">默认深色主题</div>
            </button>
            <button
              onClick={() => setSettings({ ...settings, theme: 'light' })}
              className={`p-4 rounded-lg border text-left transition-all ${
                settings.theme === 'light'
                  ? 'border-werewolf-accent bg-werewolf-accent/10'
                  : 'border-werewolf-blue/30'
              }`}
            >
              <div className="font-medium text-werewolf-light">浅色模式</div>
              <div className="text-sm text-gray-400">明亮的浅色主题</div>
            </button>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Volume2 className="w-5 h-5 text-gray-400" />
            <div>
              <div className="text-sm font-medium text-werewolf-light">音效</div>
              <div className="text-xs text-gray-400">启用游戏音效</div>
            </div>
          </div>
          <button
            onClick={() => setSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
            className={`w-12 h-6 rounded-full transition-all ${
              settings.soundEnabled ? 'bg-werewolf-accent' : 'bg-gray-600'
            }`}
          >
            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
              settings.soundEnabled ? 'translate-x-6' : 'translate-x-0.5'
            }`} />
          </button>
        </div>
      </div>
      
      <button className="btn-primary flex items-center space-x-2">
        <Save className="w-4 h-4" />
        <span>保存设置</span>
      </button>
    </div>
  )
}

/**
 * AI模型设置
 * 通过后端API持久化存储模型配置，API Key以Base64编码存储在服务端
 */
function AISettings() {
  const [savedModels, setSavedModels] = useState<modelApi.ModelConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingModel, setEditingModel] = useState<modelApi.ModelConfig | null>(null)

  /** 从后端加载模型配置 */
  useEffect(() => {
    loadModels()
  }, [])

  const loadModels = async () => {
    try {
      setLoading(true)
      setError(null)
      const models = await modelApi.fetchModels()
      setSavedModels(models)
    } catch (err: any) {
      setError(err.message || '加载模型配置失败')
    } finally {
      setLoading(false)
    }
  }

  /** 添加或更新模型配置 */
  const handleSaveModel = async (formData: any) => {
    try {
      if (editingModel) {
        await modelApi.updateModel(editingModel.id, formData)
      } else {
        await modelApi.createModel(formData)
      }
      await loadModels()
      setShowAddModal(false)
      setEditingModel(null)
    } catch (err: any) {
      alert(err.message || '保存失败')
    }
  }

  /** 删除模型配置 */
  const handleDeleteModel = async (id: string) => {
    try {
      await modelApi.deleteModel(id)
      await loadModels()
    } catch (err: any) {
      alert(err.message || '删除失败')
    }
  }

  /** 编辑模型配置 */
  const handleEditModel = (model: modelApi.ModelConfig) => {
    setEditingModel(model)
    setShowAddModal(true)
  }

  if (loading) {
    return (
      <div className="card flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-werewolf-accent animate-spin" />
        <span className="ml-3 text-gray-400">加载模型配置...</span>
      </div>
    )
  }

  return (
    <div className="card space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-werewolf-light">AI模型配置</h2>
        <button 
          onClick={() => { setEditingModel(null); setShowAddModal(true); }}
          className="btn-primary text-sm flex items-center space-x-2"
        >
          <Key className="w-4 h-4" />
          <span>添加模型</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
          {error}
        </div>
      )}
      
      {savedModels.length === 0 ? (
        <div className="text-center py-8">
          <Bot className="w-12 h-12 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400">暂无保存的AI模型配置</p>
          <p className="text-sm text-gray-500 mt-1">
            添加常用的AI模型配置，创建房间时快速选择
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {savedModels.map((model) => (
            <div key={model.id} className="bg-werewolf-dark/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-werewolf-light">{model.name}</div>
                  <div className="text-sm text-gray-400">
                    {model.provider} - {model.model}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => handleEditModel(model)}
                    className="text-sm text-werewolf-accent hover:underline"
                  >
                    编辑
                  </button>
                  <button 
                    onClick={() => handleDeleteModel(model.id)}
                    className="text-sm text-red-400 hover:underline"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      <div className="bg-werewolf-accent/5 border border-werewolf-accent/20 rounded-lg p-4">
        <h4 className="font-medium text-werewolf-light mb-2">安全提示</h4>
        <ul className="text-sm text-gray-400 space-y-1">
          <li>• API Key 以 Base64 编码存储在服务端 JSON 文件中</li>
          <li>• 创建房间时需要提供有效的 API Key</li>
          <li>• 支持 OpenAI 兼容格式的自定义 API</li>
        </ul>
      </div>
      
      {showAddModal && (
        <AddModelModal
          model={editingModel}
          onClose={() => { setShowAddModal(false); setEditingModel(null); }}
          onSave={handleSaveModel}
        />
      )}
    </div>
  )
}

/**
 * 添加/编辑模型弹窗
 */
function AddModelModal({ model, onClose, onSave }: { 
  model: any | null
  onClose: () => void
  onSave: (model: any) => void 
}) {
  const [formData, setFormData] = useState({
    name: model?.name || '',
    provider: model?.provider || '',
    model: model?.model || '',
    apiKey: model?.apiKey || '',
    apiUrl: model?.apiUrl || '',
    temperature: model?.temperature ?? 0.7,
  })
  
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  const selectedProvider = AI_PROVIDERS.find(p => p.value === formData.provider)
  
  const validate = () => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.name.trim()) {
      newErrors.name = '请输入配置名称'
    }
    if (!formData.provider) {
      newErrors.provider = '请选择提供商'
    }
    if (!formData.model) {
      newErrors.model = '请选择模型'
    }
    if (!formData.apiKey.trim()) {
      newErrors.apiKey = '请输入API Key'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }
  
  const handleSubmit = () => {
    if (validate()) {
      onSave(formData)
    }
  }
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="card w-full max-w-lg mx-4">
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-werewolf-light">
            {model ? '编辑模型' : '添加模型'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-werewolf-light">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        {/* 表单 */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              配置名称
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="例如：我的OpenAI配置"
              className={`input-field ${errors.name ? 'border-red-500' : ''}`}
            />
            {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              提供商
            </label>
            <div className="relative">
              <select
                value={formData.provider}
                onChange={(e) => setFormData({ ...formData, provider: e.target.value, model: '' })}
                className={`input-field appearance-none ${errors.provider ? 'border-red-500' : ''}`}
              >
                <option value="">选择提供商</option>
                {AI_PROVIDERS.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
            {errors.provider && <p className="text-red-400 text-sm mt-1">{errors.provider}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              模型
            </label>
            <div className="relative">
              <select
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className={`input-field appearance-none ${errors.model ? 'border-red-500' : ''}`}
                disabled={!formData.provider}
              >
                <option value="">选择模型</option>
                {selectedProvider?.models.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
            {errors.model && <p className="text-red-400 text-sm mt-1">{errors.model}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              API Key
            </label>
            <input
              type="password"
              value={formData.apiKey}
              onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
              placeholder="输入API Key"
              className={`input-field ${errors.apiKey ? 'border-red-500' : ''}`}
            />
            {errors.apiKey && <p className="text-red-400 text-sm mt-1">{errors.apiKey}</p>}
          </div>
          
          {(formData.provider === 'ollama' || formData.provider === 'custom') && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                API地址
              </label>
              <input
                type="text"
                value={formData.apiUrl}
                onChange={(e) => setFormData({ ...formData, apiUrl: e.target.value })}
                placeholder="http://localhost:11434"
                className="input-field"
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              温度 (Temperature): {formData.temperature}
            </label>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={formData.temperature}
              onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>保守 (0)</span>
              <span>平衡 (1)</span>
              <span>创意 (2)</span>
            </div>
          </div>
        </div>
        
        {/* 底部按钮 */}
        <div className="flex items-center justify-end space-x-3 mt-6">
          <button onClick={onClose} className="btn-secondary">
            取消
          </button>
          <button onClick={handleSubmit} className="btn-primary flex items-center space-x-2">
            <Save className="w-4 h-4" />
            <span>保存</span>
          </button>
        </div>
      </div>
    </div>
  )
}
