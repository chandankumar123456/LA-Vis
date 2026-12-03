# Architecture and mathematical conventions

## State

The canonical mathematical state is the world vector v and two ordered basis matrices P_B and P_D. All vectors are columns. The UI derives the coefficients, rank, determinant, condition, inverses and conversion operators from that state. Display rounding happens at formatting time. Camera pose, pan, labels, grid visibility and exploded display offsets are view state.

- Fixed vector keeps v constant while a D arrow moves.
- Fixed D coordinates captures c_D and updates v = P_D c_D as D changes. If D collapses, that construction remains meaningful even though a unique inverse representation is unavailable.
- Free vector lets the blue arrow change v.
- Editing a B or D coordinate field reconstructs v using that basis.

## Conversions

Build each matrix with the basis vectors as columns. The equations are

```text
v = P_B c_B = P_D c_D
c_D = solve(P_D, P_B c_B)
c_B = solve(P_B, P_D c_D)
P_(D←B) = P_D⁻¹ P_B
P_(B←D) = P_B⁻¹ P_D
```

For invertible bases the two change-of-coordinate matrices compose to the identity. Coordinates and a physical endpoint refer to different kinds of quantities. The coefficient-space display addresses points directly by coefficients, while the geometric display applies the basis matrix. In passive conversion v stays fixed. The active lesson applies P_D to v in a fixed Cartesian frame.

## Numerical implementation

The engine normalizes matrices by their largest absolute entry and uses partial pivoting for elimination. The pivot threshold scales with matrix size and machine epsilon after normalization. Inverses use solves with identity columns and appear explicitly in the educational panels. When pivots run out, the reduced augmented system distinguishes contradictions from free variables. One-sided Jacobi rotations estimate singular values without squaring the condition number. The determinant accumulates signed pivots and reverses normalization. Orientation follows its sign for full numerical rank. Quadratic form cᵀ(PᵀP)c recovers the squared world length.

For the default D, det(P_D) = 1, G = [[5, 13], [13, 34]], and c = (9, −2). The coefficient norm is √85, while both √(cᵀGc) and the world norm are √73.

## Plotting and animation

The SVG renderer projects exact world-space geometry using one scale per plot. D grid lines vary one coefficient while fixing another. The 2D generator estimates visible coefficient ranges by solving the four viewport corners and selects a spacing from a 1–2–5 scale. It caps line counts. The 3D renderer samples the three coordinate planes and projects their geometry through an orbit camera. The original problem is embedded in z = 0. Exploded view adds a z display offset to the D grid and basis arrows only.

A signed decomposition accumulates complete preceding components and advances along the current column by its signed coefficient. The guided animation leaves the matrices fixed and reveals the layers. The grid-mapping lesson interpolates the forward map or the mapped shape back to identity. It reports a rank collapse in the intermediate map and avoids calculating intermediate inverses. Pointer updates are coalesced to a frame; plot geometry is bounded even when coefficients are large.

## Production

No runtime third-party libraries. The source uses ES modules. esbuild packages them and the build script embeds the bundle and CSS into one HTML file. Node serves the unbundled version during development. Preferences, saved examples and scores use localStorage where the browser permits it.

