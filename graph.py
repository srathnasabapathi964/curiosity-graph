import json
import networkx as nx


def load_graph():
    with open("concepts.json") as f:
        data = json.load(f)

    G = nx.Graph()

    for c in data["concepts"]:
        G.add_node(c["id"], name=c["name"], description=c["description"])

    for a, b in data["links"]:
        G.add_edge(a, b)

    return G


def get_neighbours(G, concept_id):
    return list(G.neighbors(concept_id))


if __name__ == "__main__":
    G = load_graph()
    print("Concepts:", G.number_of_nodes())
    print("Links:", G.number_of_edges())
    print("Neighbours of confirmation_bias:", get_neighbours(G, "confirmation_bias"))