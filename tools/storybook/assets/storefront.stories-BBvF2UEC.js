const q={sku:"WP-3200",name:"WP 3200 Electric Pallet Jack",image:"https://www.crown.com/content/dam/crown/images/forklift-series/hero/wp-hero-truckImage.png"},x={forks:{label:"Fork length",values:Object.fromEntries(["33.6","45.6","57.6","63.6","69.6"].map(r=>[r,r+" in"]))},power:{label:"Power",values:{industrial:"V-Force Lead Acid Industrial",maintenanceFree:"V-Force Lead Acid Maintenance Free",wet:"V-Force Lead Acid Wet",lithium:"V-Force Lithium-Ion Industrial"}},environment:{label:"Environmental",values:{unspecified:"No selection",freezer:"Freezer with Corrosion"}},backrest:{label:"Load backrest",values:{none:"None",short:"48 in",medium:"60 in",tall:"72 in"}}},I={standard:{forks:"45.6",power:"industrial",environment:"unspecified",backrest:"none"},captured:{forks:"63.6",power:"maintenanceFree",environment:"freezer",backrest:"tall"}},F="crown-wp3200-eds-builds-v1",D=new Intl.DateTimeFormat("en-US",{dateStyle:"medium"}),j=()=>({active:[],saved:[],submitted:[]});function P(r){return{load(){try{const c=JSON.parse(r.getItem(F));if(["active","saved","submitted"].every(m=>Array.isArray(c?.[m])))return c}catch{}return j()},save(c){r.setItem(F,JSON.stringify(c))}}}const O=r=>r.reduce((c,m)=>c+m.quantity,0),L=r=>`${r} ${r===1?"truck":"trucks"}`;function T(r){const c=r.ownerDocument,{localStorage:m,crypto:v}=c.defaultView,k=P(m);let a=k.load(),u=null;r.innerHTML=`
    <nav class="truck-nav" aria-label="Build workspace">
      <button type="button" data-view="configure" aria-current="page">Configure</button>
      <button type="button" data-view="saved">Saved builds <span data-saved-count></span></button>
      <button type="button" data-view="submitted">Submitted builds <span data-submitted-count></span></button>
    </nav>
    <p class="truck-status" role="status" aria-live="polite"></p>
    <section data-panel="configure" class="truck-layout" aria-label="Configure a truck">
      <div class="truck-card">
        <div class="truck-product">
          <img src="${q.image}" alt="Crown WP series electric pallet jack" width="510" height="340">
          <div><p class="truck-eyebrow">Part ${q.sku}</p><h2>${q.name}</h2><p>To be quoted</p></div>
        </div>
        <form data-configure>
          <h3 tabindex="-1" data-editor-title>Configure a truck</h3>
          <div class="truck-fields">
            <label>Starting configuration<select name="preset">
              <option value="">Custom options</option>
              <option value="standard">Standard starting configuration</option>
              <option value="captured">Captured freezer build</option>
            </select></label>
            ${Object.entries(x).map(([e,{label:t,values:n}])=>`
              <label>${t}<select name="${e}">
                ${Object.entries(n).map(([i,d])=>`<option value="${i}">${d}</option>`).join("")}
              </select></label>`).join("")}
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
    </section>`;const o=e=>r.querySelector(e),l=o("[data-configure]"),p=o("[data-save]"),S=o(".truck-status");function s(e,t,n){const i=c.createElement(e);return t&&(i.textContent=t),n&&(i.className=n),i}function C(e,t,n){const i=s("button",e,n);return i.type="button",i.addEventListener("click",t),i}function w(e){for(const t of r.querySelectorAll("[data-panel]"))t.hidden=t.dataset.panel!==e;for(const t of r.querySelectorAll("[data-view]"))t.dataset.view===e?t.setAttribute("aria-current","page"):t.removeAttribute("aria-current");o(`[data-panel="${e}"] h2[tabindex]`).focus({preventScroll:!0})}function h(e,t){try{k.save(e)}catch{return S.textContent="Browser storage is unavailable. Allow storage and try again.",!1}return a=e,A(),S.textContent=t,!0}function b(e=null){u=e?.id??null,l.reset();for(const[t,n]of Object.entries(e?.selections??I.standard))l.elements.namedItem(t).value=n;if(e){l.elements.namedItem("quantity").value=e.quantity;for(const t of l.querySelectorAll('[name="interests"]'))t.checked=e.interests.includes(t.value)}o("[data-editor-title]").textContent=e?"Edit configured truck":"Configure a truck",o("[data-editor-action]").textContent=e?"Update build":"Add to build",o("[data-cancel-edit]").hidden=!e,o("[data-open-save]").disabled=!!e||!a.active.length,o("[data-submit]").disabled=!!e||!a.active.length,e&&(p.hidden=!0)}function $(e){const t=s("div","","truck-line-detail");t.append(s("strong",`${e.sku} · Qty ${e.quantity}`));const n=s("dl");for(const[i,{label:d,values:f}]of Object.entries(x))n.append(s("dt",d),s("dd",f[e.selections[i]]));return e.interests.length&&n.append(s("dt","Follow-up"),s("dd",e.interests.join(", "))),t.append(n),t}function B(e,t,n=!1){if(e.replaceChildren(),!t.length){e.append(s("p",n?"No submitted builds yet.":"No saved builds yet."));return}for(const i of t){const d=s("article","","truck-entry"),f=s("details");f.append(s("summary",i.name)),i.description&&f.append(s("p",i.description));for(const g of i.lines)f.append($(g));if(d.append(f,s("p",`${L(O(i.lines))} · ${D.format(new Date(i.createdAt))}`)),n)d.append(s("p",`Demo request ${i.id} · Acknowledged`));else{const g=s("div","","truck-actions");g.append(C("Restore to active build",()=>{if(a.active.length){S.textContent="Save or submit the active build before restoring another.";return}h({...a,active:structuredClone(i.lines)},"Build restored. The original remains in Saved Truck Builds.")&&(b(),w("configure"))},"truck-primary")),g.append(C("Delete saved build",()=>{h({...a,saved:a.saved.filter(({id:E})=>E!==i.id)},"Saved build removed.")&&w("saved")})),d.append(g)}e.append(d)}}function A(){const e=o("[data-active]");e.replaceChildren(),o("[data-summary-count]").textContent=a.active.length?`${L(O(a.active))} · To be quoted`:"Add a configured truck to start.",o("[data-open-save]").disabled=!!u||!a.active.length,o("[data-submit]").disabled=!!u||!a.active.length,a.active.length||(p.hidden=!0);for(const[t,n]of a.active.entries()){const i=s("article","","truck-entry"),d=s("div","","truck-actions"),f=C("Edit",()=>{b(n),o("[data-editor-title]").focus()});f.setAttribute("aria-label",`Edit truck ${t+1}`);const g=C("Remove",()=>{h({...a,active:a.active.filter(({id:E})=>E!==n.id)},"Truck removed.")&&(u===n.id&&b(),o("[data-summary-title]").focus())});g.setAttribute("aria-label",`Remove truck ${t+1}`),d.append(f,g),i.append($(n),d),e.append(i)}for(const t of["saved","submitted"])o(`[data-${t}-count]`).textContent=a[t].length,B(o(`[data-${t}]`),a[t],t==="submitted")}l.elements.namedItem("preset").addEventListener("change",({target:e})=>{for(const[t,n]of Object.entries(I[e.value]??{}))l.elements.namedItem(t).value=n});for(const e of Object.keys(x))l.elements.namedItem(e).addEventListener("change",()=>{l.elements.namedItem("preset").value=""});l.addEventListener("submit",e=>{if(e.preventDefault(),!l.reportValidity())return;const t=new c.defaultView.FormData(l),n={id:u??v.randomUUID(),sku:q.sku,selections:Object.fromEntries(Object.keys(x).map(d=>[d,t.get(d)])),quantity:Number(t.get("quantity")),interests:t.getAll("interests")},i=u?a.active.map(d=>d.id===u?n:d):[...a.active,n];h({...a,active:i},u?"Configured truck updated.":"Configured truck added.")&&(b(),o("[data-summary-title]").focus())}),o("[data-cancel-edit]").addEventListener("click",()=>{b(),o("[data-editor-title]").focus()}),o("[data-open-save]").addEventListener("click",()=>{p.hidden=!1,p.elements.namedItem("name").focus()}),o("[data-cancel-save]").addEventListener("click",()=>{p.hidden=!0,o("[data-open-save]").focus()}),p.addEventListener("submit",e=>{e.preventDefault();const t=p.elements.namedItem("name"),n=t.value.trim();if(!n){S.textContent="Enter a name for the saved build.",t.focus();return}const i={id:v.randomUUID(),name:n,description:p.elements.namedItem("description").value.trim(),market:"US",createdAt:new Date().toISOString(),lines:structuredClone(a.active)};a.active.length&&h({...a,active:[],saved:[i,...a.saved]},"Build saved in this browser.")&&(p.reset(),b(),w("saved"))}),o("[data-submit]").addEventListener("click",()=>{if(!a.active.length)return;const e=`DEMO-${String(a.submitted.length+1).padStart(4,"0")}`,t={id:e,name:"WP 3200 quote request",market:"US",createdAt:new Date().toISOString(),lines:structuredClone(a.active)};h({...a,active:[],submitted:[t,...a.submitted]},`Demo quote ${e} acknowledged locally.`)&&(b(),p.reset(),w("submitted"))});for(const e of r.querySelectorAll("[data-view]"))e.addEventListener("click",()=>w(e.dataset.view));b(),A()}const N={title:"Crown storefront",parameters:{layout:"fullscreen"}};function U(){const r=document.createElement("div");return r.className="build-my-truck",r.style.cssText="max-width:1180px;margin:auto;padding:24px;font:16px/1.5 Arial,sans-serif;",T(r),r}function y(r,c,m){const v=document.createElement("iframe");v.title=c;const k=["localhost","127.0.0.1"].includes(window.location.hostname);return v.src=new URL(r,k?"http://localhost:4175":window.location.origin),v.style.cssText="width:100%;height:100vh;border:0;display:block;",m&&!k&&v.addEventListener("load",()=>{const a=v.contentDocument;if(a){for(const u of["header","main","footer"])u!==m&&a.querySelector("body > "+u)?.style.setProperty("display","none");m==="footer"&&a.querySelector("footer")?.scrollIntoView()}}),v}const R=()=>y("/","Crown navigation","header"),V=()=>y("/","Storefront resources","footer"),W=()=>y("/","Equipment feature"),M=()=>y("/products/crown-poc-wp-3200-electric-pallet-jack/CROWN-POC-WP3200","Equipment configuration"),z=()=>y("/search?q=WP%203200","Catalog search"),H=()=>y("/cart","Shopping cart"),J=["BuildMyTruck","HeaderNavigation","ResourceFooter","EquipmentFeature","ProductConfiguration","CatalogSearch","ShoppingCart"];export{U as BuildMyTruck,z as CatalogSearch,W as EquipmentFeature,R as HeaderNavigation,M as ProductConfiguration,V as ResourceFooter,H as ShoppingCart,J as __namedExportsOrder,N as default};
