"""3D matrix-transform animation — successor to *3D Matrix Transform Animation*.

Same ``s: 0 -> 1`` morph, now in space and fully rotatable (drag to orbit).
Grids on the three coordinate planes shear into their transformed positions;
the three basis vectors î, ĵ, k̂ ride along with real arrowheads (cones).
"""

from __future__ import annotations

from typing import Callable

import numpy as np
import plotly.graph_objects as go

from .core import base_grid_3d, lerp_matrix, transform_segments

I_HAT = "#c74440"
J_HAT = "#2d70b3"
K_HAT = "#388c46"
FUNC = "#6042a6"
GRID = "rgba(120,120,120,0.45)"

Curve3D = Callable[[np.ndarray], np.ndarray]


def _default_helix(rng: int) -> Curve3D:
    r = round(rng * 0.5)

    def curve(t: np.ndarray) -> np.ndarray:
        return np.stack([r * np.cos(t), r * np.sin(t), t / np.pi - 1], axis=0)

    return curve


def build_3d_figure(
    A,
    *,
    rng: int = 4,
    n_frames: int = 32,
    func: Curve3D | None = None,
    show_curve: bool = True,
    title: str | None = None,
) -> go.Figure:
    """Build the animated 3D figure for matrix ``A`` (3x3, row-major)."""
    A = np.asarray(A, dtype=float)
    assert A.shape == (3, 3), "A must be 3x3"

    segments = base_grid_3d(rng)
    starts = np.array([s for s, _ in segments])
    ends = np.array([e for _, e in segments])

    if func is None:
        func = _default_helix(rng)
    t = np.linspace(0.0, 2 * np.pi, 220)
    base_curve = np.asarray(func(t), dtype=float)  # (3, N)

    basis = np.eye(3)
    basis_colors = [I_HAT, J_HAT, K_HAT]
    basis_names = ["î", "ĵ", "k̂"]

    ss = np.linspace(0.0, 1.0, n_frames)

    def frame_data(s: float):
        M = lerp_matrix(A, s)
        gx, gy, gz = transform_segments((starts, ends), M)
        data = [go.Scatter3d(x=gx, y=gy, z=gz, mode="lines",
                             line=dict(color=GRID, width=1.5),
                             hoverinfo="skip", showlegend=False)]

        landed = (M @ basis.T).T  # rows = transformed basis vectors
        for vec, color, name in zip(landed, basis_colors, basis_names):
            data.append(go.Scatter3d(
                x=[0, vec[0]], y=[0, vec[1]], z=[0, vec[2]],
                mode="lines", name=name,
                line=dict(color=color, width=8)))
            # Cone tip as the arrowhead, pointing along the vector.
            data.append(go.Cone(
                x=[vec[0]], y=[vec[1]], z=[vec[2]],
                u=[vec[0]], v=[vec[1]], w=[vec[2]],
                sizemode="absolute", sizeref=0.35, anchor="tip",
                showscale=False, colorscale=[[0, color], [1, color]],
                hoverinfo="skip"))

        if show_curve:
            cur = M @ base_curve
            data.append(go.Scatter3d(
                x=cur[0], y=cur[1], z=cur[2], mode="lines", name="probe curve",
                line=dict(color=FUNC, width=5)))
        return data

    fig = go.Figure(
        data=frame_data(0.0),
        frames=[go.Frame(name=f"{s:.3f}", data=frame_data(s)) for s in ss],
    )

    lim = rng * 1.1
    det = float(np.linalg.det(A))
    rows = "], [".join(", ".join(f"{v:g}" for v in row) for row in A)
    fig.update_layout(
        title=dict(text=(title or "3D Matrix Transform")
                   + f"<br><sub>A = [[{rows}]]   ·   det = {det:g}</sub>"),
        scene=dict(
            xaxis=dict(range=[-lim, lim], title="x"),
            yaxis=dict(range=[-lim, lim], title="y"),
            zaxis=dict(range=[-lim, lim], title="z"),
            aspectmode="cube",
        ),
        margin=dict(l=0, r=0, t=64, b=0),
        legend=dict(orientation="h", yanchor="bottom", y=1.0, x=0),
        template="plotly_white",
        updatemenus=[_play_menu()],
        sliders=[_slider(ss)],
    )
    return fig


def _play_menu():
    return dict(
        type="buttons", direction="left", x=0.0, y=0.0, xanchor="left",
        yanchor="top", pad=dict(t=8, r=8),
        buttons=[
            dict(label="▶ Play", method="animate",
                 args=[None, dict(frame=dict(duration=60, redraw=True),
                                  fromcurrent=True,
                                  transition=dict(duration=0))]),
            dict(label="⏸ Pause", method="animate",
                 args=[[None], dict(frame=dict(duration=0, redraw=False),
                                    mode="immediate")]),
        ],
    )


def _slider(ss):
    return dict(
        active=0, x=0.12, len=0.88, xanchor="left", y=0.0, yanchor="top",
        currentvalue=dict(prefix="s = ", font=dict(size=13)),
        pad=dict(t=8),
        steps=[dict(method="animate", label=f"{s:.2f}",
                    args=[[f"{s:.3f}"],
                          dict(mode="immediate",
                               frame=dict(duration=0, redraw=True),
                               transition=dict(duration=0))])
               for s in ss],
    )
