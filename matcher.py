from sentence_transformers import SentenceTransformer, util
from graph import load_graph
model = SentenceTransformer("all-MiniLM-L6-v2")

G = load_graph()

concept_ids = list(G.nodes)

texts = [G.nodes[cid]["name"] + ". " + G.nodes[cid]["description"] 
for cid in concept_ids]


concept_vectors = model.encode(texts, convert_to_tensor=True,normalize_embeddings=True)

def find_matches(question, top_n=3):


    q_vector = model.encode(question,convert_to_tensor=True,
    normalize_embeddings=True)


    scores = util.cos_sim(q_vector, concept_vectors)[0]
    best = scores.topk(min(top_n, len(concept_ids)))

    return [(concept_ids[int(i)], round(float(score), 3)) for score, i in zip(best.values, best.indices)]




if __name__ == "__main__":
    question = "why do people believe in fake news?"
    matches = find_matches(question)
    for concept_id, score in matches:
        print(f"{concept_id}: {G.nodes[concept_id]['name']} ({score})")