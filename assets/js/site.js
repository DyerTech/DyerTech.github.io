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


const principleButtons=Array.from(document.querySelectorAll("[data-principle]"));
if(principleButtons.length){
 const title=document.querySelector("[data-principle-title]"),detail=document.querySelector("[data-principle-detail]"),action=document.querySelector("[data-principle-action]");
 principleButtons.forEach(button=>button.addEventListener("click",()=>{principleButtons.forEach(item=>item.setAttribute("aria-pressed",String(item===button)));if(title)title.textContent=button.dataset.title;if(detail)detail.textContent=button.dataset.detail;if(action)action.textContent=button.dataset.action;}));
}
const decisionData={
 release:{title:"Release is not fully verified",summary:"Do not represent the release as production-ready. Identify the missing evidence and keep the release gate closed until required checks pass.",steps:["Identify the exact unverified requirement and affected release scope.","Assign an accountable owner and define a reproducible test with pass/fail criteria.","Record results, unresolved risks, rollback readiness, and explicit approval before release."],boundary:"A release decision requires actual test and deployment evidence. This page does not connect to a release pipeline."},
 incident:{title:"A security incident is suspected",summary:"Prioritize containment, preservation of evidence, and authorized response. Avoid speculative attribution or destructive actions that compromise investigation.",steps:["Validate the signal and classify potential impact using available evidence.","Contain affected assets through approved, scoped procedures while preserving logs and forensic artifacts.","Escalate to authorized responders, document actions, and verify recovery before restoring normal operation."],boundary:"This is general incident decision guidance, not an incident-response console or substitute for an approved response plan."},
 integration:{title:"A partner requests integration",summary:"Do not connect systems solely on the basis of a business request. Establish authorization, interface contracts, trust boundaries, and a controlled revocation path.",steps:["Confirm business purpose, data ownership, legal basis, and authorized decision makers.","Review authentication, least privilege, data minimization, threat model, and failure isolation.","Test in a constrained environment; approve, monitor, and document revocation and incident responsibilities."],boundary:"No external service, API, or partner connection is initiated by this interactive page."},
 recovery:{title:"A critical service must recover",summary:"Restore from a known and trusted state. Recovery is incomplete until integrity, security controls, and service behavior are revalidated.",steps:["Establish incident scope, trusted recovery point, and restoration authority.","Restore using documented procedures while maintaining audit records and access controls.","Verify integrity, dependencies, user-visible behavior, and monitoring before declaring service restored."],boundary:"This educational flow does not operate backups, keys, infrastructure, or recovery controls."}
};
const decisionButtons=Array.from(document.querySelectorAll("[data-decision]"));
if(decisionButtons.length){
 const title=document.querySelector("[data-decision-title]"),summary=document.querySelector("[data-decision-summary]"),steps=document.querySelector("[data-decision-steps]"),boundary=document.querySelector("[data-decision-boundary]");
 decisionButtons.forEach(button=>button.addEventListener("click",()=>{const item=decisionData[button.dataset.decision];if(!item)return;decisionButtons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));if(title)title.textContent=item.title;if(summary)summary.textContent=item.summary;if(boundary)boundary.textContent=item.boundary;if(steps){steps.replaceChildren();item.steps.forEach(text=>{const li=document.createElement("li");li.textContent=text;steps.appendChild(li);});}}));
}
const lifecycleData={
 concept:{title:"01 · Concept",description:"An identified problem, intended users, proposed outcome, and initial feasibility questions. A concept is not a technical specification or implemented product.",evidence:"Evidence examples: dated concept record, problem statement, scope boundary, and initial risk notes."},
 spec:{title:"02 · Specification",description:"The system's requirements, architecture, interfaces, data contracts, threat model, failure behavior, and measurable acceptance criteria are documented and reviewed.",evidence:"Evidence examples: approved build packet, architecture decisions, threat model, interface schemas, and testable acceptance criteria."},
 source:{title:"03 · Source implemented",description:"The specified behavior exists in version-controlled source. Implementation must be traceable to requirements and must not be confused with a passing build or operational deployment.",evidence:"Evidence examples: repository commit, reviewed diff, dependency inventory, reproducible build instructions, and implementation-to-requirement traceability."},
 tested:{title:"04 · Verified",description:"Required automated and manual tests pass in the defined environment. Security, performance, failure, recovery, and compatibility results are recorded with reproducible evidence.",evidence:"Evidence examples: signed test report, CI run, coverage and security findings, hardware test records, and resolved defect log."},
 deployed:{title:"05 · Deployed",description:"The release is installed in its intended environment with configuration, access controls, monitoring, backups, rollback, and operational ownership established.",evidence:"Evidence examples: deployment record, environment inventory, health checks, rollback test, monitoring evidence, and operator handover."},
 accepted:{title:"06 · Production accepted",description:"The deployed system has met defined operational acceptance criteria over an agreed observation period, with residual risks formally reviewed and accountable acceptance recorded.",evidence:"Evidence examples: production acceptance record, SLO evidence, incident and recovery exercises, security review, support model, and authorized sign-off."}
};
const lifecycleButtons=Array.from(document.querySelectorAll("[data-lifecycle]"));
if(lifecycleButtons.length){
 const title=document.querySelector("[data-lifecycle-title]"),description=document.querySelector("[data-lifecycle-description]"),evidence=document.querySelector("[data-lifecycle-evidence]");
 lifecycleButtons.forEach(button=>button.addEventListener("click",()=>{const item=lifecycleData[button.dataset.lifecycle];if(!item)return;lifecycleButtons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));if(title)title.textContent=item.title;if(description)description.textContent=item.description;if(evidence)evidence.textContent=item.evidence;}));
}


