from RouteEngine import RouteEngine

engine = RouteEngine()
routes = engine.get_multiple_routes(
    "Gate 1",
    "Jinnah Block",
    hour=12,
    crowd=2,
    limit=5,
)

for i, route in enumerate(routes, start=1):
    print(f"\nRoute {i}")
    print(" -> ".join(route["path"]))
    print(f"Distance: {route['distance']:.2f} meters")
    print(f"Time: {route['time']:.2f} seconds")
    print(f"Mapped geometry points: {len(route['route_points'])}")

if routes:
    print("\nFASTEST ROUTE:")
    print(" -> ".join(routes[0]["path"]))
