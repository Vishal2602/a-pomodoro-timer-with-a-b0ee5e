import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

type Mode = 'focus' | 'short' | 'long'

const DURATIONS: Record<Mode, number> = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
}

const LABELS: Record<Mode, string> = {
  focus: 'Focus',
  short: 'Short Break',
  long: 'Long Break',
}

function beep() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    osc.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(0.001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.start()
    osc.stop(ctx.currentTime + 0.6)
  } catch {
    /* no-op */
  }
}

function format(seconds: number): string {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

function App() {
  const [mode, setMode] = useState<Mode>('focus')
  const [remaining, setRemaining] = useState(DURATIONS.focus)
  const [running, setRunning] = useState(false)
  const [completed, setCompleted] = useState(0)
  const intervalRef = useRef<number | null>(null)

  const total = DURATIONS[mode]

  const switchMode = useCallback((next: Mode) => {
    setRunning(false)
    setMode(next)
    setRemaining(DURATIONS[next])
  }, [])

  useEffect(() => {
    if (!running) return
    intervalRef.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [running])

  useEffect(() => {
    if (remaining === 0 && running) {
      setRunning(false)
      beep()
      if (mode === 'focus') {
        setCompleted((c) => c + 1)
      }
    }
  }, [remaining, running, mode])

  const radius = 130
  const circumference = 2 * Math.PI * radius
  const progress = total === 0 ? 0 : (total - remaining) / total
  const dashOffset = circumference * (1 - progress)

  return (
    <main className="app">
      <h1 className="title">Pomodoro</h1>

      <div className="tabs">
        {(Object.keys(DURATIONS) as Mode[]).map((m) => (
          <button
            key={m}
            className={`tab ${mode === m ? 'active' : ''}`}
            onClick={() => switchMode(m)}
          >
            {LABELS[m]}
          </button>
        ))}
      </div>

      <div className={`ring-wrap mode-${mode}`}>
        <svg className="ring" width="300" height="300" viewBox="0 0 300 300">
          <circle
            className="ring-track"
            cx="150"
            cy="150"
            r={radius}
            fill="none"
            strokeWidth="14"
          />
          <circle
            className="ring-progress"
            cx="150"
            cy="150"
            r={radius}
            fill="none"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 150 150)"
          />
        </svg>
        <div className="ring-center">
          <span className="time">{format(remaining)}</span>
          <span className="mode-label">{LABELS[mode]}</span>
        </div>
      </div>

      <div className="controls">
        <button
          className="btn primary"
          onClick={() => {
            if (remaining === 0) setRemaining(total)
            setRunning((r) => !r)
          }}
        >
          {running ? 'Pause' : remaining === 0 ? 'Restart' : 'Start'}
        </button>
        <button
          className="btn"
          onClick={() => {
            setRunning(false)
            setRemaining(total)
          }}
        >
          Reset
        </button>
      </div>

      <p className="counter">
        Completed focus sessions: <strong>{completed}</strong>
      </p>
    </main>
  )
}

export default App
