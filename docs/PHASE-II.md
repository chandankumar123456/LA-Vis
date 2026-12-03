# Phase II implementation plan and preservation baseline

**Goal** Build an interactive GATE DA foundations workspace alongside the existing Change of Basis Laboratory.

**Architecture** Add a registry-driven, plain JavaScript workspace. Use a shared rectangular solver, the existing vector utilities and SVG projection, and explicit adapters between the old and new workspaces. Retain the existing build stack and default route.

| Phase | Work and verification | State |
| --- | --- | --- |
| Audit | Inventory source, run all tests, capture desktop and mobile baseline | Verified |
| Foundations engine | Rectangular row reduction, pivots, kernel and spaces, set operations, orthogonal projection | Verified |
| Workspace | Shared entries, SVG scenes, route groups, progress, saved experiments | Verified |
| Learning labs | Vectors through orthogonality, cross-lab state, theorem and practice views | Verified |
| Release | Full test suites, desktop and mobile snapshots, offline bundle and source archive | Verified |

## Preservation checklist

See [the implementation status](STATUS.md) for delivered and partial scope.

The original workspace is a projectless checkout with no Git repository. Its separate offline release is retained in outputs. Audit baseline on 3 December 2026: 10 unit tests and 11 browser tests passed, as did lint, type checking and the production build. Desktop and mobile screenshots were captured before development.

Reuse the existing application modules and keep its default hash, `#visualizer`, `#matrix`, `#learn`, `#practice`, and `#settings`. Preserve the oblique default, stationary-vector and fixed-coefficient modes, free-vector drag, standard and alternate layers, synchronized comparisons, planar and true R³ camera controls, timeline, active and passive lesson, mapping lesson, local questions and scoring, known storage keys and file formats, exports, and all baseline tests. Direct pointer editing in the old workspace is 2D. Its 3D workspace uses numeric editors.

## Acceptance order

1. Test and implement general matrix reduction with recorded operations, the original-column rule, complete kernel bases, dimension counting, and orthogonal decomposition.
2. Render live vector lists with abstract component views above R³. Show span dimension grow or stay fixed when a generator is added.
3. Test closure with explicit witnesses and give structure-based proofs. Compute sum, intersection, containment and equality from bases.
4. Keep one matrix through the matrix editor, elimination, fundamental subspaces, linear systems and transformation labs. Verify the required 3×4 and 4×5 cases.
5. Connect orthogonality, misconceptions, practice, notes and saved experiments. Verify return to the legacy route and default example.

