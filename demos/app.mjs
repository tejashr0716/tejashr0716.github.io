import {createBook, placeBid, submitRsvp, filterProducts, holdSeat, reconcile, emi, amortize, pca, samplePca, parseCsv} from './core.mjs';

const projects = [
  ['shagun','Digital Shagun','digital-shagun-wedding-registry','deff1d1','RSVP deduplication and gift calculations'],
  ['auction','Live Online Bidding','live-online-bidding-platform','5930b7e','Bid validation and sequence tracking'],
  ['catalog','E-Commerce Catalog','ecommerce-product-catalog','30a3c29','Product filters and inventory updates'],
  ['cinebox','CineBox Ticket Booking','movie-ticket-booking-system','ab4ea25','Seat holds and contention'],
  ['erp','SAP ERP Integration','custom-api-integration-erp-analytics','a402992','Ledger reconciliation and fault simulation'],
  ['loan','Loan Application Portal','online-loan-application-portal','772c279','Application workflow and EMI calculator'],
  ['pca','PCA Pipeline','pca-dimension-reduction','41d4858','Standardization and dimensionality reduction'],
];
const nav = document.querySelector('#nav'), panel = document.querySelector('#panel');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '₹' + Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const metric = (label,value) => '<div class="metric"><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span></div>';
const table = (headers, rows) => '<div class="table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const state = {
  shagun:{records:new Map(), last:null, gifts:0},
  auction:createBook(), cinebox:{holds:new Map(), sold:new Set(), selected:'A1'},
  catalog:{filters:{}, page:0, stock:new Map()},
  erp:{duplicate:false, fault:false}, pca:{rows:samplePca(), count:2}
};
let current = '', data = {}, message = '', isError = false;
nav.innerHTML = projects.map(p=>'<a href="#'+p[0]+'">'+esc(p[1])+'</a>').join('');
function tell(text, error=false) {
  message=text; isError=error;
  const el=panel.querySelector('.message');
  if (el) {el.textContent=text; el.classList.toggle('error',error);}
}
function common() {
  const p=projects.find(x=>x[0]===current);
  const links='<div class="links"><a href="https://github.com/tejashr0716/'+p[2]+'/commit/'+p[3]+'">Source code ↗</a>';
  const hosted={catalog:['https://flashmarket-tejashr0716.onrender.com','Hosted catalog'],pca:['https://pca-dimension-reduction.onrender.com','Hosted PCA app']};
  return '<p class="eyebrow">INTERACTIVE DEMO</p><h2>'+esc(p[1])+'</h2><p class="muted">'+esc(p[4])+'</p>'+
    '<p class="scope">'+(current==='loan'?'The original loan portal runs in your browser. Use fictional details only.':'This is a browser simulation using sample data. State is local to this page.')+'</p>'+
    links+(hosted[current]?'<a href="'+hosted[current][0]+'">'+hosted[current][1]+' ↗</a>':'')+'</div>';
}
function shagun() {
  const s=state.shagun, rows=[...s.records.values()];
  return '<div class="metrics">'+metric('Responses',rows.length)+metric('Expected guests',rows.reduce((a,r)=>a+r.size,0))+metric('Demo gifts',money(s.gifts))+'</div>'+
  '<h3>Guest RSVP</h3><form id="rsvp"><label>Guest name<input name="name" required maxlength="100" value="Sample Guest"></label>'+
  '<label>Attendance<select name="attending"><option value="yes">Accept</option><option value="no">Decline</option></select></label>'+
  '<label>Party size<input name="size" type="number" min="0" max="6" value="2" required></label><button>Submit RSVP</button></form>'+
  '<div class="actions"><button class="secondary" data-action="retry" '+(!s.last?'disabled':'')+'>Retry last request</button></div>'+
  '<h3>Gift calculator</h3><form id="gift"><label>Gift amount (INR)<input name="amount" type="number" min="1" max="1000000" value="1000" required></label><button>Calculate demo gift</button></form>'+
  '<p class="muted">The example applies a 1.5% platform fee. No payment is collected.</p>';
}
function auction() {
  const b=state.auction;
  return '<div class="metrics">'+metric('Current bid',money(b.price))+metric('Accepted sequence',b.sequence)+'</div>'+
  '<form id="bid"><label>Bidder<input name="bidder" value="Sample bidder" required></label><label>Bid amount (INR)<input name="amount" type="number" min="1" step=".01" value="'+(b.price+100)+'" required></label><button>Place bid</button></form>'+
  '<div class="actions"><button class="secondary" data-action="burst">Run 50 bid attempts</button><button class="secondary" data-action="reset">Reset</button></div>'+
  '<h3>Recent accepted bids</h3>'+table(['Sequence','Bidder','Amount'],b.bids.slice(0,10).map(x=>[x.sequence,x.bidder,money(x.amount)]));
}
function catalog() {
  if (!data.catalog) return '<p>Loading catalog…</p>';
  const d=data.catalog,s=state.catalog,f=s.filters;
  const list=filterProducts(d,f), page=list.slice(s.page*10,s.page*10+10);
  const options=(entries,selected)=>entries.map(([id,name])=>'<option value="'+esc(id)+'" '+(String(id)===String(selected)?'selected':'')+'>'+esc(name)+'</option>').join('');
  return '<div class="metrics">'+metric('Matching products',list.length)+metric('Categories',d.categories.length)+metric('Seeded SKUs',d.products.length)+'</div>'+
  '<form id="filters"><label>Category<select name="category"><option value="">All categories</option>'+options(d.categories.map(c=>[c.id,'　'.repeat(c.depth-1)+c.name]),f.category)+'</select></label>'+
  '<label>Brand<select name="brand"><option value="">All brands</option>'+options(Object.entries(d.brands),f.brand)+'</select></label>'+
  '<label>Stock<select name="stock"><option value="">All stock</option><option value="in" '+(f.stock==='in'?'selected':'')+'>In stock</option><option value="low" '+(f.stock==='low'?'selected':'')+'>Low stock</option></select></label>'+
  '<label>Max price<input name="max" type="number" min="0" value="'+esc(f.max||'')+'"></label>'+
  '<label>Search<input name="search" value="'+esc(f.search||'')+'"></label><button>Apply filters</button></form>'+
  '<div class="table-wrap"><table><thead><tr><th>SKU</th><th>Product</th><th>Price</th><th>Stock</th><th>Update</th></tr></thead><tbody>'+
  page.map(p=>'<tr><td>'+esc(p.sku)+'</td><td>'+esc(p.name)+'</td><td>'+money(p.price)+'</td><td>'+p.stock+'</td><td><button class="secondary" data-action="stock" data-sku="'+esc(p.sku)+'">+1</button></td></tr>').join('')+
  '</tbody></table></div><div class="actions"><button class="secondary" data-action="prev" '+(s.page===0?'disabled':'')+'>Previous</button><span>Page '+(s.page+1)+'</span><button class="secondary" data-action="next" '+((s.page+1)*10>=list.length?'disabled':'')+'>Next</button></div>';
}
function cinebox() {
  const s=state.cinebox, now=Date.now();
  for (const [seat,h] of s.holds) if (h.expires<=now) s.holds.delete(seat);
  let seats='';
  for (const row of ['A','B','C']) for(let col=1;col<=6;col++) {
    const seat=row+col, unavailable=s.sold.has(seat)||s.holds.has(seat);
    seats+='<button data-action="select-seat" data-seat="'+seat+'" aria-pressed="'+(s.selected===seat)+'" '+(unavailable?'disabled':'')+'>'+seat+'</button>';
  }
  return '<div class="metrics">'+metric('Held seats',s.holds.size)+metric('Booked seats',s.sold.size)+metric('Available',18-s.holds.size-s.sold.size)+'</div>'+
  '<p class="muted">Choose a seat. Holds expire after five minutes.</p><div class="seats">'+seats+'</div>'+
  '<form id="hold"><label>Guest<input name="owner" value="Sample Guest" required></label><button>Hold '+esc(s.selected)+'</button></form>'+
  '<div class="actions"><button class="secondary" data-action="race">Simulate 1,000 requests for '+esc(s.selected)+'</button><button class="secondary" data-action="reset">Reset</button></div>'+
  '<h3>Active holds</h3>'+table(['Seat','Guest','Action'],[...s.holds].map(([seat,h])=>[seat,h.owner,'Held']))+
  (s.holds.size?'<div class="actions">'+[...s.holds.keys()].map(seat=>'<button data-action="pay" data-seat="'+seat+'">Book '+seat+'</button>').join('')+'</div>':'');
}
function erp() {
  if(!data.sap) return '<p>Loading sample ledger…</p>';
  const s=state.erp, docs=s.duplicate?data.sap.concat(data.sap):data.sap, r=reconcile(docs);
  return '<div class="metrics">'+metric('Unique documents',r.documents)+metric('Debit',money(r.debit))+metric('Credit',money(r.credit))+metric('Balanced',r.balanced?'Yes':'No')+'</div>'+
  '<div class="actions"><button data-action="duplicate">'+(s.duplicate?'Remove duplicate batch':'Add duplicate batch')+'</button>'+
  '<button class="secondary" data-action="fault">'+(s.fault?'Reset circuit breaker':'Inject service fault')+'</button></div>'+
  '<p class="muted">Circuit breaker: '+(s.fault?'OPEN · simulated HTTP 503':'CLOSED · accepting requests')+'</p>'+
  '<h3>Sample documents</h3>'+table(['Document','Type','Debit','Credit'],data.sap.slice(0,8).map(d=>[d.id,d.type,money(d.items.filter(i=>i.side==='S').reduce((a,i)=>a+Number(i.amount),0)),money(d.items.filter(i=>i.side==='H').reduce((a,i)=>a+Number(i.amount),0))]));
}
function loan() {
  return '<h3>Loan workflow</h3><p>Open the original interactive portal to step through the sample application and compare offers.</p>'+
    '<a class="button" href="loan/">Open loan portal</a><h3 style="margin-top:1.5rem">Quick EMI calculator</h3>'+
    '<form id="emi"><label>Principal (INR)<input name="principal" type="number" min="1" value="600000" required></label>'+
    '<label>Annual rate (%)<input name="rate" type="number" min="0" max="100" step=".1" value="10.5" required></label>'+
    '<label>Years<input name="years" type="number" min="1" max="30" value="5" required></label><button>Calculate EMI</button></form>'+
    '<div id="emi-result"></div>';
}
function pcaView() {
  const s=state.pca;
  let result;
  try {result=pca(s.rows,s.count);} catch(e) {return '<p class="error">'+esc(e.message)+'</p>';}
  return '<div class="metrics">'+metric('Rows',s.rows.length)+metric('Features',s.rows[0].length)+metric('Variance retained',result.explained.toFixed(2)+'%')+'</div>'+
  '<form id="components"><label>Components<input name="count" type="number" min="1" max="'+s.rows[0].length+'" value="'+s.count+'" required></label><button>Run PCA</button></form>'+
  '<form id="csv"><label>Numeric CSV, up to 1 MB<input name="file" type="file" accept=".csv,text/csv" required></label><button>Analyze CSV</button></form>'+
  '<div class="actions"><button class="secondary" data-action="sample-pca">Restore sample</button></div>'+
  '<p class="muted">Uses standardized columns and a covariance power iteration. Supports 2–12 numeric columns and up to 1,000 rows.</p>'+
  '<h3>Projected rows</h3>'+table(Array.from({length:s.count},(_,i)=>'PC '+(i+1)),result.projected.slice(0,8).map(r=>r.map(v=>v.toFixed(3))));
}
function render() {
  if (!current) return;
  nav.querySelectorAll('a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+current?'page':'false'));
  const views={shagun,auction,catalog,cinebox,erp,loan,pca:pcaView};
  panel.innerHTML=common()+views[current]()+'<p class="message '+(isError?'error':'')+'" role="status">'+esc(message)+'</p>';
}
async function navigate() {
  const key=location.hash.slice(1);
  current=projects.some(p=>p[0]===key)?key:'shagun';
  message='';isError=false; render();
  if ((current==='catalog'||current==='erp') && !data[current==='erp'?'sap':'catalog']) {
    const target=current==='erp'?'sap':'catalog';
    try {
      const response=await fetch('data/'+target+'.json');
      if(!response.ok) throw new Error('Could not load sample data.');
      data[target]=await response.json();
      if ((current==='erp'?'sap':current==='catalog'?'catalog':'')===target) render();
    } catch(e) {tell(e.message,true);}
  }
}
panel.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.target, f=new FormData(form);
  try {
    if(form.id==='rsvp') {
      const s=state.shagun, id=crypto.randomUUID(), attending=f.get('attending')==='yes';
      const args=[id,String(f.get('name')),attending,attending?Number(f.get('size')):0];
      submitRsvp(s.records,...args); s.last=args; render(); tell('RSVP saved. Retry the same request to test deduplication.');
    } else if(form.id==='gift') {
      const amount=Number(f.get('amount')), fee=Math.round(amount*1.5)/100;
      if(!Number.isFinite(amount)||amount<=0) throw new Error('Enter a positive amount.');
      state.shagun.gifts+=amount-fee; render(); tell('Demo gift '+money(amount)+', fee '+money(fee)+', net '+money(amount-fee)+'.');
    } else if(form.id==='bid') {
      placeBid(state.auction,Number(f.get('amount')),String(f.get('bidder'))); render();tell('Bid accepted.');
    } else if(form.id==='filters') {
      state.catalog.filters=Object.fromEntries(f.entries());state.catalog.page=0;render();tell('Filters applied.');
    } else if(form.id==='hold') {
      const s=state.cinebox;
      if(s.sold.has(s.selected)) throw new Error('Seat already booked.');
      const ok=holdSeat(s.holds,s.selected,String(f.get('owner')));
      render();tell(ok?'Seat held for five minutes.':'Seat is already held.',!ok);
    } else if(form.id==='emi') {
      const r=amortize(Number(f.get('principal')),Number(f.get('rate')),Number(f.get('years')));
      panel.querySelector('#emi-result').innerHTML='<div class="metrics">'+metric('Monthly EMI',money(r.payment))+'</div>'+
        table(['Year','Principal','Interest','Balance'],r.rows.map(x=>[x.year,money(x.principal),money(x.interest),money(x.balance)]));
      tell('Schedule calculated.');
    } else if(form.id==='components') {
      const count=Number(f.get('count'));pca(state.pca.rows,count);state.pca.count=count;render();tell('PCA completed.');
    } else if(form.id==='csv') {
      const file=f.get('file'); if(!file || file.size>1048576) throw new Error('Choose a CSV under 1 MB.');
      const rows=parseCsv(await file.text()); const count=Math.min(2,rows[0]?.length||0);
      pca(rows,count);state.pca={rows,count};render();tell('CSV analyzed in your browser.');
    }
  } catch(e) {tell(e.message,true);}
});
panel.addEventListener('click',event=>{
  const b=event.target.closest('button[data-action]'); if(!b) return;
  const a=b.dataset.action;
  try {
    if(a==='retry') {
      const s=state.shagun; const inserted=submitRsvp(s.records,...s.last);render();tell(inserted?'New response saved.':'Retry recognized. No duplicate record created.');
    } else if(a==='burst') {
      const book=state.auction;let accepted=0,rejected=0;const base=book.price;
      for(let i=0;i<50;i++){try{placeBid(book,base+((i*17)%50+1)*10,'Demo bidder '+(i+1));accepted++;}catch{rejected++;}}
      render();tell(accepted+' accepted, '+rejected+' rejected. Sequence numbers remain contiguous.');
    } else if(a==='select-seat') {state.cinebox.selected=b.dataset.seat;render();}
    else if(a==='race') {
      const s=state.cinebox;let accepted=0;
      if(!s.sold.has(s.selected)) for(let i=0;i<1000;i++) if(holdSeat(s.holds,s.selected,'Guest '+i)) accepted++;
      render();tell(accepted+' hold succeeded, '+(1000-accepted)+' requests conflicted.');
    } else if(a==='pay') {
      const s=state.cinebox,seat=b.dataset.seat;if(s.holds.has(seat)){s.holds.delete(seat);s.sold.add(seat);render();tell('Demo booking confirmed for '+seat+'. No payment was made.');}
    } else if(a==='reset') {
      if(current==='auction') state.auction=createBook();
      if(current==='cinebox') state.cinebox={holds:new Map(),sold:new Set(),selected:'A1'};
      render();tell('Demo reset.');
    } else if(a==='stock') {
      const p=data.catalog.products.find(x=>x.sku===b.dataset.sku);p.stock++;render();tell('Updated local stock for '+p.sku+'.');
    } else if(a==='prev'||a==='next') {state.catalog.page+=a==='next'?1:-1;render();}
    else if(a==='duplicate') {state.erp.duplicate=!state.erp.duplicate;render();tell('Ledger totals deduplicate by company, document and year.');}
    else if(a==='fault') {state.erp.fault=!state.erp.fault;render();tell(state.erp.fault?'Simulated service unavailable.':'Circuit breaker reset.');}
    else if(a==='sample-pca') {state.pca={rows:samplePca(),count:2};render();tell('Sample restored.');}
  } catch(e) {tell(e.message,true);}
});
window.addEventListener('hashchange',navigate);
setInterval(()=>{if(current==='cinebox' && [...state.cinebox.holds.values()].some(h=>h.expires<=Date.now())){render();tell('Expired holds released.');}},1000);
navigate();
