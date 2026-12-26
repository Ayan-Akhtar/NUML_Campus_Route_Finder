from RouteEngine import RouteEngine

engine = RouteEngine()

locations = engine.get_locations()
print("Campus locations:")
for location in locations:
    print("-", location)

# A pair connected in the current OpenStreetMap pedestrian extract.
result = engine.calculate_routes(
    "Gate 1",
    "Jinnah Block",
    hour=12,
    crowd=2,
)

print("\nShortest:", result["shortest"])
print("Fastest:", result["fastest"])
print("Distance:", result["fastest_distance"], "m")
print("Walking time:", result["fastest_time"], "seconds")
