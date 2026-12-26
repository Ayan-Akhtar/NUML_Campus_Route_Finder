# NUML Campus walking-route data

## Routing sources

The route engine uses two local sources in the same coordinate system as the 3D campus map:

1. The campus road/path geometry (`campus_3d/site/data/campus.json`).
2. The OpenStreetMap Overpass export (`campus_3d/site/data/pedestrian_roads.geojson`).

The graph now nodes line intersections before routing. This matters because two mapped paths can cross geometrically without having shared endpoint records. Nearby disconnected map endpoints are joined only when the gap is at most 40 metres; those joins receive a higher route cost so the engine prefers mapped footways and service paths.

## Access assumptions

Footways, paths, pedestrian ways, steps, service roads, tracks, paved ways, residential/unclassified roads and ordinary tertiary/secondary/primary roads are considered walkable unless the OSM way explicitly says `foot=no`, `foot=private`, `access=no`, or `access=private`. Higher costs are applied to ordinary vehicle-road classes so mapped pedestrian paths are preferred.

Some road/path attributes are missing from the supplied export. A short map-gap connector is therefore a routing repair for missing topology, not proof that a physical walkway exists at that exact point. Building positions come from the existing 3D campus model; the engine connects each building position to its nearest mapped road segment.

## Google Maps note

Google Maps can be opened for visual comparison and turn-by-turn navigation, but Google's private pedestrian graph is not downloadable from a normal Maps page. This project therefore uses the supplied OpenStreetMap data and the campus model, not a claim of direct Google Maps data extraction.

## Data attribution

The OSM-derived GeoJSON is © OpenStreetMap contributors and available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright.
