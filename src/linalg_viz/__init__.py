"""Interactive linear-algebra visualizations, remade in Python with Plotly.

Successors to the original Desmos graphs in ``desmos predecessors/``. Each figure
renders to a self-contained HTML page you can drop into a Quartz site via an
``<iframe>`` (see the project README).

The unifying idea, straight from the Desmos originals: a matrix is a
transformation of the coordinate grid itself. An ``animation`` slider ``s`` morphs
the plane from the identity to ``A`` by linearly interpolating every point:

    p(s) = (1 - s) * p  +  s * (A @ p)  =  ((1 - s) I + s A) @ p
"""

from .core import lerp_matrix, real_eigenpairs, base_grid_2d, base_grid_3d
from .transform_2d import build_2d_figure
from .transform_3d import build_3d_figure

__all__ = [
    "lerp_matrix",
    "real_eigenpairs",
    "base_grid_2d",
    "base_grid_3d",
    "build_2d_figure",
    "build_3d_figure",
]
