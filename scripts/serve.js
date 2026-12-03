import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const mime={html:'text/html',js:'text/javascript',css:'text/css'};
const root=new URL('../src/',import.meta.url);
const port=Number(process.env.BASIS_LAB_PORT||4173);
createServer(async (request,response)=>{
 const name=new URL(request.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^[\w.-]+\.(html|js|css)$/.test(name)){response.writeHead(404).end();return;}
 try{
  const bytes=await readFile(new URL(name,root));
  response.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)]+'; charset=utf-8'}).end(bytes);
 }catch{response.writeHead(404).end();}
}).listen(port,'127.0.0.1',()=>console.log('Laboratory at http://127.0.0.1:'+port));

