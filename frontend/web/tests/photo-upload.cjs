const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const React = require('react');
const tick = () => new Promise(resolve => setImmediate(resolve));
let hooks=[], cursor=0, calls=[], closeCount=0, finishUpload, failUpload;
const store={data:{models:[{id:'MOD1',name:'Camera'}]},saveListing:async data=>{calls.push(data);return true;}};
const ui=new Proxy({}, {get:(_,key)=>key});
const mocks={react:{...React,useState:initial=>{
  const index=cursor++; if (!(index in hooks)) hooks[index]=initial;
  return [hooks[index],value=>{hooks[index]=typeof value==='function'?value(hooks[index]):value;}];
}}, './store':{useStore:()=>store}, './ui':ui, './Table':{},
  './domain':{productStatus:()=> 'AVAILABLE'}, './productImage':{validImageUrl:()=>true},
  './photoUpload':{uploadPhoto:()=>new Promise((resolve,reject)=>{finishUpload=resolve;failUpload=reject;})}};
const moduleUnderTest={exports:{}};
const source=fs.readFileSync(path.join(__dirname,'../src/Workspaces.tsx'),'utf8')+'\nexport {ListingForm};';
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText,
  {module:moduleUnderTest,exports:moduleUnderTest.exports,React,Error,require:id=>mocks[id]});
const Form=moduleUnderTest.exports.ListingForm;
function render(listing=null){cursor=0;return Form({listing,onClose(){closeCount++;}});}
function nodes(tree){
  if (!React.isValidElement(tree)) return [];
  return [tree,...React.Children.toArray(tree.props.children).flatMap(nodes),...nodes(tree.props.actions)];
}
const find=(tree,predicate)=>nodes(tree).find(predicate);
const saveButton=tree=>find(tree,n=>n.type==='Button' && n.props.onClick && n.props.children!=='Cancel');
const input=tree=>find(tree,n=>n.type==='input');
function choose(tree){input(tree).props.onChange({currentTarget:{files:[{name:'photo.jpg'}],value:'photo.jpg'}});}

(async()=>{
  let tree=render(); assert(saveButton(tree).props.disabled); assert(!find(tree,n=>n.type==='Img'));
  await saveButton(tree).props.onClick(); assert.equal(calls.length,0);
  choose(tree); tree=render(); assert(input(tree).props.disabled); assert(saveButton(tree).props.disabled);
  failUpload(new Error('Upload failed')); await tick(); tree=render();
  assert(find(tree,n=>n.props.role==='alert')); assert(saveButton(tree).props.disabled);
  choose(tree); finishUpload({imageUrl:'https://example.com/photo.jpg',uploadToken:'signed'}); await tick();
  tree=render(); assert(find(tree,n=>n.type==='Img')); assert(!saveButton(tree).props.disabled);
  await saveButton(tree).props.onClick(); assert.equal(calls.length,1);
  assert.equal(calls[0].imageUrl,'https://example.com/photo.jpg'); assert.equal(calls[0].uploadToken,'signed'); assert.equal(closeCount,1);
  hooks=[];
  const listing={id:'PROD1',imageUrl:'https://example.com/old.jpg',stock:1};
  tree=render(listing); assert(!saveButton(tree).props.disabled);
  choose(tree); failUpload(new Error('Replacement failed')); await tick(); tree=render(listing);
  assert(saveButton(tree).props.disabled); assert.equal(find(tree,n=>n.type==='Img').props.p.imageUrl,listing.imageUrl);
  console.log('PASS upload pending/failure/retry, required photo, save receipt and retained existing photo');
})().catch(error=>{console.error(error);process.exitCode=1;});
