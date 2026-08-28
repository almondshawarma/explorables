"""Generate the embeddable HTML pages into ``dist/``.

Run:  python build.py            # small files, Plotly loaded from CDN
      python build.py --inline   # fully self-contained (no internet needed)

Each output is a standalone page suitable for an <iframe> on a Quartz site.
Edit the matrices below (or import the builders in your own script/notebook).
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np

from src.linalg_viz import build_2d_figure, build_3d_figure

DIST = Path(__file__).parent / "dist"

# Matrices to render. The 2D default is the original Desmos graph's matrix
# (î = (-2,-5), ĵ = (1,4)), whose real eigenvalues are 3 and -1.
EXAMPLES_2D = {
    "transform_2d": np.array([[-2.0, 1.0], [-5.0, 4.0]]),
    "transform_2d_symmetric": np.array([[2.0, 1.0], [1.0, 2.0]]),
}
EXAMPLES_3D = {
    # 90° rotation about z, with a 1.5x stretch along z.
    "transform_3d": np.array([[0.0, -1.0, 0.0],
                              [1.0, 0.0, 0.0],
                              [0.0, 0.0, 1.5]]),
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--inline", action="store_true",
                        help="inline plotly.js for a fully self-contained file")
    args = parser.parse_args()
    include = True if args.inline else "cdn"

    DIST.mkdir(exist_ok=True)
    config = {"displaylogo": False, "responsive": True}

    for name, A in EXAMPLES_2D.items():
        fig = build_2d_figure(A, title="2D Matrix Transform")
        out = DIST / f"{name}.html"
        fig.write_html(out, include_plotlyjs=include, full_html=True,
                       auto_play=False, config=config)
        print(f"wrote {out}  ({out.stat().st_size // 1024} KB)")

    for name, A in EXAMPLES_3D.items():
        fig = build_3d_figure(A, title="3D Matrix Transform")
        out = DIST / f"{name}.html"
        fig.write_html(out, include_plotlyjs=include, full_html=True,
                       auto_play=False, config=config)
        print(f"wrote {out}  ({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
