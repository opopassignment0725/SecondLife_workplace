import test from 'node:test';
import assert from 'node:assert/strict';
import {postcodes,districts} from '../assets/postcode-data.js';
import {postalOptions,availableLocalities,referenceLinks,availableCandidates,districtFor,addressKey,addressChoices,suggestions,reconcileAddress,postcodeMatches,noDistrict,addressPayload,postcodeNotice} from '../assets/address.js';
const ns='Negeri Sembilan', pd='Port Dickson';
const key=p=>JSON.stringify([addressKey(p[0]),addressKey(p[1]),p[2]]);
const eq=(a,b)=>addressKey(a)===addressKey(b);
const lookup=(kind,city='',q='',d=pd)=>addressChoices(kind,ns,city,q,undefined,undefined,d);
const source=new Set(postcodes.map(key));
const usable=new Set(postalOptions.map(key));
const all=[['Lukut','71010'],['Pasir Panjang','71250'],['Linggi','71150'],['Chuah','71960'],['Siliau','71100'],['Teluk Kemang','71050']];
test('source table remains unique and every postal row stays selectable',()=>{
 assert.equal(source.size,postcodes.length);assert.equal(postcodes.length,2931);
 assert.equal(usable.size,postalOptions.length);
 assert(postcodes.every(p=>usable.has(key(p))&&/^\d{5}$/.test(p[2])));
 for(const m of [...referenceLinks,...availableCandidates,...availableLocalities]) assert(usable.has(key([m[0],m[2],m[3]])),`Unreachable link: ${m.slice(0,4)}`);
});
test('all six Port Dickson localities are present in district -> locality -> postcode',()=>{
 const towns=lookup('city').map(r=>r.value);
 for(const [city,postcode] of all){assert(towns.includes(city),city);assert(lookup('postcode',city).some(r=>r.value===postcode&&r.city===city));assert(districtFor([ns,city,postcode]).includes(pd));}
 assert(!towns.includes('Nilai'));
});
test('postcode reverse lookup preserves original postal towns and allows explicit locality choice',()=>{
 for(const [city,postcode] of all){const matches=postcodeMatches(ns,postcode);assert(matches.some(p=>p[1]===city));assert(postcodes.some(p=>p[0]===ns&&p[2]===postcode));const y=reconcileAddress({postcode},'postcode',{state:ns,city});assert.equal(y.state,ns);assert.equal(y.city,city);assert.equal(y.district,pd);}
 const y=reconcileAddress({postcode:'71010'},'postcode');assert.equal(y.state,ns);assert.equal(y.city,'');assert.equal(y.district,pd);
 assert.match(postcodeNotice(ns,'','71010'),/multiple matches/);
});
test('Lukut and all supported localities can be saved with correct postal code',()=>{
 for(const [city,postcode] of all){const y=addressPayload({state:ns,district:pd,city,postcode,house:'No. 1',name:'Test',phone:'0123456789'});assert.equal(y.parts.city,city);assert.equal(y.parts.postcode,postcode);}
});
test('nationwide forward/reverse regression for every source row with a known district',()=>{
 const cache=new Map();
 for(const row of postcodes){const [state,town,code]=row;
 assert(postcodeMatches(state,code).some(p=>key(p)===key(row)));
 if(noDistrict(state))continue;
 for(const district of districtFor(row)){
  const k=JSON.stringify([state,district]);if(!cache.has(k))cache.set(k,suggestions(state,'',undefined,undefined,district));
  const result=cache.get(k);assert(result.cities.includes(town),`${state}/${district}/${town}`);assert(result.codes.includes(code));
 }
 }
});
