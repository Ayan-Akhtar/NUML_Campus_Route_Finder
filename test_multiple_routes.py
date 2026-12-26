from RouteEngine import RouteEngine


engine = RouteEngine()
routes = engine.get_multiple_routes(
    "Gate 1",
    "Jinnah Block",
    limit=5,
)

for i, route in enumerate(routes, start=1):
    print(f"\\nRoute {i}")
    print(" -> ".join(route["path"]))
    print(f"Distance: {route['distance']:.2f} metres")
    print(f"Predicted time: {route['time']:.2f} seconds")
    print(f"Mapped geometry points: {len(route['route_points'])}")

if routes:
    print("\\nFASTEST ROUTE:")
    fastest = min(routes, key=lambda route: route["time"])
    print(" -> ".join(fastest["path"]))
