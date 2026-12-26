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

## KNN walking-time prediction (main ML module)

The KNN module predicts walking time using two inputs:

- Route distance in metres.
- Hour of day in 24-hour format.

The KNN dataset is generated from the project’s mapped OpenStreetMap distances using an average walking pace of 1.31 m/s. These are clearly labelled estimates, not stopwatch measurements. See `data/README.md` for the limitations and how to regenerate the file.

When at least 20 valid observations are available, the desktop app can train KNN for route-time estimates. Until then, it clearly reports that KNN training data is unavailable and temporarily estimates time using a 1.3 m/s walking-speed baseline. That fallback is not described as a trained ML model.

To generate the estimated dataset and run the KNN demonstration:

```powershell
python collect_walking_data.py
python -m Modules.KNN_model
```

This command cleans the CSV with Pandas, compares K=3, 5, 7 and 9 using five-fold cross-validation on the training split, selects K using training data only, and reports held-out test MAE and RMSE. It saves at least three Matplotlib charts and an evaluation summary under `results/knn/`.

The app currently passes noon (12:00) to the model as its default hour. The route-engine method also accepts an hour argument from 0 to 23, so a time selector can be added to the UI later without changing the model.

## Walking routes

The Python route engine combines the walkable road/path features in `campus_3d/site/data/campus.json` with `campus_3d/site/data/pedestrian_roads.geojson`. It nodes crossing line geometries, joins short disconnected map endpoints with a higher-cost connector, snaps campus destinations to the nearest mapped road and calculates up to five distinct walking alternatives where the map supports them.

The directions panel also has a link to open the selected origin/destination in Google Maps with walking mode. Local route calculations use the bundled OpenStreetMap/campus data.

## Data notes and limitations

- Building footprints, labels and local road geometry are bundled in `campus_3d/site/data/campus.json`.
- The Overpass Turbo export is `data_sources/export (1).geojson`; the runtime copy is `campus_3d/site/data/pedestrian_roads.geojson`.
- Short map-gap connectors repair incomplete map linework; they are not proof that a walkway exists at every connector location.
- Google Maps Platform restricts exporting/storing Routes API content outside Google Maps services. The project therefore does not scrape Google Maps or silently save its API route results as a training dataset. See the Google policy link in the report/data notes before using any Google Maps content.
- The Three.js import map in `campus_3d/site/index.html` loads Three.js from jsDelivr, so the 3D viewer currently requires internet access unless those assets are cached or vendored locally.

## Attribution

OpenStreetMap data is © OpenStreetMap contributors and available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright. Campus building geometry and labels are retained from the supplied NUML 3D campus data.

## Generating the estimated KNN dataset

Run this from the project root:

```powershell
python collect_walking_data.py
```

It calculates estimates from the mapped pedestrian distances using 1.31 m/s. The resulting rows are explicitly marked as synthetic estimates; they are suitable for demonstrating the KNN pipeline, but not for claiming real-world prediction accuracy. Details are in `data/README.md`.

Then run:

```powershell
python -m Modules.KNN_model
```
