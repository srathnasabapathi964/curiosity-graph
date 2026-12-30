import { useCallback, useEffect, useState } from 'react'
import { checkApiHealth, expandConcept, searchQuestion } from './api/client'
import Navbar from './components/Navbar'
import StarfieldCanvas from './components/StarfieldCanvas'
import { spaceSound } from './utils/sound'
import HomeView from './views/HomeView'
import SpaceView from './views/SpaceView'
import TrailView from './views/TrailView'
import ZoomView from './views/ZoomView'

function shortenQuestion(q) {
  const clean = q.replace(/[?!.]+$/, '').trim()
  if (clean.length <= 22) return clean
  return `${clean.slice(0, 20)}…`
}

export default function App() {
  const [view, setView] = useState('home') // 'home' | 'space' | 'zoom' | 'trail'
  const [warpSignal, setWarpSignal] = useState(0)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [apiLive, setApiLive] = useState(false)

  const [activeQuestion, setActiveQuestion] = useState('')
  const [spaceData, setSpaceData] = useState(null)
  const [loadingSpace, setLoadingSpace] = useState(false)

  const [zoomData, setZoomData] = useState(null) // { concept, neighbours }
  const [breadcrumbs, setBreadcrumbs] = useState([])
  const [trail, setTrail] = useState([])

  useEffect(() => {
    checkApiHealth().then(setApiLive)
  }, [])

  const triggerWarp = useCallback(() => {
    setWarpSignal((n) => n + 1)
    spaceSound.playWarp()
  }, [])

  const pushTrail = useCallback((entry) => {
    setTrail((prev) => {
      const last = prev[prev.length - 1]
      if (last && last.id === entry.id && last.type === entry.type) return prev
      return [...prev, entry]
    })
  }, [])

  const handleLaunchQuestion = useCallback(
    async (question) => {
      triggerWarp()
      setActiveQuestion(question)
      setLoadingSpace(true)
      setView('space')

      const shortLabel = shortenQuestion(question)
      setBreadcrumbs([{ type: 'question', id: question, label: shortLabel }])
      pushTrail({
        type: 'question',
        id: question,
        label: question,
        shortLabel,
        description: 'Starting question',
      })

      const res = await searchQuestion(question)
      setApiLive(Boolean(res.isLive))
      setSpaceData(res)
      setLoadingSpace(false)
    },
    [pushTrail, triggerWarp]
  )

  const handleZoomConcept = useCallback(
    async (concept, resetTrailStart = false) => {
      triggerWarp()
      const res = await expandConcept(concept.id)
      setApiLive(Boolean(res.isLive))
      setZoomData({
        concept: res.concept || concept,
        neighbours: res.neighbours || [],
      })

      const targetConcept = res.concept || concept
      setBreadcrumbs((prev) => {
        if (resetTrailStart) {
          return [{ type: 'concept', id: targetConcept.id, label: targetConcept.name }]
        }
        const existingIdx = prev.findIndex((b) => b.id === targetConcept.id)
        if (existingIdx !== -1) return prev.slice(0, existingIdx + 1)
        return [...prev, { type: 'concept', id: targetConcept.id, label: targetConcept.name }]
      })

      pushTrail({
        type: 'concept',
        id: targetConcept.id,
        label: targetConcept.name,
        description: targetConcept.description,
      })

      setView('zoom')
    },
    [pushTrail, triggerWarp]
  )

  const handleNavigate = useCallback(
    async (targetView) => {
      if (targetView === 'space' && !spaceData) {
        // If user clicks Explore before asking anything, launch the signature starter!
        await handleLaunchQuestion('why do people believe in fake news?')
        return
      }
      if (targetView !== view) {
        setWarpSignal((n) => n + 1)
        spaceSound.playSelect()
      }
      setView(targetView)
    },
    [handleLaunchQuestion, spaceData, view]
  )

  const handleBackFromZoom = useCallback(() => {
    spaceSound.playSelect()
    setWarpSignal((n) => n + 1)
    if (spaceData) {
      setView('space')
    } else {
      setView('home')
    }
  }, [spaceData])

  const handleJumpBreadcrumb = useCallback(
    async (idx) => {
      const crumb = breadcrumbs[idx]
      if (!crumb) return
      if (crumb.type === 'question') {
        spaceSound.playSelect()
        setWarpSignal((n) => n + 1)
        setBreadcrumbs([crumb])
        setView('space')
      } else {
        await handleZoomConcept({ id: crumb.id, name: crumb.label })
      }
    },
    [breadcrumbs, handleZoomConcept]
  )

  const handleSelectTrailItem = useCallback(
    async (item) => {
      if (item.type === 'question') {
        await handleLaunchQuestion(item.id)
      } else {
        await handleZoomConcept({
          id: item.id,
          name: item.label,
          description: item.description || '',
        })
      }
    },
    [handleLaunchQuestion, handleZoomConcept]
  )

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev
      spaceSound.enabled = next
      if (next) spaceSound.playSelect()
      return next
    })
  }

  return (
    <main style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <StarfieldCanvas warpSignal={warpSignal} />

      <Navbar
        view={view}
        onNavigate={handleNavigate}
        activeQuestion={activeQuestion}
        onSearchSubmit={handleLaunchQuestion}
        trailCount={trail.length}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        apiLive={apiLive}
      />

      {view === 'home' && (
        <HomeView
          onLaunchQuestion={handleLaunchQuestion}
          onJumpConcept={(concept) => handleZoomConcept(concept, true)}
        />
      )}

      {view === 'space' && spaceData && (
        <SpaceView
          data={spaceData}
          loading={loadingSpace}
          onZoomConcept={(node) => handleZoomConcept(node)}
        />
      )}

      {view === 'zoom' && zoomData && (
        <ZoomView
          concept={zoomData.concept}
          neighbours={zoomData.neighbours}
          breadcrumbs={breadcrumbs}
          onBack={handleBackFromZoom}
          onHopConcept={(c) => handleZoomConcept(c)}
          onJumpBreadcrumb={handleJumpBreadcrumb}
        />
      )}

      {view === 'trail' && (
        <TrailView
          trail={trail}
          onSelectTrailItem={handleSelectTrailItem}
          onClearTrail={() => {
            spaceSound.playSelect()
            setTrail([])
          }}
          onStartExploring={() => handleNavigate('home')}
        />
      )}
    </main>
  )
}
