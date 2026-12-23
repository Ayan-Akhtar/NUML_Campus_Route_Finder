
import networkx as nx


from Modules.Graph import create_campus_graph
from Modules.KNN_model import train_knn
from itertools import islice


class RouteEngine:

    def __init__(self):
        self.G = create_campus_graph()
        self.model = train_knn()

    def get_locations(self):
        return list(self.G.nodes())

    def calculate_routes(self, start, goal, hour=12, crowd=2):

        if start not in self.G or goal not in self.G:
            raise ValueError("Invalid campus location")

        if start == goal:
            raise ValueError("Start and destination cannot be the same")

        H = self.G.copy()

        for u, v, data in H.edges(data=True):
            distance = data["distance"]

            prediction = self.model.predict(
                [[distance, hour, crowd]]
            )[0]

            H[u][v]["predicted_time"] = max(
                1, float(prediction)
            )

        shortest_path = nx.dijkstra_path(
            self.G,
            start,
            goal,
            weight="distance"
        )

        fastest_path = nx.astar_path(
            H,
            start,
            goal,
            heuristic=lambda node, target: 0,
            weight="predicted_time"
        )

        return {
            "shortest": shortest_path,
            "fastest": fastest_path,
            "shortest_distance": nx.path_weight(
                self.G, shortest_path, weight="distance"
            ),
            "fastest_distance": nx.path_weight(
                self.G, fastest_path, weight="distance"
            ),
            "shortest_time": nx.path_weight(
                H, shortest_path, weight="predicted_time"
            ),
            "fastest_time": nx.path_weight(
                H, fastest_path, weight="predicted_time"
            )
        }

    def get_multiple_routes(self, start, goal, hour=12, crowd=2, limit=5):

        if start not in self.G or goal not in self.G:
            raise ValueError("Invalid campus location")

        if start == goal:
            raise ValueError("Start and destination cannot be the same")

        H = self.G.copy()

        for u, v, data in H.edges(data=True):
            distance = data["distance"]

            prediction = self.model.predict(
                [[distance, hour, crowd]]
            )[0]

            H[u][v]["predicted_time"] = max(
                1, float(prediction)
            )

        routes = list(islice(
            nx.shortest_simple_paths(
                H,
                start,
                goal,
                weight="predicted_time"
            ),
            limit
        ))

        results = []

        for path in routes:
            distance = nx.path_weight(
                self.G, path, weight="distance"
            )

            predicted_time = nx.path_weight(
                H, path, weight="predicted_time"
            )

            results.append({
                "path": path,
                "distance": distance,
                "time": predicted_time
            })

        return results
