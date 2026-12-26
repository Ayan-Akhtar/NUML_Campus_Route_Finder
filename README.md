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

The application provides a departure-time selector that allows users to select any hour from 00:00 to 23:00. The selected hour is passed directly to the KNN walking-time prediction model. The default departure time is 12:00.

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

## Key Features

- Interactive 3D campus visualization.
- Pedestrian routing using mapped road networks.
- Up to five alternative walking routes.
- Shortest-distance and fastest-predicted route comparison.
- KNN-based walking-time estimation.
- Interactive departure-time selection.
- KNN performance evaluation using MAE and RMSE.
- Automated route validation tests.

## Automated Testing

Run the automated route validation suite:

```bash
python test_route_validation.py
```

The test suite verifies:

- Campus location availability.
- Route availability.
- Positive and finite route distances and walking times.
- Route geometry validity.
- Fastest-route selection.
- Shortest-route selection.

## Application Usage

1. Launch the application using `python Main.py`.
2. Select the departure hour from the toolbar.
3. Select the starting location and destination.
4. Calculate the available walking routes.
5. Compare route distances and estimated walking times.
6. Explore the selected route using the 3D campus interface.

## Future Enhancements

- Collect real campus walking-time observations.
- Incorporate crowd density into walking-time predictions.
- Add wheelchair-accessible route selection.
- Provide offline support for the 3D campus viewer.
- Verify pedestrian connections through physical campus surveys.
