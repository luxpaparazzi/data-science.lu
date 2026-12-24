"""Small, offline presentation helpers used by the two teaching notebooks."""

from html import escape
from pathlib import Path
from string import Template

VIEWS = Path(__file__).resolve().parent / "notebook-views"


def render(name, **fields):
    """Fill a local template once, leaving the supplied code and values intact."""
    return Template((VIEWS / name).read_text(encoding="utf-8")).substitute(fields)


def table_view(label, table, opened=False):
    """Use a pandas-generated, escaped table inside a disclosure."""
    return render(
        "table.html", label=escape(label), table=table, opened=" open" if opened else ""
    )


def map_view(paths, labels, values, ranks, heading):
    """Colour each place according to its rank and add its data label."""
    colours = ["#dcebf4", "#a8d7e5", "#5ba8bf", "#257397", "#113e69"]
    shapes = []
    for code, path in paths.items():
        band = min(4, int((ranks[code] - 0.001) * 5))
        description = f"{labels[code]} · {values[code]:.2f}"
        shapes.append(
            render(
                "municipality.svg",
                colour=colours[band],
                path=escape(path),
                description=escape(description),
            )
        )
    return render("map.svg", heading=escape(heading), shapes="".join(shapes))
