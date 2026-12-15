/* Presentation-only enhancements. Existing application state and handlers are authoritative. */
let cleanup = null;
const query = '(max-width: 900px) and (hover: none) and (pointer: coarse)';
const rowSelector = '.buyer-shell main:is(.personal-offers,.personal-cases,.personal-reviews) .table-wrap table';
const modalSelector = 'dialog[open] form:is([data-form="offer"],[data-form="case"])';

export function enable() {
  if (cleanup || !/Android|iPhone|iPod|iPad/i.test(navigator.userAgent) || !matchMedia(query).matches) return;
  const root = document.getElementById('root');
  const toasts = document.getElementById('toasts');
  if (!root || !toasts) return;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/assets/mobile-enhancements.css';
  style.media = query;
  document.head.append(style);
  let paymentObserver;
  let previousError = '';
  const hiddenToasts = new WeakMap();

  function decorateTables() {
    for (const table of root.querySelectorAll(rowSelector)) {
      if (table.classList.contains('sl-mobile-records')) continue;
      const headers = [...table.querySelectorAll('thead th')].map(e => e.textContent.trim());
      if (!headers.length) continue;
      table.classList.add('sl-mobile-records');
      for (const row of table.tBodies[0]?.rows || []) {
        for (const [index, cell] of [...row.cells].entries()) {
          cell.dataset.slMobileLabel = headers[index] || '';
          const content = document.createElement('div');
          content.className = 'sl-mobile-cell';
          while (cell.firstChild) content.append(cell.firstChild);
          cell.append(content);
        }
      }
    }
  }

  function decoratePreview() {
    const grid = root.querySelector('.sl-progressive .sl-colour-grid');
    const stage = grid?.closest('.sl-config-stage');
    const source = root.querySelector('.sl-progressive .catalog-preview');
    if (!stage || stage.classList.contains('sl-config-locked') || !source || stage.querySelector('.sl-mobile-finish-preview')) return;
    const preview = document.createElement('div');
    preview.className = 'sl-mobile-finish-preview';
    const original = source.querySelector('img');
    if (original) {
      const image = document.createElement('img');
      image.src = original.getAttribute('src');
      image.alt = original.alt || '';
      image.addEventListener('error', () => { image.hidden = true; }, {once: true});
      preview.append(image);
    }
    const text = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = source.querySelector('h2')?.textContent || 'Product preview';
    const selected = grid.querySelector('[aria-pressed="true"] strong');
    const finish = document.createElement('span');
    finish.textContent = selected ? `Colour: ${selected.textContent}` : 'Choose a colour';
    const note = document.createElement('small');
    note.textContent = source.querySelector('.sl-reference-note')?.textContent || 'Reference image';
    text.append(title, finish, note);
    preview.append(text);
    stage.querySelector('fieldset')?.before(preview);
  }

  function watchPaymentError() {
    paymentObserver?.disconnect(); paymentObserver = null;
    previousError = '';
    const error = root.querySelector('.sl-purchase-wizard [data-form-error]');
    if (!error) return;
    const show = () => {
      const message = error.hidden ? '' : error.textContent.trim();
      if (message && message !== previousError) {
        error.scrollIntoView({block: 'center', behavior: 'instant'});
      }
      previousError = message;
    };
    paymentObserver = new MutationObserver(show);
    paymentObserver.observe(error, {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden']});
  }

  // Add exact minimum input beside the native slider. The native handler remains authoritative.
  const exactInputs = new Set();
  function syncExact(stage) {
    const slider = stage.querySelector('[data-stage-min]');
    const input = stage.querySelector('.sl-mobile-exact-min input');
    if (!slider || !input) return;
    input.min = slider.min; input.max = slider.max; input.step = slider.step;
    input.disabled = slider.disabled;
    if (document.activeElement !== input) input.value = slider.value;
  }
  function decorateStages() {
    for (const stage of root.querySelectorAll('.sl-settings-page [data-sl-stage]')) {
      const slider = stage.querySelector('[data-stage-min]');
      if (!slider || stage.querySelector('.sl-mobile-exact-min')) continue;
      const label = document.createElement('label');
      label.className = 'sl-mobile-exact-min';
      label.append('Exact minimum (seconds)');
      const input = document.createElement('input');
      input.type = 'number'; input.inputMode = 'numeric'; input.autocomplete = 'off';
      input.setAttribute('aria-label', `${slider.getAttribute('aria-label')} — exact value`);
      label.append(input); slider.after(label); exactInputs.add(label);
      input.addEventListener('change', () => {
        const n = Number(input.value);
        // Do not commit an empty or fractional value; clamp to the native slider range.
        if (input.value !== '' && Number.isSafeInteger(n) && !slider.disabled) {
          slider.value = String(Math.max(Number(slider.min), Math.min(Number(slider.max), n)));
          slider.dispatchEvent(new Event('input', {bubbles:true}));
        }
        input.value = slider.value;
      });
      syncExact(stage);
    }
    for (const label of exactInputs) if (!label.isConnected) exactInputs.delete(label);
  }
  const syncStages = event => {
    const stage = event.target.closest?.('[data-sl-stage]');
    if (stage && event.target.matches('[data-stage-min],[data-stage-amount],[data-stage-unit]')) syncExact(stage);
  };
  document.addEventListener('input', syncStages);
  document.addEventListener('change', syncStages);

  // Paint a touch response immediately. Never trigger, prevent, or replay a click.
  // Native actions, validation and duplicate-submit protection remain authoritative.
  let pressed = null, pressedPointer = null, releaseTimer;
  function clearPressed() {
    clearTimeout(releaseTimer);
    pressed?.classList.remove('sl-mobile-pressed');
    pressed = null; pressedPointer = null;
  }
  function pressFeedback(event) {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const control = event.target.closest?.('button, a[data-nav]');
    if (!control || !control.closest('#root,dialog[open]') || control.matches(':disabled,[aria-disabled="true"]') ||
        control.closest('form[data-form="change-password"],.sl-login-page') ||
        control.closest('[inert]')) return;
    clearPressed();
    pressed = control; pressedPointer = event.pointerId;
    control.classList.add('sl-mobile-pressed');
  }
  function releaseFeedback(event) {
    if (event.pointerId !== pressedPointer) return;
    if (event.type === 'pointercancel') clearPressed();
    else releaseTimer = setTimeout(clearPressed, 90);
  }
  document.addEventListener('pointerdown', pressFeedback, {capture:true, passive:true});
  document.addEventListener('pointerup', releaseFeedback, {capture:true, passive:true});
  document.addEventListener('pointercancel', releaseFeedback, {capture:true, passive:true});

  // Reflect the native busy flag, not an assumed successful request.
  // Delay the label briefly to avoid flashing on synchronous/local actions.
  let busyTimer, busyStatus = null, busyShown = false;
  function removeBusyStatus() {
    clearTimeout(busyTimer); busyTimer = undefined;
    busyStatus?.remove(); busyStatus = null; busyShown = false;
  }
  function busyHost() {
    const signedIn = !!root.querySelector('.final-store-header');
    const authPending = !!root.querySelector('.sl-auth-shell form[data-form="login"], .sl-auth-shell form[data-form="register-address"]');
    if (!signedIn && !authPending) return null;
    const openDialogs = [...document.querySelectorAll('dialog[open]')];
    const dialog = openDialogs.at(-1);
    if (dialog?.querySelector('form[data-form="change-password"]')) return null;
    return dialog || document.body;
  }
  function showBusyStatus() {
    const host = busyHost();
    if (document.body.dataset.busy !== 'true' || !host) { removeBusyStatus(); return; }
    if (!busyStatus) {
      busyStatus = document.createElement('div');
      busyStatus.className = 'sl-mobile-working';
      busyStatus.setAttribute('role', 'status');
    }
    const message = root.querySelector('.sl-auth-shell form[data-form="login"]') ? 'Signing in…' :
      root.querySelector('.sl-auth-shell form[data-form="register-address"]') ? 'Creating account…' : 'Processing…';
    if (busyStatus.textContent !== message) busyStatus.textContent = message;
    if (busyStatus.parentElement !== host) host.append(busyStatus);
    busyShown = true;
  }
  function syncBusyStatus() {
    if (document.body.dataset.busy !== 'true' || !busyHost()) { removeBusyStatus(); return; }
    if (busyShown) { showBusyStatus(); return; }
    if (busyTimer === undefined) busyTimer = setTimeout(() => { busyTimer = undefined; showBusyStatus(); }, 100);
  }
  const busyObserver = new MutationObserver(syncBusyStatus);
  busyObserver.observe(document.body, {attributes: true, attributeFilter: ['data-busy']});
  // Native dialog open/close may move the indicator between the top layer and root.
  const busyDialogObserver = new MutationObserver(syncBusyStatus);
  const nativeDialog = document.getElementById('dialog');
  if (nativeDialog) busyDialogObserver.observe(nativeDialog, {attributes: true, attributeFilter: ['open']});

  // Use the application's existing Escape handler to close already-open touch menus.
  const toggleOpenPanel = event => {
    const button = event.target.closest?.('.final-store-header button:is([data-shop-search],[data-store-personal="notices"],[data-store-personal="account"])');
    if (!button || button.getAttribute('aria-expanded') !== 'true' || event.button !== 0) return;
    event.preventDefault(); event.stopImmediatePropagation();
    button.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true}));
  };
  document.addEventListener('click', toggleOpenPanel, true);

  // Expiry is never relaxed. Replace the unusable step navigation with an order exit.
  const expiredControls = new Map();
  let clockObserver;
  function watchExpiry() {
    clockObserver?.disconnect(); clockObserver = null;
    for (const [button] of expiredControls) if (!button.isConnected) expiredControls.delete(button);
    const form = root.querySelector('form[data-form="payment"]');
    const clock = form?.querySelector('[data-payment-clock]');
    const exit = form?.querySelector('a[data-nav][href*="/order/"]');
    if (!clock || !exit) return;
    const updateExpiry = () => {
      const deadline = Number(clock.dataset.paymentClock);
      if (Number.isFinite(deadline) && deadline > Date.now()) return;
      for (const b of form.querySelectorAll('[data-sl-flow-back],[data-sl-flow-next]')) {
        if (!expiredControls.has(b)) expiredControls.set(b, {text:b.textContent, disabled:b.disabled});
        if (b.hasAttribute('data-sl-flow-back')) {
          b.textContent = 'Back to order'; b.disabled = false; b.dataset.slMobileExpiredExit = 'true';
        } else b.disabled = true;
      }
    };
    clockObserver = new MutationObserver(updateExpiry);
    clockObserver.observe(clock, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['data-payment-clock']});
    updateExpiry();
  }
  const leaveExpired = event => {
    const b = event.target.closest?.('[data-sl-mobile-expired-exit]');
    if (!b) return;
    const f = b.closest('form');
    const clock = f?.querySelector('[data-payment-clock]');
    const exit = f?.querySelector('a[data-nav][href*="/order/"]');
    if (!clock || !exit || Number(clock.dataset.paymentClock) > Date.now()) return;
    event.preventDefault(); event.stopImmediatePropagation(); exit.click();
  };
  document.addEventListener('click', leaveExpired, true);

  // Keep the order layout only across consecutive renders of the Admin Orders page.
  let previousOrders = null;
  function preserveOrdersLayout() {
    const page = root.querySelector('.admin-card-page.admin-orders');
    if (page && previousOrders && page !== previousOrders && previousOrders.classList.contains('admin-list-mode')) {
      page.querySelector('[data-admin-layout="list"]')?.click();
    }
    previousOrders = page;
  }

  // Keep all listing records available for search, but attach only one page per category.
  // Native handlers remain authoritative for moderation; restore native DOM on wide screens.
  const listingPageSize = 24;
  let listings = null;
  function listingCriteria(page) {
    return {query: page.querySelector('[data-admin-search-input]').value.toLowerCase().trim(),
      status: page.querySelector('[data-admin-status-filter]').value};
  }
  function listingMatches(record, criteria) {
    return record.search.includes(criteria.query) && (!criteria.status || record.status === criteria.status);
  }
  function showListingPage(group) {
    const count = group.matches.length;
    const last = Math.max(0, Math.ceil(count / listingPageSize) - 1);
    group.index = Math.min(Math.max(0, group.index), last);
    const start = group.index * listingPageSize;
    group.grid.replaceChildren(...group.matches.slice(start, start + listingPageSize).map(record => {
      record.node.hidden = false; return record.node;
    }));
    group.empty.hidden = count !== 0;
    group.pager.hidden = count <= listingPageSize;
    group.pager.dataset.total = String(count);
    group.summary.textContent = count ? `${start + 1}–${Math.min(start + listingPageSize, count)} of ${count}` : '0 listings';
    group.prev.disabled = group.index === 0;
    group.next.disabled = group.index >= last;
  }
  function filterListingPages() {
    if (!listings) return;
    const criteria = listingCriteria(listings.page);
    for (const group of listings.groups) {
      group.matches = group.records.filter(record => listingMatches(record, criteria));
      group.index = 0;
      showListingPage(group);
    }
  }
  function decorateListings() {
    const search = root.querySelector('.admin-full-shell input[data-admin-search-input][aria-label="Search listings"]');
    const page = search?.closest('.admin-card-page');
    if (listings?.page === page) return;
    // Release detached listing records even if the browser retains a prior focused control.
    if (listings) {
      if (listings.page.isConnected) restoreListings();
      else discardListings();
    }
    if (!page || !page.querySelector('[data-admin-status-filter]')) return;
    const sections = [...page.querySelectorAll('.admin-category-section')];
    if (!sections.length || sections.some(section => !section.querySelector('.admin-card-grid') || !section.querySelector('.admin-empty'))) return;
    const controller = new AbortController();
    const groups = sections.map(section => {
      const grid = section.querySelector('.admin-card-grid');
      const records = [...grid.querySelectorAll(':scope > [data-admin-record]')].map(node => ({node, search:node.dataset.adminSearch, status:node.dataset.adminStatus}));
      const pager = document.createElement('div'); pager.className = 'sl-mobile-listing-pager';
      pager.setAttribute('role', 'group'); pager.setAttribute('aria-label', `${section.querySelector('h2')?.textContent || 'Listings'} pages`);
      const summary = document.createElement('span'); summary.setAttribute('aria-live', 'polite');
      const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'secondary'; prev.textContent = 'Previous';
      const next = document.createElement('button'); next.type = 'button'; next.className = 'secondary'; next.textContent = 'Next';
      pager.append(prev, summary, next); grid.before(pager);
      const group = {grid, records, matches:[], index:0, empty:section.querySelector('.admin-empty'), pager, summary, prev, next};
      prev.addEventListener('click', () => { group.index--; showListingPage(group); }, {signal:controller.signal});
      next.addEventListener('click', () => { group.index++; showListingPage(group); }, {signal:controller.signal});
      return group;
    });
    listings = {page, groups, controller}; filterListingPages();
  }
  function discardListings() {
    if (!listings) return;
    const {groups, controller} = listings; listings = null;
    controller.abort();
    for (const group of groups) {
      group.records.length = 0; group.matches.length = 0;
      group.grid.replaceChildren(); group.pager.remove();
    }
  }
  function restoreListings() {
    if (!listings) return;
    if (!listings.page.isConnected) { discardListings(); return; }
    const {page, groups, controller} = listings; listings = null;
    controller.abort();
    const criteria = listingCriteria(page);
    for (const group of groups) {
      const fragment = document.createDocumentFragment();
      let found = false;
      for (const record of group.records) {
        const show = listingMatches(record, criteria);
        record.node.hidden = !show; found ||= show;
        fragment.append(record.node);
      }
      group.grid.replaceChildren(fragment); group.empty.hidden = found; group.pager.remove();
      group.records.length = 0; group.matches.length = 0;
    }
  }
  function filterMobileListings(event) {
    if (!listings || !event.target.matches?.('[data-admin-search-input],[data-admin-status-filter]') ||
        event.target.closest('.admin-card-page') !== listings.page) return;
    filterListingPages(); event.stopPropagation();
  }
  document.addEventListener('input', filterMobileListings, true);
  document.addEventListener('change', filterMobileListings, true);

  // Observe existing GET state requests without issuing new requests or changing their results.
  // No credentials, response contents, or order data are read or stored.
  const originalFetch = window.fetch;
  let latest = 0, stale = !navigator.onLine, active = true;
  let statusBanner = null;
  function showConnection() {
    const main = root.querySelector('main');
    if (!main || !root.querySelector('.final-store-header') || !stale) {
      statusBanner?.remove(); statusBanner = null; return;
    }
    if (statusBanner?.parentElement === main) return;
    statusBanner?.remove(); statusBanner = document.createElement('p');
    statusBanner.className = 'sl-mobile-connection'; statusBanner.setAttribute('role','status');
    statusBanner.textContent = 'Connection interrupted. Displayed information may be out of date.';
    main.prepend(statusBanner);
  }
  const observeFetch = function(...args) {
    const pending = originalFetch.apply(this, args);
    try {
      const request = args[0], url = new URL(typeof request === 'string' || request instanceof URL ? request : request.url, document.baseURI);
      const method = String(args[1]?.method || request?.method || 'GET').toUpperCase();
      if (url.pathname.replace(/\/$/,'') === '/api/state' && method === 'GET') {
        const id = ++latest;
        const set = failed => { if (active && id === latest) { stale = failed || !navigator.onLine; showConnection(); } };
        pending.then(response => { if (response.ok) set(false); else if (response.status >= 500 || response.status === 429) set(true); }, () => set(true)).catch(() => {});
      }
    } catch { /* Never interfere with the underlying request. */ }
    return pending;
  };
  window.fetch = observeFetch;
  const offline = () => { stale = true; showConnection(); };
  // Coming online does not prove fresh data was obtained; wait for a successful state response.
  window.addEventListener('offline', offline);
  function update() { decorateListings(); decorateTables(); decoratePreview(); watchPaymentError(); decorateStages(); watchExpiry(); preserveOrdersLayout(); showConnection(); syncBusyStatus(); }
  const rootObserver = new MutationObserver(update);
  rootObserver.observe(root, {childList: true});
  const toastObserver = new MutationObserver(records => {
    const form = document.querySelector(modalSelector);
    if (!form) return;
    for (const record of records) for (const node of record.addedNodes) {
      if (!(node instanceof HTMLElement) || !node.matches('.error')) continue;
      let error = form.querySelector('.sl-mobile-modal-error');
      if (!error) {
        error = document.createElement('div');
        error.className = 'sl-mobile-modal-error';
        error.setAttribute('role', 'alert');
        form.querySelector('button[type="submit"]')?.before(error);
        if (!error.isConnected) form.append(error);
      }
      error.textContent = node.textContent;
      // Weak references do not retain native toast nodes after their removal.
      if (!hiddenToasts.has(node)) hiddenToasts.set(node, node.getAttribute('aria-hidden'));
      node.setAttribute('aria-hidden', 'true');
      error.scrollIntoView({block: 'nearest', behavior: 'instant'});
    }
  });
  toastObserver.observe(toasts, {childList: true});
  const clearModalError = event => {
    if (event.target.matches?.(modalSelector)) event.target.querySelector('.sl-mobile-modal-error')?.remove();
  };
  document.addEventListener('submit', clearModalError, true);
  update();
  cleanup = () => {
    clearPressed();
    busyObserver.disconnect(); busyDialogObserver.disconnect(); removeBusyStatus();
    document.removeEventListener('pointerdown', pressFeedback, true);
    document.removeEventListener('pointerup', releaseFeedback, true);
    document.removeEventListener('pointercancel', releaseFeedback, true);
    rootObserver.disconnect(); toastObserver.disconnect(); paymentObserver?.disconnect(); clockObserver?.disconnect();
    document.removeEventListener('input', filterMobileListings, true);
    document.removeEventListener('change', filterMobileListings, true);
    restoreListings();
    document.removeEventListener('input', syncStages); document.removeEventListener('change', syncStages);
    document.removeEventListener('click', toggleOpenPanel, true); document.removeEventListener('click', leaveExpired, true);
    for (const label of exactInputs) label.remove();
    for (const [b, original] of expiredControls) {
      b.textContent = original.text; b.disabled = original.disabled; delete b.dataset.slMobileExpiredExit;
    }
    // The native layout selection is a user preference, not injected UI.
    // Do not reset it when a touch device changes orientation.
    active = false; window.removeEventListener('offline', offline);
    if (window.fetch === observeFetch) window.fetch = originalFetch;
    statusBanner?.remove();
    document.removeEventListener('submit', clearModalError, true);
    for (const table of root.querySelectorAll('table.sl-mobile-records')) {
      table.classList.remove('sl-mobile-records');
      for (const cell of table.querySelectorAll('[data-sl-mobile-label]')) {
        const content = cell.querySelector(':scope > .sl-mobile-cell');
        if (content) content.replaceWith(...content.childNodes);
        delete cell.dataset.slMobileLabel;
      }
    }
    document.querySelectorAll('.sl-mobile-finish-preview,.sl-mobile-modal-error').forEach(e => e.remove());
    for (const node of toasts.children) if (hiddenToasts.has(node)) {
      const original = hiddenToasts.get(node);
      if (original === null) node.removeAttribute('aria-hidden');
      else node.setAttribute('aria-hidden', original);
    }
    style.remove();
  };
}

export function disable() {
  cleanup?.();
  cleanup = null;
}
