import {states,validRegion} from './model.js';
import {postcodes,districts} from './postcode-data.js';
import {localityReferences} from './locality-references.js';
import {seedLinks} from './district-links.js';
import {extraLinks} from './district-links-extra.js';
import {candidateLinks} from './district-candidates.js';
import {spatialLinks} from './district-spatial.js';
export const partKeys=['house','building','street','area','district','city','state','postcode'];
export function fullAddress(p){return [p.house,p.building,p.street,p.area,noDistrict(p.state)?'':p.district,[p.postcode,p.city].filter(Boolean).join(' '),p.state,'Malaysia'].filter(Boolean).join(', ');}
export function addressPayload(x){const parts=Object.fromEntries(partKeys.map(k=>[k,String(x[k]||'').trim()]));if(noDistrict(parts.state))parts.district='';if(!validRegion(parts.city,parts.state)||!/^\d{5}$/.test(parts.postcode))throw Error('Select a state and enter a city and five-digit postcode.');if(postalMismatch(parts.state,parts.city,parts.postcode)&&x.confirmUnlisted!=='on'&&x.confirmUnlisted!==true)throw Error('Postcode and town are not matched in our reference data. Correct the fields or confirm your actual address.');if(!['house','building','street','area'].some(k=>parts[k]))throw Error('Enter your house, building, street or village details.');if(parts.district && districtConflict(parts,postalOptions,referenceLinks)&&!districtFor([parts.state,parts.city,parts.postcode],availableCandidates).some(d=>eq(d,parts.district)))throw Error('District conflicts with the reference postcode and town. Please correct it.');if(fullAddress(parts).length>255)throw Error('The complete address must be 255 characters or fewer.');if(!/^(\+?60|0)1\d[- ]?\d{7,8}$/.test(String(x.phone||'').replace(/\s/g,'')))throw Error('Enter a valid Malaysian mobile number.');if(!String(x.name||'').trim())throw Error('Enter the contact name.');return {name:x.name.trim(),phone:x.phone.trim(),label:String(x.label||'Address').trim()||'Address',parts};}
// Only explicit, source-linked records can associate a postal town with a district.
export const addressKey=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en-MY');
const eq=(a,b)=>addressKey(a)===addressKey(b);
const sorted=items=>[...new Set(items)].sort((a,b)=>a.localeCompare(b,'en-MY'));
export const noDistrict=state=>['perlis','kuala lumpur','putrajaya','labuan'].includes(addressKey(state));
export const referenceLinks=[...seedLinks,...extraLinks];
// Build indexes once for the static reference data, not on every keystroke.
const districtNameIndex=new Map();
const districtNameKey=(state,district)=>JSON.stringify([addressKey(state),addressKey(district)]);
for(const d of districts){const k=districtNameKey(d[0],d[1]);if(!districtNameIndex.has(k))districtNameIndex.set(k,d[1]);}
export const availableSpatial=spatialLinks.filter(m=>districtNameIndex.has(districtNameKey(m[0],m[1])));
export const availableCandidates=[...candidateLinks,...availableSpatial].filter(m=>districtNameIndex.has(districtNameKey(m[0],m[1])));
const postalKey=(state,town,code)=>JSON.stringify([addressKey(state),addressKey(town),code]);
// A postal town is not an exhaustive list of localities served by that postcode.
// Only source-attested localities with a known state/postcode and district may extend the UI.
const stateCodeKey=(state,code)=>JSON.stringify([addressKey(state),code]);
const sourceStateCodes=new Set(postcodes.map(p=>stateCodeKey(p[0],p[2])));
const knownPostalKeys=new Set(postcodes.map(p=>postalKey(...p)));
export const availableLocalities=localityReferences.filter(m=>sourceStateCodes.has(stateCodeKey(m[0],m[3]))&&districtNameIndex.has(districtNameKey(m[0],m[1])));
export const links=[...referenceLinks,...availableCandidates,...availableLocalities];
const localityRows=new Map();
for(const m of availableLocalities){const p=[m[0],m[2],m[3]], k=postalKey(...p);if(!knownPostalKeys.has(k))localityRows.set(k,p);}
export const postalOptions=[...postcodes,...localityRows.values()];
const byState=new Map(),byTown=new Map(),byCode=new Map();
const townKey=(state,town)=>JSON.stringify([addressKey(state),addressKey(town)]);
function put(index,key,row){if(!index.has(key))index.set(key,[]);index.get(key).push(row);}
for(const p of postalOptions){put(byState,addressKey(p[0]),p);put(byTown,townKey(p[0],p[1]),p);put(byCode,p[2],p);}
function rowsFor(records,state,city=''){
 if(records===postalOptions&&state)return city.trim()?byTown.get(townKey(state,city))||[]:byState.get(addressKey(state))||[];
 return records.filter(p=>(!state||eq(p[0],state))&&(!city.trim()||eq(p[1],city)));
}
const districtNamesByState=new Map();
for(const [state,district] of [...districts,...links])put(districtNamesByState,addressKey(state),district);
for(const [k,ds] of districtNamesByState)districtNamesByState.set(k,sorted([...new Map(ds.map(d=>[addressKey(d),d])).values()]));

