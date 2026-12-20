(() => {
"use strict";
const toggle=document.querySelector("[data-menu-toggle]");
const nav=document.querySelector("[data-primary-nav]");
if(toggle&&nav){
 toggle.addEventListener("click",()=>{const open=toggle.getAttribute("aria-expanded")!=="true";toggle.setAttribute("aria-expanded",String(open));nav.classList.toggle("open",open);});
 nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");toggle.setAttribute("aria-expanded","false");}));
}
document.querySelectorAll("[data-year]").forEach(el=>el.textContent=String(new Date().getFullYear()));
const search=document.querySelector("[data-project-search]");
const cards=Array.from(document.querySelectorAll("[data-project-card]"));
const filters=Array.from(document.querySelectorAll("[data-project-filter]"));
const empty=document.querySelector("[data-empty-state]");
if(search&&cards.length){
 let active="all";
 const apply=()=>{const q=search.value.trim().toLocaleLowerCase();let count=0;cards.forEach(card=>{const category=active==="all"||card.dataset.category===active;const content=(card.dataset.search||"")+" "+card.textContent;const matches=!q||content.toLocaleLowerCase().includes(q);const show=category&&matches;card.hidden=!show;if(show)count++;});if(empty)empty.hidden=count!==0;const counter=document.querySelector("[data-result-count]");if(counter)counter.textContent=count+" of "+cards.length+" systems shown";};
 search.addEventListener("input",apply);
 filters.forEach(button=>button.addEventListener("click",()=>{active=button.dataset.projectFilter;filters.forEach(item=>item.setAttribute("aria-pressed",String(item===button)));apply();}));
 apply();
}
const ecoNodes=Array.from(document.querySelectorAll("[data-eco-node]"));
const ecoSearch=document.querySelector("[data-ecosystem-search]");
const ecoFilters=Array.from(document.querySelectorAll("[data-eco-filter]"));
if(ecoNodes.length){
 let active="all";
 const applyEco=()=>{const q=(ecoSearch?.value||"").trim().toLocaleLowerCase();ecoNodes.forEach(node=>{const domain=active==="all"||node.dataset.domain===active;const text=(node.dataset.name+" "+node.dataset.description+" "+node.dataset.domain).toLocaleLowerCase();node.hidden=!(domain&&(!q||text.includes(q)));});};
 ecoNodes.forEach(node=>node.addEventListener("click",()=>{ecoNodes.forEach(n=>n.setAttribute("aria-pressed",String(n===node)));const title=document.querySelector("[data-eco-title]");const desc=document.querySelector("[data-eco-description]");const link=document.querySelector("[data-eco-link]");if(title)title.textContent=node.dataset.name;if(desc)desc.textContent=node.dataset.description;if(link)link.href=node.dataset.href;}));
 if(ecoSearch)ecoSearch.addEventListener("input",applyEco);
 ecoFilters.forEach(button=>button.addEventListener("click",()=>{active=button.dataset.ecoFilter;ecoFilters.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));applyEco();}));
 applyEco();
}
const briefForm=document.querySelector("[data-brief-form]");
if(briefForm){
 const output=document.querySelector("[data-brief-output]");
 const status=document.querySelector("[data-brief-status]");
 const value=name=>String(new FormData(briefForm).get(name)||"").trim();
 const build=()=>[
 "# Dyer-Tech — Engagement Brief","",
 "**Prepared:** "+new Date().toISOString(),
 "**Organization:** "+(value("organization")||"Not provided"),
 "**Contact:** "+(value("contact")||"Not provided"),
 "**Engagement type:** "+(value("engagement")||"Not selected"),"",
 "## Objective",value("objective")||"Not provided","",
 "## Intended outcome",value("outcome")||"Not provided","",
 "## Constraints and requirements",value("constraints")||"Not provided","",
 "## Target timeline",value("timeline")||"Not provided","",
 "## Additional context",value("context")||"Not provided","",
 "---",
 "This brief was generated locally in the browser. It has not been transmitted to Dyer-Tech. Do not include credentials, private keys, regulated personal data, or confidential third-party information."
 ].join("\n");
 briefForm.addEventListener("submit",event=>{event.preventDefault();if(output)output.value=build();if(status)status.textContent="Brief generated locally. Nothing has been sent.";});
 const copy=document.querySelector("[data-brief-copy]");
 if(copy)copy.addEventListener("click",async()=>{if(!output.value)output.value=build();try{await navigator.clipboard.writeText(output.value);if(status)status.textContent="Brief copied to clipboard.";}catch{output.focus();output.select();const ok=document.execCommand("copy");if(status)status.textContent=ok?"Brief copied to clipboard.":"Clipboard access was unavailable; select and copy the text manually."; }});
 const download=document.querySelector("[data-brief-download]");
 if(download)download.addEventListener("click",()=>{if(!output.value)output.value=build();const blob=new Blob([output.value],{type:"text/markdown;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="dyer-tech-engagement-brief.md";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);if(status)status.textContent="Local Markdown file prepared for download.";});
}

const copyEmail=document.querySelector("[data-copy-email]");
if(copyEmail)copyEmail.addEventListener("click",async()=>{
 const address="matt.dyertech@gmail.com";
 const status=document.querySelector("[data-email-status]");
 try{await navigator.clipboard.writeText(address);if(status)status.textContent="Email address copied.";}
 catch{const field=document.createElement("textarea");field.value=address;field.setAttribute("readonly","");field.style.position="absolute";field.style.left="-9999px";document.body.appendChild(field);field.select();const copied=document.execCommand("copy");field.remove();if(status)status.textContent=copied?"Email address copied.":"Clipboard access unavailable. Select the visible email address and copy it."; }
});

})();