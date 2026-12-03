# Change of Basis Laboratory implementation tracker

The workspace started without an existing project. The build uses native browser modules, SVG, CSS and a shared numerical engine. The distributed HTML file runs directly in a browser.

| Phase | Result | Verification |
| --- | --- | --- |
| Analysis | Workspace inspected. World vector, column matrices, view-only camera state and numerical tolerances specified. | Documented in ARCHITECTURE.md |
| Math | Normalized pivoting, singular-value condition estimate, rank, inverses, arbitrary conversions and signed traces. | 10 Node tests, including 300 seeded reconstruction cases |
| 2D | Reference, combined, alternate, comparison and coefficient-space SVG views. | Default, comparison and intersection browser checks |
| Controls | Numeric and fraction inputs, 2D dragging, fixed-coordinate and free-vector modes, grid options. | Drag and numerical-edit browser checks |
| 3D | Planar orbit and true R³ with coordinate planes, projected unit cell and camera controls. | Orbit, reset, projection and 3D coordinate checks |
| Animation | Guided path with step marks, timeline, playback, and active and mapping lessons. | Explicit assertions for all nine positive and two negative steps |
| Matrix | Inverse, simultaneous equations, recorded elimination, coefficient-space display and conversion round trip. | Browser and numerical checks |
| Practice | Original questions, randomized numerical exercises, staged hints, numerical scoring and persistence. | Browser submission and reload, unit verification of generated solutions |
| UI | Adaptive workspace, keyboard navigation, themes, reduced motion, JSON and figure export. | Desktop and mobile visual inspection, offline file and export tests |
| Verification | Lint, typed math check, production bundle, 10 unit tests and 11 browser tests passed. | Edge desktop and responsive viewport run |

In the 45-edit near-singular browser sample, synchronous edit-and-render work took 4.5 ms median and 7.8 ms at the 95th percentile. The visible SVG contained at most 82 line elements in that run. The sample measures update cost on the verification machine, independently of display refresh rate.

