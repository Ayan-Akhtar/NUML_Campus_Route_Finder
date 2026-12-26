"""Verify that every configured campus destination can reach every other one."""
from itertools import combinations

from RouteEngine import RouteEngine


def main():
    engine = RouteEngine()
    locations = engine.get_locations()
    failures = []

    for start, destination in combinations(locations, 2):
        try:
            routes = engine.get_multiple_routes(start, destination, limit=1)
            if not routes or len(routes[0].get("route_points", [])) < 2:
                failures.append((start, destination, "empty route geometry"))
        except Exception as error:
            failures.append((start, destination, str(error)))

    total = len(locations) * (len(locations) - 1) // 2
    print(f"Connected campus pairs: {total - len(failures)}/{total}")
    if failures:
        for start, destination, reason in failures:
            print(f"FAILED: {start} -> {destination}: {reason}")
        raise SystemExit(1)

    print("All configured campus destinations are mutually routable.")


if __name__ == "__main__":
    main()
