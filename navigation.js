// Hash URLs retain old section links and give each view a focused, shareable page.
(() => {
  "use strict";
  const pages = Array.from(document.querySelectorAll("main > .page"));
  const nav = Array.from(document.querySelectorAll(".main-nav a[data-route]"));
  const names = Object.fromEntries(nav.map(a=>[a.dataset.route, a.textContent.trim()]));
  let current = "";
  function scrollTarget(id, attempt=0) {
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({block:"start"});
    else if (attempt<40) setTimeout(()=>scrollTarget(id,attempt+1),100);
  }
  function route(focus=false) {
    let hash;
    try {hash=decodeURIComponent(location.hash.slice(1));} catch {hash="";}
    if(hash==="main"){document.getElementById("main").focus();return;}
    const page=names[hash]?hash:hash.startsWith("ps4-")?"ps4-eboot":hash==="h-research"?"research":"overview";
    const changed = page!==current;
    current=page;
    pages.forEach(s=>{s.hidden=s.id!==page;});
    nav.forEach(a=>{
      if(a.dataset.route===page)a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    const area=["research","ps4-eboot","external"].includes(page)?"Research":"Development";
    document.getElementById("breadcrumb").textContent=area+" / "+names[page];
    document.title=names[page]+" · PES 2021 development tracker";
    if (changed) {window.scrollTo(0,0);if(focus)document.getElementById("main").focus({preventScroll:true});}
    if(hash&&hash!==page&&page!=="overview")scrollTarget(hash);
  }
  window.addEventListener("hashchange",()=>route(true));
  route();
  const dialog=document.getElementById("capture-dialog");
  const image=document.getElementById("expanded-capture");
  const caption=document.getElementById("capture-caption");
  let opener;
  document.querySelectorAll(".capture-link").forEach(a=>a.addEventListener("click",event=>{
    if (event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof dialog.showModal!=="function")return;
    event.preventDefault();
    opener=a;
    image.src=a.href;
    image.alt=a.querySelector("img").alt;
    caption.textContent=a.closest("figure").querySelector("h3").textContent;
    dialog.showModal();
  }));
  document.getElementById("close-capture").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener("close",()=>{opener?.focus();});
})();
