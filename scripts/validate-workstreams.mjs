import assert from "node:assert/strict";
import vm from "node:vm";
const ids = ["career","interface","match","graphics","integration","audio"];
const scopes = new Set(["accepted","branch","prototype","study","planned"]);
const status = new Set(["complete","active","partial","blocked","deferred","pending"]);
const milestoneStates = new Set(["accepted","accepted-open","branch-built","in-progress","required","planned","study","dependent","prototype","pending"]);
const isDate = x => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x));
const keys = (obj, expected) => assert.deepEqual(Object.keys(obj).sort(), [...expected].sort());
export function validateWorkstreams(summary, script) {
  if (summary.workstreams !== undefined) {
    assert(Array.isArray(summary.workstreams), "Invalid workstream list");
    assert.deepEqual(summary.workstreams.map(w=>w.id).sort(),[...ids].sort(),"Expected six workstreams");
    for (const w of summary.workstreams) {
      keys(w,["id","name","status","scope","stage","summary","next","reviewed_at","milestones"]);
      assert(status.has(w.status)&&scopes.has(w.scope), "Invalid workstream scope or status: "+w.id);
      assert(isDate(w.reviewed_at)&&["name","summary","next"].every(k=>typeof w[k]==="string"&&w[k].trim())&&typeof w.stage==="string", "Invalid workstream fields: "+w.id);
      assert(Array.isArray(w.milestones)&&w.milestones.length>0, "Missing milestones: "+w.id);
      for(const m of w.milestones) {
        keys(m,["id","description","status","note"]);
        assert(milestoneStates.has(m.status)&&typeof m.note==="string"&&["id","description"].every(k=>typeof m[k]==="string"&&m[k].trim()), "Invalid milestone: "+w.id);
      }
      assert.equal(new Set(w.milestones.map(m=>m.id)).size,w.milestones.length,"Duplicate milestone: "+w.id);
    }
  }
  if(summary.interface_coverage!==undefined) {
    const c=summary.interface_coverage;
    keys(c,["total","full","partly","missing","match","graphics","excluded"]);
    assert(Object.values(c).every(n=>Number.isSafeInteger(n)&&n>=0), "Invalid interface coverage");
    assert.equal(c.total,c.full+c.partly+c.missing+c.match+c.graphics,"Interface audit counts must add up");
  }
  // Dependency-free DOM harness: proves the renderer consumes supplied values
  // instead of hard-coded historical status. Not a layout/browser test.
  class Node {
    constructor(){this.children=[];this.style={};this.attributes={};this.text="";this.value="";this.hidden=false;}
    set textContent(v){this.text=String(v);this.children=[];}
    get textContent(){return this.text+this.children.map(c=>c instanceof Node?c.textContent:String(c)).join(" ");}
    append(...children){this.children.push(...children);}
    setAttribute(k,v){this.attributes[k]=String(v);}
    addEventListener(){}
    replaceChildren(...children){this.children=children;this.text="";}
  }
  function render(data) {
    const mounts=Object.fromEntries(["freshness","overview","roadmap","master-league","verification","changelog","footer","error","summary-data"].map(id=>[id,new Node()]));
    mounts["summary-data"].textContent=JSON.stringify(data);
    new vm.Script(script).runInNewContext({document:{getElementById:id=>mounts[id],createElement:()=>new Node()},location:{protocol:"file:"}});
    assert.equal(mounts.error.textContent,"","Dashboard renderer returned an error");
    return mounts;
  }
  const legacy={...summary};delete legacy.workstreams;delete legacy.interface_coverage;
  const oldMounts=render(legacy);
  assert(oldMounts.overview.textContent.includes("Detailed workstream records are not yet in this export"));
  const next=structuredClone(summary);
  next.workstreams=ids.map(id=>({id,name:id,status:"active",scope:"branch",stage:"Proof stage",summary:"AUTOMATION TEST CURRENT "+id,next:"AUTOMATION TEST NEXT "+id,reviewed_at:"2026-01-01",
    milestones:[{id:"test",description:"AUTOMATION TEST MILESTONE "+id,status:"branch-built",note:"Awaiting acceptance"}]}));
  next.interface_coverage={total:601,full:222,partly:3,missing:100,match:176,graphics:100,excluded:45};
  const updated=render(next);
  for(const id of ids){
    assert(updated.overview.textContent.includes("AUTOMATION TEST CURRENT "+id));
    assert(updated.overview.textContent.includes("AUTOMATION TEST NEXT "+id));
    assert(updated.roadmap.textContent.includes("AUTOMATION TEST MILESTONE "+id));
  }
  assert(updated.overview.textContent.includes("222 / 601"),"Interface count did not update");
  assert(updated.overview.textContent.includes("review due"),"Old report should be flagged");
  assert(updated.roadmap.textContent.includes("Built on branch · Awaiting acceptance"),"Candidate milestone lost its status");
  console.log("Workstream validation passed: legacy export, six dynamic records, milestone scope, stale review, and interface coverage.");
}
