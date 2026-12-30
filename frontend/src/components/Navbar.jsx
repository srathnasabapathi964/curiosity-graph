import { useEffect, useState } from 'react'
import { Search, Volume2, VolumeX } from 'lucide-react'

export default function Navbar({
  view,
  onNavigate,
  activeQuestion,
  onSearchSubmit,
  trailCount,
  soundEnabled,
  onToggleSound,
  apiLive,
}) {
  const [draft, setDraft] = useState(activeQuestion || '')

  useEffect(() => {
    setDraft(activeQuestion || '')
  }, [activeQuestion])

  // Sync draft when question changes externally
  const showInlineSearch = view === 'space'

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = draft.trim()
    if (trimmed) onSearchSubmit(trimmed)
  }

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 30,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '18px 28px',
        pointerEvents: 'none',
      }}
    >
      {/* Left Logo */}
      <button
        type="button"
        onClick={() => onNavigate('home')}
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '17px',
          fontWeight: 600,
          letterSpacing: '-0.02em',
          color: '#F5F7FF',
          transition: 'opacity 0.2s ease',
        }}
        title="Back to sky"
      >
        <span
          style={{
            position: 'relative',
            width: '22px',
            height: '22px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '999px',
              background: '#FFD88A',
              boxShadow: '0 0 12px rgba(255, 216, 138, 0.8)',
            }}
          />
          <span
            style={{
              position: 'absolute',
              inset: '1px',
              borderRadius: '999px',
              border: '1.25px solid rgba(255, 255, 255, 0.45)',
              transform: 'rotate(-28deg) scaleY(0.56)',
            }}
          />
        </span>
        <span className="font-display">curiosity</span>
      </button>

      {/* Center inline search pill (only in Space view) */}
      {showInlineSearch && (
        <form
          onSubmit={handleSubmit}
          className="glass-pill"
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '7px 14px',
            borderRadius: '999px',
            width: 'min(420px, 44vw)',
          }}
        >
          <Search size={14} style={{ color: 'rgba(226, 232, 255, 0.55)', flexShrink: 0 }} />
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={activeQuestion || 'Ask another question...'}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '13.5px',
              color: '#F5F7FF',
            }}
          />
        </form>
      )}

      {/* Right minimal navigation */}
      <nav
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: '18px',
          fontSize: '13.5px',
          fontWeight: 500,
        }}
      >
        <button
          type="button"
          onClick={() => onNavigate('space')}
          style={{
            color: view === 'space' || view === 'zoom' ? '#FFFFFF' : 'rgba(226, 232, 255, 0.62)',
            borderBottom: view === 'space' || view === 'zoom' ? '1.5px solid rgba(255,255,255,0.85)' : '1.5px solid transparent',
            paddingBottom: '2px',
            transition: 'color 0.2s ease',
          }}
        >
          Explore
        </button>

        <button
          type="button"
          onClick={() => onNavigate('trail')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: view === 'trail' ? '#FFFFFF' : 'rgba(226, 232, 255, 0.62)',
            borderBottom: view === 'trail' ? '1.5px solid rgba(255,255,255,0.85)' : '1.5px solid transparent',
            paddingBottom: '2px',
            transition: 'color 0.2s ease',
          }}
        >
          Trail
          {trailCount > 0 && (
            <span
              style={{
                fontSize: '11px',
                padding: '1px 6px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.12)',
                color: '#FFE28A',
              }}
            >
              {trailCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          className="glass-pill glass-pill-interactive"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '999px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: soundEnabled ? '#FFE28A' : 'rgba(226, 232, 255, 0.45)',
          }}
          title={soundEnabled ? 'Mute space chimes' : 'Enable space chimes'}
        >
          {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>

        <span
          title={apiLive ? 'Connected to live Python FastAPI backend' : 'Interactive demo sky (start uvicorn main:app for live AI embeddings)'}
          style={{
            width: '7px',
            height: '7px',
            borderRadius: '999px',
            background: apiLive ? '#88E5B8' : '#FFD88A',
            boxShadow: apiLive ? '0 0 8px rgba(136,229,184,0.75)' : '0 0 8px rgba(255,216,138,0.65)',
          }}
        />
      </nav>
    </header>
  )
}
