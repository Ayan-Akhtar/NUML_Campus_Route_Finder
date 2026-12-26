"""Campus walking route engine backed by the OpenStreetMap pedestrian network."""
from Modules.PedestrianGraph import PedestrianRouteEngine


class RouteEngine:
    def __init__(self):
        self.backend = PedestrianRouteEngine()

    def get_locations(self):
        return self.backend.get_locations()

    def get_multiple_routes(self, start, goal, hour=12, crowd=2, limit=5):
        return self.backend.get_multiple_routes(start, goal, hour, crowd, limit)

    def calculate_routes(self, start, goal, hour=12, crowd=2):
        routes = self.get_multiple_routes(start, goal, hour, crowd, limit=5)
        if not routes:
            raise ValueError("No mapped pedestrian route found.")
        shortest = min(routes, key=lambda r: r["distance"])
        fastest = min(routes, key=lambda r: r["time"])
        return {
            "shortest": shortest["path"],
            "fastest": fastest["path"],
            "shortest_distance": shortest["distance"],
            "fastest_distance": fastest["distance"],
            "shortest_time": shortest["time"],
            "fastest_time": fastest["time"],
        }
