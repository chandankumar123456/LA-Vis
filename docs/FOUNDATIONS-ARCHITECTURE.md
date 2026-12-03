# Foundations architecture

## Workspace and preservation

The original application still owns the existing URL fragments, coordinate engine, localStorage keys, saved example formats, and old quiz. The expanded offline HTML opens the new curriculum, while the legacy entry and preserved Phase I file open the original visualizer. Both build variants come from the same ES modules. Foundations has its own hash prefix and storage keys. A handoff into Change of Basis explicitly constructs a valid two- or three-dimensional basis and passes a geometric vector. It does not save to either workspace implicitly.

The foundations controller shares matrix state across elimination, column and row spaces, null spaces, rank, systems and transformations. Vector labs share generator lists, coefficients, and targets. The matrix adapter can build A from those columns or open A's original columns as generators. Named snapshots copy these data, with validation before import. State links carry the actual workspace as a URL fragment.

| Module | Responsibility |
| --- | --- |
| `foundation-math.js` | Rectangular REF and RREF, pivots, vector-space operations, exact integer rank, null-space bases, Gram–Schmidt and projections |
| `foundation-model.js` | Derived numerical explanations and world-space scene descriptions |
| `foundation-plot.js` | Shared SVG rendering, perspective or orthographic projection, camera interaction, component displays |
| `foundation-content.js` | Curriculum registry and dependencies, presets, definitions, counterexamples and theorem exercises |
| `foundations.js` | Routes, reusable controls, animation, storage adapters, practice, progress, notes and import/export |

## Conventions and linear algebra

A matrix with m rows and n columns maps n-dimensional input coordinates to m-dimensional outputs. All math vectors represent columns unless explicitly presented as rows. The coefficient vector that weights k generators belongs to ℝᵏ independently of the ambient space of those generators.

The rectangular solver normalizes by the largest absolute coefficient and applies partial pivoting. It records forward elimination, then backward elimination and pivot normalization. A pivot below the documented threshold is treated as numerically zero. The pivot indices give columns of the original matrix, and nonzero echelon rows give a row-space basis. Free variables produce a null-space basis by taking one free coordinate as one in each basis vector. The same procedure on the transpose gives the left null space. A consistent nonhomogeneous solve returns a particular input with zero free coordinates plus a homogeneous kernel. Read the augmented matrix for contradictions.

The integer-rank diagnostic uses fraction-free BigInt elimination on integer entries to distinguish exact rank from floating-point rank. The general rectangular solver and REF/RREF outputs use double precision. Common fractions shown on screen are display approximations. The pivot spread is a sensitivity diagnostic and is not a condition number. Square matrices reuse the inherited condition estimate.

A sum basis is selected from the concatenated input bases. An intersection is calculated from the null space of [U −V], mapped through U, then compressed to a basis. If neither space contains the other, a vector in U outside V and a vector in V outside U give an explicit union counterexample under addition. Passing a finite membership sample does not prove closure.

Modified Gram–Schmidt uses a second orthogonalization pass. Orthogonal projection into the row and column spaces gives the components parallel to them, with residuals in the appropriate orthogonal complements. Small displayed residuals may be floating-point roundoff.

## Scenes and animation

Dimensions 1–3 share uniform-scale projected SVG scenes. Three-dimensional tips move in a camera-facing plane through the point; exact fields can move the point off that plane. Above three dimensions, the app labels component bars, parallel coordinates and two-coordinate projections, and avoids depicting the slice as the entire space. Filled lines, planes and volumes represent finite windows. The details panel remains the source for full-dimensional basis vectors. Reference grids, decomposition arrows and basis layers draw with bounded geometry. Rollout is parameterized by a deterministic timeline or a recorded elimination step, independently of camera state.

## Verification

Before editing, all 10 existing math tests and all 11 existing browser tests passed. The old desktop and mobile screenshots are part of the source archive under baseline/. The expansion adds unit tests for rectangular solves, consistency, basis dimensions, transpose orthogonality, subspace operations, exact-vs-numerical rank and controlled-rank products. Playwright exercises routes, legacy handoffs, timeline steps, numeric editing, vector drag, matrix transfers, practice, storage and exports. Run the commands in the README to reproduce.

