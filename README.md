# Linear Algebra Laboratory · Advanced Matrix Labs

An offline GATE DA learning workspace that expands the original Change of Basis Laboratory.

Open **Linear Algebra Laboratory.html** to start at the curriculum. Open **Advanced matrix labs** for SVD, quadratic forms, eigenvalues, determinants, LU, projections and special matrices. Consult the [advanced lab walkthrough](docs/ADVANCED.md) for scope and example sequences. A suggested first experiment is **Span**, using the one-vector, two-generator, redundant-generator, and all-of-ℝ³ presets in sequence. Open **Four fundamental subspaces** to compare the input and output worlds for the required 3×4 example or the GATE-style 4×5 rank-two example. Select **Change of basis** to return to the original visualizer. The default example still gives D coordinates (9, −2) for the world vector (8, 3).

Start with **Guided matrix journey** to move through the 3 × 4 example, then try **Projection, least squares and SVD** with an unreachable target. See the [Guided Studio release notes](docs/STUDIO.md) for controls and current limitations.

See [Phase II implementation and preservation](docs/PHASE-II.md), [curriculum mapping](docs/CURRICULUM.md), [architecture](docs/FOUNDATIONS-ARCHITECTURE.md), and the [implementation status](docs/STATUS.md).

## Run from source

For source development, use Node.js 20.19+ or 22.13+ and npm. From the unzipped project folder:

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173. Run `npm run build` to create both offline entry points in `dist/`. The local server starts at the original visualizer for compatibility. Choose Foundations or open `/#foundation/dashboard`.

## Deploy on Vercel

Import the repository and use its root directory. The included `vercel.json` selects the Other framework preset, installs with `npm ci`, runs `npm run build`, and publishes `dist`. The build writes `dist/index.html` as the web entry point and preserves the named offline HTML files. The project runs entirely in the browser and needs no environment variables.

## Original Change of Basis experiment

1. In **Combined**, read (8, 3) and (9, −2) beside the same blue endpoint.
2. Enable **Integer steps** and choose **Play lesson**. Scrub to the sixth stage to start the D path. The green leg reaches (18, 9). The orange leg covers two units backward and lands at (8, 3).
3. In **Fixed vector** mode, drag either D arrowhead. The blue arrow stays put. Try setting d₂ to (4, 2) with d₁ equal to (2, 1), and compare the feedback for v = (8, 3) and v = (6, 3).
4. Choose **Use identity** to recover the Cartesian coefficients. **Reset workspace** restores the original oblique example.
5. Open **3D view** to orbit the original plane. Use **3D** under Dimension to switch to an editable three-dimensional example.
6. Open **Matrix Laboratory** for the system and row operations, **Learn** for experiments, or **Practice** for the question bank and generated numerical problems.

Use the mouse wheel or the zoom buttons to zoom. Drag empty space to pan in 2D. Drag to orbit in 3D or hold Shift to pan. On a focused plot, the arrow keys move the camera and + or − zoom. In 3D, Shift with the arrow keys pans. Numeric inputs accept decimals, scientific notation, and fractions. Press Enter or leave the field to apply.

**Settings** includes themes, reduced motion, plot layers, named local examples, JSON import and export, PNG/SVG, solution text, LaTeX and printing.

## Project layout

| File | Responsibility |
| --- | --- |
| `src/math.js` | Vector and matrix operations, rank-revealing decisions, pivoted solves, change of coordinates and signed traces |
| `src/plot.js` | Equal-scale SVG plots, oblique sampling, 3D camera projection and vector overlays |
| `src/app.js` | Workspace state, interactions, playback, page navigation, practice grading and persistence |
| `src/views.js` | Live calculations, matrix derivation, mathematical formatting and lesson markup |
| `src/content.js` | Experiments, conceptual prompts, question bank and generated exercises |
| `scripts/` | Local development server and single-file production build |
| `tests/` | Node numerical tests and Playwright browser coverage |

See [Architecture and mathematical conventions](ARCHITECTURE.md) and the [implementation tracker](PLAN.md).

## Verification

```sh
npm test
npm run lint
npm run check
npm run build
npm run test:browser
```

The type check covers the JSDoc-typed mathematical engines. Browser tests use installed Microsoft Edge at its default Windows path when present. On other systems, install Chromium with `npx playwright install chromium` before running them. Build before running the browser tests because they exercise the offline HTML file as well as the server.

## Original workspace limits

- Direct arrow dragging uses the 2D projection. For true 3D vector and basis editing, use the component fields. The 3D plots use a projected SVG scene with orbit, panning and zoom.
- Independent sidebars collapse. Their widths adapt to the viewport. Figure export captures the first plot of a comparison.
- The coefficient-space intersection plot shows two equations in R². In R³ the matrix laboratory explains the intersection of planes and visualizes reconstruction in world space.
- For stability the plots adapt grid spacing and sample excessively long unit-step paths. Double-precision computations classify sufficiently ill-conditioned systems as numerically rank-deficient.
- Browser or file-origin storage rules can affect local persistence. Workspace JSON provides portable backups. The authored practice questions are original, with randomized numerical variants.

