# NUML Smart Campus Route Finder

A PySide6 desktop application embedding the NUML Islamabad 3D campus viewer and a Python walking-route engine.

## Run

1. Install Python 3.11 or newer.
2. Open a terminal in this folder.
3. Create and activate a virtual environment:

   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   ```

4. Install dependencies:

   ```powershell
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

5. Start the application:

   ```powershell
   python Main.py
   ```

## Walking routes

The Python route engine combines the walkable road/path features in `campus_3d/site/data/campus.json` with `campus_3d/site/data/pedestrian_roads.geojson`. It nodes crossing line geometries, joins short disconnected map endpoints with a higher-cost connector, snaps campus destinations to the nearest mapped road and calculates up to five distinct walking alternatives where the map supports them.

The current dataset connects all 16 configured campus destinations in the pairwise connectivity test (120 origin/destination pairs). Alternative routes are only shown when they are geometrically distinct; some pairs therefore have fewer than five alternatives.

The directions panel also has a link to open the selected origin/destination in Google Maps with walking mode. Google Maps' private routing graph is not downloaded by this project; local route calculations use the bundled OpenStreetMap/campus data.

## Data notes

- Building footprints, labels and local road geometry are bundled in `campus_3d/site/data/campus.json`.
- The Overpass Turbo export is `campus_3d/site/data/pedestrian_roads.geojson`.
- Ways explicitly tagged `foot=no`, `foot=private`, `access=no` or `access=private` are excluded.
- Ordinary road classes are given a higher cost than mapped footways and paths.
- Short map-gap connectors are a topology repair for incomplete map linework; they are not proof that a walkway exists at every connector location. Building positions are taken from the existing 3D campus model.
- The Three.js import map in `campus_3d/site/index.html` loads Three.js from jsDelivr, so the 3D viewer currently requires internet access unless those assets are cached or vendored locally.

## Attribution

OpenStreetMap data is © OpenStreetMap contributors and available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright. Campus building geometry and labels are retained from the supplied NUML 3D campus data.
