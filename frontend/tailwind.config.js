/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 狼人杀主题色
        werewolf: {
          dark: '#1a1a2e',
          card: '#16213e',
          accent: '#e94560',
          gold: '#f5a623',
          blue: '#0f3460',
          light: '#eaeaea',
        },
        // 阵营色
        camp: {
          werewolf: '#c0392b',
          villager: '#27ae60',
        },
        // 角色色
        role: {
          werewolf: '#e74c3c',
          prophet: '#3498db',
          witch: '#9b59b6',
          hunter: '#e67e22',
          villager: '#2ecc71',
        },
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        body: ['Noto Sans SC', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-glow': 'pulseGlow 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(233, 69, 96, 0.5)' },
          '50%': { boxShadow: '0 0 20px rgba(233, 69, 96, 0.8)' },
        },
      },
    },
  },
  plugins: [],
}
