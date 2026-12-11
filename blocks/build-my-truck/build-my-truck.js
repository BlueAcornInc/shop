import { quoteRequestsUrl, submitCrownQuote } from '../../scripts/crown-quotes.js';

const product = {
  sku: 'WP-3200',
  name: 'WP 3200 Electric Pallet Jack',
  image: 'https://www.crown.com/content/dam/crown/images/forklift-series/hero/wp-hero-truckImage.png',
};
export const options = {
  forks: { label: 'Fork length', values: Object.fromEntries(['33.6', '45.6', '57.6', '63.6', '69.6'].map((n) => [n, `${n} in`])) },
  power: {
    label: 'Power',
    values: {
      industrial: 'V-Force Lead Acid Industrial',
      maintenanceFree: 'V-Force Lead Acid Maintenance Free',
      wet: 'V-Force Lead Acid Wet',
      lithium: 'V-Force Lithium-Ion Industrial',
    },
  },
  environment: { label: 'Environmental', values: { unspecified: 'No selection', freezer: 'Freezer with Corrosion' } },
  backrest: {
    label: 'Load backrest',
    values: {
      none: 'None', short: '48 in', medium: '60 in', tall: '72 in',
    },
  },
};
const presets = {
  standard: {
    forks: '45.6', power: 'industrial', environment: 'unspecified', backrest: 'none',
  },
  captured: {
    forks: '63.6', power: 'maintenanceFree', environment: 'freezer', backrest: 'tall',
  },
};
const storageKey = 'crown-wp3200-eds-builds-v1';
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const emptyState = () => ({ active: [], saved: [], submitted: [] });

// This adapter stores demo data in the current browser. Keep its build-group
// shape when wiring Crown draft storage and the quote service.
function localBuilds(storage) {
  return {
    load() {
      try {
        const saved = JSON.parse(storage.getItem(storageKey));
        if (['active', 'saved', 'submitted'].every((key) => Array.isArray(saved?.[key]))) return saved;
      } catch {
        // An incomplete or unavailable local save opens as a fresh demo.
      }
      return emptyState();
    },
    save(state) {
      storage.setItem(storageKey, JSON.stringify(state));
    },
  };
}

const qty = (lines) => lines.reduce((count, line) => count + line.quantity, 0);
const displayCount = (count) => `${count} ${count === 1 ? 'truck' : 'trucks'}`;

