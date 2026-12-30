# Curiosity Graph

> Explore any question as an interactive, physics-driven solar system of connected ideas.

Curiosity Graph pairs a semantic knowledge-graph backend (**FastAPI + NetworkX + SentenceTransformers**) with an interactive **60fps HTML5 Canvas** frontend where concepts orbit, tether, collide, and bounce around your questions.

<!-- Tip: Replace this line with a GIF or screenshot of your Solar System view -->
<!-- ![Curiosity Graph Demo](./docs/demo.gif) -->

---

## Features

- **Semantic Question Matching:** Embeds free-form questions and concept descriptions using `all-MiniLM-L6-v2` and matches them via cosine similarity.
- **Graph-Guided Exploration:** Anchors on the top 3 matching concepts (`start`), then discovers and ranks their connected neighbours in a `NetworkX` knowledge graph.
- **Interactive Physics Solar System:**
  - **3D Parallax Starfield:** Stars subtly drift toward your cursor and burst into warp streaks on navigation.
  - **Grab, Drag & Fling:** Pull any planet or moon out of its orbit, fling it so it bounces off siblings, and watch curved spring tethers pull it smoothly back.
  - **Planet Zoom & Moon Hopping:** Zoom into any concept to orbit its connected neighbours and hop deeper through the graph.
  - **Constellation Trail:** Tracks every question and concept you visit as an interactive constellation map.
  - **Optional Web Audio Chimes:** Synthesized space tones on hover, selection, bounce, and warp transitions.
- **Resilient Offline Fallback:** If the FastAPI server isn't running, the frontend automatically falls back to a local graph matcher so the UI stays interactive.

---

## How It Works

```text
User Question
   │
   ▼
SentenceTransformer ("all-MiniLM-L6-v2") ──► Cosine Similarity ──► Top 3 Start Concepts
                                                                          │
                                                                          ▼
Ranked Candidate Planets ◄── Re-rank by Similarity ◄── 1-Hop Neighbours (NetworkX)
```

1. **Search (`/search?q=...`)**: Finds the 3 closest starting concepts to your question, collects their immediate graph neighbours, and ranks those candidates by semantic similarity.
2. **Expand (`/expand/{concept_id}`)**: Returns the selected concept and all directly connected neighbours so you can hop node-to-node across topics.

---

## Tech Stack

- **Frontend:** React 19, Vite, HTML5 Canvas (custom 2.5D projection & spring-damper physics), Web Audio API, Lucide Icons
- **Backend:** Python, FastAPI, Uvicorn, NetworkX, `sentence-transformers` (`all-MiniLM-L6-v2`)
- **Data:** JSON concept & link graph (`concepts.json`)

---

## Project Structure

```text
curiosity-graph/
├── main.py              # FastAPI app (/search, /expand/{concept_id})
├── graph.py             # NetworkX graph loader & neighbour lookup
├── matcher.py           # SentenceTransformer embedding & cosine similarity search
├── recommend.py         # Candidate neighbour discovery & ranking
├── cli.py               # Terminal exploration loop
├── concepts.json        # Knowledge graph nodes and links
└── frontend/
    ├── vite.config.js   # Dev proxy (/api -> http://127.0.0.1:8000)
    └── src/
        ├── api/client.js
        ├── components/  # StarfieldCanvas, Navbar
        ├── views/       # HomeView, SpaceView, ZoomView, TrailView
        └── utils/       # orbRenderer, palette, sound
```

---

## Getting Started

### 1. Run the Python Backend

From the `curiosity-graph` root directory:

```bash
pip install fastapi uvicorn networkx sentence-transformers
uvicorn main:app --reload
```

The API will run at `http://127.0.0.1:8000`. *(Optional: run `python cli.py` for the terminal interface.)*

### 2. Run the Frontend

In a second terminal, from `curiosity-graph/frontend`:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. The status dot in the top-right corner turns green when connected to the live FastAPI backend.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Health check (`{"message": "API is running"}`) |
| `GET` | `/search?q=<question>` | Returns top `start` matches and score-ranked `candidates` |
| `GET` | `/expand/{concept_id}` | Returns concept details and direct `neighbours` |

---

## Roadmap

- [ ] Expand `concepts.json` beyond the initial starter graph across more domains
- [ ] Add an evaluation benchmark (`eval.py`) measuring Recall@3 and MRR across test questions
- [ ] Benchmark a from-scratch TF-IDF/SVD baseline against fine-tuned embeddings and a graph-based ranker
