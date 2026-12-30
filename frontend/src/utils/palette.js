// Curated soft pastel-luminous planet palettes matching the 3D starfield toy look
export const PLANET_PALETTES = [
  {
    name: 'coral',
    core: '#FFA996',
    highlight: '#FFE7DF',
    shadow: '#C8594A',
    glow: 'rgba(255, 138, 118, 0.45)',
    tether: 'rgba(255, 169, 150, 0.38)',
  },
  {
    name: 'peach',
    core: '#FFC18E',
    highlight: '#FFF0DF',
    shadow: '#C97542',
    glow: 'rgba(255, 184, 130, 0.42)',
    tether: 'rgba(255, 193, 142, 0.38)',
  },
  {
    name: 'mint',
    core: '#8BE7BE',
    highlight: '#E6FFF4',
    shadow: '#3C9E76',
    glow: 'rgba(130, 232, 186, 0.42)',
    tether: 'rgba(139, 231, 190, 0.36)',
  },
  {
    name: 'ice',
    core: '#94CEFF',
    highlight: '#EBF6FF',
    shadow: '#467BB8',
    glow: 'rgba(140, 200, 255, 0.45)',
    tether: 'rgba(148, 206, 255, 0.38)',
  },
  {
    name: 'lavender',
    core: '#C2A8FF',
    highlight: '#F3EDFF',
    shadow: '#7354BD',
    glow: 'rgba(184, 158, 255, 0.45)',
    tether: 'rgba(194, 168, 255, 0.38)',
  },
  {
    name: 'butter',
    core: '#FFE28A',
    highlight: '#FFF9E0',
    shadow: '#C79638',
    glow: 'rgba(255, 222, 125, 0.42)',
    tether: 'rgba(255, 226, 138, 0.38)',
  },
  {
    name: 'rose',
    core: '#F4A7D6',
    highlight: '#FFEBF7',
    shadow: '#B35591',
    glow: 'rgba(244, 167, 214, 0.42)',
    tether: 'rgba(244, 167, 214, 0.36)',
  },
]

export function getPlanetPalette(id = '') {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  }
  return PLANET_PALETTES[hash % PLANET_PALETTES.length]
}

export function hasPlanetRing(id = '') {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 17 + id.charCodeAt(i)) >>> 0
  }
  return hash % 3 === 0
}
