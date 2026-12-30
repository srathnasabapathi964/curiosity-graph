from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from graph import load_graph,get_neighbours
from recommend import get_candidates,rank_candidates

app= FastAPI()  
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

G=load_graph()

def concept_info(cid):
    return {
        "id": cid,
        "name":G.nodes[cid]["name"],
        "description":G.nodes[cid]["description"]
        }


@app.get("/")
def home():
    return {"message": "API is running"}


@app.get("/search")
def search(q:str):
    start_ids, candidates=get_candidates(q)
    ranked=rank_candidates(q,candidates)
    return {
        "question" : q,
        "start": [concept_info(cid) for cid in start_ids],
        "candidates": [
            {**concept_info(cid),"score":score} for cid,score in ranked],
    }


@app.get("/expand/{concept_id}")
def expand(concept_id:str):
    if concept_id not in G:
        raise HTTPException(status_code=404, detail="Concept not found")
    neighbours=get_neighbours(G,concept_id)
    return {
        "concept": concept_info(concept_id),
        "neighbours":[concept_info(cid) for cid in neighbours],
    }

