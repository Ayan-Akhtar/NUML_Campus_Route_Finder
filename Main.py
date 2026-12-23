import networkx as nx

from Modules.Graph import create_campus_graph
from Modules.Search import bfs, dfs
from Modules.KNN_model import train_knn
from Modules.Visualization import draw_campus


print("\n" + "=" * 55)
print("          NUML SMART CAMPUS ROUTE FINDER")
print("=" * 55)

G = create_campus_graph()

print("\nCampus graph created successfully!")
print("Total locations:", G.number_of_nodes())
print("Total connections:", G.number_of_edges())

print("\nTraining KNN model...")

model = train_knn()

print("KNN model trained successfully!")

print("\n" + "=" * 55)
print("                 CAMPUS LOCATIONS")
print("=" * 55)

locations = list(G.nodes())

for i, location in enumerate(locations, start=1):
    print(f"{i}. {location}")

print("\n" + "=" * 55)
print("                  SELECT YOUR ROUTE")
print("=" * 55)

start = input("Enter starting location: ").strip()
goal = input("Enter destination: ").strip()

if start not in G or goal not in G:
    print("\nInvalid location! Please check the spelling.")
    raise SystemExit

if start == goal:
    print("\nYou are already at your destination!")
    raise SystemExit

try:
    hour = int(input("Enter hour (8-17): "))
    if not 8 <= hour <= 17:
        raise ValueError

    crowd = int(input("Enter crowd level (1-4): "))
    if not 1 <= crowd <= 4:
        raise ValueError

except ValueError:
    print("\nInvalid input! Enter hour from 8 to 17 and crowd level from 1 to 4.")
    raise SystemExit

bfs_path = bfs(G, start, goal)
dfs_path = dfs(G, start, goal)

print("\n" + "=" * 55)
print("                    BFS ROUTE")
print("=" * 55)

if bfs_path:
    print(" -> ".join(bfs_path))
else:
    print("No route found!")

print("\n" + "=" * 55)
print("                    DFS ROUTE")
print("=" * 55)

if dfs_path:
    print(" -> ".join(dfs_path))
else:
    print("No route found!")

shortest_path = nx.dijkstra_path(
    G,
    start,
    goal,
    weight="distance"
)

shortest_distance = nx.path_weight(
    G,
    shortest_path,
    weight="distance"
)

H = G.copy()

for u, v, data in H.edges(data=True):
    distance = data["distance"]
    prediction = model.predict([[distance, hour, crowd]])[0]
    H[u][v]["predicted_time"] = max(1, float(prediction))

def heuristic(node, target):
    return 0

fastest_path = nx.astar_path(
    H,
    start,
    goal,
    heuristic=heuristic,
    weight="predicted_time"
)

fastest_distance = nx.path_weight(
    G,
    fastest_path,
    weight="distance"
)

shortest_time = nx.path_weight(
    H,
    shortest_path,
    weight="predicted_time"
)

fastest_time = nx.path_weight(
    H,
    fastest_path,
    weight="predicted_time"
)

print("\n" + "=" * 55)
print("                   ROUTE COMPARISON")
print("=" * 55)

print("\n1. SHORTEST DISTANCE ROUTE")
print("-" * 55)
print(" -> ".join(shortest_path))
print(f"Total Distance: {shortest_distance:.2f} meters")
print(f"Predicted Walking Time: {shortest_time:.2f} seconds")

print("\n2. FASTEST PREDICTED ROUTE")
print("-" * 55)
print(" -> ".join(fastest_path))
print(f"Total Distance: {fastest_distance:.2f} meters")
print(f"Predicted Walking Time: {fastest_time:.2f} seconds")

distance_difference = fastest_distance - shortest_distance
time_difference = shortest_time - fastest_time

print("\n" + "=" * 55)
print("                    FINAL ANALYSIS")
print("=" * 55)

print(f"Distance Difference: {abs(distance_difference):.2f} meters")

if time_difference > 0:
    print(f"Time Saved: {time_difference:.2f} seconds")
elif time_difference < 0:
    print(f"Additional Time: {abs(time_difference):.2f} seconds")
else:
    print("Time Difference: 0.00 seconds")

if fastest_time < shortest_time:
    print("\nThe fastest predicted route saves walking time.")
elif fastest_time > shortest_time:
    print("\nThe shortest-distance route has a lower predicted time.")
else:
    print("\nBoth routes have equal predicted walking time.")

print("\n" + "=" * 55)
print("                 ROUTE VISUALIZATION")
print("=" * 55)

print("\nDisplaying shortest distance route...")
draw_campus(G, shortest_path)

print("\nDisplaying fastest predicted route...")
draw_campus(G, fastest_path)

print("\nProject completed successfully!")
print("=" * 55)
