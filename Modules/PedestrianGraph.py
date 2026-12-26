"""NUML Islamabad pedestrian routing graph.

Sources:
- The road/path linework bundled with the NUML 3D campus model.
- OpenStreetMap ways exported for the campus area (GeoJSON).

Line intersections are noded before graph creation. Small gaps between
separate mapped segments are bridged only when their endpoints are within a
conservative distance. Building locations are connected to their nearest
mapped road segment for route calculation.
"""
from __future__ import annotations

import json
import math
from pathlib import Path
from itertools import islice

import networkx as nx
from shapely.geometry import LineString
from shapely.ops import unary_union

from Modules.KNN_model import train_knn

PROJECT_DIR = Path(__file__).resolve().parents[1]
SITE_DATA = PROJECT_DIR / "campus_3d" / "site" / "data"
ROAD_FILE = SITE_DATA / "pedestrian_roads.geojson"
CAMPUS_FILE = SITE_DATA / "campus.json"

ORIGIN_LAT = 33.6672
ORIGIN_LON = 73.049
METRES_PER_DEG_LAT = 111320.0

GATE_POSITIONS = {
    "Gate 1": (240.6, 76.3),
    "Gate 2": (157.8, 136.8),
    "Gate 3": (-261.8, 83.1),
}

# OSM pedestrian routing permits walking on ordinary roads unless access is
# explicitly prohibited. Motorways and trunk roads are intentionally omitted.
ALLOWED_HIGHWAYS = {
    "footway", "path", "pedestrian", "steps", "service", "track",
    "paver", "concrete", "brick", "residential", "unclassified",
    "living_street", "tertiary", "tertiary_link", "secondary",
    "secondary_link", "primary", "primary_link",
}

# Higher multipliers make mapped footways preferable to ordinary vehicle roads.
ROAD_COST = {
    "footway": 1.00, "path": 1.00, "pedestrian": 1.00,
    "paver": 1.00, "concrete": 1.00, "brick": 1.00,
    "track": 1.10, "service": 1.12, "steps": 1.22,
    "living_street": 1.25, "residential": 1.30,
    "unclassified": 1.35, "tertiary": 1.55,
    "tertiary_link": 1.75, "secondary": 1.85,
    "secondary_link": 2.00, "primary": 2.20,
    "primary_link": 2.40,
}

# OSM exports sometimes contain separate ways that almost meet but do not share
# an identical endpoint. These short joins repair mapping gaps, not long routes.
MAX_MAP_GAP_METRES = 40.0


def _local_xy(lon: float, lat: float) -> tuple[float, float]:
    x = (lon - ORIGIN_LON) * METRES_PER_DEG_LAT * math.cos(math.radians(ORIGIN_LAT))
    z = -(lat - ORIGIN_LAT) * METRES_PER_DEG_LAT
    return x, z


def _blocked(tags: dict) -> bool:
    for key in ("foot", "access"):
        if str(tags.get(key, "")).strip().lower() in {"no", "private"}:
            return True
    return False


def _iter_lines(geometry: dict):
    kind = geometry.get("type")
    coords = geometry.get("coordinates", [])
    if kind == "LineString":
        yield coords
    elif kind == "MultiLineString":
        yield from coords


def _building_locations() -> dict[str, tuple[float, float]]:
    data = json.loads(CAMPUS_FILE.read_text(encoding="utf-8"))
    locations = dict(GATE_POSITIONS)
    for building in data.get("B", []):
        name = building.get("n")
        polygon = building.get("p", [])
        if not name or len(polygon) < 6:
            continue
        points = list(zip(polygon[::2], polygon[1::2]))
        locations[name] = (
            sum(p[0] for p in points) / len(points),
            sum(p[1] for p in points) / len(points),
        )

    aliases = {
        "Central Library": "Sir Syed Library",
        "Ibn-e-Rushd Block": "Ibn Rushd Block",
        "Gymnasium": "NUML Gymnasium",
    }
    for public_name, map_name in aliases.items():
        if map_name in locations:
            locations[public_name] = locations[map_name]
    return locations


