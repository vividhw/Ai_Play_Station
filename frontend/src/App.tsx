/**
 * 根组件
 * 定义应用路由结构
 */

import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import LobbyPage from './pages/LobbyPage'
import GameRoomPage from './pages/GameRoomPage'
import SpectatePage from './pages/SpectatePage'
import SettingsPage from './pages/SettingsPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="lobby" element={<LobbyPage />} />
        <Route path="room/:roomId" element={<GameRoomPage />} />
        <Route path="spectate/:roomId" element={<SpectatePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  )
}

export default App
