import test from 'node:test';
import assert from 'node:assert/strict';
import { retainedFindingsResponse } from '../src/retained-findings.js';
const state={updatedAt:'2026-11-29T20:00:00Z',inventoryCount:3,pages:{a:{path:'/a',ok:false,findingCount:1,findings:[{rule:'link.canonical',severity:'error',detail:'Mismatch'}]},b:{path:'/b',ok:true},c:{path:'/c',ok:false,error:'internal detail',findings:[]}}};
const env={CURATOR_INTEGRITY_RECORDS:{get:async(key,type)=>{assert.equal(key,'integrity:state:v1');assert.equal(type,'json');return state;}}};
const request=(q='',method='GET')=>new Request('https://example.com/api/integrity-findings'+q,{method});
test('returns only affected pages, with pagination',async()=>{const r=await retainedFindingsResponse(request('?limit=1'),env);const d=await r.json();assert.equal(d.problemPageCount,2);assert.equal(d.nextOffset,1);assert.equal(d.pages[0].findings[0].rule,'link.canonical');const next=await (await retainedFindingsResponse(request('?offset=1&limit=1'),env)).json();assert.equal(next.nextOffset,null);assert.equal(next.pages[0].auditFailed,true);assert.equal(JSON.stringify(next).includes('internal detail'),false);});
test('rejects writes and invalid pagination, reports missing state',async()=>{assert.equal((await retainedFindingsResponse(request('','POST'),env)).status,405);assert.equal((await retainedFindingsResponse(request('?limit=101'),env)).status,400);assert.equal((await retainedFindingsResponse(request(),{})).status,503);});
