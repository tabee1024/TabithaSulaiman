import test from 'node:test';
import assert from 'node:assert/strict';
import {detailPresentation,isNumericOutcome} from '../src/components/work/detailPresentation.mjs';
test('known product slugs have device-specific styles',()=>{for(const [id,style] of Object.entries({'train-ai-form-corrector':'phone',verychat:'desktop',meditrain:'simulation','ge-healthcare-vlanbuddy':'laptop','portfolio-mern':'browser','csun-nsbe-website':'browser'}))assert.equal(detailPresentation(id,'projects'),style);});
test('experience and communities retain photo compositions',()=>{for(const category of ['experience','communities','all'])assert.equal(detailPresentation('verychat',category),'photo');});
test('unknown entries use the safe photo fallback',()=>{for(const id of ['unknown','constructor','__proto__',undefined])assert.equal(detailPresentation(id,'projects'),'photo');});
test('published numeric values retain larger typography',()=>{for(const value of ['30+ FPS','<80ms','> 0.80','100%','2x','1,200 users','3–5 days','4/5'])assert.equal(isNumericOutcome(value),true,value);});
test('descriptive attributes are not treated as numeric results',()=>{for(const value of ['Event-Driven','Rust','Desktop','3D','React 19','',null])assert.equal(isNumericOutcome(value),false,value);});
