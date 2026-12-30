import json 
import networkx as nx

def loadgraph():
    with open('concepts.json') as f:
        data = json.load(f)

    G=nx.graph()
    for c in data:
        G.add_node(c['id'], name=c['name'], description= c['description'])
    for a,b in data['links']:
        G.add_edge(a,b)
        return G

def getneighbours(G, concept_id):
    return list(G.neighbors(concept_id))

if __name__ == "__main__":
    G = loadgraph()
    print("Concepts",G.number_of_nodes())
    print("Links",G.number_of_edges())
    print("Neighbours of confirmation_bias:", getneighbours(G, concept_id='confirmation_bias'))





