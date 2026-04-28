/**
 * 布局组件
 * 提供统一的页面布局，包含导航栏和主要内容区域
 */

import { Outlet, Link, useLocation } from 'react-router-dom'
import { useGameStore } from '../stores/gameStore'
import { Swords, Eye, Settings, Home, Wifi, WifiOff, AlertCircle } from 'lucide-react'

export default function Layout() {
  const location = useLocation()
  const { connectionStatus, error } = useGameStore()
  
  const isActive = (path: string) => location.pathname === path
  
  return (
    <div className="min-h-screen bg-werewolf-dark">
      {/* 导航栏 */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-werewolf-card/80 backdrop-blur-md border-b border-werewolf-blue/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-werewolf-accent rounded-lg flex items-center justify-center">
                <Swords className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-werewolf-light font-display">
                AI狼人杀
              </span>
            </Link>
            
            {/* 导航链接 */}
            <div className="flex items-center space-x-1">
              <NavLink to="/" active={isActive('/')} icon={<Home className="w-4 h-4" />}>
                首页
              </NavLink>
              <NavLink to="/lobby" active={isActive('/lobby')} icon={<Swords className="w-4 h-4" />}>
                游戏大厅
              </NavLink>
              <NavLink to="/settings" active={isActive('/settings')} icon={<Settings className="w-4 h-4" />}>
                设置
              </NavLink>
            </div>
            
            {/* 连接状态 */}
            <div className="flex items-center space-x-2">
              {connectionStatus === 'connected' ? (
                <div className="flex items-center space-x-1 text-green-400">
                  <Wifi className="w-4 h-4" />
                  <span className="text-sm">已连接</span>
                </div>
              ) : connectionStatus === 'connecting' || connectionStatus === 'reconnecting' ? (
                <div className="flex items-center space-x-1 text-yellow-400">
                  <Wifi className="w-4 h-4 animate-pulse" />
                  <span className="text-sm">连接中...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 text-red-400">
                  <WifiOff className="w-4 h-4" />
                  <span className="text-sm">未连接</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
      
      {/* 错误提示 */}
      {error && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50">
          <div className="flex items-center space-x-2 bg-red-500/20 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        </div>
      )}
      
      {/* 主要内容 */}
      <main className="pt-16 min-h-screen">
        <Outlet />
      </main>
    </div>
  )
}

/**
 * 导航链接组件
 */
function NavLink({ 
  to, 
  active, 
  icon, 
  children 
}: { 
  to: string
  active: boolean
  icon: React.ReactNode
  children: React.ReactNode 
}) {
  return (
    <Link
      to={to}
      className={`flex items-center space-x-1 px-4 py-2 rounded-lg transition-all duration-200 ${
        active
          ? 'bg-werewolf-accent/20 text-werewolf-accent'
          : 'text-gray-400 hover:text-werewolf-light hover:bg-werewolf-blue/30'
      }`}
    >
      {icon}
      <span className="text-sm font-medium">{children}</span>
    </Link>
  )
}
