from collections import deque
import networkx as nx

def bfs(G, start, goal):

    queue = deque([[start]])
    visited = {start}

    while queue:

        path = queue.popleft()
        node = path[-1]

        if node == goal:
            return path

        for neighbor in G.neighbors(node):

            if neighbor not in visited:

                visited.add(neighbor)
                queue.append(path + [neighbor])

    return None


def dfs(G, start, goal):

    stack = [[start]]
    visited = set()

    while stack:

        path = stack.pop()
        node = path[-1]

        if node == goal:
            return path

        if node not in visited:

            visited.add(node)

            for neighbor in G.neighbors(node):
                if neighbor not in visited:
                    stack.append(path + [neighbor])

    return None
def astar_fastest(G, start, goal, model, hour, crowd):

    H = G.copy()

    for u, v, data in H.edges(data=True):

        distance = data["distance"]

        features = [[distance, hour, crowd]]

        predicted_time = model.predict(features)[0]

        H[u][v]["predicted_time"] = max(
            1, float(predicted_time)
        )

    # Minimum possible travel time per meter.
    # Assumes maximum walking speed of 2.5 m/s.
    def heuristic(node, target):

        remaining_distance = nx.shortest_path_length(
            G, node, target, weight="distance"
        )

        return remaining_distance / 2.5

    path = nx.astar_path(
        H,
        start,
        goal,
        heuristic=heuristic,
        weight="predicted_time"
    )

    return path, H