import test from 'node:test';import assert from 'node:assert/strict';import {fullAddress,addressPayload,suggestions,addressChoices,postcodeCities,postcodeNotice} from '../assets/address.js';
const address={label:'Home',name:'Test Member',phone:'0123456789',house:'No. 18',street:'Jalan Contoh',area:'Taman Contoh',city:'Kajang',postcode:'43000',state:'Selangor'};
test('assemble postal address without empty fields',()=>assert.equal(fullAddress(address),'No. 18, Jalan Contoh, Taman Contoh, 43000 Kajang, Selangor, Malaysia'));
test('structured payload keeps private address and preserves leading zero postcode',()=>{const p=addressPayload({...address,postcode:'01000',city:'Kangar',state:'Perlis'});assert.equal(p.parts.postcode,'01000');assert.equal(p.name,address.name);assert.equal(p.label,'Home');});
test('reject invalid phone, postcode, state and overlong address',()=>{for(const changes of [{phone:'123'},{postcode:'123'},{state:'Invalid'},{building:'x'.repeat(255)}])assert.throws(()=>addressPayload({...address,...changes}));});
test('manual fallback without local postcode file',()=>assert(Array.isArray(suggestions('Selangor','Kajang').cities)));

import {postcodes} from '../assets/postcode-data.js';
const fixture=[['Negeri Sembilan','Port Dickson','71000'],['Negeri Sembilan','Port Dickson','71007'],['Negeri Sembilan','Seremban','70000'],['Perlis','Kangar','01000'],['Selangor','Shah Alam','40160'],['Selangor','Sungai Buloh','40160']];
test('Port Dickson 71000 is suggested, including normalized city input',()=>assert.deepEqual(suggestions('Negeri Sembilan',' PORT  Dickson ',fixture).codes,['71000','71007']));
test('postcode search never widens selected city; unscoped lookup remains available',()=>{assert.equal(addressChoices('postcode','Negeri Sembilan','Seremban','71000',fixture).length,0);assert(addressChoices('postcode','Negeri Sembilan','','',fixture).some(x=>x.value==='71000'));});
test('city search accepts partial case-insensitive queries and postcode preserves leading zero',()=>{assert.equal(addressChoices('city','Negeri Sembilan','','dick',fixture)[0].value,'Port Dickson');assert.equal(addressChoices('postcode','Perlis','','010',fixture)[0].value,'01000');});
test('shared postcodes never choose an arbitrary town',()=>assert.deepEqual(postcodeCities('Selangor','40160',fixture),['Shah Alam','Sungai Buloh']));
test('postcode suggestions never silently mix states; mismatches warn',()=>{assert.equal(addressChoices('postcode','Selangor','','71000',fixture).length,0);assert.match(postcodeNotice('Negeri Sembilan','Seremban','71000',fixture),/Port Dickson/);assert.equal(postcodeNotice('Negeri Sembilan','Port Dickson','71000',fixture),'');});
test('imported data includes Port Dickson 71000 when available',{skip:!postcodes.length},()=>assert(suggestions('Negeri Sembilan','Port Dickson').codes.includes('71000')));
