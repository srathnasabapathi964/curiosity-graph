// Connects to the Python FastAPI backend (with offline fallback from concepts.json
// so the interactive preview still works smoothly even before uvicorn is started).

const API_BASE = import.meta.env.VITE_API_URL || '/api'
const DIRECT_API_BASE = 'http://127.0.0.1:8000'

const FALLBACK_CONCEPTS = [
  { id: 'psychology', name: 'Psychology', description: 'The study of mind and behaviour' },
  { id: 'cognitive_bias', name: 'Cognitive Bias', description: 'Systematic errors in how people think and judge' },
  { id: 'confirmation_bias', name: 'Confirmation Bias', description: 'Favouring information that confirms what you already believe' },
  { id: 'decision_making', name: 'Decision Making', description: 'Choosing between options' },
  { id: 'scientific_reasoning', name: 'Scientific Reasoning', description: 'Forming conclusions from evidence and testing ideas' },
  { id: 'misinformation', name: 'Misinformation', description: 'False or misleading information, such as fake news' },
  { id: 'pattern_recognition', name: 'Pattern Recognition', description: 'Noticing regularities in data or the world' },
  { id: 'apophenia', name: 'Apophenia', description: 'Seeing patterns or meaning in random events' },
  { id: 'probability', name: 'Probability', description: 'The mathematics of how likely events are' },
  { id: 'randomness', name: 'Randomness', description: 'Events with no predictable pattern' },
  { id: 'memory', name: 'Memory', description: 'How the brain stores and recalls information' },
  { id: 'attention', name: 'Attention', description: 'How the mind focuses on some things and ignores others' },
  { id: 'perception', name: 'Perception', description: 'How the brain interprets sensory information' },
  { id: 'social_influence', name: 'Social Influence', description: 'How other people change our beliefs and behaviour' },
  { id: 'groupthink', name: 'Groupthink', description: 'Groups making poor decisions to keep agreement' },
  { id: 'belief_systems', name: 'Belief Systems', description: 'Sets of beliefs such as religion or ideology that shape how people see the world' },
  { id: 'critical_thinking', name: 'Critical Thinking', description: 'Carefully questioning and evaluating claims' },
  { id: 'emotion', name: 'Emotion', description: 'Feelings that influence thought and action' },
  { id: 'intuition', name: 'Intuition', description: 'Quick gut feelings without conscious reasoning' },
  { id: 'heuristics', name: 'Heuristics', description: 'Mental shortcuts used to make fast judgments' },
  { id: 'anchoring_bias', name: 'Anchoring Bias', description: 'Relying too heavily on the first piece of information seen' },
  { id: 'availability_heuristic', name: 'Availability Heuristic', description: 'Judging how common something is by how easily examples come to mind' },
  { id: 'statistics', name: 'Statistics', description: 'Collecting and interpreting data to find real effects' },
  { id: 'correlation_vs_causation', name: 'Correlation vs Causation', description: 'Two things happening together does not mean one causes the other' },
  { id: 'media_literacy', name: 'Media Literacy', description: 'The skill of evaluating news and online sources' },
  { id: 'social_media', name: 'Social Media', description: 'Online platforms where information and opinions spread quickly' },
  { id: 'behavioural_economics', name: 'Behavioural Economics', description: 'How psychology shapes economic choices' },
  { id: 'overfitting', name: 'Overfitting', description: 'A model learning noise in data and failing on new data' },
  { id: 'machine_learning', name: 'Machine Learning', description: 'Computers learning patterns from data' },
  { id: 'information_theory', name: 'Information Theory', description: 'The mathematics of measuring and transmitting information' },
]

const FALLBACK_LINKS = [
  ['psychology', 'cognitive_bias'], ['psychology', 'memory'], ['psychology', 'attention'],
  ['psychology', 'perception'], ['psychology', 'emotion'], ['psychology', 'social_influence'],
  ['cognitive_bias', 'confirmation_bias'], ['cognitive_bias', 'anchoring_bias'],
  ['cognitive_bias', 'availability_heuristic'], ['cognitive_bias', 'heuristics'],
  ['heuristics', 'availability_heuristic'], ['heuristics', 'intuition'],
  ['confirmation_bias', 'decision_making'], ['confirmation_bias', 'scientific_reasoning'],
  ['confirmation_bias', 'misinformation'], ['confirmation_bias', 'belief_systems'],
  ['decision_making', 'behavioural_economics'], ['decision_making', 'intuition'],
  ['decision_making', 'emotion'], ['anchoring_bias', 'behavioural_economics'],
  ['scientific_reasoning', 'critical_thinking'], ['scientific_reasoning', 'statistics'],
  ['scientific_reasoning', 'correlation_vs_causation'], ['statistics', 'correlation_vs_causation'],
  ['statistics', 'probability'], ['probability', 'randomness'], ['randomness', 'apophenia'],
  ['apophenia', 'pattern_recognition'], ['pattern_recognition', 'perception'],
  ['pattern_recognition', 'machine_learning'], ['attention', 'perception'],
  ['memory', 'availability_heuristic'], ['misinformation', 'social_media'],
  ['misinformation', 'media_literacy'], ['media_literacy', 'critical_thinking'],
  ['social_media', 'social_influence'], ['social_influence', 'groupthink'],
  ['groupthink', 'decision_making'], ['belief_systems', 'social_influence'],
  ['machine_learning', 'overfitting'], ['overfitting', 'statistics'],
  ['machine_learning', 'information_theory'], ['probability', 'information_theory'],
]

