import {identity,apply,solve} from './math.js';
const I=identity(2), original=[[2,5],[1,3]], root=Math.SQRT1_2;
export const examples=[
  ['Original oblique basis',I,original,[8,3],'The oblique axes almost align. Follow nine green steps and two orange steps backward.','Both decompositions reach (8, 3).','Where does the first leg of the alternate path end? At (18, 9).'],
  ['Standard to standard',I,I,[8,3],'Compare the two grids and convert in either direction.','Both pairs are (8, 3).','What is the conversion matrix? The identity.'],
  ['Scaled axes',I,[[2,0],[0,3]],[8,3],'Follow the axes using units of length 2 and 3.','The new pair is (4, 1).','How does doubling the size of a unit affect its coefficient? It halves it.'],
  ['Rotated orthonormal',I,[[root,-root],[root,root]],[8,3],'Compare lengths in the Metric tab after rotating both unit axes by 45°.','The Euclidean coordinate norm equals the geometric norm.','Which two properties work together? Unit lengths and perpendicular axes.'],
  ['Sheared axes',I,[[1,1],[0,1]],[8,3],'Look at the unit square, then follow the second axis three steps.','The new pair is (5, 3) and the unit area is 1.','Does preserving area imply preserving angles? No.'],
  ['Nearly parallel',I,[[1,1],[1,1.01]],[8,3],'Check the condition number and edit a basis entry slightly.','Coordinates (508, −500) nearly cancel.','Does scaling both columns down make their condition number worse? No.'],
  ['Singular basis',I,[[1,2],[1,2]],[8,3],'Observe the collapsed span. Try changing the vector to (3, 3).','Off the span there is no solution. On the span there are infinitely many.','Which directions can the basis vectors generate? Multiples of (1, 1).'],
  ['Swapped basis vectors',I,[[5,2],[3,1]],[8,3],'Compare with the original example and look at orientation.','Coordinates swap to (−2, 9), and the determinant changes sign.','Does the geometric endpoint change? It stays at (8, 3).'],
  ['Reversed direction',I,[[-2,5],[-1,3]],[8,3],'Look at the green basis arrow and the first component of the path.','The coefficient of the reversed axis changes from 9 to −9.','Does the first displacement change? The product of the new coefficient and axis is the same.'],
  ['Arbitrary B and D',[[1,1],[1,2]],[[2,1],[0,1]],[5,7],'First reconstruct the world vector from B. Then solve in D and reverse.','The coordinates go from (3, 2) through (5, 7) to (−1, 7).','Which matrix goes on the left in the conversion? The inverse of the destination basis.'],
  ['Three-dimensional basis',identity(3),[[1,1,0],[0,1,1],[0,0,2]],[3,4,6],'Orbit the unit parallelepiped and follow the three colored components.','The D coordinates are (2, 1, 3).','What does the absolute determinant measure in R³? Unit volume.']
];

export const concepts=[
 ['Can (8, 3) and (9, −2) represent the same vector?','Yes. In B, 8e₁ + 3e₂ is (8, 3) in the world. In D, 9d₁ − 2d₂ also sends you to (8, 3). Compare their endpoints.',0],
 ['What if I plot both pairs on a Cartesian plane?','The Cartesian plot interprets both pairs using e₁ and e₂. To plot (9, −2) as D coordinates, map it through Pᴅ. The coefficient-space panel shows the raw pair separately.',0,'compare'],
 ['What does “relative to a basis” mean?','A coordinate gives the signed number of copies of its corresponding basis vector. Longer basis vectors can reach the same point in fewer copies.',2],
 ['Does the origin change?','Every basis maps the all-zero coefficients to the zero vector. Look for the shared O when the two grids are visible.',0],
 ['Can I treat the new coordinates as a new center?','A new center would require a translation, which adds an offset. Basis conversion maps zero to zero and assigns a new pair of coefficients to each existing point.',0],
 ['Does the geometric length change?','The world endpoint and the origin stay fixed. The blue arrow still measures √73 in the original example.',0],
 ['Why do the coordinate pairs have different Euclidean norms?','Ordinary squaring and adding assumes perpendicular unit axes. For D, use G = PᴅᵀPᴅ and compute √(cᵀGc). Open Metric to compare √85 with √73.',0,'metric'],
 ['Why can the axes be oblique?','A basis requires independent directions. Shearing a grid preserves its ability to address every point as long as its directions are independent.',4],
 ['What does a negative coefficient mean?','Multiplication by −1 reverses an arrow. The second leg of the original path takes two units opposite d₂.',0],
 ['Why do nearly parallel axes need large coefficients?','Two long, opposing components can cancel along the shared direction and leave a small transverse displacement. Compare the original case with Nearly parallel.',5],
 ['Why must basis vectors be linearly independent?','A dependent set can express zero using nonzero coefficients. Adding those coefficients to any solution gives another representation. A basis needs unique coordinates.',6],
 ['What happens when the determinant is zero?','The unit cell collapses. A vector outside the remaining span has no solution. A vector within the span has infinitely many coordinate representations.',6],
 ['Why do we use the inverse?','Pᴅ assembles a world vector from D coefficients. Solving Pᴅc = v undoes that assembly and recovers the coefficients.',0,'matrix'],
 ['Why are basis vectors matrix columns?','Pᴅeᵢ picks the ith column. By linearity Pᴅc adds those columns with the coefficients of c.',0,'mapping'],
 ['What distinguishes coordinates from a geometric vector?','A geometric vector is an arrow anchored at the origin. A coordinate column is a list of instructions for assembling it from a chosen basis.',0,'compare'],
 ['How do span, rank, dimension and transformations connect?','The span is the collection of outputs of P. Its dimension is the rank. Full rank in an n-dimensional space lets every world vector be reached exactly once.',6]
];

