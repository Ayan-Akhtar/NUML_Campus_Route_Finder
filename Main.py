import sys
import json
import re
import threading
import difflib
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

from PySide6.QtWidgets import QApplication, QMainWindow, QToolBar, QLabel, QComboBox
from PySide6.QtCore import QObject, Slot, Signal, QUrl
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWebChannel import QWebChannel

from RouteEngine import RouteEngine


# --------------------------------------------------
# PROJECT SETTINGS
# --------------------------------------------------

PROJECT_DIR = Path(__file__).resolve().parent

CAMPUS_HTML = (
    PROJECT_DIR
    / "campus_3d"
    / "site"
    / "index.html"
)

MAX_ROUTES = 5
DEFAULT_HOUR = 12  # Noon until a time selector is added to the interface.


# --------------------------------------------------
# BUILDING NAME ALIASES
# --------------------------------------------------



BUILDING_NAME_ALIASES = {
    # Library
    "Sir Syed Library": "Central Library",
    "NUML Library": "Central Library",
    "Main Library": "Central Library",

    # Ibn Rushd Block
    "Ibn Rushd Block": "Ibn-e-Rushd Block",
    "Ibn e Rushd Block": "Ibn-e-Rushd Block",

    # NUML Main Cafe
    "Cafeteria": "NUML Main Cafe",
    "Main Cafeteria": "NUML Main Cafe",
    "Main Cafe": "NUML Main Cafe",
    "NUML Cafe": "NUML Main Cafe",
    "NUML Main Cafe": "NUML Main Cafe",

    # Anaaj Cafe
    "Anaaj Cafe": "Anaaj Cafe",

    # Gymnasium
    "NUML Gymnasium": "Gymnasium",
    "Gymnasium": "Gymnasium",
}




# --------------------------------------------------
# NAME NORMALIZATION
# --------------------------------------------------

def normalize_name(name):
    """
    Convert names into a comparable format.

    Example:
    Ibn-e-Rushd Block -> ibn e rushd block
    ibn rushd block   -> ibn rushd block
    """

    name = str(name).strip().lower()
    name = name.replace("&", " and ")

    name = re.sub(r"[^a-z0-9]+", " ", name)

    return " ".join(name.split())


def build_location_lookup(locations):
    """
    Build a normalized-name lookup for Python graph locations.
    """

    lookup = {}

    for location in locations:
        key = normalize_name(location)

        if key in lookup and lookup[key] != location:
            raise ValueError(
                f"Ambiguous graph location names: {lookup[key]} and {location}"
            )

        lookup[key] = location

    return lookup


def resolve_building_name(name, lookup):
    """
    Resolve a 3D map building name to an actual Python graph node.
    """

    original_name = str(name).strip()

    if not original_name:
        raise ValueError("A building name was not provided.")

    # Apply explicit aliases first.
    alias_lookup = {
        normalize_name(alias): target
        for alias, target in BUILDING_NAME_ALIASES.items()
    }

    normalized = normalize_name(original_name)

    if normalized in alias_lookup:
        target = alias_lookup[normalized]

        if target in lookup.values():
            return target

        raise ValueError(
            f"Alias '{original_name}' points to '{target}', "
            "but that location does not exist in the route graph."
        )

    # Try direct normalized matching.
    if normalized in lookup:
        return lookup[normalized]

    # Do not silently route to a different building.
    suggestions = difflib.get_close_matches(
        normalized,
        lookup.keys(),
        n=3,
        cutoff=0.55
    )

    available = sorted(lookup.values())

    message = (
        f"'{original_name}' is not currently a routable location.\n\n"
        "Available route locations:\n"
        + "\n".join(f"- {location}" for location in available)
    )

    if suggestions:
        message += "\n\nPossible matches:\n"
        for suggestion in suggestions:
            message += f"- {lookup[suggestion]}\n"

    message += (
        "\nThis building must be added to the Python campus graph "
        "with walking connections before routes can be calculated."
    )

    raise ValueError(message)


# --------------------------------------------------
# PYTHON ROUTE ENGINE BRIDGE
# --------------------------------------------------

