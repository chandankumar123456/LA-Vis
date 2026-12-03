# Advanced Matrix Labs

Open the offline HTML and use **Advanced matrix labs** in the Foundations sidebar. The curriculum also links directly to Linear Transformations, SVD, and Quadratic Forms.

## Try a sequence

1. In **Linear Transformations**, choose a shear or reflection. Move the timeline to watch its action on the grid. Choose **Composition A ∘ B**, edit both matrices, and compare Bx, A(Bx), and (AB)x. The workspace checks the intermediate dimensions.
2. In **Singular value decomposition**, load **2D ellipse · unequal singular stretches** or **Rank-one SVD · circle collapses to a line**. Select a singular-value bar to highlight both directions. Reduce the retained terms and compare Ax, Aₖx, and the Frobenius error.
3. In **Quadratic forms**, switch from a positive-definite bowl to an indefinite saddle. Drag the probe and compare q(x), the signs of the principal eigenvalues, the gradient, and the Hessian. For higher-dimensional forms the plots show a two-coordinate section with other coordinates set to zero. The live readout uses the complete vector. The 3D plot states its vertical display scaling.
4. Carry the square matrix to **Eigenvalues and eigenvectors**. Compare the repeated-eigenvalue shear with the quarter-turn, which has a complex eigenvalue pair and zero real eigendirections.
5. In **Determinants and orientation**, swap two rows. The determinant reverses sign while its magnitude stays fixed. The unit-cell plot shows area in 2D and volume in 3D.
6. In **LU factorization**, use the pivot example. Inspect the row swaps and stored multipliers. Change b to see the forward and backward solves with the same factors.
7. In **Projection and special matrices**, compare orthogonal and oblique projectors by applying the matrix twice. Change to **Partitioned blocks** to expand both output blocks of Ax.

## Scope and conventions

- The transformation and SVD labs retain the existing rectangular editor through 8 × 8. The square-matrix labs share a separate 2 × 2 through 5 × 5 matrix. Transfers are explicit, and saved experiments keep both.
- The SVD is a numerical thin factorization. The plot and scree chart use the retained singular values above a scale-aware cutoff. The rank-k approximation error is measured from the omitted numerical singular values.
- The eigenvalue lab supports real 2 × 2 matrices, including complex conjugate eigenvalues, plus larger real symmetric matrices. A complex eigenplane is demonstrated through the real map. Complex eigenvectors and general nonsymmetric eigensystems above 2 × 2 are outside this laboratory.
- LU uses partial pivoting. A zero or numerically small pivot prevents a unique triangular solve. The Linear Systems lab distinguishes inconsistent systems from consistent families.
- Near numerical thresholds, use the displayed classification together with the matrix entries and the tolerance. Quadratic contours are sampled, and the larger-vector plots remain component views or explicitly labelled coordinate projections.
- Practice questions for these topics are original examples. Existing Change of Basis, Foundations, and Guided Studio features remain in the offline build. Their earlier release files are kept separately.

## Verification

Run npm test, npm run lint, npm run check, npm run build, and npm run test:browser from the source directory. The advanced tests cover real and complex cases, matrix products and transfers, pivoted LU solves, determinant orientation, quadratic forms, low-rank approximation, saved workspaces, and the responsive panels.

