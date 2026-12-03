# Guided Studio release

## Start here

Open the expanded offline HTML and choose **Start the guided matrix journey** from the curriculum. Step through the 3 × 4 map, focus the pivot columns, split an input into its row-space and null-space components, and vary a null direction while watching Ax. Choose **Open in Workbench** to edit the same matrix. The mobile switches keep Plot, Controls, and Explanation on one route.

In **Projection, least squares and SVD**, choose **Move b outside the image**. The first tab finds the closest reachable output, the second gives the minimum-norm best-fit input, and the third pairs unit right singular directions with their scaled images. The dimension of the residual's world is the number of rows of A. The dimension of the best-fit input is the number of columns.

## What changed

- Keyboard focus, pointer hover and click connect matrix columns and free-variable labels to the matching vectors. A rank change reports the old and new rank and nullity. In paired input views, a newly independent null-space direction is revealed.
- Automatic and manual elimination support exact rational arithmetic for matrices up to 5 × 5. Enter integer, decimal, fraction or scientific notation. Reopened named experiments retain typed fraction text. If exact pivots and floating-point pivots disagree, the interface reports both ranks and labels the rendered geometry as numerical.
- Rank and nullity practice distinguishes input-space and output-space errors and, where applicable, confusing a null space with its orthogonal complement. A nearby problem changes the dimensions or rank while retaining the concept being tested.
- The SVD lesson uses a thin numerical one-sided Jacobi SVD. Singular values below the displayed tolerance are treated as zero. The least-squares input is formed from retained singular directions. On rank-deficient matrices, adding a kernel vector leaves the fitted output unchanged.
- The new calculation code lives in studio-math.js. The guided, fitted and exact lesson models live in studio-model.js. The existing workspace controller, SVG renderer, matrix presets and earlier routes are reused.

## Boundaries

The guided sequence is a flagship lesson for the shared matrix workflow. The other laboratories remain editable workbenches. Mistake-specific branching is available for supported rank and nullity questions, while other questions retain their normal feedback. The arbitrary-size matrix editors retain their existing 8 × 8 limit. The mathematical plots are double precision, including when an elimination table uses exact rationals. The SVD workbench is a numerical teaching implementation for these small real matrices.

The original Change of Basis and Phase II downloads are preserved separately. Offline files can have separate storage under browser file-origin rules. JSON export/import can transfer foundations workspaces between versions.

## Test commands

```sh
npm ci
npm run lint
npm run check
npm test
npm run build
npm run test:browser
```

