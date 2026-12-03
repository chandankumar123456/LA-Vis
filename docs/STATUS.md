# Linear Algebra Laboratory · Phase II status

## Delivered

- Two offline entry points. The expanded file opens the Foundations curriculum. The legacy entry opens Change of Basis. The separately delivered Phase I files are preserved.
- Twenty foundations lab routes. Topics include vector arithmetic, combinations, span, vector spaces and closure, operations on subspaces, independence, basis and dimension, matrices, elimination, systems, all four fundamental subspaces, rank-nullity, transformations and orthogonality.
- A shared rectangular-matrix workflow. Manual row operations have before/after tables, undo and redo. Automatic elimination has separate REF and RREF stages with pivot and free-variable readouts.
- Input/output comparisons for the required 3×4 example, both 3×3 examples and the 4×5 rank-two example. The decompositions show what maps to zero and what is orthogonal to the attainable outputs.
- Curriculum and prerequisite graph, forty theorem and misconception items, practice questions, mathematically checked construction challenges, generated NAT exercises, and a mock session with delayed feedback.
- Saved experiments, duplication, JSON import/export, fragment links, revision notes and selected-note export or printing.

## Partial coverage and limits

- The UI supports ambient dimensions and matrix sizes from 1 to 8, with up to eight generators per set. It uses coordinate projections, component bars and parallel coordinates for spaces above three dimensions. The 3D views use finite SVG scenes and camera-facing pointer edits, with exact component fields as the editing alternative.
- Set validation provides proofs for built-in known structures, homogeneous equations and supported counterexamples. It is a numerical playground for selected points in a custom constraint system. Arbitrary symbolic predicates and automated theorem proving are outside this implementation.
- Integer inputs have an exact-rank diagnostic. REF, RREF and general real subspace calculations use numerical tolerances. This release does not provide exact rational REF/RREF, automatic precision switching, or full rectangular condition-number estimates.
- Animation and layer controls vary by lesson. Teaching features such as matrix-cell highlighting, manual row histories, 3D span cells, and projection paths are implemented where used. Specialized views such as arbitrary user-defined slices, independently toggleable plane normals, and a full visual proof-grading engine are partial or absent.
- Practice uses original questions and a one-point scoring scheme tuned for study. Topic-specific question generation is strongest for rectangular rank and nullity. Proof-style prompts, guided hints and construction tasks supplement it without an official scoring simulation.
- Python and SymPy snippets illustrate selected calculations. They are displayed as reference code, with no embedded Python execution.
- Same-origin legacy storage keys and workspace formats are preserved. Browsers can isolate localStorage for separately opened HTML files. The original offline file remains available, and the old JSON export/import can transfer saved workspace states across files.

## Planned

Dedicated lessons for special and partitioned matrices, projection matrices, determinants in depth, eigenvalues and eigenvectors, quadratic forms, LU, and SVD. The official syllabus lists these alongside the foundations. Supporting concepts are marked separately in the curriculum. [Official GATE 2027 DA syllabus](https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/DA_GATE2027_Syllabus.pdf)

## Verification

Baseline on Windows Edge: 10 mathematical tests and 11 browser tests passed before expansion. The expansion was checked with 20 mathematical tests and 22 browser tests, including all 11 original browser regressions. Evidence covers the oblique default (9, −2) at the same world endpoint (8, 3), signed trace steps, drag and live updates, 3D camera behavior, exports, rectangle rank/nullity identities, route transfers, manual elimination, saved workspace persistence, responsive layouts and offline launch. Lint, numerical-engine type checking, and both offline builds passed.

Desktop and mobile browser screenshots were inspected. The 8×8 edit test samples synchronous update cost and bounds rendered geometry. This is a local performance sample, not a hardware-independent frame-rate guarantee.