const buyerPaths={
 evaluate:{kicker:"TECHNOLOGY DISCOVERY",title:"Understand the system before the conversation.",description:"Review the public portfolio, compare system missions, and inspect each platform's stated scope and evidence boundaries.",next:"Explore the technology portfolio",href:"pages/portfolio.html",cta:"Explore the portfolio ↗"},
 license:{kicker:"COMMERCIAL PATHWAY",title:"Explore whether a technology asset fits your use case.",description:"Start with the intended application, field of use, rights required, territory, timeline, and the evidence available for the selected asset.",next:"Review licensing and commercial pathways",href:"pages/commercial.html#licensing",cta:"Explore licensing ↗"},
 integrate:{kicker:"ENGINEERING DISCUSSION",title:"Define the integration before connecting systems.",description:"Establish the business purpose, system boundaries, data ownership, interface requirements, security constraints, and acceptance criteria.",next:"Review integration engagement scope",href:"pages/commercial.html#integration",cta:"Discuss integration ↗"},
 collaborate:{kicker:"RESEARCH & PARTNERSHIP",title:"Build collaboration around clear responsibilities.",description:"Identify the shared objective, background IP, expected contributions, data handling, publication boundaries, and measurable outcomes.",next:"Review partnership pathways",href:"pages/commercial.html#partnerships",cta:"Explore collaboration ↗"}
};
const buyerButtons=Array.from(document.querySelectorAll("[data-buyer-path]"));
if(buyerButtons.length){
 const kicker=document.querySelector("[data-buyer-kicker]"),title=document.querySelector("[data-buyer-title]"),description=document.querySelector("[data-buyer-description]"),next=document.querySelector("[data-buyer-next]"),cta=document.querySelector("[data-buyer-cta]");
 buyerButtons.forEach(button=>button.addEventListener("click",()=>{const item=buyerPaths[button.dataset.buyerPath];if(!item)return;buyerButtons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));if(kicker)kicker.textContent=item.kicker;if(title)title.textContent=item.title;if(description)description.textContent=item.description;if(next)next.textContent=item.next;if(cta){cta.href=item.href;cta.textContent=item.cta;}}));
}

})();