import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(path.join(os.tmpdir(),'sysney-reader-'));
await build({entryPoints:['lib/leitor-documentos.ts'],bundle:true,platform:'node',format:'esm',outfile:path.join(dir,'reader.mjs')});
const {documentoDoLink,limitarZoom,linhasXml}=await import(pathToFileURL(path.join(dir,'reader.mjs')));
const origem='https://www.sysney.com';
test('PDF e XML privados preservam empresa e identificador do documento',()=>{
 for(const tipo of ['pdf','xml']){const d=documentoDoLink(`/api/admin/regularizacao-fiscal?empresa=drsoft&lote=teste&arquivo=${tipo}`,'Nota 8',origem);assert.equal(d.tipo,tipo);assert.match(d.url,/empresa=drsoft/);assert.match(d.url,/lote=teste/);}
 assert.equal(documentoDoLink('/api/admin/emails?empresa=sysney&id=1&anexo=xml','XML',origem).tipo,'xml');
 assert.equal(documentoDoLink('/api/admin/emails?empresa=sysney&id=1&anexo=nota','PDF',origem).tipo,'pdf');
});
test('enderecos externos e protocolos executaveis nao entram no leitor',()=>{
 for(const href of ['https://outro.example/a.pdf','javascript:alert(1)','data:application/pdf;base64,AA','//outro.example/a.xml'])assert.equal(documentoDoLink(href,'Arquivo',origem),null);
 assert.equal(documentoDoLink('/api/admin/emails?empresa=sysney','Mensagens',origem),null);
 assert.equal(documentoDoLink('/.auth/login/github','Entrar',origem),null);
});
test('limites de zoom e apresentacao XML nao executam nem removem texto fiscal',()=>{
 assert.equal(limitarZoom(10),50);assert.equal(limitarZoom(999),250);assert.equal(limitarZoom(125),125);
 const xml='<NFSe><numero>9</numero><obs>&lt;script&gt;</obs></NFSe>';
 const linhas=linhasXml(xml);assert.ok(linhas.length>1);assert.match(linhas.join('\n'),/<numero>9<\/numero>/);assert.match(linhas.join('\n'),/&lt;script&gt;/);
});
process.on('exit',()=>{void rm(dir,{recursive:true,force:true});});
