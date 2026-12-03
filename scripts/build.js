import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const [page,style,result]=await Promise.all([
 readFile('src/index.html','utf8'),readFile('src/style.css','utf8'),
 build({entryPoints:['src/app.js'],bundle:true,format:'iife',target:'es2022',write:false,legalComments:'none'})
]);
const code=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const document=page.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+style+'</style>')
 .replace('<script type="module" src="./app.js"></script>',()=>'<script>'+code+'</script>');
await mkdir('dist',{recursive:true});
await writeFile('dist/Change of Basis Laboratory.html',document);
console.log('Offline application written to dist/Change of Basis Laboratory.html');

const foundations=document.replace('<body>','<body data-landing="foundations">')
 .replace('<title>Change of Basis Laboratory</title>','<title>Linear Algebra Laboratory · GATE DA</title>');
await writeFile('dist/Linear Algebra Laboratory.html',foundations);
await writeFile('dist/index.html',foundations);
console.log('Foundations entry written to dist/index.html and dist/Linear Algebra Laboratory.html');