const CONCEPT_MAP = Object.fromEntries(FALLBACK_CONCEPTS.map((c) => [c.id, c]))

function getLocalNeighbours(id) {
  const ids = new Set()
  for (const [a, b] of FALLBACK_LINKS) {
    if (a === id) ids.add(b)
    if (b === id) ids.add(a)
  }
  return Array.from(ids).map((nid) => CONCEPT_MAP[nid]).filter(Boolean)
}

function scoreLocalConcept(question, concept) {
  const qWords = question.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
  const text = `${concept.name} ${concept.description}`.toLowerCase()
  let hits = 0
  for (const w of qWords) {
    if (w.length < 3) continue
    if (text.includes(w)) hits += 0.24
  }
  // Semantic keyword hints so starter prompts feel spot-on even offline
  const qLower = question.toLowerCase()
  const boostPairs = [
    ['fake news', ['misinformation', 'confirmation_bias', 'social_media', 'media_literacy', 'critical_thinking', 'belief_systems']],
    ['gut', ['intuition', 'heuristics', 'emotion', 'decision_making', 'availability_heuristic']],
    ['feeling', ['emotion', 'intuition', 'decision_making']],
    ['pattern', ['pattern_recognition', 'apophenia', 'randomness', 'overfitting', 'probability']],
    ['random', ['randomness', 'apophenia', 'probability', 'statistics']],
    ['bias', ['cognitive_bias', 'confirmation_bias', 'anchoring_bias', 'availability_heuristic']],
    ['ai', ['machine_learning', 'overfitting', 'pattern_recognition', 'information_theory']],
  ]
  for (const [needle, ids] of boostPairs) {
    if (qLower.includes(needle)) {
      const idx = ids.indexOf(concept.id)
      if (idx !== -1) hits += 0.72 - idx * 0.08
    }
  }
  // Small deterministic tie-breaker
  let tie = 0
  for (let i = 0; i < concept.id.length; i += 1) tie += concept.id.charCodeAt(i)
  return Number(Math.min(0.94, 0.22 + hits + (tie % 13) * 0.008).toFixed(3))
}

function localSearch(question) {
  const scored = FALLBACK_CONCEPTS
    .map((c) => ({ ...c, score: scoreLocalConcept(question, c) }))
    .sort((a, b) => b.score - a.score)

  const start = scored.slice(0, 3).map(({ id, name, description }) => ({ id, name, description }))
  const startSet = new Set(start.map((s) => s.id))
  const candSet = new Set()
  for (const s of start) {
    for (const n of getLocalNeighbours(s.id)) {
      if (!startSet.has(n.id)) candSet.add(n.id)
    }
  }
  const candidates = Array.from(candSet)
    .map((id) => {
      const c = CONCEPT_MAP[id]
      return { ...c, score: scoreLocalConcept(question, c) }
    })
    .sort((a, b) => b.score - a.score)

  return { question, start, candidates }
}

async function fetchJsonWithTimeout(path, timeoutMs = 3500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    // Try direct localhost:8000 if Vite proxy isn't active (e.g. preview build)
    const directRes = await fetch(`${DIRECT_API_BASE}${path}`, { signal: controller.signal })
    if (!directRes.ok) throw err
    return await directRes.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function checkApiHealth() {
  try {
    await fetchJsonWithTimeout('/', 1600)
    return true
  } catch {
    return false
  }
}

export async function searchQuestion(q) {
  try {
    const data = await fetchJsonWithTimeout(`/search?q=${encodeURIComponent(q)}`, 5500)
    return { ...data, isLive: true }
  } catch {
    return { ...localSearch(q), isLive: false }
  }
}

export async function expandConcept(conceptId) {
  try {
    const data = await fetchJsonWithTimeout(`/expand/${encodeURIComponent(conceptId)}`, 4500)
    return { ...data, isLive: true }
  } catch {
    const concept = CONCEPT_MAP[conceptId] || FALLBACK_CONCEPTS[0]
    return {
      concept,
      neighbours: getLocalNeighbours(concept.id),
      isLive: false,
    }
  }
}

export function getAmbientConcepts() {
  return FALLBACK_CONCEPTS
}

export { getLocalNeighbours }
