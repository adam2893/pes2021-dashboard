// Render approved public data only; no HTML interpolation. Accepts summary.json schema 2 (registry v2) and the older
// shape, so a frontend deploy and a data deploy can land in either order.
(() => {
"use strict";
const $=id=>document.getElementById(id);
function el(tag,cls,text,...children){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;e.append(...children.filter(c=>c!=null));return e;}
const n=x=>x==null?"Unavailable":Number(x).toLocaleString("en-US");
const title=(s,t)=>s.append(el("h2",null,t));
const tile=(v,l,sub)=>el("div","tile",null,el("strong",null,v),el("small",null,l),sub?el("small","tile-sub",sub):null);
const STAGE_ORDER=["complete","active","partial","blocked","pending","deferred"];
const KIND_LABEL={runtime:"Game comparison",static:"Static reading",crossplatform:"Cross-platform",regression:"Regression",integrity:"Integrity",resume:"Save/resume",longrun:"Long run",behavioural:"Behavioural",unsupported:"Unsupported"};
function stageOf(s){return Array.isArray(s)?{id:s[0],name:s[1],status:s[2],summary:s[3]}:s;}
function render(d){
const c=d.counts||{},v=d.verification||{},h=d.headline||{},fr=d.freshness||{},events=[...(d.timeline||[])].reverse();
const stages=(d.roadmap||[]).map(stageOf);
$("freshness").textContent="Published "+(d.updated||"date unavailable")+(fr.editorial_reviewed_at?" · Descriptions reviewed "+fr.editorial_reviewed_at:"")+(v.verified_as_of?" · Last verified "+v.verified_as_of:"");
const overview=$("overview");
const focus=d.focus||(h.note||"").match(/Current focus: (.*?)\./)?.[1]||"See latest development";
overview.append(el("div","hero",null,el("div","eyebrow","Current development"),el("h1",null,"PES 2021 reconstruction"),el("h3",null,focus),el("p","muted","Rebuilding the original game's systems in portable native code. Not yet a playable replacement.")));
if(Array.isArray(d.review_flags)&&d.review_flags.length){const box=el("div","callout",null,el("b",null,"Due for editorial review. "),el("span",null,"Automatic checks found descriptions that may be out of date; they are shown unchanged until reviewed."));const ul=el("ul");d.review_flags.forEach(f=>ul.append(el("li",null,f.text)));box.append(ul);overview.append(box);}
const vt=v.tests_total!=null?(v.tests_total-v.tests_failed-(v.tests_skipped||0))+" of "+v.tests_total:(v.verified_tests!=null?v.verified_tests+" of "+v.verified_tests:"No record");
const counts=h.stages||{};
overview.append(el("div","grid",null,
  (()=>{const rec=stages.filter(s=>(s.track||"reconstruction")==="reconstruction");return tile(rec.filter(s=>s.status==="complete").length+" of "+rec.length,"Reconstruction stages complete",STAGE_ORDER.filter(k=>counts[k]).map(k=>counts[k]+" "+k).join(" · ")||null);})(),
  tile(vt,"Tests passed at the last verified commit",v.verified_commit?(v.verified_commit+" · "+(v.tests_skipped||0)+" skipped"):null),
  tile(v.baseline||"Unavailable","Regression baseline"),
  tile(n(c.tests),"Registered tests","registered, not a pass count"),
  tile(n(c.named_addresses),"Named addresses","research records"),
  tile(n(c.port_rows_total),"Port records","reimplemented units"),
  d.ps4?tile(n(d.ps4.accepted_pairs),"PS4 function pairs","automatic and reviewed; see PS4 section"):tile(n(c.ps4_named_function_records),"PS4 seed records")));
overview.append(el("p","muted",h.note||"Progress is reported by milestone, not as a percentage."));
if(v.master_commit&&v.verified_commit&&!v.master_is_verified){overview.append(el("p","muted","Published from commit "+v.master_commit+", "+(v.commits_since_verified==null?"after":(v.commits_since_verified+" commit"+(v.commits_since_verified===1?"":"s")+" after"))+" the last verified commit "+v.verified_commit+(v.code_changed_since_verified===false?"; no game code or tests changed since then.":v.code_changed_since_verified?"; game code or tests changed since then and are not yet verified.":".")));}
const fidelity=c.port_rows_by_fidelity||{},total=Object.values(fidelity).reduce((a,b)=>a+Number(b),0);
const panel=el("div","panel",null,el("h3",null,"Implementation fidelity"),el("p","muted","Classification of recorded ports, not percentage of the game reconstructed."));
const bar=el("div","stack");bar.setAttribute("aria-label","Port fidelity distribution");
for(const [key,value] of Object.entries(fidelity)){const seg=el("span");seg.style.width=(total?value/total*100:0)+"%";seg.title=key+": "+value;bar.append(seg);}
panel.append(bar,el("p",null,Object.entries(fidelity).map(([k,x])=>n(x)+" "+k).join(" · ")||"Unavailable"));panel.append(el("p","muted",n(total)+" classified port records. A port record tracks a reconstructed routine or implementation unit from the original game. Records are not equally sized and do not represent every function in PES 2021."));
const guide=el("details",null,null,el("summary",null,"What do these numbers and fidelity labels mean?"));
guide.open=true;
const definitions=[
["Exact","The implementation aims to reproduce the original game's rules and results, including arithmetic, ordering and random-number consumption where relevant. For example, a competition draw can be compared against captured original-game fixtures. Exact is a fidelity classification, not proof that every possible input has been tested."],
["Behavioural","The implementation reproduces the intended behaviour or statistical patterns without necessarily reproducing every original decision or random draw. For example, computer clubs can buy, sell and loan players with plausible squad sizes and transfer volumes while choosing different individual players."],
["Approximate","A provisional or simplified model used where the original rules are not yet sufficiently understood or implemented. It may produce useful results, but known differences remain. Behavioural and approximate can overlap; approximate is also used as a broad subsystem label."],
["Mixed","A subsystem contains a combination of exact, behavioural, approximate or unfinished parts. For example, contract renewals may be reconstructed while counteroffers remain incomplete. Mixed is not a percentage or an individual port classification."],
["Free","An implementation choice made independently of the original game, such as host-specific infrastructure where reproducing the original implementation is unnecessary."],
["Planned / pending","Work identified but not yet implemented for the stated scope."],
["Roadmap labels","Complete means the defined scope is complete, not that every behaviour is verified; active is in progress; partial has some parts implemented; blocked waits on something named; deferred is scheduled later."]
];
for(const [label,description] of definitions)guide.append(el("h3",null,label),el("p",null,description));
guide.append(el("h3",null,"How to read the totals"),el("p",null,Object.entries(fidelity).map(([k,x])=>n(x)+" "+k).join(" · ")+" means the current port inventory contains those numbers of records assigned to each fidelity category. These are counts of records, not lines of code, unique functions proven equivalent, or percentages of the entire game."),el("p",null,"Implementation, verification and activation are separate: a routine can be implemented but not yet independently verified, or integrated but disabled by default. Passing regression tests establishes consistency with a project baseline, not necessarily equivalence to the original executable."));
panel.append(guide);overview.append(panel);
const recent=el("div","panel",null,el("h3",null,"Latest integrations"));events.slice(0,3).forEach(t=>recent.append(el("p",null,t.date+" — "+t.title)));overview.append(recent);
const road=$("roadmap");title(road,"Project roadmap");
for(const s of stages){const detail=el("details",null,null,el("summary","line",null,el("span",null,s.id+" · "+s.name+(s.track==="research"?" (research support)":"")),el("span","tag "+s.status,s.status)),el("p",null,s.summary||""));if(s.reviewed_at)detail.append(el("p","muted","Reviewed "+s.reviewed_at));road.append(detail);}
road.append(el("p","muted","Roadmap status is editorial, not a measured completion percentage. Review: "+(d.editorial_as_of||"unavailable")));
for(const group of d.left||[]){const ul=el("ul");group.items.forEach(i=>ul.append(el("li",null,i)));road.append(el("div","panel",null,el("h3",null,group.group),ul));}
const ml=$("master-league");title(ml,"Master League systems");
ml.append(el("p","muted","Each subsystem says what is implemented, what reading the executable supports, what recorded game runs confirm, what is still uncertain, what is blocked and what comes next. See the fidelity explainer in Overview; labels describe scope and fidelity, not completion."));
const kindLabel=k=>KIND_LABEL[k]||k;
for(const a of d.areas||[]){
  const detail=el("details",null,null,el("summary","line",null,el("span",null,a.name),el("span","tag "+a.status,a.status)),el("p",null,a.text));
  const rows=[["Implemented",a.implemented],["Supported by reading the executable",a.static],["Confirmed in recorded game runs",a.runtime],["Outstanding uncertainties",a.uncertainties],["Verified",a.verified],["Remaining",a.remaining],["Blocked",a.blocked],["Next",a.next]].filter(r=>r[1]);
  if(rows.length){const dl=el("dl","facts");rows.forEach(([k,x])=>dl.append(el("dt",null,k),el("dd",null,x)));detail.append(dl);}
  if(Array.isArray(a.verification)&&a.verification.length){const chips=el("p","chips");a.verification.forEach(k=>chips.append(el("span","tag kind",kindLabel(k))));detail.append(chips);}
  if(a.why)detail.append(el("h3",null,"Why this is classified as "+a.status),el("p",null,a.why));
  if(a.reviewed_at)detail.append(el("p","muted","Description reviewed "+a.reviewed_at));
  ml.append(detail);}
const verify=$("verification");title(verify,"Verification");
const vp=el("div","panel",null,el("h3",null,"Latest verified master commit"));
if(v.verified_commit){vp.append(el("p",null,v.verified_commit+" · baseline "+v.baseline+" · "+v.verified_as_of+" · "+vt+" tests passed, "+(v.tests_failed||0)+" failed, "+(v.tests_skipped||0)+" skipped"+(v.configurations>1?" · "+v.configurations+" configurations":"")));
  vp.append(el("p","muted",v.master_is_verified?"This is the commit the dashboard was published from.":"The dashboard was published from "+(v.master_commit||"a later commit")+"; only "+v.verified_commit+" has passed the full gate."+(v.code_changed_since_verified===false?" Game code and tests are unchanged since.":"")));}
else vp.append(el("p",null,"No verified master commit in the verification record."));
vp.append(el("p","muted","A gate reruns every registered test and five-season audits (standard and idle) and compares them with the approved baseline. Passing means equivalence with that baseline, not with the original game."));
verify.append(vp);
if(v.fresh)verify.append(el("div","panel",null,el("h3",null,"Fresh-career audit (save and resume)"),el("p",null,v.fresh.date+" · commit "+v.fresh.commit+" · compared with "+v.fresh.baseline+": "+v.fresh.comparison+" · resume "+v.fresh.resume),el("p","muted","A new career is simulated with a save and resume at every step; the resumed run must reach the same state. "+(v.fresh.unsupported_classes&&v.fresh.unsupported_classes!=="n/a"?v.fresh.unsupported_classes+" classes of unsupported game paths were reached and reported explicitly (not replaced by invented behaviour).":""))));
if(Array.isArray(v.recent)&&v.recent.length){const wrap=el("div","table-wrap"),t=el("table","data"),hr=el("tr");["Date","Kind","Commit","Baseline","Tests","Failed","Skipped","Audit","Idle","Resume","Note"].forEach(x=>hr.append(el("th",null,x)));t.append(el("thead",null,null,hr));const tb=el("tbody");v.recent.forEach(r=>{const tr=el("tr");[r.date,r.kind,r.commit,r.baseline,r.tests_total,r.tests_failed,r.tests_skipped,r.regression,r.idle,r.resume,r.note].forEach(x=>tr.append(el("td",null,x)));tb.append(tr);});t.append(tb);wrap.append(t);verify.append(el("details",null,null,el("summary",null,"Recent gate runs"),wrap));}
if(Array.isArray(d.verification_kinds)){const kp=el("div","panel",null,el("h3",null,"Kinds of evidence"));const dl=el("dl","facts");d.verification_kinds.forEach(k=>{const used=(d.areas||[]).filter(a=>(a.verification||[]).includes(k.kind)).length;dl.append(el("dt",null,k.label),el("dd",null,k.what+(used?" Used by "+used+" subsystem"+(used>1?"s":"")+".":"")));});kp.append(dl);verify.append(kp);}
verify.append(el("h3",null,"Recorded checks"),el("p","muted",d.checks?.intro||"Historical reference comparisons and simulation runs; not a current test suite."));
const checks=el("div","grid");for(const item of d.checks?.items||[])checks.append(tile(item.value,item.label,item.kind?kindLabel(item.kind)+(item.as_of?" · "+item.as_of:""):null));verify.append(checks);
const hm=d.historical_metrics||Object.values(d.match_metrics||{}).map(m=>({value:m.matched+"/"+m.total,label:m.label,scope:m.scope,as_of:m.as_of}));
const hist=el("details",null,null,el("summary",null,"Historical executable comparison metrics"));for(const m of hm)hist.append(el("p",null,m.as_of+" · "+m.value+" — "+m.label+". "+m.scope));verify.append(hist);
const log=$("changelog");title(log,"Development history");const search=el("input");search.type="search";search.placeholder="Filter development history";search.setAttribute("aria-label","Filter development history");const list=el("div");log.append(search,list);
function filter(){const q=search.value.toLowerCase();list.replaceChildren();for(const t of events.filter(t=>(t.date+" "+t.title+" "+t.text).toLowerCase().includes(q)))list.append(el("article","event",null,el("time",null,t.date),el("h3",null,t.title),el("p",null,t.text)));}search.addEventListener("input",filter);filter();
$("footer").textContent="Generated "+(d.updated||"unknown")+" · Source "+(d.source_commit||"unknown")+" · Editorial review "+(d.editorial_as_of||"unknown")+(v.verified_commit?" · Verified "+v.verified_commit+" ("+v.verified_as_of+")":"");
}
function fail(){const e=$("error");e.hidden=false;e.textContent="Unable to load dashboard data.";}
if(location.protocol==="file:"){try{render(JSON.parse($("summary-data").textContent));}catch(e){fail();}}else{fetch("summary.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(render).catch(fail);}
})();