const q=(type,level,title,options,answer,hints,solution,topic,example)=>({type,level,title,options,answer,hints,solution,topic,example});
export const questions=[
 q('MCQ','Beginner','Which pair gives the coordinates of (8, 3) in D = {(2, 1), (5, 3)}?',['(8, 3)','(9, −2)','(−2, 9)','(31, 17)'],1,['Write the vector as a weighted sum of the two columns.','Solve 2c₁ + 5c₂ = 8 and c₁ + 3c₂ = 3.'],'Subtract twice the second equation from the first to get −c₂ = 2. Substitute c₂ = −2 into the second equation to get c₁ = 9.','Alternate coordinates',0),
 q('True / false','Beginner','A passive change of basis moves the origin.',['True','False'],1,['Try applying any basis matrix to a zero coordinate vector.'],'P·0 = 0. Both descriptions have the same origin.','Geometric interpretation',0),
 q('MCQ','Beginner','Which row-by-row matrix represents the ordered basis {(2, 1), (5, 3)}?',['[[2, 1], [5, 3]]','[[2, 5], [1, 3]]','[[5, 2], [3, 1]]'],1,['Under the column-vector convention, think about what happens when you multiply by e₁.'],'Matrix multiplication by e₁ selects column one, so the first column must be (2, 1).','Basis matrices',0),
 q('MSQ','Intermediate','Choose all statements that hold when the columns of a square real matrix are dependent.',['The determinant is zero.','The matrix has an inverse.','The columns span a lower-dimensional subspace.','A consistent system has infinitely many solutions.'],[0,2,3],['Think about what happens to the unit cell and the null space.'],'The determinant vanishes and rank drops. Any solution can be shifted by a nonzero null-space vector, giving infinitely many solutions.','Rank, span and invertibility',6),
 q('NAT','Intermediate','What is the determinant of the basis matrix whose columns are (5, 3) and (2, 1)?',[], -1,['Use ad − bc.','Swapping two columns flips the sign.'],'5·1 − 2·3 = −1. The unit area is |−1| = 1.','Determinants and orientation',7),
 q('MSQ','Intermediate','Which bases preserve the Euclidean norm of every coordinate column?',['A 45° rotation of the standard basis','{(2, 0), (0, 3)}','{(0, 1), (1, 0)}','{(1, 0), (1, 1)}'],[0,2],['Check whether the Gram matrix equals the identity.'],'The rotated and swapped bases are orthonormal. Scaling the axes or making them oblique changes the Gram matrix.','Norm preservation',3),
 q('NAT','Advanced','If [v]ᴅ = (9, −2) in D = {(2, 1), (5, 3)}, what is the y-component of Pᴅ[v]ᴅ?',[],3,['Use the second row of the basis matrix.'],'The second row gives 1·9 + 3·(−2) = 3.','Reverse conversion',0),
 q('MCQ','GATE-level','Let B = {(1, 1), (1, 2)} and D = {(2, 0), (1, 1)}. What is column 2 of the map from B coordinates to D coordinates?',['(1, 2)','(3, 2)','(−½, 2)','(½, 2)'],2,['The second column is the image of e₂ in the input coordinate space.'],'Pʙe₂ = (1, 2). The D system gives c₂ = 2 and 2c₁ + 2 = 1, so c₁ = −½.','Change-of-coordinate matrices',9),
 q('MCQ','GATE-level','Apply Pᴅ actively to the world vector (8, 3). Which endpoint results?',['(8, 3)','(9, −2)','(31, 17)','(18, 9)'],2,['Active multiplication uses Pᴅ directly on the world vector.'],'2·8 + 5·3 = 31 and 1·8 + 3·3 = 17. Passive conversion uses Pᴅ⁻¹ instead.','Active versus passive',0)
];

export function randomized(level) {
 const random=(min,max)=>Math.floor(Math.random()*(max-min+1))+min;
 const hardness={'Beginner':2,'Intermediate':5,'Advanced':8,'GATE-level':12}[level]??5;
 const dimension=level==='Advanced'||level==='GATE-level'?3:2;
 const d=identity(dimension).map(row=>row.map(x=>x?random(1,hardness):0));
 for(let i=0;i<dimension-1;i++) d[i][i+1]=random(-hardness,hardness);
 const c=d.map(()=>random(-hardness,hardness)), v=apply(d,c);
 const k=random(0,dimension-1), result=solve(d,v)[k];
 return {...q('NAT',level,'Find c'+(k+1)+' if Pᴅ = ['+d.map(row=>'['+row.join(', ')+']').join(', ')+'] and v = ('+v.join(', ')+').',[],result,
  ['Set up Pᴅc = v.','Substitute starting with the bottom row, which has one unknown.'],
  'Back-substitution gives c = ('+c.join(', ')+'). Multiplying Pᴅ by c reconstructs ('+v.join(', ')+').','Triangular systems',0), setup:['Randomized question',identity(dimension),d,v]};
}

