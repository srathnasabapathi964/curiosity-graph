from recommend import get_candidates, rank_candidates,G

while True :
    question = input("Ask a question(or type quit): ")
    if question.lower()=="quit":
        break
    start,cands=get_candidates(question, top_n=3)
    print("You are exploring:", [G.nodes[c]["name"] for c in start])
        
    print("you could explore next(best first):")
    for cid,score in rank_candidates(question,cands):
        print(f"{G.nodes[cid]['name']} ({score})")
    print()