export default function decorate(block) {
  const document = block.ownerDocument;
  const { localStorage, crypto } = document.defaultView;
  const store = localBuilds(localStorage);
  let state = store.load();
  let editing = null;
  let submitting = false;
  block.innerHTML = `
    <nav class="truck-nav" aria-label="Build workspace">
      <button type="button" data-view="configure" aria-current="page">Configure</button>
      <button type="button" data-view="saved">Saved builds <span data-saved-count></span></button>
      <button type="button" data-view="submitted">Submitted builds <span data-submitted-count></span></button>
    </nav>
    <p class="truck-status" role="status" aria-live="polite"></p>
    <section data-panel="configure" class="truck-layout" aria-label="Configure a truck">
      <div class="truck-card">
        <div class="truck-product">
          <img src="${product.image}" alt="Crown WP series electric pallet jack" width="510" height="340">
          <div><p class="truck-eyebrow">Part ${product.sku}</p><h2>${product.name}</h2><p>To be quoted</p></div>
        </div>
        <form data-configure>
          <h3 tabindex="-1" data-editor-title>Configure a truck</h3>
          <div class="truck-fields">
            <fieldset class="truck-presets">
              <legend>Starting configuration</legend>
              <button type="button" data-preset="standard">Standard configuration</button>
              <button type="button" data-preset="captured">Captured freezer build</button>
            </fieldset>
            ${Object.entries(options).map(([key, { label, values }]) => `
              <details class="truck-option"${key === 'forks' ? ' open' : ''}>
                <summary><strong>${label}</strong><span data-selected="${key}"></span></summary>
                <fieldset><legend>${label}</legend>
                  ${Object.entries(values).map(([id, value]) => `
                    <label><input type="radio" name="${key}" value="${id}"><span>${value}</span></label>`).join('')}
                </fieldset>
              </details>`).join('')}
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
    </section>`;

  const find = (selector) => block.querySelector(selector);
  const editor = find('[data-configure]');
  const saveForm = find('[data-save]');
  const status = find('.truck-status');

  function element(tag, text, className) {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function button(label, action, className) {
    const item = element('button', label, className);
    item.type = 'button';
    item.addEventListener('click', action);
    return item;
  }

  function show(view) {
    block.querySelectorAll('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== view; });
    block.querySelectorAll('[data-view]').forEach((tab) => {
      if (tab.dataset.view === view) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    find(`[data-panel="${view}"] h2[tabindex]`).focus({ preventScroll: true });
  }

  function commit(next, message) {
    try {
      store.save(next);
    } catch {
      status.textContent = 'Browser storage is unavailable. Allow storage and try again.';
      return false;
    }
    state = next;
    render();
    status.textContent = message;
    return true;
  }

  function configure(line = null) {
    editing = line?.id ?? null;
    editor.reset();
    Object.entries(line?.selections ?? presets.standard).forEach(([name, value]) => {
      editor.elements.namedItem(name).value = value;
    });
    reflectChoices();
    if (line) {
      editor.elements.namedItem('quantity').value = line.quantity;
      editor.querySelectorAll('[name="interests"]').forEach((field) => { field.checked = line.interests.includes(field.value); });
    }
    find('[data-editor-title]').textContent = line ? 'Edit configured truck' : 'Configure a truck';
    find('[data-editor-action]').textContent = line ? 'Update build' : 'Add to build';
    find('[data-cancel-edit]').hidden = !line;
    find('[data-open-save]').disabled = Boolean(line) || !state.active.length;
    find('[data-submit]').disabled = submitting || Boolean(line) || !state.active.length;
    if (line) saveForm.hidden = true;
  }

  function describeLine(line) {
    const detail = element('div', '', 'truck-line-detail');
    detail.append(element('strong', `${line.sku} · Qty ${line.quantity}`));
    const selections = element('dl');
    Object.entries(options).forEach(([key, { label, values }]) => {
      selections.append(element('dt', label), element('dd', values[line.selections[key]]));
    });
    if (line.interests.length) selections.append(element('dt', 'Follow-up'), element('dd', line.interests.join(', ')));
    detail.append(selections);
    return detail;
  }

  function renderGroups(target, groups, submitted = false) {
    target.replaceChildren();
    if (!groups.length) {
      target.append(element('p', submitted ? 'No submitted builds yet.' : 'No saved builds yet.'));
      return;
    }
    groups.forEach((group) => {
      const entry = element('article', '', 'truck-entry');
      const disclosure = element('details');
      disclosure.append(element('summary', group.name));
      if (group.description) disclosure.append(element('p', group.description));
      group.lines.forEach((line) => { disclosure.append(describeLine(line)); });
      entry.append(disclosure, element('p', `${displayCount(qty(group.lines))} · ${date.format(new Date(group.createdAt))}`));
      if (submitted) {
        entry.append(element('p', `Demo request ${group.id} · Acknowledged`));
      } else {
        const actions = element('div', '', 'truck-actions');
        actions.append(button('Restore to active build', () => {
          if (state.active.length) {
            status.textContent = 'Save or submit the active build before restoring another.';
            return;
          }
          if (commit({ ...state, active: structuredClone(group.lines) }, 'Build restored. The original remains in Saved Truck Builds.')) {
            configure();
            show('configure');
          }
        }, 'truck-primary'));
        actions.append(button('Delete saved build', () => {
          if (commit({ ...state, saved: state.saved.filter(({ id }) => id !== group.id) }, 'Saved build removed.')) show('saved');
        }));
        entry.append(actions);
      }
      target.append(entry);
    });
  }

  function render() {
    const active = find('[data-active]');
    active.replaceChildren();
    find('[data-summary-count]').textContent = state.active.length
      ? `${displayCount(qty(state.active))} · To be quoted` : 'Add a configured truck to start.';
    find('[data-open-save]').disabled = Boolean(editing) || !state.active.length;
    find('[data-submit]').disabled = submitting || Boolean(editing) || !state.active.length;
    if (!state.active.length) saveForm.hidden = true;
    state.active.forEach((line, index) => {
      const row = element('article', '', 'truck-entry');
      const controls = element('div', '', 'truck-actions');
      const edit = button('Edit', () => {
        configure(line);
        find('[data-editor-title]').focus();
      });
      edit.setAttribute('aria-label', `Edit truck ${index + 1}`);
      const remove = button('Remove', () => {
        if (commit({ ...state, active: state.active.filter(({ id }) => id !== line.id) }, 'Truck removed.')) {
          if (editing === line.id) configure();
          find('[data-summary-title]').focus();
        }
      });
      remove.setAttribute('aria-label', `Remove truck ${index + 1}`);
      controls.append(edit, remove);
      row.append(describeLine(line), controls);
      active.append(row);
    });
    ['saved', 'submitted'].forEach((kind) => {
      find(`[data-${kind}-count]`).textContent = state[kind].length;
      renderGroups(find(`[data-${kind}]`), state[kind], kind === 'submitted');
    });
  }

  function reflectChoices() {
    const selected = {};
    Object.entries(options).forEach(([key, group]) => {
      selected[key] = editor.elements.namedItem(key).value;
      find(`[data-selected="${key}"]`).textContent = group.values[selected[key]] || '';
    });
    editor.querySelectorAll('[data-preset]').forEach((control) => {
      const preset = presets[control.dataset.preset];
      const matches = Object.entries(preset).every(([name, id]) => selected[name] === id);
      control.setAttribute('aria-pressed', String(matches));
    });
  }

  editor.querySelectorAll('[data-preset]').forEach((control) => {
    control.addEventListener('click', () => {
      Object.entries(presets[control.dataset.preset]).forEach(([name, value]) => {
        editor.elements.namedItem(name).value = value;
      });
      reflectChoices();
    });
  });
  editor.addEventListener('change', ({ target }) => {
    if (target.type === 'radio') reflectChoices();
  });
  editor.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!editor.reportValidity()) return;
    const values = new document.defaultView.FormData(editor);
    const line = {
      id: editing ?? crypto.randomUUID(),
      sku: product.sku,
      selections: Object.fromEntries(Object.keys(options).map((name) => [name, values.get(name)])),
      quantity: Number(values.get('quantity')),
      interests: values.getAll('interests'),
    };
    const active = editing
      ? state.active.map((item) => (item.id === editing ? line : item))
      : [...state.active, line];
    if (commit({ ...state, active }, editing ? 'Configured truck updated.' : 'Configured truck added.')) {
      configure();
      find('[data-summary-title]').focus();
    }
  });
  find('[data-cancel-edit]').addEventListener('click', () => {
    configure();
    find('[data-editor-title]').focus();
  });
  find('[data-open-save]').addEventListener('click', () => {
    saveForm.hidden = false;
    saveForm.elements.namedItem('name').focus();
  });
  find('[data-cancel-save]').addEventListener('click', () => {
    saveForm.hidden = true;
    find('[data-open-save]').focus();
  });
  saveForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const nameField = saveForm.elements.namedItem('name');
    const name = nameField.value.trim();
    if (!name) {
      status.textContent = 'Enter a name for the saved build.';
      nameField.focus();
      return;
    }
    const group = {
      id: crypto.randomUUID(),
      name,
      description: saveForm.elements.namedItem('description').value.trim(),
      market: 'US',
      createdAt: new Date().toISOString(),
      lines: structuredClone(state.active),
    };
    if (state.active.length && commit({ ...state, active: [], saved: [group, ...state.saved] }, 'Build saved in this browser.')) {
      saveForm.reset();
      configure();
      show('saved');
    }
  });
  find('[data-submit]').addEventListener('click', async () => {
    if (submitting || !state.active.length) return;
    let id = `DEMO-${String(state.submitted.length + 1).padStart(4, '0')}`;
    const lines = state.active;
    let createdAt = new Date().toISOString();
    if (quoteRequestsUrl()) {
      submitting = true;
      find('[data-submit]').disabled = true;
      try {
        const receipt = await submitCrownQuote({
          type: 'configured-quote',
          lines: lines.map(({ quantity, selections, interests }) => ({
            sku: product.sku, quantity, selections, interests,
          })),
        });
        id = receipt.reference;
        createdAt = receipt.receivedAt;
      } catch (error) {
        find('.truck-status').textContent = error.message === 'Commerce sign-in required'
          ? 'Sign in to My Account before submitting a request.'
          : 'The quote service could not record this request. Try again.';
        return;
      } finally {
        submitting = false;
        find('[data-submit]').disabled = Boolean(editing) || !state.active.length;
      }
    }
    const group = {
      id,
      name: 'WP 3200 quote request',
      market: 'US',
      createdAt,
      lines: structuredClone(lines),
    };
    const active = state.active.filter((line) => !lines.includes(line));
    const message = quoteRequestsUrl() ? `Demo quote ${id} recorded.` : `Demo quote ${id} acknowledged locally.`;
    if (commit({ ...state, active, submitted: [group, ...state.submitted] }, message)) {
      configure();
      saveForm.reset();
      show('submitted');
    }
  });
  block.querySelectorAll('[data-view]').forEach((tab) => { tab.addEventListener('click', () => show(tab.dataset.view)); });
  configure();
  render();
}
