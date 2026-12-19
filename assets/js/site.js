(() => {
  "use strict";
  const toggle=document.querySelector("[data-menu-toggle]");
  const nav=document.querySelector("[data-primary-nav]");
  if(toggle&&nav){
    toggle.addEventListener("click",()=>{
      const open=toggle.getAttribute("aria-expanded")!=="true";
      toggle.setAttribute("aria-expanded",String(open));
      nav.classList.toggle("open",open);
    });
    nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{
      nav.classList.remove("open");toggle.setAttribute("aria-expanded","false");
    }));
  }
  document.querySelectorAll("[data-year]").forEach(el=>el.textContent=String(new Date().getFullYear()));
  const search=document.querySelector("[data-project-search]");
  const cards=Array.from(document.querySelectorAll("[data-project-card]"));
  const filters=Array.from(document.querySelectorAll("[data-project-filter]"));
  const empty=document.querySelector("[data-empty-state]");
  if(search&&cards.length){
    let active="all";
    const apply=()=>{
      const q=search.value.trim().toLocaleLowerCase();
      let count=0;
      cards.forEach(card=>{
        const category=active==="all"||card.dataset.category===active;
        const content=(card.dataset.search||"")+" "+card.textContent;
        const matches=!q||content.toLocaleLowerCase().includes(q);
        const show=category&&matches;card.hidden=!show;if(show)count++;
      });
      if(empty)empty.hidden=count!==0;
      const counter=document.querySelector("[data-result-count]");
      if(counter)counter.textContent=String(count)+" systems shown";
    };
    search.addEventListener("input",apply);
    filters.forEach(button=>button.addEventListener("click",()=>{
      active=button.dataset.projectFilter;
      filters.forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
      apply();
    }));
    apply();
  }
})();