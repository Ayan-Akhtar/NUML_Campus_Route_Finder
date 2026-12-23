from RouteEngine import RouteEngine

engine = RouteEngine()

locations = engine.get_locations()

print("Campus locations:")
for location in locations:
    print("-", location)

result = engine.calculate_routes(
    locations[0],
    locations[-1],
    hour=12,
    crowd=2
)

print("\nShortest:", result["shortest"])
print("Fastest:", result["fastest"])