class RouteBridge(QObject):

    routesReady = Signal(str)

    def __init__(self):
        super().__init__()

        print("Initializing NUML Route Engine...")

        self.engine = RouteEngine()
        self.selected_hour = DEFAULT_HOUR

        self.locations = self.engine.get_locations()
        self.location_lookup = build_location_lookup(self.locations)

        print("Route Engine ready!")
        print("\nAVAILABLE ROUTE LOCATIONS")

        for location in sorted(self.locations):
            print("-", location)

    @Slot(str, str)
    def calculateRoutes(self, start, destination):

        try:
            # Resolve both selected building names.
            original_start = start
            original_destination = destination

            start = resolve_building_name(
                start,
                self.location_lookup
            )

            destination = resolve_building_name(
                destination,
                self.location_lookup
            )

            print("\n" + "=" * 50)
            print("CALCULATING ROUTES")
            print("=" * 50)

            print("Selected start:", original_start)
            print("Resolved start:", start)

            print("Selected destination:", original_destination)
            print("Resolved destination:", destination)
            print(f"Departure Time: {self.selected_hour:02d}:00")

            if start == destination:
                raise ValueError(
                    "Starting location and destination are the same."
                )

            routes = self.engine.get_multiple_routes(
                start,
                destination,
                limit=MAX_ROUTES,
                hour=self.selected_hour
            )

            if not routes:
                raise ValueError("No routes found between these locations.")

            fastest_index = min(
                range(len(routes)),
                key=lambda i: routes[i]["time"]
            )

            result = {
                "success": True,
                "start": start,
                "destination": destination,
                "routes": routes,
                "fastest_index": fastest_index
            }

            print("\nROUTE RESULTS")

            for i, route in enumerate(routes, start=1):

                print(f"\nRoute {i}")

                print(" -> ".join(route["path"]))

                print(
                    f"Distance: {route['distance']:.2f} m"
                )

                print(
                    f"Time: {route['time']:.2f} seconds"
                )

            print("\nFastest route:", fastest_index + 1)

        except Exception as error:

            result = {
                "success": False,
                "error": str(error)
            }

            print("\nROUTE ERROR:")
            print(error)

        self.routesReady.emit(
            json.dumps(result, ensure_ascii=False)
        )


# --------------------------------------------------
# LOCAL CAMPUS SERVER
# --------------------------------------------------

def start_campus_server():

    campus_root = PROJECT_DIR

    class CampusHandler(SimpleHTTPRequestHandler):

        def __init__(self, *args, **kwargs):
            super().__init__(
                *args,
                directory=str(campus_root),
                **kwargs
            )

        def log_message(self, format, *args):
            pass

    server = ThreadingHTTPServer(
        ("127.0.0.1", 0),
        CampusHandler
    )

    thread = threading.Thread(
        target=server.serve_forever,
        daemon=True
    )

    thread.start()

    return server


# --------------------------------------------------
# MAIN APPLICATION WINDOW
# --------------------------------------------------

class CampusWindow(QMainWindow):

    def __init__(self):

        super().__init__()

        self.setWindowTitle(
            "NUML Smart Campus Route Finder"
        )

        self.resize(1400, 850)

        self.browser = QWebEngineView()
        self.setCentralWidget(self.browser)

        self.server = start_campus_server()

        port = self.server.server_address[1]

        if not CAMPUS_HTML.exists():
            raise FileNotFoundError(
                f"Campus index.html not found:\n{CAMPUS_HTML}"
            )

        relative_path = CAMPUS_HTML.relative_to(
            PROJECT_DIR
        ).as_posix()

        campus_url = (
            f"http://127.0.0.1:{port}/{relative_path}"
        )

        self.channel = QWebChannel(
            self.browser.page()
        )

        self.bridge = RouteBridge()

        self.toolbar = QToolBar("Route Settings")
        self.toolbar.setMovable(False)
        self.addToolBar(self.toolbar)

        self.toolbar.addWidget(QLabel("  Departure Time:  "))
  
        self.hour_selector = QComboBox()

        for hour in range(24):
         self.hour_selector.addItem(f"{hour:02d}:00", hour)
 
        self.hour_selector.setCurrentIndex(DEFAULT_HOUR)

        self.hour_selector.currentIndexChanged.connect(
     lambda index: setattr(
        self.bridge,
        "selected_hour",
        self.hour_selector.itemData(index)
    )
)

        self.toolbar.addWidget(self.hour_selector)

        self.channel.registerObject(
            "routeBridge",
            self.bridge
        )

        self.browser.page().setWebChannel(
            self.channel
        )

        self.browser.load(
            QUrl(campus_url)
        )

        print("\n" + "=" * 50)
        print("NUML SMART CAMPUS ROUTE FINDER")
        print("=" * 50)

        print("Campus:", campus_url)
        print("Application started!")

    def closeEvent(self, event):

        self.server.shutdown()
        self.server.server_close()

        super().closeEvent(event)


# --------------------------------------------------
# APPLICATION ENTRY POINT
# --------------------------------------------------

if __name__ == "__main__":

    app = QApplication(sys.argv)

    window = CampusWindow()
    window.show()

    sys.exit(app.exec())
