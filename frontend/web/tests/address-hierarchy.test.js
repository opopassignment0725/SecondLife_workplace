import test from 'node:test';
import assert from 'node:assert/strict';
import {postcodes,districts} from '../assets/postcode-data.js';
import {postalOptions,availableLocalities,links,districtFor,noDistrict,addressChoices,reconcileAddress,addressPayload,postalMismatch,postalTownReference,addressKey} from '../assets/address.js';
const ns='Negeri Sembilan',pd='Port Dickson';
const eq=(a,b)=>addressKey(a)===addressKey(b);
const key=(...x)=>JSON.stringify(x);
const lookup=(city,query='',district=pd,state=ns)=>addressChoices('postcode',state,city,query,undefined,undefined,district);
const reg={state:ns,district:pd,city:'Lukut',postcode:'71010',house:'No. 12',name:'Test User',phone:'0123456789'};

test('Lukut never displays another town, even when a postcode search is typed',()=>{
 for(const q of ['','7','71','710','7101','71010']){
  const options=lookup('Lukut',q);assert.deepEqual(options.map(r=>[r.value,r.city,r.label]),[['71010','Lukut','71010']]);
 }
 for(const q of ['71000','7100','71800','71250','00000'])assert.equal(lookup('Lukut',q).length,0);
 assert.equal(postalTownReference(ns,'Lukut','71010'),'Port Dickson');
});
test('district field is not a town list; Port Dickson includes Lukut, not vice versa',()=>{
 const ds=addressChoices('district',ns,'','').map(x=>x.value);assert(ds.includes(pd));assert(!ds.includes('Lukut'));
 const towns=addressChoices('city',ns,'','',undefined,undefined,pd).map(x=>x.value);assert(towns.includes('Lukut'));assert(towns.includes('Port Dickson'));assert(!towns.includes('Nilai'));
});
test('conflicting postcode does not silently replace selected town, district or state',()=>{
 for(const postcode of ['71000','71800','43000','01000','99999']){
  const x={state:ns,district:pd,city:'Lukut',postcode};assert.deepEqual(reconcileAddress(x,'postcode'),x);
  assert.throws(()=>addressPayload({...reg,postcode}),/not matched/);
  assert.equal(addressPayload({...reg,postcode,confirmUnlisted:'on'}).parts.city,'Lukut');
 }
});
test('unscoped reverse search explicitly separates postal-town and locality choices',()=>{
 const rs=addressChoices('postcode','','','71010');assert(rs.some(r=>r.city==='Lukut'&&!r.label.includes('(postal town)')));assert(rs.some(r=>r.city==='Port Dickson'&&r.label.includes('(postal town)')));
 const before=reconcileAddress({postcode:'71010'},'postcode');assert.equal(before.city,'');assert.equal(before.state,ns);assert.equal(before.district,pd);
 assert.deepEqual(reconcileAddress(before,'postcode',{state:ns,city:'Lukut'}),{state:ns,district:pd,city:'Lukut',postcode:'71010'});
 assert.equal(reconcileAddress({state:ns,city:'Lukut',postcode:'71010'},'postcode').city,'Lukut');
});
test('confirmed manual entries are not replaced or lost, including unknown district data',()=>{
 const x={state:ns,district:'Jempol',city:'Unlisted Village',postcode:'71999'};assert.deepEqual(reconcileAddress(x,'postcode'),x);assert(postalMismatch(x.state,x.city,x.postcode));assert.throws(()=>addressPayload({...reg,...x}),/not matched/);assert.equal(addressPayload({...reg,...x,confirmUnlisted:'on'}).parts.city,x.city);
});
test('state and district transitions clear invalid lower-level selections',()=>{
 assert.deepEqual(reconcileAddress({...reg,state:'Perlis'},'state'),{state:'Perlis',district:'',city:'',postcode:''});
 assert.deepEqual(reconcileAddress({...reg,district:'Seremban'},'district'),{state:ns,district:'Seremban',city:'',postcode:''});
 const next=reconcileAddress({...reg,district:'Seremban',city:'Nilai'},'city');assert.equal(next.city,'Nilai');assert(!next.postcode||next.postcode==='71800'||lookup('Nilai',next.postcode,'Seremban').some(r=>r.value===next.postcode));
});
test('national regression: every state/town/postcode and known district scope is checked against independent source rows',()=>{
 assert.equal(postcodes.length,2931);assert.equal(new Set(postcodes.map(p=>key(...p))).size,2931);assert.equal(new Set(postcodes.map(p=>p[0])).size,16);
 // Build expected relationships independently of the UI filtering routine, from the retained source records.
 const reference=new Map();for(const [s,d,c,z] of links){const k=key(addressKey(s),addressKey(c),z);if(!reference.has(k))reference.set(k,new Set());reference.get(k).add(addressKey(d));}
 const expected=new Map();for(const [s,c,z] of postalOptions){const ds=reference.get(key(addressKey(s),addressKey(c),z))||new Set();for(const d of ['',...ds]){if(d&&noDistrict(s))continue;const k=key(s,d,c);if(!expected.has(k))expected.set(k,new Set());expected.get(k).add(z);}}
 let scopes=0,queries=0;
 for(const [k,codes] of expected){const [s,d,c]=JSON.parse(k);const options=lookup(c,'',d,s);assert.deepEqual(new Set(options.map(x=>x.value)),codes,k);assert(options.every(r=>eq(r.city,c)&&eq(r.state,s)),k);scopes++;
  for(const z of codes){const exact=lookup(c,z,d,s);assert(exact.length===1&&exact[0].value===z&&eq(exact[0].city,c)&&eq(exact[0].state,s),`${k}/${z}`);queries++;}
  // Deliberately query a five-digit prefix that is absent from this scope.
  const missing=['01000','71000','71800','80000','93000','99999'].find(z=>!codes.has(z));assert.equal(lookup(c,missing,d,s).length,0,k);queries++;
 }
 for(const [s,c,z] of postalOptions){const x={state:s,district:'',city:c,postcode:z};const next=reconcileAddress(x,'postcode');assert.equal(next.state,s);assert.equal(next.city,c);assert.equal(next.postcode,z);assert(addressChoices('postcode',s,'',z).some(r=>r.value===z&&eq(r.city,c)));queries++;}
 console.log(`Nationwide audit: ${postalOptions.length} postal/locality rows, ${scopes} distinct town/district scopes, ${queries} exact or negative/reverse queries.`);
});
