import React, { useState, useEffect, useRef, useCallback } from 'react'

const COLORS = {
  work: '#e94560',
  shortBreak: '#0f9b6e',
  longBreak: '#3a7bd5',
  bg: '#1a1a2e',
  text: '#ffffff'
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

function ProgressRing({ progress, color, size = 200 }) {
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - progress)

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#2a2a4a"
        strokeWidth="8"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.5s ease' }}
      />
    </svg>
  )
}

function TitleBar({ onClose }) {
  return (
    <div style={{
      height: '32px',
      background: 'rgba(0,0,0,0.3)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      padding: '0 8px',
      WebkitAppRegion: 'drag'
    }}>
      <button
        onClick={onClose}
        style={{
          width: '24px',
          height: '24px',
          border: 'none',
          borderRadius: '4px',
          background: '#e94560',
          color: 'white',
          cursor: 'pointer',
          fontSize: '14px',
          lineHeight: '24px',
          textAlign: 'center',
          WebkitAppRegion: 'no-drag'
        }}
      >
        ×
      </button>
    </div>
  )
}

export default function App() {
  const [mode, setMode] = useState('work')
  const [timeLeft, setTimeLeft] = useState(25 * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [pomodoroCount, setPomodoroCount] = useState(0)
  const [totalTime, setTotalTime] = useState(25 * 60)
  const intervalRef = useRef(null)

  const WORK_TIME = 25 * 60
  const SHORT_BREAK = 5 * 60
  const LONG_BREAK = 15 * 60
  const POMODOROS_BEFORE_LONG_BREAK = 4

  const getModeColor = useCallback(() => {
    switch (mode) {
      case 'work': return COLORS.work
      case 'shortBreak': return COLORS.shortBreak
      case 'longBreak': return COLORS.longBreak
      default: return COLORS.work
    }
  }, [mode])

  const getModeLabel = useCallback(() => {
    switch (mode) {
      case 'work': return '专注'
      case 'shortBreak': return '短休息'
      case 'longBreak': return '长休息'
      default: return '专注'
    }
  }, [mode])

  const switchMode = useCallback((newMode) => {
    setMode(newMode)
    setIsRunning(false)
    switch (newMode) {
      case 'work':
        setTimeLeft(WORK_TIME)
        setTotalTime(WORK_TIME)
        break
      case 'shortBreak':
        setTimeLeft(SHORT_BREAK)
        setTotalTime(SHORT_BREAK)
        break
      case 'longBreak':
        setTimeLeft(LONG_BREAK)
        setTotalTime(LONG_BREAK)
        break
    }
  }, [])

  const handleComplete = useCallback(() => {
    setIsRunning(false)

    if (mode === 'work') {
      const newCount = pomodoroCount + 1
      setPomodoroCount(newCount)

      window.electronAPI?.showNotification('番茄钟', '专注时间结束，休息一下吧！')

      if (newCount % POMODOROS_BEFORE_LONG_BREAK === 0) {
        switchMode('longBreak')
      } else {
        switchMode('shortBreak')
      }
    } else {
      window.electronAPI?.showNotification('番茄钟', '休息结束，开始专注吧！')
      switchMode('work')
    }
  }, [mode, pomodoroCount, switchMode])

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            handleComplete()
            return 0
          }
          return t - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isRunning, handleComplete])

  const handleStartPause = () => {
    setIsRunning(!isRunning)
    if (!isRunning) {
      window.electronAPI?.minimizeToTray?.()
    }
  }

  const handleReset = () => {
    setIsRunning(false)
    setTimeLeft(totalTime)
  }

  const handleClose = () => {
    window.close()
  }

  const progress = totalTime > 0 ? (totalTime - timeLeft) / totalTime : 0
  const color = getModeColor()

  return (
    <div style={{
      height: '100vh',
      background: COLORS.bg,
      color: COLORS.text,
      display: 'flex',
      flexDirection: 'column',
      userSelect: 'none'
    }}>
      <TitleBar onClose={handleClose} />

      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        gap: '16px'
      }}>
        <div style={{ fontSize: '18px', opacity: 0.8 }}>{getModeLabel()}</div>

        <div style={{ position: 'relative' }}>
          <ProgressRing progress={progress} color={color} />
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontFamily: "'Roboto Mono', monospace",
            fontSize: '48px',
            fontWeight: 'bold'
          }}>
            {formatTime(timeLeft)}
          </div>
        </div>

        <div style={{ fontSize: '14px', opacity: 0.6 }}>
          第 {pomodoroCount} 个番茄
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
          <button
            onClick={handleStartPause}
            style={{
              width: '80px',
              height: '40px',
              border: 'none',
              borderRadius: '20px',
              background: color,
              color: 'white',
              fontSize: '14px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            {isRunning ? '暂停' : '开始'}
          </button>
          <button
            onClick={handleReset}
            style={{
              width: '60px',
              height: '40px',
              border: `2px solid ${color}`,
              borderRadius: '20px',
              background: 'transparent',
              color: color,
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            重置
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
          {['work', 'shortBreak', 'longBreak'].map(m => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              style={{
                padding: '6px 12px',
                border: 'none',
                borderRadius: '12px',
                background: mode === m ? getModeColor() : 'rgba(255,255,255,0.1)',
                color: 'white',
                fontSize: '12px',
                cursor: 'pointer',
                opacity: mode === m ? 1 : 0.6
              }}
            >
              {m === 'work' ? '专注' : m === 'shortBreak' ? '短休' : '长休'}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}