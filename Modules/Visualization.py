import matplotlib.pyplot as plt
import networkx as nx
from matplotlib.lines import Line2D

positions = {
    "Gate 1": (0, 6),
    "Gate 2": (2, 8),
    "Gate 3": (12, 0),
    "Jinnah Block": (3, 6),
    "Rumi Block": (6, 7),
    "Salam Block": (9, 7),
    "Central Library": (8, 4),
    "Ghazali Block": (5, 2),
    "Ghalib Block": (11, 3),
    "Ibn-e-Khaldun Block": (2, 1),
    "Iqbal Block": (3, 1),
    "Johar Block": (12, 2),
    "Ibn-e-Rushd Block": (10, 1),
    "Cafeteria": (12, 5),
    "Gymnasium": (15, 3)
}

labels = {
    "Gate 1": "Gate 1",
    "Gate 2": "Gate 2",
    "Gate 3": "Gate 3",
    "Jinnah Block": "Jinnah\nBlock",
    "Rumi Block": "Rumi\nBlock",
    "Salam Block": "Salam\nBlock",
    "Central Library": "Central\nLibrary",
    "Ghazali Block": "Ghazali\nBlock",
    "Ghalib Block": "Ghalib\nBlock",
    "Ibn-e-Khaldun Block": "Ibn-e-\nKhaldun\nBlock",
    "Iqbal Block": "Iqbal\nBlock",
    "Johar Block": "Johar\nBlock",
    "Ibn-e-Rushd Block": "Ibn-e-\nRushd\nBlock",
    "Cafeteria": "Cafeteria",
    "Gymnasium": "Gymnasium"
}

def draw_campus(G, path=None):

    plt.figure(figsize=(18, 11))
    ax = plt.gca()
    ax.set_facecolor("#F4F7FB")
    plt.gcf().set_facecolor("#F4F7FB")

    nx.draw_networkx_edges(
        G,
        positions,
        edge_color="#AAB7C4",
        width=2,
        alpha=0.8
    )

    nx.draw_networkx_nodes(
        G,
        positions,
        node_color="#3498DB",
        node_size=2800,
        edgecolors="white",
        linewidths=2
    )

    nx.draw_networkx_labels(
        G,
        positions,
        labels=labels,
        font_size=8,
        font_weight="bold",
        font_color="white"
    )

    if path and len(path) > 1:

        route_edges = list(zip(path, path[1:]))

        nx.draw_networkx_edges(
            G,
            positions,
            edgelist=route_edges,
            edge_color="#E74C3C",
            width=5
        )

        nx.draw_networkx_nodes(
            G,
            positions,
            nodelist=path,
            node_color="#F39C12",
            node_size=2800,
            edgecolors="white",
            linewidths=2
        )

        nx.draw_networkx_nodes(
            G,
            positions,
            nodelist=[path[0]],
            node_color="#27AE60",
            node_size=3000,
            edgecolors="white",
            linewidths=3
        )

        nx.draw_networkx_nodes(
            G,
            positions,
            nodelist=[path[-1]],
            node_color="#8E44AD",
            node_size=3000,
            edgecolors="white",
            linewidths=3
        )

        nx.draw_networkx_labels(
            G,
            positions,
            labels=labels,
            font_size=8,
            font_weight="bold",
            font_color="white"
        )

    edge_labels = nx.get_edge_attributes(G, "distance")

    nx.draw_networkx_edge_labels(
        G,
        positions,
        edge_labels=edge_labels,
        font_size=9,
        font_color="#263238",
        rotate=False,
        label_pos=0.5,
        bbox={
            "alpha": 0.9,
            "color": "white",
            "edgecolor": "none",
            "pad": 0.3
        }
    )

    plt.title(
        "NUML SMART CAMPUS ROUTE FINDER",
        fontsize=20,
        fontweight="bold",
        color="#1B2631",
        pad=25
    )

    legend_items = [
        Line2D(
            [0], [0],
            marker="o",
            color="w",
            label="Campus Location",
            markerfacecolor="#3498DB",
            markersize=12
        ),
        Line2D(
            [0], [0],
            marker="o",
            color="w",
            label="Starting Point",
            markerfacecolor="#27AE60",
            markersize=12
        ),
        Line2D(
            [0], [0],
            marker="o",
            color="w",
            label="Destination",
            markerfacecolor="#8E44AD",
            markersize=12
        ),
        Line2D(
            [0], [0],
            color="#E74C3C",
            linewidth=4,
            label="Selected Route"
        )
    ]

    plt.legend(
        handles=legend_items,
        loc="upper left",
        fontsize=10,
        frameon=True
    )

    plt.axis("off")
    plt.tight_layout()
    plt.show()
