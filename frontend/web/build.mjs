import {cp, mkdir, rm, writeFile} from 'node:fs/promises';
import {apiBase} from './public-config.mjs';
const base=apiBase(process.argv);
await rm('dist',{recursive:true,force:true});await mkdir('dist/assets',{recursive:true});await cp('index.html','dist/index.html');await cp('assets','dist/assets',{recursive:true});await writeFile('dist/assets/config.js',`export const API_BASE = ${JSON.stringify(base)};\n`);console.log('Built dist/index.html and dist/assets (native HTML, CSS and JS).');
