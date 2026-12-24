import test from 'node:test';
import assert from 'node:assert/strict';
import {createBook,placeBid,submitRsvp,filterProducts,holdSeat,reconcile,emi,amortize,pca,samplePca,parseCsv} from './core.mjs';

test('bid sequences advance only on accepted bids',()=>{
  const b=createBook();assert.equal(placeBid(b,1100,'A').sequence,1);
  assert.throws(()=>placeBid(b,1050,'B'));assert.equal(placeBid(b,1200,'C').sequence,2);
});
test('RSVP retries are idempotent and conflicts fail',()=>{
  const r=new Map();assert.equal(submitRsvp(r,'id','Guest',true,2),true);
  assert.equal(submitRsvp(r,'id','Guest',true,2),false);
  assert.throws(()=>submitRsvp(r,'id','Guest',true,3));assert.equal(r.size,1);
});
test('category filters include descendants',()=>{
  const d={categories:[{id:1,parent:null},{id:2,parent:1},{id:3,parent:2}],products:[
    {category:3,brand:1,stock:2,price:10,name:'Laptop'},{category:4,brand:1,stock:2,price:10,name:'Other'}]};
  assert.equal(filterProducts(d,{category:'1',stock:'low',search:'lap'}).length,1);
});
test('seat holds exclude competing requests and expire',()=>{
  const h=new Map();assert.equal(holdSeat(h,'A1','A',0),true);
  assert.equal(holdSeat(h,'A1','B',1),false);assert.equal(holdSeat(h,'A1','B',300000),true);
});
test('ledger deduplicates documents',()=>{
  const d={company:'1',id:'1',year:2026,items:[{side:'S',amount:'10.25'},{side:'H',amount:'10.25'}]};
  assert.deepEqual(reconcile([d,d]),{documents:1,debit:10.25,credit:10.25,balanced:true});
});
test('EMI and annual schedule reconcile',()=>{
  assert.equal(Math.round(emi(600000,10.5,5)),12896);
  const a=amortize(600000,10.5,5);
  assert.equal(a.rows.length,5);assert.ok(a.rows.at(-1).balance<0.000001);
});
test('PCA projects samples and preserves full variance',()=>{
  const rows=samplePca(), reduced=pca(rows,2), full=pca(rows,4);
  assert.equal(reduced.projected.length,120);assert.equal(reduced.projected[0].length,2);
  assert.ok(reduced.explained>99);assert.ok(Math.abs(full.explained-100)<1e-6);
  assert.deepEqual(parseCsv('a,b\n1,2\n3,4\n'),[[1,2],[3,4]]);
});
