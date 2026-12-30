from graph import load_graph, get_neighbours
from matcher import find_matches
G=load_graph()


def get_candidates(question,top_n=3):
    matches=find_matches(question,top_n)
    start_ids=[cid for cid, score in matches]
    candidates=set()

    
    for cid in start_ids:
        for neighbour in get_neighbours(G,cid):
            if neighbour not in start_ids:
                candidates.add(neighbour)
    return start_ids, list(candidates)

def rank_candidates(question,candidates):

    matches = find_matches(question,top_n=len(G.nodes))
    scores = dict(matches)
    ranked = []

    for cid in candidates:
     score = scores.get(cid,0)
     ranked.append((cid,score))

    ranked.sort(key=lambda x:x[1],reverse = True)
    return ranked


if __name__=='__main__':
    start,cands = get_candidates("why do people believe in fake news?")
    print("Start:", start)
    print("Candidates:", cands)