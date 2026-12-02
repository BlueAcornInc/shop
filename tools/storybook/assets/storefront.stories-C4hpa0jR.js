const C={sku:"WP-3200",name:"WP 3200 Electric Pallet Jack",image:"https://www.crown.com/content/dam/crown/images/forklift-series/hero/wp-hero-truckImage.png"},q={forks:{label:"Fork length",values:Object.fromEntries(["33.6","45.6","57.6","63.6","69.6"].map(r=>[r,`${r} in`]))},power:{label:"Power",values:{industrial:"V-Force Lead Acid Industrial",maintenanceFree:"V-Force Lead Acid Maintenance Free",wet:"V-Force Lead Acid Wet",lithium:"V-Force Lithium-Ion Industrial"}},environment:{label:"Environmental",values:{unspecified:"No selection",freezer:"Freezer with Corrosion"}},backrest:{label:"Load backrest",values:{none:"None",short:"48 in",medium:"60 in",tall:"72 in"}}},I={standard:{forks:"45.6",power:"industrial",environment:"unspecified",backrest:"none"},captured:{forks:"63.6",power:"maintenanceFree",environment:"freezer",backrest:"tall"}},F="crown-wp3200-eds-builds-v1",D=new Intl.DateTimeFormat("en-US",{dateStyle:"medium"}),j=()=>({active:[],saved:[],submitted:[]});function P(r){return{load(){try{const c=JSON.parse(r.getItem(F));if(["active","saved","submitted"].every(p=>Array.isArray(c?.[p])))return c}catch{}return j()},save(c){r.setItem(F,JSON.stringify(c))}}}const O=r=>r.reduce((c,p)=>c+p.quantity,0),L=r=>`${r} ${r===1?"truck":"trucks"}`;function T(r){const c=r.ownerDocument,{localStorage:p,crypto:v}=c.defaultView,k=P(p);let a=k.load(),u=null;r.innerHTML=`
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
            <label>Starting configuration<select name="preset">
              <option value="">Custom options</option>
              <option value="standard">Standard starting configuration</option>
              <option value="captured">Captured freezer build</option>
            </select></label>
            ${Object.entries(q).map(([e,{label:t,values:i}])=>`
              <label>${t}<select name="${e}">
                ${Object.entries(i).map(([n,d])=>`<option value="${n}">${d}</option>`).join("")}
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
    </section>`;const o=e=>r.querySelector(e),l=o("[data-configure]"),m=o("[data-save]"),S=o(".truck-status");function s(e,t,i){const n=c.createElement(e);return t&&(n.textContent=t),i&&(n.className=i),n}function E(e,t,i){const n=s("button",e,i);return n.type="button",n.addEventListener("click",t),n}function w(e){r.querySelectorAll("[data-panel]").forEach(t=>{t.hidden=t.dataset.panel!==e}),r.querySelectorAll("[data-view]").forEach(t=>{t.dataset.view===e?t.setAttribute("aria-current","page"):t.removeAttribute("aria-current")}),o(`[data-panel="${e}"] h2[tabindex]`).focus({preventScroll:!0})}function y(e,t){try{k.save(e)}catch{return S.textContent="Browser storage is unavailable. Allow storage and try again.",!1}return a=e,A(),S.textContent=t,!0}function f(e=null){u=e?.id??null,l.reset(),Object.entries(e?.selections??I.standard).forEach(([t,i])=>{l.elements.namedItem(t).value=i}),e&&(l.elements.namedItem("quantity").value=e.quantity,l.querySelectorAll('[name="interests"]').forEach(t=>{t.checked=e.interests.includes(t.value)})),o("[data-editor-title]").textContent=e?"Edit configured truck":"Configure a truck",o("[data-editor-action]").textContent=e?"Update build":"Add to build",o("[data-cancel-edit]").hidden=!e,o("[data-open-save]").disabled=!!e||!a.active.length,o("[data-submit]").disabled=!!e||!a.active.length,e&&(m.hidden=!0)}function $(e){const t=s("div","","truck-line-detail");t.append(s("strong",`${e.sku} · Qty ${e.quantity}`));const i=s("dl");return Object.entries(q).forEach(([n,{label:d,values:b}])=>{i.append(s("dt",d),s("dd",b[e.selections[n]]))}),e.interests.length&&i.append(s("dt","Follow-up"),s("dd",e.interests.join(", "))),t.append(i),t}function B(e,t,i=!1){if(e.replaceChildren(),!t.length){e.append(s("p",i?"No submitted builds yet.":"No saved builds yet."));return}t.forEach(n=>{const d=s("article","","truck-entry"),b=s("details");if(b.append(s("summary",n.name)),n.description&&b.append(s("p",n.description)),n.lines.forEach(h=>{b.append($(h))}),d.append(b,s("p",`${L(O(n.lines))} · ${D.format(new Date(n.createdAt))}`)),i)d.append(s("p",`Demo request ${n.id} · Acknowledged`));else{const h=s("div","","truck-actions");h.append(E("Restore to active build",()=>{if(a.active.length){S.textContent="Save or submit the active build before restoring another.";return}y({...a,active:structuredClone(n.lines)},"Build restored. The original remains in Saved Truck Builds.")&&(f(),w("configure"))},"truck-primary")),h.append(E("Delete saved build",()=>{y({...a,saved:a.saved.filter(({id:x})=>x!==n.id)},"Saved build removed.")&&w("saved")})),d.append(h)}e.append(d)})}function A(){const e=o("[data-active]");e.replaceChildren(),o("[data-summary-count]").textContent=a.active.length?`${L(O(a.active))} · To be quoted`:"Add a configured truck to start.",o("[data-open-save]").disabled=!!u||!a.active.length,o("[data-submit]").disabled=!!u||!a.active.length,a.active.length||(m.hidden=!0),a.active.forEach((t,i)=>{const n=s("article","","truck-entry"),d=s("div","","truck-actions"),b=E("Edit",()=>{f(t),o("[data-editor-title]").focus()});b.setAttribute("aria-label",`Edit truck ${i+1}`);const h=E("Remove",()=>{y({...a,active:a.active.filter(({id:x})=>x!==t.id)},"Truck removed.")&&(u===t.id&&f(),o("[data-summary-title]").focus())});h.setAttribute("aria-label",`Remove truck ${i+1}`),d.append(b,h),n.append($(t),d),e.append(n)}),["saved","submitted"].forEach(t=>{o(`[data-${t}-count]`).textContent=a[t].length,B(o(`[data-${t}]`),a[t],t==="submitted")})}l.elements.namedItem("preset").addEventListener("change",({target:e})=>{Object.entries(I[e.value]??{}).forEach(([t,i])=>{l.elements.namedItem(t).value=i})}),Object.keys(q).forEach(e=>{l.elements.namedItem(e).addEventListener("change",()=>{l.elements.namedItem("preset").value=""})}),l.addEventListener("submit",e=>{if(e.preventDefault(),!l.reportValidity())return;const t=new c.defaultView.FormData(l),i={id:u??v.randomUUID(),sku:C.sku,selections:Object.fromEntries(Object.keys(q).map(d=>[d,t.get(d)])),quantity:Number(t.get("quantity")),interests:t.getAll("interests")},n=u?a.active.map(d=>d.id===u?i:d):[...a.active,i];y({...a,active:n},u?"Configured truck updated.":"Configured truck added.")&&(f(),o("[data-summary-title]").focus())}),o("[data-cancel-edit]").addEventListener("click",()=>{f(),o("[data-editor-title]").focus()}),o("[data-open-save]").addEventListener("click",()=>{m.hidden=!1,m.elements.namedItem("name").focus()}),o("[data-cancel-save]").addEventListener("click",()=>{m.hidden=!0,o("[data-open-save]").focus()}),m.addEventListener("submit",e=>{e.preventDefault();const t=m.elements.namedItem("name"),i=t.value.trim();if(!i){S.textContent="Enter a name for the saved build.",t.focus();return}const n={id:v.randomUUID(),name:i,description:m.elements.namedItem("description").value.trim(),market:"US",createdAt:new Date().toISOString(),lines:structuredClone(a.active)};a.active.length&&y({...a,active:[],saved:[n,...a.saved]},"Build saved in this browser.")&&(m.reset(),f(),w("saved"))}),o("[data-submit]").addEventListener("click",()=>{if(!a.active.length)return;const e=`DEMO-${String(a.submitted.length+1).padStart(4,"0")}`,t={id:e,name:"WP 3200 quote request",market:"US",createdAt:new Date().toISOString(),lines:structuredClone(a.active)};y({...a,active:[],submitted:[t,...a.submitted]},`Demo quote ${e} acknowledged locally.`)&&(f(),m.reset(),w("submitted"))}),r.querySelectorAll("[data-view]").forEach(e=>{e.addEventListener("click",()=>w(e.dataset.view))}),f(),A()}const N={title:"Crown storefront",parameters:{layout:"fullscreen"}};function U(){const r=document.createElement("div");return r.className="build-my-truck",r.style.cssText="max-width:1180px;margin:auto;padding:24px;font:16px/1.5 Arial,sans-serif;",T(r),r}function g(r,c,p){const v=document.createElement("iframe");v.title=c;const k=["localhost","127.0.0.1"].includes(window.location.hostname);return v.src=new URL(r,k?"http://localhost:4175":window.location.origin),v.style.cssText="width:100%;height:100vh;border:0;display:block;",p&&!k&&v.addEventListener("load",()=>{const a=v.contentDocument;a&&(["header","main","footer"].forEach(u=>{u!==p&&a.querySelector(`body > ${u}`)?.style.setProperty("display","none")}),p==="footer"&&a.querySelector("footer")?.scrollIntoView())}),v}const R=()=>g("/","Crown navigation","header"),V=()=>g("/","Storefront resources","footer"),W=()=>g("/","Equipment feature"),M=()=>g("/products/crown-poc-wp-3200-electric-pallet-jack/CROWN-POC-WP3200","Equipment configuration"),z=()=>g("/search?q=WP%203200","Catalog search"),H=()=>g("/cart","Shopping cart"),J=["BuildMyTruck","HeaderNavigation","ResourceFooter","EquipmentFeature","ProductConfiguration","CatalogSearch","ShoppingCart"];export{U as BuildMyTruck,z as CatalogSearch,W as EquipmentFeature,R as HeaderNavigation,M as ProductConfiguration,V as ResourceFooter,H as ShoppingCart,J as __namedExportsOrder,N as default};
