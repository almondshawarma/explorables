"""Pure-numpy math shared by the 2D and 3D builders.

Nothing here knows about Plotly; it just produces the point families that the
frontends draw and animate. Keeping the math separate mirrors how the Desmos
graphs kept a "setup" folder distinct from the visible geometry.
"""

from __future__ import annotations

import numpy as np


def lerp_matrix(A: np.ndarray, s: float) -> np.ndarray:
    """Interpolate from the identity (s=0) to ``A`` (s=1).

    ``M(s) = (1 - s) I + s A``. Applying this to the plane is exactly the
    per-point lerp the Desmos graphs used, since ``A`` is linear.
    """
    A = np.asarray(A, dtype=float)
    n = A.shape[0]
    return (1.0 - s) * np.eye(n) + s * A


def real_eigenpairs(A: np.ndarray, tol: float = 1e-9):
    """Return ``[(lambda, unit_vector), ...]`` for the real eigenvalues of ``A``.

    Complex pairs (e.g. rotations) are dropped — geometrically they have no
    invariant real line to draw. Eigenvectors are returned as unit vectors with
    a deterministic sign (largest-magnitude component made positive).
    """
    A = np.asarray(A, dtype=float)
    values, vectors = np.linalg.eig(A)
    pairs = []
    for lam, vec in zip(values, vectors.T):
        if abs(lam.imag) > tol or np.linalg.norm(vec.imag) > tol:
            continue
        v = vec.real
        norm = np.linalg.norm(v)
        if norm < tol:
            continue
        v = v / norm
        # Deterministic sign so the drawn arrow doesn't flip run to run.
        if v[np.argmax(np.abs(v))] < 0:
            v = -v
        pairs.append((float(lam.real), v))
    return pairs


def base_grid_2d(rng: int):
    """Integer grid lines on [-rng, rng]^2 as (start, end) endpoint pairs.

    Returns ``(minor, x_axis, y_axis)`` where ``minor`` is every non-axis line
    and the two axes are returned separately so the frontend can draw them
    thicker (the "basis" gridlines).
    """
    minor_starts, minor_ends = [], []
    x_axis = y_axis = None
    for k in range(-rng, rng + 1):
        # Vertical line x = k, and horizontal line y = k.
        vert = (np.array([k, -rng]), np.array([k, rng]))
        horiz = (np.array([-rng, k]), np.array([rng, k]))
        if k == 0:
            y_axis, x_axis = vert, horiz  # x=0 is the y-axis, y=0 is the x-axis
        else:
            for start, end in (vert, horiz):
                minor_starts.append(start)
                minor_ends.append(end)
    return (
        (np.array(minor_starts, dtype=float), np.array(minor_ends, dtype=float)),
        x_axis,
        y_axis,
    )


def base_grid_3d(rng: int):
    """Gridlines on the three coordinate planes as a list of (start, end) pairs.

    Mirrors the Desmos 3D graph, which drew grids on the xy/xz/yz planes rather
    than a full space-filling lattice (which would be visually noisy and heavy).
    """
    segments = []
    ticks = range(-rng, rng + 1)
    # For each plane, two families of parallel lines.
    for a, b in ((0, 1), (0, 2), (1, 2)):  # (x,y), (x,z), (y,z)
        for k in ticks:
            for fixed, sweep in ((a, b), (b, a)):
                start = np.zeros(3)
                end = np.zeros(3)
                start[fixed] = end[fixed] = k
                start[sweep] = -rng
                end[sweep] = rng
                segments.append((start.copy(), end.copy()))
    return segments


def transform_segments(segments_start_end, M: np.ndarray):
    """Apply ``M`` to arrays of segment endpoints, returning flat x/y[/z] lists
    with ``None`` separators so a single Plotly trace draws many disjoint lines.
    """
    starts, ends = segments_start_end
    starts = (M @ np.asarray(starts, dtype=float).T).T
    ends = (M @ np.asarray(ends, dtype=float).T).T
    dim = starts.shape[1]
    coords = [[] for _ in range(dim)]
    for s_pt, e_pt in zip(starts, ends):
        for d in range(dim):
            coords[d].extend([s_pt[d], e_pt[d], None])
    return coords
