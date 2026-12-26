import unittest
import math
from RouteEngine import RouteEngine


class TestRouteValidation(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.engine = RouteEngine()

    def test_available_locations(self):
        locations = self.engine.get_locations()

        self.assertIn("Gate 1", locations)
        self.assertIn("Jinnah Block", locations)
        self.assertGreater(len(locations), 1)

    def test_route_availability(self):
        routes = self.engine.get_multiple_routes(
            "Gate 1", "Jinnah Block"
        )

        self.assertGreater(len(routes), 0)

    def test_positive_distance_and_time(self):
        routes = self.engine.get_multiple_routes(
            "Gate 1", "Jinnah Block"
        )

        self.assertTrue(routes)

        for route in routes:
            self.assertTrue(math.isfinite(route["distance"]))
            self.assertTrue(math.isfinite(route["time"]))
            self.assertGreater(route["distance"], 0)
            self.assertGreater(route["time"], 0)

    def test_route_geometry(self):
        routes = self.engine.get_multiple_routes(
            "Gate 1", "Jinnah Block"
        )

        self.assertTrue(routes)

        for route in routes:
            self.assertGreaterEqual(
                len(route["route_points"]), 2
            )

    def test_fastest_route(self):
        routes = self.engine.get_multiple_routes(
            "Gate 1", "Jinnah Block"
        )

        result = self.engine.calculate_routes(
            "Gate 1", "Jinnah Block"
        )

        expected_time = min(
            route["time"] for route in routes
        )

        self.assertAlmostEqual(
            result["fastest_time"], expected_time
        )

    def test_shortest_route(self):
        routes = self.engine.get_multiple_routes(
            "Gate 1", "Jinnah Block"
        )

        result = self.engine.calculate_routes(
            "Gate 1", "Jinnah Block"
        )

        expected_distance = min(
            route["distance"] for route in routes
        )

        self.assertAlmostEqual(
            result["shortest_distance"], expected_distance
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
