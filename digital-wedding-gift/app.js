"use strict";
const funds = [
  {id:"honeymoon",title:"Honeymoon Fund",icon:"✈",description:"A little help toward our first trip together.",target:150000,base:84000},
  {id:"home",title:"New Home Fund",icon:"⌂",description:"Help us create a warm and welcoming home.",target:200000,base:72000},
  {id:"kitchen",title:"Kitchen Essentials",icon:"♨",description:"For the meals and memories we’ll make together.",target:60000,base:24500},
  {id:"celebration",title:"Celebration Fund",icon:"✦",description:"Contribute to the moments that bring us together.",target:100000,base:51000}
];
const key="digital-wedding-gift-demo-v1";
const initial=()=>({gifts:[],rsvps:[
  {name:"Ananya",attending:true,party:2},
  {name:"Vikram",attending:true,party:3},
  {name:"Meera",attending:false,party:0}
]});
let state=initial(),persistent=true;
try{const saved=JSON.parse(localStorage.getItem(key)||"null");if(saved&&Array.isArray(saved.gifts)&&Array.isArray(saved.rsvps))state=saved;}catch(e){persistent=false;}
const $=id=>document.getElementById(id);
const money=n=>"₹"+Number(n).toLocaleString("en-IN");
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch(e){persistent=false;}}
function escapeText(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function total(f){return f.base+state.gifts.filter(g=>g.fund===f.id).reduce((a,g)=>a+Number(g.amount),0);}
function show(view){
  if(!["registry","rsvp","dashboard"].includes(view))view="registry";
  document.querySelectorAll(".view").forEach(el=>el.hidden=el.id!==view);
  document.querySelectorAll(".navbtn").forEach(el=>{el.classList.toggle("active",el.dataset.view===view);el.setAttribute("aria-current",el.dataset.view===view?"page":"false");});
  if(location.hash.slice(1)!==view)history.replaceState(null,"","#"+view);
  if(view==="dashboard")renderDashboard();
  if(view==="registry")renderFunds();
  window.scrollTo({top:0,behavior:"smooth"});
}
function renderFunds(){
  $("fundCount").textContent=funds.length+" funds";
  $("cards").innerHTML=funds.map(f=>{
    const amount=total(f),pct=Math.round(amount/f.target*100);
    return '<article class="card"><div class="card-icon" aria-hidden="true">'+f.icon+'</div><h3>'+f.title+'</h3><p>'+f.description+'</p><div class="progress" role="progressbar" aria-label="Funding progress" aria-valuenow="'+Math.min(100,pct)+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+Math.min(100,pct)+'%"></span></div><div class="amount">'+money(amount)+' / '+money(f.target)+' · '+pct+'%</div><button class="primary" data-gift="'+f.id+'">Contribute</button></article>';
  }).join("");
}
function renderDashboard(){
  const gifts=state.gifts.reduce((a,g)=>a+Number(g.amount),0);
  const accepted=state.rsvps.filter(r=>r.attending);
  const guests=accepted.reduce((a,r)=>a+Number(r.party),0);
  $("stats").innerHTML=[["Total contributions",money(funds.reduce((a,f)=>a+total(f),0))],["Expected guests",guests],["RSVP responses",state.rsvps.length]].map(([label,value])=>'<div class="stat"><b>'+value+'</b><span>'+label+'</span></div>').join("");
  $("ledger").innerHTML=state.gifts.length?state.gifts.slice().reverse().map(g=>'<div class="entry"><div>'+escapeText(g.name)+'<small>'+escapeText(funds.find(f=>f.id===g.fund)?.title||"Gift")+(g.message?" · "+escapeText(g.message):"")+'</small></div><strong>'+money(g.amount)+'</strong></div>').join(""):'<div class="empty">No new sample contributions yet. Choose a gift fund to add one.</div>';
  $("responses").innerHTML=state.rsvps.map(r=>'<div class="entry"><div>'+escapeText(r.name)+'<small>'+(r.attending?"Attending · Party of "+Number(r.party):"Unable to attend")+'</small></div><strong>'+(r.attending?"Accepted":"Declined")+'</strong></div>').join("");
}
let activeFund=null;
const dialog=$("giftDialog");
document.addEventListener("click",e=>{
  const view=e.target.closest("[data-view]");
  if(view){e.preventDefault();show(view.dataset.view);return;}
  const gift=e.target.closest("[data-gift]");
  if(gift){activeFund=funds.find(f=>f.id===gift.dataset.gift);if(!activeFund)return;$("giftTitle").textContent=activeFund.title;$("giftForm").reset();dialog.showModal();}
});
$("browse").addEventListener("click",()=>$("funds").scrollIntoView({behavior:"smooth"}));
$("closeGift").addEventListener("click",()=>dialog.close());
$("giftForm").addEventListener("submit",e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  const name=String(f.get("name")).trim(),amount=Number(f.get("amount"));
  if(!activeFund||!name||!Number.isSafeInteger(amount)||amount<1||amount>1000000)return;
  state.gifts.push({fund:activeFund.id,name,amount,message:String(f.get("message")).trim()});save();dialog.close();renderFunds();show("dashboard");
});
const rsvp=$("rsvpForm");
rsvp.elements.attending.addEventListener("change",()=>{
  const yes=rsvp.elements.attending.value==="yes";
  $("partyLabel").hidden=!yes;rsvp.elements.party.disabled=!yes;
});
rsvp.addEventListener("submit",e=>{
  e.preventDefault();const f=new FormData(rsvp),name=String(f.get("name")).trim();
  if(!name)return;
  const attending=f.get("attending")==="yes",party=attending?Number(f.get("party")):0;
  if(attending&&(!Number.isInteger(party)||party<1||party>10))return;
  const entry={name,attending,party};
  const i=state.rsvps.findIndex(r=>r.name.toLowerCase()===name.toLowerCase());
  if(i<0)state.rsvps.push(entry);else state.rsvps[i]=entry;
  save();$("rsvpFeedback").textContent="RSVP saved for "+name+". See the updated guest list in Dashboard."+(persistent?"":" Browser storage is unavailable, so changes last only for this visit.");
});
$("reset").addEventListener("click",()=>{if(!confirm("Reset this browser’s sample gifts and RSVPs?"))return;state=initial();save();renderDashboard();renderFunds();$("rsvpFeedback").textContent="";});
window.addEventListener("hashchange",()=>show(location.hash.slice(1)));
show(location.hash.slice(1)||"registry");
