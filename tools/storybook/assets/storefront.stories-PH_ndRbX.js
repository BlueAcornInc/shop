const C={sku:"WP-3200",name:"WP 3200 Electric Pallet Jack",image:"https://www.crown.com/content/dam/crown/images/forklift-series/hero/wp-hero-truckImage.png"},q={forks:{label:"Fork length",values:Object.fromEntries(["33.6","45.6","57.6","63.6","69.6"].map(s=>[s,`${s} in`]))},power:{label:"Power",values:{industrial:"V-Force Lead Acid Industrial",maintenanceFree:"V-Force Lead Acid Maintenance Free",wet:"V-Force Lead Acid Wet",lithium:"V-Force Lithium-Ion Industrial"}},environment:{label:"Environmental",values:{unspecified:"No selection",freezer:"Freezer with Corrosion"}},backrest:{label:"Load backrest",values:{none:"None",short:"48 in",medium:"60 in",tall:"72 in"}}},A={standard:{forks:"45.6",power:"industrial",environment:"unspecified",backrest:"none"},captured:{forks:"63.6",power:"maintenanceFree",environment:"freezer",backrest:"tall"}},I="crown-wp3200-eds-builds-v1",j=new Intl.DateTimeFormat("en-US",{dateStyle:"medium"}),P=()=>({active:[],saved:[],submitted:[]});function T(s){return{load(){try{const c=JSON.parse(s.getItem(I));if(["active","saved","submitted"].every(v=>Array.isArray(c?.[v])))return c}catch{}return P()},save(c){s.setItem(I,JSON.stringify(c))}}}const L=s=>s.reduce((c,v)=>c+v.quantity,0),B=s=>`${s} ${s===1?"truck":"trucks"}`;function N(s){const c=s.ownerDocument,{localStorage:v,crypto:f}=c.defaultView,k=T(v);let a=k.load(),l=null;s.innerHTML=`
    <nav class="truck-nav" aria-label="Build workspace">
      <button type="button" data-view="configure" aria-current="page">Configure</button>
      <button type="button" data-view="saved">Saved builds <span data-saved-count></span></button>
      <button type="button" data-view="submitted">Submitted builds <span data-submitted-count></span></button>
    </nav>
    <p class="truck-status" role="status" aria-live="polite"></p>
    <section data-panel="configure" class="truck-layout" aria-label="Configure a truck">
      <div class="truck-card">
        <div class="truck-product">
          <img src="${C.image}" alt="Crown WP series electric pallet jack" width="510" height="340">
          <div><p class="truck-eyebrow">Part ${C.sku}</p><h2>${C.name}</h2><p>To be quoted</p></div>
        </div>
        <form data-configure>
          <h3 tabindex="-1" data-editor-title>Configure a truck</h3>
          <div class="truck-fields">
            <fieldset class="truck-presets">
              <legend>Starting configuration</legend>
              <button type="button" data-preset="standard">Standard configuration</button>
              <button type="button" data-preset="captured">Captured freezer build</button>
            </fieldset>
            ${Object.entries(q).map(([e,{label:t,values:n}])=>`
              <details class="truck-option"${e==="forks"?" open":""}>
                <summary><strong>${t}</strong><span data-selected="${e}"></span></summary>
                <fieldset><legend>${t}</legend>
                  ${Object.entries(n).map(([r,o])=>`
                    <label><input type="radio" name="${e}" value="${r}"><span>${o}</span></label>`).join("")}
                </fieldset>
              </details>`).join("")}
            <label>Quantity<input name="quantity" type="number" min="1" max="99" step="1" value="1" required></label>
          </div>
          <fieldset>
            <legend>Sales follow-up interests</legend>
            <label><input type="checkbox" name="interests" value="Operator Training"> Operator training</label>
            <label><input type="checkbox" name="interests" value="Service"> Service</label>
            <label><input type="checkbox" name="interests" value="Financing Options"> Financing options</label>
          </fieldset>
          <div class="truck-actions">
            <button class="truck-primary" type="submit" data-editor-action>Add to build</button>
            <button type="button" data-cancel-edit hidden>Cancel edit</button>
          </div>
        </form>
      </div>
      <div class="truck-card truck-summary">
        <h2 tabindex="-1" data-summary-title>Builds in progress</h2>
        <p data-summary-count></p>
        <div data-active></div>
        <div class="truck-actions">
          <button type="button" data-open-save>Save for later</button>
          <button class="truck-primary" type="button" data-submit>Request demo quote</button>
        </div>
        <form data-save hidden>
          <h3>Save your truck build</h3>
          <label>Build name<input name="name" required maxlength="255"></label>
          <label>Description<textarea name="description" maxlength="255" rows="3"></textarea></label>
          <div class="truck-actions">
            <button class="truck-primary" type="submit">Save build</button>
            <button type="button" data-cancel-save>Cancel</button>
          </div>
        </form>
      </div>
    </section>
    <section data-panel="saved" class="truck-card" hidden>
      <h2 tabindex="-1">Saved Truck Builds</h2><div data-saved></div>
    </section>
    <section data-panel="submitted" class="truck-card" hidden>
      <h2 tabindex="-1">Submitted Truck Builds</h2><div data-submitted></div>
    </section>`;const i=e=>s.querySelector(e),u=i("[data-configure]"),m=i("[data-save]"),S=i(".truck-status");function d(e,t,n){const r=c.createElement(e);return t&&(r.textContent=t),n&&(r.className=n),r}function E(e,t,n){const r=d("button",e,n);return r.type="button",r.addEventListener("click",t),r}function w(e){s.querySelectorAll("[data-panel]").forEach(t=>{t.hidden=t.dataset.panel!==e}),s.querySelectorAll("[data-view]").forEach(t=>{t.dataset.view===e?t.setAttribute("aria-current","page"):t.removeAttribute("aria-current")}),i(`[data-panel="${e}"] h2[tabindex]`).focus({preventScroll:!0})}function g(e,t){try{k.save(e)}catch{return S.textContent="Browser storage is unavailable. Allow storage and try again.",!1}return a=e,F(),S.textContent=t,!0}function b(e=null){l=e?.id??null,u.reset(),Object.entries(e?.selections??A.standard).forEach(([t,n])=>{u.elements.namedItem(t).value=n}),$(),e&&(u.elements.namedItem("quantity").value=e.quantity,u.querySelectorAll('[name="interests"]').forEach(t=>{t.checked=e.interests.includes(t.value)})),i("[data-editor-title]").textContent=e?"Edit configured truck":"Configure a truck",i("[data-editor-action]").textContent=e?"Update build":"Add to build",i("[data-cancel-edit]").hidden=!e,i("[data-open-save]").disabled=!!e||!a.active.length,i("[data-submit]").disabled=!!e||!a.active.length,e&&(m.hidden=!0)}function O(e){const t=d("div","","truck-line-detail");t.append(d("strong",`${e.sku} · Qty ${e.quantity}`));const n=d("dl");return Object.entries(q).forEach(([r,{label:o,values:p}])=>{n.append(d("dt",o),d("dd",p[e.selections[r]]))}),e.interests.length&&n.append(d("dt","Follow-up"),d("dd",e.interests.join(", "))),t.append(n),t}function D(e,t,n=!1){if(e.replaceChildren(),!t.length){e.append(d("p",n?"No submitted builds yet.":"No saved builds yet."));return}t.forEach(r=>{const o=d("article","","truck-entry"),p=d("details");if(p.append(d("summary",r.name)),r.description&&p.append(d("p",r.description)),r.lines.forEach(h=>{p.append(O(h))}),o.append(p,d("p",`${B(L(r.lines))} · ${j.format(new Date(r.createdAt))}`)),n)o.append(d("p",`Demo request ${r.id} · Acknowledged`));else{const h=d("div","","truck-actions");h.append(E("Restore to active build",()=>{if(a.active.length){S.textContent="Save or submit the active build before restoring another.";return}g({...a,active:structuredClone(r.lines)},"Build restored. The original remains in Saved Truck Builds.")&&(b(),w("configure"))},"truck-primary")),h.append(E("Delete saved build",()=>{g({...a,saved:a.saved.filter(({id:x})=>x!==r.id)},"Saved build removed.")&&w("saved")})),o.append(h)}e.append(o)})}function F(){const e=i("[data-active]");e.replaceChildren(),i("[data-summary-count]").textContent=a.active.length?`${B(L(a.active))} · To be quoted`:"Add a configured truck to start.",i("[data-open-save]").disabled=!!l||!a.active.length,i("[data-submit]").disabled=!!l||!a.active.length,a.active.length||(m.hidden=!0),a.active.forEach((t,n)=>{const r=d("article","","truck-entry"),o=d("div","","truck-actions"),p=E("Edit",()=>{b(t),i("[data-editor-title]").focus()});p.setAttribute("aria-label",`Edit truck ${n+1}`);const h=E("Remove",()=>{g({...a,active:a.active.filter(({id:x})=>x!==t.id)},"Truck removed.")&&(l===t.id&&b(),i("[data-summary-title]").focus())});h.setAttribute("aria-label",`Remove truck ${n+1}`),o.append(p,h),r.append(O(t),o),e.append(r)}),["saved","submitted"].forEach(t=>{i(`[data-${t}-count]`).textContent=a[t].length,D(i(`[data-${t}]`),a[t],t==="submitted")})}function $(){const e={};Object.entries(q).forEach(([t,n])=>{e[t]=u.elements.namedItem(t).value,i(`[data-selected="${t}"]`).textContent=n.values[e[t]]||""}),u.querySelectorAll("[data-preset]").forEach(t=>{const n=A[t.dataset.preset],r=Object.entries(n).every(([o,p])=>e[o]===p);t.setAttribute("aria-pressed",String(r))})}u.querySelectorAll("[data-preset]").forEach(e=>{e.addEventListener("click",()=>{Object.entries(A[e.dataset.preset]).forEach(([t,n])=>{u.elements.namedItem(t).value=n}),$()})}),u.addEventListener("change",({target:e})=>{e.type==="radio"&&$()}),u.addEventListener("submit",e=>{if(e.preventDefault(),!u.reportValidity())return;const t=new c.defaultView.FormData(u),n={id:l??f.randomUUID(),sku:C.sku,selections:Object.fromEntries(Object.keys(q).map(o=>[o,t.get(o)])),quantity:Number(t.get("quantity")),interests:t.getAll("interests")},r=l?a.active.map(o=>o.id===l?n:o):[...a.active,n];g({...a,active:r},l?"Configured truck updated.":"Configured truck added.")&&(b(),i("[data-summary-title]").focus())}),i("[data-cancel-edit]").addEventListener("click",()=>{b(),i("[data-editor-title]").focus()}),i("[data-open-save]").addEventListener("click",()=>{m.hidden=!1,m.elements.namedItem("name").focus()}),i("[data-cancel-save]").addEventListener("click",()=>{m.hidden=!0,i("[data-open-save]").focus()}),m.addEventListener("submit",e=>{e.preventDefault();const t=m.elements.namedItem("name"),n=t.value.trim();if(!n){S.textContent="Enter a name for the saved build.",t.focus();return}const r={id:f.randomUUID(),name:n,description:m.elements.namedItem("description").value.trim(),market:"US",createdAt:new Date().toISOString(),lines:structuredClone(a.active)};a.active.length&&g({...a,active:[],saved:[r,...a.saved]},"Build saved in this browser.")&&(m.reset(),b(),w("saved"))}),i("[data-submit]").addEventListener("click",()=>{if(!a.active.length)return;const e=`DEMO-${String(a.submitted.length+1).padStart(4,"0")}`,t={id:e,name:"WP 3200 quote request",market:"US",createdAt:new Date().toISOString(),lines:structuredClone(a.active)};g({...a,active:[],submitted:[t,...a.submitted]},`Demo quote ${e} acknowledged locally.`)&&(b(),m.reset(),w("submitted"))}),s.querySelectorAll("[data-view]").forEach(e=>{e.addEventListener("click",()=>w(e.dataset.view))}),b(),F()}const U={title:"Crown storefront",parameters:{layout:"fullscreen"}};function R(){const s=document.createElement("div");return s.className="build-my-truck",s.style.cssText="max-width:1180px;margin:auto;padding:24px;font:16px/1.5 Arial,sans-serif;",N(s),s}function y(s,c,v){const f=document.createElement("iframe");f.title=c;const k=["localhost","127.0.0.1"].includes(window.location.hostname);return f.src=new URL(s,k?"http://localhost:4175":window.location.origin),f.style.cssText="width:100%;height:100vh;border:0;display:block;",v&&!k&&f.addEventListener("load",()=>{const a=f.contentDocument;a&&(["header","main","footer"].forEach(l=>{l!==v&&a.querySelector(`body > ${l}`)?.style.setProperty("display","none")}),v==="footer"&&a.querySelector("footer")?.scrollIntoView())}),f}const V=()=>y("/","Crown navigation","header"),W=()=>y("/","Storefront resources","footer"),M=()=>y("/","Equipment feature"),z=()=>y("/products/crown-poc-wp-3200-electric-pallet-jack/CROWN-POC-WP3200","Equipment configuration"),H=()=>y("/search?q=WP%203200","Catalog search"),J=()=>y("/cart","Shopping cart"),_=["BuildMyTruck","HeaderNavigation","ResourceFooter","EquipmentFeature","ProductConfiguration","CatalogSearch","ShoppingCart"];export{R as BuildMyTruck,H as CatalogSearch,M as EquipmentFeature,V as HeaderNavigation,z as ProductConfiguration,W as ResourceFooter,J as ShoppingCart,_ as __namedExportsOrder,U as default};
