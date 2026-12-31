import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import admin from './api/admin.js'
const root=resolve('public')
http.createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname
 if(pathname==='/api/admin')return admin(req,res)
 const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
 if(!file.startsWith(root+'/')){res.writeHead(404);return res.end()}
 try{const data=await readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.jpg':'image/jpeg','.svg':'image/svg+xml'})[extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');res.end(data)}catch{res.writeHead(404);res.end('Not found')}
}).listen(Number(process.env.PORT)||3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'))
