import networkx as nx

def create_campus_graph():

    G = nx.Graph()

    locations = [
        "Gate 1",
        "Gate 2",
        "Gate 3",
        "Jinnah Block",
        "Rumi Block",
        "Salam Block",
        "Central Library",
        "Ghazali Block",
        "Ghalib Block",
        "Ibn-e-Khaldun Block",
        "Iqbal Block",
        "Johar Block",
        "Ibn-e-Rushd Block",
        "Cafeteria",
        "Gymnasium"
    ]

    G.add_nodes_from(locations)

    connections = [
        ("Gate 1", "Jinnah Block", 120),
        ("Gate 2", "Jinnah Block", 80),
        ("Jinnah Block", "Rumi Block", 100),
        ("Rumi Block", "Salam Block", 90),
        ("Salam Block", "Central Library", 110),
        ("Central Library", "Cafeteria", 70),
        ("Cafeteria", "Ghalib Block", 60),
        ("Ghalib Block", "Ghazali Block", 130),
        ("Ghazali Block", "Ibn-e-Khaldun Block", 100),
        ("Gate 3", "Johar Block", 90),
        ("Johar Block", "Ibn-e-Rushd Block", 100),
        ("Ibn-e-Rushd Block", "Iqbal Block", 110),
        ("Johar Block", "Gymnasium", 120),
        ("Rumi Block", "Ghazali Block", 160),
        ("Jinnah Block", "Central Library", 190),
        ("Ibn-e-Khaldun Block", "Iqbal Block", 35),
        ("Ghazali Block", "Central Library", 140)
    ]

    for a, b, distance in connections:
        G.add_edge(
            a, b,
            distance=distance
        )

    return G