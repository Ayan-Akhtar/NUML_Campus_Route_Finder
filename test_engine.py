from RouteEngine import RouteEngine


engine = RouteEngine()

print("KNN selected K:", engine.backend.model.knn_best_k_)
print("KNN test MAE:", round(engine.backend.model.knn_test_mae_, 2), "seconds")

print("\nCampus locations:")
for location in engine.get_locations():
    print("-", location)

result = engine.calculate_routes("Gate 1", "Jinnah Block")
print("\nShortest:", result["shortest"])
print("Fastest:", result["fastest"])
print("Distance:", result["fastest_distance"], "m")
print("Predicted walking time:", result["fastest_time"], "seconds")
