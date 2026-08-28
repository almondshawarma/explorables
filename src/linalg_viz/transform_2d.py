"""2D matrix-transform animation — successor to *2D Matrix Transform Animation*.

An ``s: 0 -> 1`` slider morphs the coordinate grid from the identity to ``A``.
Overlays the two basis vectors (î, ĵ), the real eigenvectors sliding along their
invariant lines, and an optional probe curve (a circle by default, so you can
watch it become an ellipse whose axes line up with the eigenvectors).
"""

from __future__ import annotations

from typing import Callable

import numpy as np
import plotly.graph_objects as go

from .core import base_grid_2d, lerp_matrix, real_eigenpairs, transform_segments

# Desmos palette, kept for visual continuity with the originals.
I_HAT = "#c74440"   # red
J_HAT = "#2d70b3"   # blue
EIGEN = "#6042a6"   # purple
FUNC = "#388c46"    # green
GRID = "rgba(90,90,90,0.35)"
AXIS = "rgba(40,40,40,0.9)"

Curve2D = Callable[[np.ndarray], np.ndarray]


def _default_circle(rng: int) -> Curve2D:
    radius = round(rng * 0.4)

    def curve(t: np.ndarray) -> np.ndarray:
        return np.stack([radius * np.cos(t), radius * np.sin(t)], axis=0)

    return curve


def _vector_xy(vec: np.ndarray):
    return [0.0, float(vec[0])], [0.0, float(vec[1])]


def build_2d_figure(
    A,
    *,
    rng: int = 8,
    n_frames: int = 32,
    func: Curve2D | None = None,
    show_eigen: bool = True,
    show_curve: bool = True,
    title: str | None = None,
) -> go.Figure:
    """Build the animated 2D figure for matrix ``A`` (2x2, row-major).

    ``func(t)`` maps a 1D array of parameter values to a ``(2, N)`` array of
    points; if omitted a circle of radius ``~0.4*rng`` is used.
    """
    A = np.asarray(A, dtype=float)
    assert A.shape == (2, 2), "A must be 2x2"

    minor, x_axis, y_axis = base_grid_2d(rng)
    eigen = real_eigenpairs(A) if show_eigen else []

    if func is None:
        func = _default_circle(rng)
    t = np.linspace(0.0, 2 * np.pi, 240)
    base_curve = np.asarray(func(t), dtype=float)  # (2, N)

    ss = np.linspace(0.0, 1.0, n_frames)

    # ---- trace scaffold (order matters; frames update these in place) --------
    def frame_data(s: float):
        M = lerp_matrix(A, s)
        gx, gy = transform_segments(minor, M)
        ax = [M @ x_axis[0], M @ x_axis[1]]
        ay = [M @ y_axis[0], M @ y_axis[1]]
        ix, iy = _vector_xy(M @ np.array([1.0, 0.0]))
        jx, jy = _vector_xy(M @ np.array([0.0, 1.0]))

        data = [
            go.Scatter(x=gx, y=gy, mode="lines",
                       line=dict(color=GRID, width=1), hoverinfo="skip",
                       showlegend=False),
            go.Scatter(x=[ax[0][0], ax[1][0]], y=[ax[0][1], ax[1][1]],
                       mode="lines", line=dict(color=AXIS, width=2.5),
                       hoverinfo="skip", showlegend=False),
            go.Scatter(x=[ay[0][0], ay[1][0]], y=[ay[0][1], ay[1][1]],
                       mode="lines", line=dict(color=AXIS, width=2.5),
                       hoverinfo="skip", showlegend=False),
            go.Scatter(x=ix, y=iy, mode="lines+markers", name="î",
                       line=dict(color=I_HAT, width=4),
                       marker=dict(size=[0, 16], color=I_HAT, symbol="arrow",
                                   angleref="previous")),
            go.Scatter(x=jx, y=jy, mode="lines+markers", name="ĵ",
                       line=dict(color=J_HAT, width=4),
                       marker=dict(size=[0, 16], color=J_HAT, symbol="arrow",
                                   angleref="previous")),
        ]

        # Eigenvectors: invariant lines (constant) + arrows that scale by λ.
        for idx, (lam, v) in enumerate(eigen):
            line_pts = np.stack([-rng * v, rng * v], axis=1)
            scale = (1.0 - s) + s * lam
            tip = scale * 2.0 * v
            data.append(go.Scatter(
                x=line_pts[0], y=line_pts[1], mode="lines",
                line=dict(color=EIGEN, width=1, dash="dash"),
                hoverinfo="skip", showlegend=False))
            vx, vy = _vector_xy(tip)
            data.append(go.Scatter(
                x=vx, y=vy, mode="lines+markers",
                name=f"eigvec λ={lam:.2f}",
                line=dict(color=EIGEN, width=4),
                marker=dict(size=[0, 14], color=EIGEN, symbol="arrow",
                            angleref="previous")))

        if show_curve:
            cur = lerp_matrix(A, s) @ base_curve
            data.append(go.Scatter(
                x=cur[0], y=cur[1], mode="lines", name="probe curve",
                line=dict(color=FUNC, width=3)))
        return data

    fig = go.Figure(
        data=frame_data(0.0),
        frames=[go.Frame(name=f"{s:.3f}", data=frame_data(s)) for s in ss],
    )

    lim = rng * 1.05
    det = float(np.linalg.det(A))
    subtitle = (
        f"A = [[{A[0,0]:g}, {A[0,1]:g}], [{A[1,0]:g}, {A[1,1]:g}]]"
        f"   ·   det = {det:g}"
    )
    fig.update_layout(
        title=dict(text=(title or "2D Matrix Transform") + f"<br><sub>{subtitle}</sub>"),
        xaxis=dict(range=[-lim, lim], zeroline=False, showgrid=False,
                   constrain="domain"),
        yaxis=dict(range=[-lim, lim], zeroline=False, showgrid=False,
                   scaleanchor="x", scaleratio=1),
        margin=dict(l=10, r=10, t=64, b=10),
        legend=dict(orientation="h", yanchor="bottom", y=1.0, x=0),
        template="plotly_white",
        updatemenus=[_play_menu()],
        sliders=[_slider(ss)],
    )
    return fig


def _play_menu():
    return dict(
        type="buttons", direction="left", x=0.0, y=-0.02, xanchor="left",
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
        active=0, x=0.12, len=0.88, xanchor="left", y=-0.02, yanchor="top",
        currentvalue=dict(prefix="s = ", font=dict(size=13)),
        pad=dict(t=8),
        steps=[dict(method="animate", label=f"{s:.2f}",
                    args=[[f"{s:.3f}"],
                          dict(mode="immediate",
                               frame=dict(duration=0, redraw=True),
                               transition=dict(duration=0))])
               for s in ss],
    )