function buildDistrictIndex(mapping){const index=new Map();for(const m of mapping){const k=postalKey(m[0],m[2],m[3]);const district=districtNameIndex.get(districtNameKey(m[0],m[1]))||m[1];if(!index.has(k))index.set(k,new Map());index.get(k).set(addressKey(district),district);}for(const [k,ds] of index)index.set(k,sorted([...ds.values()]));return index;}
const staticDistrictIndexes=new Map([links,referenceLinks,availableCandidates,availableSpatial,availableLocalities].map(mapping=>[mapping,buildDistrictIndex(mapping)]));
export function districtFor(row,mapping=links){const index=staticDistrictIndexes.get(mapping);if(index)return [...(index.get(postalKey(row[0],row[1],row[2]))||[])];const ds=mapping.filter(m=>eq(m[0],row[0])&&eq(m[2],row[1])&&m[3]===row[2]).map(m=>districtNameIndex.get(districtNameKey(row[0],m[1]))||m[1]);return sorted([...new Map(ds.map(d=>[addressKey(d),d])).values()]);}
function filterDistrict(rows,district,mapping){return district?rows.filter(p=>districtFor(p,mapping).some(d=>eq(d,district))):rows;}
export function suggestions(state,city='',records=postalOptions,areas=districts,district='',mapping=links){const matches=filterDistrict(state?rowsFor(records,state):[],noDistrict(state)?'':district,mapping);const exact=matches.filter(p=>eq(p[1],city));return {districts:noDistrict(state)?[]:(areas===districts&&mapping===links?[...(districtNamesByState.get(addressKey(state))||[])]:sorted([...areas.filter(p=>eq(p[0],state)).map(p=>p[1]),...mapping.filter(m=>eq(m[0],state)).map(m=>m[1])])),cities:sorted(matches.map(p=>p[1])),codes:sorted((city.trim()?exact:matches).map(p=>p[2]))};}
export function postcodeMatches(state,code,records=postalOptions){return (records===postalOptions?byCode.get(String(code).trim())||[]:records).filter(p=>(!state||eq(p[0],state))&&p[2]===String(code).trim());}
export function postcodeCities(state,code,records=postalOptions){return sorted(postcodeMatches(state,code,records).map(p=>p[1]));}
// Search text narrows existing selections; it never widens them.
function scopedRows(records,state,district,city,mapping){
 const rows=rowsFor(records,state,city);
 return filterDistrict(rows,noDistrict(state)?'':district,mapping);
}
const localityKeys=new Set(availableLocalities.map(m=>postalKey(m[0],m[2],m[3])));
const localityCodes=new Set(availableLocalities.map(m=>stateCodeKey(m[0],m[3])));
export function addressChoices(kind,state,city,query='',records=postalOptions,areas=districts,district='',mapping=links){
 const q=addressKey(query);if(!state&&(kind!=='postcode'||!q))return [];
 if(kind==='postcode'){
  const rows=scopedRows(records,state,district,city,mapping).filter(p=>!q||p[2].startsWith(q));
  const unique=new Map();for(const p of rows){
   const k=postalKey(...p);const ds=districtFor(p,mapping);
   // When a locality is already chosen, show just its postcode. District and postal town are NOT another city option.
   const referenceOnly=records===postalOptions&&localityCodes.has(stateCodeKey(p[0],p[2]))&&!localityKeys.has(k);
   const label=city.trim()?p[2]+(referenceOnly?' (postal-town reference)':''):[p[2]+' — '+p[1]+(referenceOnly?' (postal town)':''),...(!state?[p[0]]:[]),...(ds.length===1&&!eq(ds[0],p[1])?[ds[0]+' District']:[])].join(' · ');
   unique.set(k,{value:p[2],label,city:p[1],state:p[0]});
  }
  return [...unique.values()].sort((a,b)=>a.label.localeCompare(b.label));
 }
 const list=suggestions(state,city,records,areas,district,mapping);
 return (kind==='district'?list.districts:list.cities).filter(v=>addressKey(v).includes(q)).map(v=>({value:v,label:v}));
}
// Postal sources may omit legitimate localities. Never silently substitute a different town.
export function postalMismatch(state,city,postcode,records=postalOptions){
 if(!state||!city.trim()||!/^\d{5}$/.test(postcode)||!records.length)return false;
 return !postcodeMatches(state,postcode,records).some(p=>eq(p[1],city));
}
export function postalTownReference(state,city,postcode){
 if(!city||!/^\d{5}$/.test(postcode||'')||!localityKeys.has(postalKey(state,city,postcode)))return '';
 const names=sorted(postcodeMatches(state,postcode,postcodes).map(p=>p[1]));
 return names.length&&!names.some(t=>eq(t,city))?names.join(' / '):'';
}
export function districtConflict(x,records=postalOptions,mapping=referenceLinks){if(!x.district||noDistrict(x.state))return false;const rows=postcodeMatches(x.state,x.postcode,records).filter(p=>eq(p[1],x.city));const ds=sorted(rows.flatMap(p=>districtFor(p,mapping)));return ds.length>0&&!ds.some(d=>eq(d,x.district));}
export function postcodeNotice(state,city,postcode,records=postalOptions,district='',mapping=links){if(!/^\d{5}$/.test(postcode||''))return '';const rows=postcodeMatches(state,postcode,records),towns=sorted(rows.map(p=>p[1]));if(!towns.length&&records.length)return 'This postcode is not listed for the selected state. Check it before continuing.';if(rows.length>1&&!city.trim())return 'This postcode has multiple matches. Choose the correct town from the postcode list.';if(towns.length&&city.trim()&&!towns.some(t=>eq(t,city)))return 'Reference postcode town: '+towns.join(' / ')+'. Select the matching suggestion or verify your address.';if(noDistrict(state))return '';if(districtConflict({state,city,postcode,district},records,mapping===links?referenceLinks:mapping)&&!(mapping===links&&districtFor([state,city,postcode],availableCandidates).some(d=>eq(d,district))))return 'District does not match the reference postcode and town. Correct the district before continuing.';const exact=rows.filter(p=>eq(p[1],city));if(exact.length&&!exact.some(p=>districtFor(p,mapping).length))return 'Postal town matched; administrative district has not been verified. Enter it manually or leave it blank.';if(mapping===links&&exact.some(p=>districtFor(p,availableCandidates).length||districtFor(p,availableLocalities).length)){const ds=sorted(exact.flatMap(p=>districtFor(p,mapping)));if(ds.length===1&&exact.some(p=>districtFor(p,referenceLinks).length))return '';return (ds.length>1?'Suggested districts (multiple): ':'Suggested district: ')+ds.join(' / ')+'. Based on locality records or representative postal coordinates. Confirm your actual district; postal areas can cross boundaries.';}return '';}
export function reconcileAddress(x,kind,choice=null,records=postalOptions,mapping=links){
 const y={state:x.state||'',district:x.district||'',city:x.city||'',postcode:x.postcode||''};
 if(kind==='state')return {...y,district:'',city:'',postcode:''};
 if(kind==='district')return {...y,city:'',postcode:''};
 if(noDistrict(y.state))y.district='';
 if(kind==='city'){
  const rows=scopedRows(records,y.state,y.district,y.city,mapping);
  if(!y.city.trim())return {...y,postcode:''};
  if(y.postcode&&!rows.some(p=>p[2]===y.postcode))y.postcode='';
  const codes=sorted(rows.map(p=>p[2]));
  if(!y.postcode&&codes.length===1)y.postcode=codes[0];
  if(!y.district&&!noDistrict(y.state)&&rows.length){
   const matched=y.postcode?rows.filter(p=>p[2]===y.postcode):rows;
   const ds=sorted(matched.flatMap(p=>districtFor(p,mapping)));
   if(ds.length===1&&matched.every(p=>districtFor(p,mapping).length===1))y.district=ds[0];
  }
  return y;
 }
 if(kind!=='postcode'||!/^\d{5}$/.test(y.postcode))return y;
 let rows=postcodeMatches(y.state,y.postcode,records);
 // A selected city must never be replaced merely because the user typed a different postcode.
 if(y.city.trim())rows=rows.filter(p=>eq(p[1],y.city));
 if(choice?.state)rows=rows.filter(p=>eq(p[0],choice.state));
 if(choice?.city)rows=rows.filter(p=>eq(p[1],choice.city));
 if(y.district){
  const inDistrict=filterDistrict(rows,y.district,mapping);
  // Preserve explicit district choices when the evidence is merely a candidate; don't invent another town.
  if(inDistrict.length)rows=inDistrict;
  else if(!y.city.trim())return y;
 }
 if(!rows.length)return y;
 const unique=[...new Map(rows.map(p=>[postalKey(...p),p])).values()];
 const ss=sorted(unique.map(p=>p[0]));
 if(!y.state&&ss.length===1)y.state=ss[0];
 if(unique.length===1&&!y.city.trim())y.city=unique[0][1];
 if(noDistrict(y.state)){y.district='';return y;}
 if(!y.district&&y.state){
  const ds=sorted(unique.flatMap(p=>districtFor(p,mapping)));
  if(ds.length===1&&unique.every(p=>districtFor(p,mapping).length===1))y.district=ds[0];
 }
 // Explicitly chosen district stays chosen; warnings explain disagreement with reference records.
 return y;
}