def _distance_point_segment(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az
    den = dx * dx + dz * dz
    t = 0.0 if den == 0 else max(0.0, min(1.0, ((px-ax)*dx + (pz-az)*dz) / den))
    qx, qz = ax + t * dx, az + t * dz
    return math.hypot(px-qx, pz-qz), t, qx, qz


def _flatten_lines(geometry):
    if geometry.geom_type == "LineString":
        if len(geometry.coords) >= 2:
            yield geometry
    elif hasattr(geometry, "geoms"):
        for part in geometry.geoms:
            yield from _flatten_lines(part)


class PedestrianRouteEngine:
    def __init__(self):
        if not ROAD_FILE.exists():
            raise FileNotFoundError(f"Missing OpenStreetMap road data: {ROAD_FILE}")
        if not CAMPUS_FILE.exists():
            raise FileNotFoundError(f"Missing campus map data: {CAMPUS_FILE}")
        self.locations = _building_locations()
        self.model = train_knn()
        self.G = nx.Graph()
        self._next_node = 0
        self._build_graph()

    def _new_node(self, x, z):
        node = self._next_node
        self._next_node += 1
        self.G.add_node(node, x=float(x), z=float(z))
        return node

    def _collect_source_lines(self):
        """Collect walkable lines from the 3D map and the OSM export."""
        campus = json.loads(CAMPUS_FILE.read_text(encoding="utf-8"))
        sources = []

        for road in campus.get("R", []):
            highway = str(road.get("k", "")).lower()
            flat = road.get("p", [])
            if highway not in ALLOWED_HIGHWAYS or len(flat) < 4:
                continue
            coords = list(zip(flat[::2], flat[1::2]))
            if len(coords) >= 2:
                line = LineString(coords)
                if line.length > 0.1:
                    sources.append((line, highway))

        data = json.loads(ROAD_FILE.read_text(encoding="utf-8"))
        for feature in data.get("features", []):
            tags = feature.get("properties") or {}
            highway = str(tags.get("highway", "")).lower()
            if highway not in ALLOWED_HIGHWAYS or _blocked(tags):
                continue
            for raw_line in _iter_lines(feature.get("geometry") or {}):
                coords = [
                    _local_xy(float(p[0]), float(p[1]))
                    for p in raw_line if len(p) >= 2
                ]
                if len(coords) >= 2:
                    line = LineString(coords)
                    if line.length > 0.1:
                        sources.append((line, highway))

        if not sources:
            raise ValueError("The campus files contain no usable walking roads.")
        return sources

    def _build_graph(self):
        sources = self._collect_source_lines()

        # unary_union nodes every true geometric crossing so intersecting ways
        # become connected graph junctions rather than separate components.
        noded = unary_union([line for line, _ in sources])
        segments = []
        for line in _flatten_lines(noded):
            coords = list(line.coords)
            for a, b in zip(coords, coords[1:]):
                segment = LineString([a, b])
                if segment.length < 0.05:
                    continue
                midpoint = segment.interpolate(0.5, normalized=True)
                nearest_line, highway = min(
                    sources, key=lambda item: item[0].distance(midpoint)
                )
                segments.append((a, b, highway, ROAD_COST.get(highway, 1.4)))

        # Shared coordinate keys ensure that noded intersections use the same
        # graph node. The two-decimal rounding is centimetre-level in metres.
        node_lookup = {}
        for a, b, highway, factor in segments:
            ids = []
            for point in (a, b):
                key = (round(float(point[0]), 2), round(float(point[1]), 2))
                if key not in node_lookup:
                    node_lookup[key] = self._new_node(*key)
                ids.append(node_lookup[key])
            u, v = ids
            if u == v:
                continue
            x1, z1 = self.G.nodes[u]["x"], self.G.nodes[u]["z"]
            x2, z2 = self.G.nodes[v]["x"], self.G.nodes[v]["z"]
            distance = math.hypot(x2-x1, z2-z1)
            if distance < 0.05:
                continue
            new_cost = distance * factor
            if self.G.has_edge(u, v):
                if new_cost >= self.G[u][v]["cost"]:
                    continue
            self.G.add_edge(
                u, v, distance=distance, cost=new_cost,
                road_type=highway, road=True, connector=False,
            )

        if not self.G:
            raise ValueError("The map data contains no usable pedestrian roads.")

        self._connect_small_map_gaps(MAX_MAP_GAP_METRES)
        print(
            f"NUML pedestrian graph: {self.G.number_of_nodes()} nodes, "
            f"{self.G.number_of_edges()} edges"
        )
        print(
            "Connected map components:",
            nx.number_connected_components(self.G),
        )

    def _connect_small_map_gaps(self, tolerance):
        """Join nearby disconnected line endpoints with penalised gap edges."""
        components = list(nx.connected_components(self.G))
        if len(components) <= 1:
            return

        # A disjoint-set over current components; candidate gaps are found with
        # a spatial grid to avoid quadratic comparisons across the whole map.
        parent = list(range(len(components)))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        def union(a, b):
            ra, rb = find(a), find(b)
            if ra == rb:
                return False
            parent[rb] = ra
            return True

        cell_size = tolerance
        buckets = {}
        endpoints = []
        for component_id, component in enumerate(components):
            ends = [n for n in component if self.G.degree(n) == 1]
            if not ends:
                ends = list(component)
            for node in ends:
                x = self.G.nodes[node]["x"]
                z = self.G.nodes[node]["z"]
                cell = (math.floor(x / cell_size), math.floor(z / cell_size))
                endpoints.append((node, component_id, x, z, cell))
                buckets.setdefault(cell, []).append((node, component_id, x, z))

        candidates = []
        for node, component_id, x, z, cell in endpoints:
            for dx in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for other, other_component, ox, oz in buckets.get(
                        (cell[0] + dx, cell[1] + dz), []
                    ):
                        if other_component == component_id or other <= node:
                            continue
                        gap = math.hypot(ox-x, oz-z)
                        if 0.10 < gap <= tolerance:
                            candidates.append((gap, node, other, component_id, other_component))

        candidates.sort(key=lambda item: item[0])
        for gap, u, v, cu, cv in candidates:
            if union(cu, cv):
                self.G.add_edge(
                    u, v,
                    distance=gap,
                    cost=gap * 2.0,
                    road_type="short-unmapped-gap",
                    road=False,
                    connector=True,
                )

    def get_locations(self):
        wanted = [
            "Gate 1", "Gate 2", "Gate 3", "Jinnah Block", "Rumi Block",
            "Salam Block", "Central Library", "Ghazali Block", "Ghalib Block",
            "Ibn-e-Khaldun Block", "Iqbal Block", "Johar Block",
            "Ibn-e-Rushd Block", "NUML Main Cafe", "Anaaj Cafe", "Gymnasium",
        ]
        return [name for name in wanted if name in self.locations]

    def _snap(self, graph, name, max_distance=80.0):
        if name not in self.locations:
            raise ValueError(f"'{name}' has no verified building position in the campus map.")
        x, z = self.locations[name]
        best = None
        for u, v, data in list(graph.edges(data=True)):
            if not data.get("road"):
                continue
            ax, az = graph.nodes[u]["x"], graph.nodes[u]["z"]
            bx, bz = graph.nodes[v]["x"], graph.nodes[v]["z"]
            distance, t, qx, qz = _distance_point_segment(x, z, ax, az, bx, bz)
            if best is None or distance < best[0]:
                best = (distance, u, v, t, qx, qz)

        if best is None or best[0] > max_distance:
            nearest = "unavailable" if best is None else f"{best[0]:.1f} m"
            raise ValueError(
                f"No mapped walking road is close enough to {name} "
                f"(nearest mapped road: {nearest})."
            )

        distance, u, v, t, qx, qz = best
        snap_node = max(n for n in graph.nodes if isinstance(n, int)) + 1
        graph.add_node(snap_node, x=qx, z=qz)
        edge = dict(graph.get_edge_data(u, v))
        graph.remove_edge(u, v)
        factor = edge["cost"] / edge["distance"] if edge["distance"] else 1.0
        for old_node in (u, v):
            ox, oz = graph.nodes[old_node]["x"], graph.nodes[old_node]["z"]
            part_distance = math.hypot(qx-ox, qz-oz)
            if part_distance > 0.01:
                graph.add_edge(
                    old_node, snap_node,
                    distance=part_distance,
                    cost=part_distance * factor,
                    road_type=edge.get("road_type", "path"),
                    road=True,
                    connector=False,
                )
        entrance = f"{name}__entrance"
        graph.add_node(entrance, x=x, z=z)
        graph.add_edge(
            entrance, snap_node,
            distance=distance,
            cost=distance * 1.6,
            road_type="building-access-connector",
            road=False,
            connector=True,
        )
        return entrance

    def get_multiple_routes(self, start, goal, limit=5, hour=12):
        if start == goal:
            raise ValueError("Start and destination cannot be the same")
        if not isinstance(hour, (int, float)) or not 0 <= hour <= 23:
            raise ValueError("Hour must be between 0 and 23.")

        graph = self.G.copy()
        start_node = self._snap(graph, start)
        goal_node = self._snap(graph, goal)

        if not nx.has_path(graph, start_node, goal_node):
            raise ValueError(
                f"No connected walking route is mapped between {start} and {goal}. "
                "The available map data still has a gap in this area."
            )

        # Ask for extra graph paths because separate OSM ways can describe the
        # same physical corridor with slightly different vertex segmentation.
        candidate_paths = islice(
            nx.shortest_simple_paths(graph, start_node, goal_node, weight="cost"),
            max(80, int(limit) * 20),
        )
        results = []
        seen_geometries = []
        for path in candidate_paths:
            distance = nx.path_weight(graph, path, weight="distance")
            effective_distance = nx.path_weight(graph, path, weight="cost")
            # KNN uses physical route distance and the requested time of day.
            # If no real training CSV exists yet, train_knn() supplies a
            # clearly labelled distance/speed fallback so the app still runs.
            seconds = max(
                1.0,
                float(self.model.predict([[distance, float(hour)]])[0]),
            )
            points = [
                [float(graph.nodes[node]["x"]), float(graph.nodes[node]["z"])]
                for node in path
            ]
            # Deduplicate nearly identical alternatives created by overlapping
            # OSM ways or different segmentation of the same mapped walkway.
            route_line = LineString(points)
            if any(route_line.hausdorff_distance(old) <= 8.0 for old in seen_geometries):
                continue
            seen_geometries.append(route_line)
            clean = []
            for point in points:
                if not clean or math.hypot(
                    point[0]-clean[-1][0], point[1]-clean[-1][1]
                ) > 0.05:
                    clean.append(point)
            results.append({
                "path": [start, goal],
                "distance": round(distance, 1),
                "time": round(seconds, 1),
                "route_points": clean,
            })
            if len(results) >= max(1, int(limit)):
                break
        return results
