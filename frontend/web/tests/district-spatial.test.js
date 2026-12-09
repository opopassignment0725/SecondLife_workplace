import test from 'node:test';import assert from 'node:assert/strict';
import {spatialLinks} from '../assets/district-spatial.js';
import {districtFor,reconcileAddress,availableSpatial} from '../assets/address.js';
test('spatial source has 2034 strict candidate rows with unique state/town/postcode',()=>{assert.equal(spatialLinks.length,2034);assert.equal(new Set(spatialLinks.map(m=>JSON.stringify([m[0],m[2],m[3]]))).size,2034);assert(spatialLinks.every(m=>/^\d{5}$/.test(m[3])&&m[4].includes('geonames.org')&&m[4].includes('geojson')));});
test('spatial data matches Port Dickson and Nilai',()=>{assert.deepEqual(districtFor(['Negeri Sembilan','Port Dickson','71000'],spatialLinks),['Port Dickson']);assert.deepEqual(districtFor(['Negeri Sembilan','Nilai','71800'],spatialLinks),['Seremban']);});
test('postcode-only and ambiguous points do not enter strict spatial suggestions',()=>{assert.equal(districtFor(['Selangor','Sungai Buloh','40160'],spatialLinks).length,0);assert.equal(districtFor(['Selangor','Puchong','47100'],spatialLinks).length,0);});
test('multiple source districts are not auto-selected',()=>{const r=['Test','Town','12345'],m=[['Test','A','Town','12345'],['Test','B','Town','12345']];assert.equal(reconcileAddress({postcode:'12345'},'postcode',null,[r],m).district,'');assert.deepEqual(districtFor(r,m),['A','B']);});
test('district case variants do not create artificial conflicts',()=>{assert.equal(districtFor(['Test','Town','12345'],[['Test','PAPAR','Town','12345'],['Test','Papar','Town','12345']]).length,1);});
