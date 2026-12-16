// The workbench page: renders the tree, top bar and panes from `state`, and saves drafts.
// All mapping rules live in WorkbenchModel; this file only reads them and draws the result.
// Seams: one render function per pane, one `render()`, and `commit(newMapping)` for every edit.
window.WorkbenchApp = (() => {
  const M = window.WorkbenchModel;
  const DRAFT_KEY = "lgam_workbench_draft_v2";
  const REJECTED_KEY = "lgam_workbench_draft_v2_rejected";
  const OLD_DRAFT_KEY = "lgam_taxonomy_workbench_draft";
  const OLD_NOTES_KEY = "lgam_function_notes";

  const state = {
    index: null,
    data: null,
    mapping: null,
    selected: null, // {kind: "function"|"service", id, fnId}
    view: "tree",
    filters: {
      text: "", notReviewed: false, gapsOnly: false, inheritedOnly: false,
      showDiscontinued: true, flagged: false, showIds: false, domain: null,
    },
    savedSnapshot: "",
    // View-only state.
    collapsed: new Set(),
    placing: null, // service id whose exception the decide pane is editing
    held: null, // {fnId, kind, ref, affected, reviewedAffected}: an edit waiting for confirmation
    domainSelected: null,
    domainFilter: "",
    openLayers: new Set(["business-areas", "corporate-areas"]),
    expandedSvc: new Set(),
    showAllServices: false,
    showAllLegal: false,
    storageOk: true,
    otherTab: false, // another tab has written the draft: this tab no longer saves
    rejectedDraft: null, // raw text of a stored draft that failed validation
    hint: "",
    messages: [], // {kind: "banner"|"warning", title?, text, items?, fromLoad?}
    confirm: null, // {kind: "load"|"reset", name?, mapping?, warnings?}: a replacement waiting for confirmation
    loadError: null, // {name, errors}: the last file that couldn't be loaded
  };

  const EXCELJS_URL = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
  const EXCELJS_SRI = "sha384-Pqp51FUN2/qzfxZxBCtF0stpc9ONI6MYZpVqmo8m20SoaQCzf+arZvACkLkirlPz";
  const JSON_FILE_NAME = "lgam-to-esd-mapping.json";
  const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

  const NEEDS_DOMAIN = "Choose a domain, or choose No domain, before confirming.";

  // A short message in the status area (live region); cleared by the next selection or edit.
  function setHint(text) {
    state.hint = text;
    const el = document.getElementById("wb-hint");
    if (!el) return;
    el.textContent = text;
    el.hidden = !text;
  }

  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  // ---- storage (every access guarded) ------------------------------------------------------

  function readStorage(key) {
    try { return window.localStorage.getItem(key); } catch (e) { state.storageOk = false; return null; }
  }

  function writeStorage(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (e) { state.storageOk = false; return false; }
  }

  const isDirty = () => M.serialise(state.mapping) !== state.savedSnapshot;

  function saveDraft() {
    if (state.otherTab) return;
    writeStorage(DRAFT_KEY, M.serialise(state.mapping));
  }

  // One banner listing the services whose exception was pointed at a different function.
  function updatedServicesMessage(updated) {
    return {
      kind: "banner", title: "Services updated",
      text: "These services now sit under a different function from the one the saved mapping named, so their placements were updated.",
      items: updated.map((u) => `${u.label}: now under ${fnLabel(u.to)}`),
    };
  }

  // A stored draft that couldn't be loaded: keep a copy where nothing else writes, and say so.
  function rejectDraft(raw, errors) {
    state.rejectedDraft = raw;
    const kept = writeStorage(REJECTED_KEY, raw);
    state.messages.push({
      kind: "warning",
      text: "Your saved draft couldn't be loaded, so the baseline is shown. " +
        (kept ? "A copy is kept in this browser and you can download it below."
          : "A copy couldn't be kept in this browser, but you can download it below."),
      items: errors,
      action: { label: "Download the draft that couldn't be loaded", top: "download-rejected" },
    });
  }

  function parseSafely(parse) {
    try { return parse(); } catch (e) { return { mapping: null, errors: ["The data couldn't be read."], warnings: [] }; }
  }

  // Start-up order: saved v2 draft, then the old workbench's draft, then the committed baseline.
  function loadInitialMapping() {
    const { index, data } = state;
    const v2 = readStorage(DRAFT_KEY);
    if (v2 !== null) {
      const result = parseSafely(() => M.parseMappingFile(v2, index, data));
      if (result.mapping) {
        result.warnings.forEach((w) => state.messages.push({ kind: "banner", text: w }));
        if (result.updatedServices && result.updatedServices.length) state.messages.push(updatedServicesMessage(result.updatedServices));
        return result.mapping;
      }
      rejectDraft(v2, result.errors);
      return data.baseline;
    }
    const old = readStorage(OLD_DRAFT_KEY);
    if (old !== null) {
      const result = parseSafely(() => M.parseDraft(old, readStorage(OLD_NOTES_KEY), index, data));
      if (result.mapping) {
        writeStorage(DRAFT_KEY, M.serialise(result.mapping));
        state.messages.push({
          kind: "banner", title: "Draft converted",
          text: "Your draft from the previous workbench was converted. Every entry is marked not reviewed.",
        });
        result.warnings.forEach((w) => state.messages.push({ kind: "banner", text: w }));
        return result.mapping;
      }
      state.messages.push({
        kind: "warning",
        text: "Your draft from the previous workbench couldn't be converted, so the baseline is shown.",
        items: result.errors,
      });
    }
    return data.baseline;
  }

  // ---- edits -------------------------------------------------------------------------------

  // The single path for every change to the mapping: keep it, save the draft, redraw.
  // `quiet` skips redrawing the panes (the note box saves on blur, so its pane must not be
  // replaced under a click that is about to land).
  function commit(newMapping, { quiet = false } = {}) {
    state.mapping = newMapping;
    state.held = null;
    setHint("");
    saveDraft();
    if (quiet) { renderStatus(); renderTree(); return; }
    render();
  }

  // ---- edits that can change what other functions inherit ---------------------------------------

  const ownDomains = (id) => {
    const e = entryOf(id);
    return e && Array.isArray(e.domains) ? e.domains : [];
  };

  // The domains `fnId` would have after the edit (for impactOf: null inherits, [] is none) and
  // the model call that applies it.
  function proposal(fnId, kind, ref) {
    const { index, mapping } = state;
    const own = ownDomains(fnId);
    if (kind === "assign") return { domains: own.includes(ref) ? own : [...own, ref], run: () => M.assignDomain(index, mapping, fnId, ref) };
    if (kind === "remove") {
      const rest = own.filter((r) => r !== ref);
      return { domains: rest.length ? rest : null, run: () => M.removeDomain(index, mapping, fnId, ref) };
    }
    if (kind === "unassign") {
      const rest = own.filter((r) => r !== ref);
      return { domains: rest.length ? rest : null, run: () => M.removeDomain(index, mapping, fnId, ref, { review: false }) };
    }
    if (kind === "no-domain") return { domains: [], run: () => M.setNoDomain(index, mapping, fnId) };
    return { domains: null, run: () => M.useParentDefault(index, mapping, fnId) };
  }

  // Apply an edit at once, or hold it behind a warning when reviewed functions would be unreviewed.
  function attempt(fnId, kind, ref) {
    const p = proposal(fnId, kind, ref);
    if (isLeaf(fnId)) { commit(p.run()); return; }
    const impact = M.impactOf(state.index, state.mapping, fnId, p.domains);
    if (impact.reviewedAffected === 0) { commit(p.run()); return; }
    state.held = { fnId, kind, ref, view: state.view, ...impact };
    setHint("");
    render();
    const hold = $("wb-hold");
    if (hold) hold.focus({ preventScroll: false });
  }

  function applyHeld() {
    const h = state.held;
    if (!h) return;
    commit(proposal(h.fnId, h.kind, h.ref).run());
  }

  // The function an exception for this service names: its existing one, else the selected function.
  function serviceFunction(svcId) {
    const ex = state.mapping.serviceExceptions && state.mapping.serviceExceptions[svcId];
    return ex && ex.function ? ex.function : state.selected.id;
  }

  function setServiceDomains(svcId, refs) {
    if (!refs.length) { commit(M.clearException(state.index, state.mapping, svcId)); return; }
    commit(M.setException(state.index, state.mapping, svcId, serviceFunction(svcId), refs));
  }


  function confirmSelected() {
    const sel = state.selected;
    if (!sel || sel.kind !== "function") return;
    const e = M.effective(state.index, state.mapping, sel.id);
    if (e.reviewed) return;
    if (e.source === "unmapped") { setHint(NEEDS_DOMAIN); return; }
    commit(M.confirm(state.index, state.mapping, sel.id));
  }

  // ---- view helpers ------------------------------------------------------------------------

  const fnLabel = (id) => state.index.functions[id].label;
  const domainLabel = (ref) => (state.index.domains[ref] ? state.index.domains[ref].label : ref);
  const eff = (id) => M.effective(state.index, state.mapping, id);
  const entryOf = (id) => state.mapping.functions[id] || null;
  const isFlagged = (id) => !!(entryOf(id) && entryOf(id).flagged);
  const isLeaf = (id) => state.index.functions[id].children.length === 0;

  function idHtml(id) {
    return state.filters.showIds ? ` <span class="app-wb-id">${escapeHtml(id)}</span>` : "";
  }

  function domainChips(refs) {
    return refs.map((ref) => {
      const d = state.index.domains[ref];
      const colour = d ? ` style="--layer-colour:${escapeHtml(d.colour)}"` : "";
      return `<span class="app-wb-domain"><span class="app-wb-swatch"${colour} aria-hidden="true"></span>${escapeHtml(domainLabel(ref))}</span>`;
    }).join(" ");
  }

  // A domain on its own line: swatch and name, with "Layer › Sublayer" (or the layer alone) beneath.
  function domainBlock(ref) {
    const d = state.index.domains[ref];
    if (!d) return `<span class="app-wb-domain-block"><span class="app-wb-domain">${escapeHtml(ref)}</span></span>`;
    const where = d.sublayerLabel ? `${d.layerLabel} › ${d.sublayerLabel}` : d.layerLabel;
    return `<span class="app-wb-domain-block"><span class="app-wb-domain"><span class="app-wb-swatch" style="--layer-colour:${escapeHtml(d.colour)}" aria-hidden="true"></span>${escapeHtml(d.label)}</span>` +
      `<span class="app-wb-domain-block__path">${escapeHtml(where)}</span></span>`;
  }

  // The state marker: shape and words, never colour alone. Visually hidden text spells it out.
  function markerHtml(id) {
    const e = eff(id);
    const tick = e.reviewed ? ' <span class="app-wb-tick" aria-hidden="true">✓</span>' : "";
    const reviewedText = e.reviewed ? ", reviewed" : ", not reviewed";
    if (e.source === "own") {
      const shape = e.reviewed ? "solid" : "hollow";
      const words = e.reviewed ? "Mapped, reviewed" : "Mapped, not reviewed";
      return `<span class="app-wb-marker app-wb-marker--${shape}" aria-hidden="true"></span>` +
        `<span class="govuk-visually-hidden">${words}: </span>${domainChips(e.domains)}`;
    }
    if (e.source === "inherited") {
      return `<span class="app-wb-inherit" aria-hidden="true">↳</span>` +
        `<span class="govuk-visually-hidden">Inherited from ${escapeHtml(fnLabel(e.from))}${reviewedText}: </span>` +
        `${domainChips(e.domains)}${tick}`;
    }
    if (e.source === "none") {
      return `<span class="app-wb-nodomain">No domain</span>` +
        `<span class="govuk-visually-hidden">${reviewedText.slice(2)}</span>${tick}`;
    }
    return `<span class="app-wb-unmapped">Not mapped</span>` +
      `<span class="govuk-visually-hidden">${reviewedText.slice(2)}</span>${tick}`;
  }

  function matchesFilters(id) {
    const f = state.filters;
    const fn = state.index.functions[id];
    const e = eff(id);
    if (f.text) {
      const q = f.text.toLowerCase();
      if (!fn.label.toLowerCase().includes(q) && !id.includes(q)) return false;
    }
    if (f.notReviewed && e.reviewed) return false;
    if (f.gapsOnly && !(e.source === "unmapped" || e.source === "none")) return false;
    if (f.inheritedOnly && e.source !== "inherited") return false;
    if (f.flagged && !isFlagged(id)) return false;
    if (!f.showDiscontinued && fn.status === "Discontinued") return false;
    if (f.domain && !e.domains.includes(f.domain)) return false;
    return true;
  }

  // Visible set: every matching function plus the ancestors of matches, so context stays.
  function computeVisible() {
    const matches = new Set();
    const shown = new Set();
    for (const id of Object.keys(state.index.functions)) {
      if (matchesFilters(id)) {
        matches.add(id);
        shown.add(id);
        for (const a of state.index.ancestors(id)) shown.add(a);
      }
    }
    return { matches, shown };
  }

  const filtersActive = () => {
    const f = state.filters;
    return !!(f.text || f.notReviewed || f.gapsOnly || f.inheritedOnly || f.flagged || !f.showDiscontinued || f.domain);
  };

  // Rows in tree order that are on screen (shown and not hidden inside a collapsed group).
  function visibleRowIds() {
    const { shown } = computeVisible();
    const out = [];
    const walk = (id) => {
      if (!shown.has(id)) return;
      out.push(id);
      if (!isCollapsed(id)) for (const c of state.index.functions[id].children) walk(c);
    };
    for (const r of state.index.roots) walk(r);
    return out;
  }

  const isCollapsed = (id) => !filtersActive() && state.collapsed.has(id);

  function groupCounts(id) {
    let notReviewed = 0;
    let gaps = 0;
    for (const d of state.index.descendants(id)) {
      if (!isLeaf(d)) continue;
      const e = eff(d);
      if (!e.reviewed) notReviewed += 1;
      if (e.source === "unmapped" || e.source === "none") gaps += 1;
    }
    return { notReviewed, gaps };
  }

  // ---- rendering ---------------------------------------------------------------------------

  function renderTabs() {
    const tab = (view, label) =>
      `<button type="button" class="app-wb-tab" role="tab" id="wb-tab-${view}" aria-selected="${state.view === view}" aria-controls="wb-panel-${view}" ` +
      `tabindex="${state.view === view ? 0 : -1}" data-view="${view}">${label}</button>`;
    const el = $("wb-tabs");
    if (!el.children.length) el.innerHTML = tab("tree", "By function") + tab("domain", "By domain");
    // Update in place afterwards so a focused tab keeps focus.
    for (const view of ["tree", "domain"]) {
      const t = $(`wb-tab-${view}`);
      t.setAttribute("aria-selected", String(state.view === view));
      t.tabIndex = state.view === view ? 0 : -1;
    }
  }

  // Switching views drops any held edit: it belongs to the view that raised it.
  function setView(view) {
    state.held = null;
    state.view = view;
    render();
  }

  function renderStatus() {
    const p = M.progress(state.index, state.mapping);
    const dirty = isDirty();
    let html = `<p class="app-wb-progress"><strong>${p.reviewed} of ${p.total} functions reviewed</strong></p>` +
      `<p class="app-wb-progress__detail">${p.own} mapped directly · ${p.inherited} inherited · ${p.noDomain} no domain · ${p.unmapped} not mapped</p>`;
    if (p.discontinuedMapped) {
      html += `<p class="app-wb-progress__detail">${p.discontinuedMapped} discontinued still mapped</p>`;
    }
    if (dirty) html += `<p class="app-wb-progress__detail"><strong class="govuk-tag govuk-tag--yellow app-wb-unsaved">Changes not downloaded</strong></p>`;
    $("wb-status").innerHTML = html;
  }

  // The top-bar buttons never change, so they are built once: redrawing them would close an open
  // Export menu and drop focus.
  function buildActions() {
    $("wb-actions").innerHTML =
      '<div class="app-wb-export">' +
      '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" id="wb-export-btn" aria-expanded="false" aria-controls="wb-export-menu">Export</button>' +
      '<ul class="app-wb-menu" id="wb-export-menu" hidden>' +
      '<li><button type="button" class="app-wb-menu__item" data-top="download-json">Download JSON</button></li>' +
      '<li><button type="button" class="app-wb-menu__item" data-top="download-xlsx">Download XLSX</button></li></ul></div>' +
      '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" id="wb-load-btn" data-top="load">Load JSON</button>' +
      '<input class="govuk-visually-hidden" type="file" id="wb-load-input" accept="application/json,.json" tabindex="-1" aria-label="Choose a mapping JSON file to load">' +
      '<button type="button" class="govuk-button govuk-button--warning app-wb-button" id="wb-reset-btn" data-top="reset">Reset to baseline</button>';
  }

  function setMenu(open, { refocus = false } = {}) {
    $("wb-export-btn").setAttribute("aria-expanded", String(open));
    $("wb-export-menu").hidden = !open;
    if (!open && refocus) $("wb-export-btn").focus();
  }

  const menuOpen = () => !$("wb-export-menu").hidden;

  function renderConfirm() {
    const c = state.confirm;
    const el = $("wb-confirm");
    if (!c) { el.innerHTML = ""; return; }
    const text = c.kind === "load"
      ? `Replace your current draft with ${c.name}? ` +
        (c.savedVersion ? `This file was saved against LGAM taxonomy version ${c.savedVersion}. The workbench uses version ${state.data.meta.taxonomyVersion}. ` : "") +
        "Your draft is kept until you confirm." +
        (isDirty() ? " Changes you haven't downloaded will be lost." : "")
      : "Reset to the committed mapping? This discards every change in your draft.";
    const go = c.kind === "load"
      ? '<button type="button" class="govuk-button app-wb-button" data-top="confirm-yes">Replace draft</button>'
      : '<button type="button" class="govuk-button govuk-button--warning app-wb-button" data-top="confirm-yes">Reset to baseline</button>';
    el.innerHTML =
      '<div class="govuk-warning-text app-wb-hold" id="wb-confirm-box" tabindex="-1" role="alert">' +
      '<span class="govuk-warning-text__icon" aria-hidden="true">!</span>' +
      `<strong class="govuk-warning-text__text"><span class="govuk-visually-hidden">Warning</span>${escapeHtml(text)}</strong></div>` +
      `<div class="govuk-button-group app-wb-actions">${go}` +
      '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-top="confirm-cancel">Cancel</button></div>';
  }

  // ---- download, load, reset -----------------------------------------------------------------

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadRejected() {
    if (state.rejectedDraft === null) return;
    downloadBlob(new Blob([state.rejectedDraft], { type: "application/json" }), `lgam-workbench-rejected-draft-${localDate()}.json`);
    setHint("Downloaded the draft that couldn't be loaded.");
  }

  function downloadJson() {
    const text = M.serialise(state.mapping);
    downloadBlob(new Blob([text], { type: "application/json" }), JSON_FILE_NAME);
    state.savedSnapshot = text;
    renderStatus();
    setHint("Downloaded " + JSON_FILE_NAME + ".");
  }

  let excelJsLoading = null;
  function loadExcelJs() {
    if (window.ExcelJS) return Promise.resolve();
    if (excelJsLoading) return excelJsLoading;
    excelJsLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = EXCELJS_URL;
      s.integrity = EXCELJS_SRI;
      s.crossOrigin = "anonymous";
      s.onload = () => (window.ExcelJS ? resolve() : reject(new Error("ExcelJS missing")));
      s.onerror = () => { s.remove(); reject(new Error("ExcelJS failed to load")); };
      document.head.appendChild(s);
    }).catch((e) => { excelJsLoading = null; throw e; });
    return excelJsLoading;
  }

  const localDate = () => {
    const d = new Date();
    const two = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  };

  async function downloadXlsx() {
    setHint("Preparing the spreadsheet…");
    try {
      await loadExcelJs();
    } catch (e) {
      setHint("The spreadsheet library couldn't load. Check your connection and try again.");
      return;
    }
    try {
      const rows = M.exportRows(state.index, state.mapping, state.data);
      const book = new window.ExcelJS.Workbook();
      for (const sheet of M.SHEETS) {
        const ws = book.addWorksheet(sheet.name);
        ws.columns = sheet.columns.map((c) => ({
          header: c.header, key: c.key, width: c.width,
          ...(/Description$/.test(c.key) || c.key === "definition" ? { style: { alignment: { wrapText: true, vertical: "top" } } } : {}),
        }));
        const list = rows[sheet.name] || [];
        list.forEach((r) => ws.addRow(r));
        ws.getRow(1).font = { bold: true };
        ws.views = [{ state: "frozen", ySplit: 1 }];
        ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: list.length + 1, column: sheet.columns.length } };
      }
      const buffer = await book.xlsx.writeBuffer();
      downloadBlob(new Blob([buffer], { type: XLSX_MIME }), `lgam-esd-mapping-${localDate()}.xlsx`);
      setHint("Spreadsheet downloaded.");
    } catch (e) {
      setHint("The spreadsheet couldn't be built. Try again.");
    }
  }

  const clearLoadMessages = () => { state.messages = state.messages.filter((m) => !m.fromLoad); };

  async function onFileChosen(file) {
    state.confirm = null;
    state.loadError = null;
    clearLoadMessages();
    let text;
    try { text = await file.text(); } catch (e) { text = null; }
    const result = text === null
      ? { mapping: null, errors: ["The file couldn't be read."], warnings: [] }
      : parseSafely(() => M.parseMappingFile(text, state.index, state.data));
    if (!result.mapping) {
      state.loadError = { name: file.name, errors: result.errors };
      render();
      const box = $("wb-load-error");
      if (box) box.focus();
      return;
    }
    state.confirm = {
      kind: "load", name: file.name, mapping: result.mapping, warnings: result.warnings,
      updated: result.updatedServices || [], savedVersion: result.savedVersion,
    };
    render();
    $("wb-confirm-box").focus();
  }

  function startReset() {
    state.confirm = { kind: "reset" };
    state.loadError = null;
    render();
    $("wb-confirm-box").focus();
  }

  function applyConfirm() {
    const c = state.confirm;
    if (!c) return;
    state.confirm = null;
    state.loadError = null;
    clearLoadMessages();
    state.placing = null;
    if (c.kind === "load") {
      c.warnings.forEach((w) => state.messages.push({ kind: "banner", text: w, fromLoad: true }));
      if (c.updated.length) state.messages.push({ ...updatedServicesMessage(c.updated), fromLoad: true });
      state.savedSnapshot = M.serialise(c.mapping);
      commit(c.mapping);
      $("wb-load-btn").focus();
    } else {
      state.savedSnapshot = M.serialise(state.data.baseline);
      commit(state.data.baseline);
      $("wb-reset-btn").focus();
    }
  }

  function cancelConfirm() {
    const kind = state.confirm && state.confirm.kind;
    state.confirm = null;
    render();
    $(kind === "load" ? "wb-load-btn" : "wb-reset-btn").focus();
  }

  function onTopAction(el) {
    switch (el.dataset.top) {
      case "download-json": setMenu(false, { refocus: true }); downloadJson(); break;
      case "download-xlsx": setMenu(false, { refocus: true }); downloadXlsx(); break;
      case "download-rejected": downloadRejected(); break;
      case "load": $("wb-load-input").click(); break;
      case "reset": startReset(); break;
      case "confirm-yes": applyConfirm(); break;
      case "confirm-cancel": cancelConfirm(); break;
      default: break;
    }
  }

  function bindTop() {
    $("wb-export-btn").addEventListener("click", () => setMenu(!menuOpen()));
    const input = $("wb-load-input");
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      input.value = "";
      if (file) onFileChosen(file);
    });
    const onClick = (ev) => {
      const el = ev.target.closest("[data-top]");
      if (el) onTopAction(el);
    };
    $("wb-actions").addEventListener("click", onClick);
    $("wb-confirm").addEventListener("click", onClick);
    $("wb-messages").addEventListener("click", onClick);
    // Escape closes the menu from anywhere; arrows move between its items; leaving it closes it.
    $("wb-actions").addEventListener("keydown", (ev) => {
      if (!menuOpen()) return;
      const items = [...$("wb-export-menu").querySelectorAll("button")];
      const at = items.indexOf(document.activeElement);
      if (["Escape", "ArrowDown", "ArrowUp"].includes(ev.key)) ev.stopPropagation();
      if (ev.key === "Escape") { ev.preventDefault(); setMenu(false, { refocus: true }); }
      else if (ev.key === "ArrowDown") { ev.preventDefault(); items[(at + 1) % items.length].focus(); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); items[(at <= 0 ? items.length : at) - 1].focus(); }
    });
    $("wb-actions").addEventListener("focusout", (ev) => {
      if (menuOpen() && ev.relatedTarget && !$("wb-actions").querySelector(".app-wb-export").contains(ev.relatedTarget)) setMenu(false);
    });
    document.addEventListener("click", (ev) => {
      if (menuOpen() && !ev.target.closest(".app-wb-export")) setMenu(false);
    });
  }

  function renderMessages() {
    const parts = [];
    if (!state.storageOk) {
      parts.push(
        '<div class="govuk-warning-text"><span class="govuk-warning-text__icon" aria-hidden="true">!</span>' +
        '<strong class="govuk-warning-text__text"><span class="govuk-visually-hidden">Warning</span>' +
        "Drafts can't be saved in this browser. Download JSON to keep your work.</strong></div>");
    }
    if (state.loadError) {
      parts.push(
        '<div class="govuk-error-summary" id="wb-load-error" tabindex="-1"><div role="alert">' +
        '<h2 class="govuk-error-summary__title">The file couldn\'t be loaded</h2>' +
        '<div class="govuk-error-summary__body">' +
        `<p class="govuk-body">${escapeHtml(state.loadError.name)} was not loaded. Your draft has not changed.</p>` +
        `<ul class="govuk-list govuk-error-summary__list">${state.loadError.errors.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` +
        "</div></div></div>");
    }
    if (state.otherTab) {
      parts.push(
        '<div class="govuk-warning-text"><span class="govuk-warning-text__icon" aria-hidden="true">!</span>' +
        '<strong class="govuk-warning-text__text"><span class="govuk-visually-hidden">Warning</span>' +
        "This draft was changed in another tab. Reload the page to see the latest version. " +
        "Changes made here are no longer being saved.</strong></div>");
    }
    state.messages.forEach((m, i) => {
      const items = m.items && m.items.length
        ? `<ul class="govuk-list govuk-list--bullet">${m.items.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : "";
      if (m.kind === "warning") {
        parts.push(
          '<div class="govuk-warning-text"><span class="govuk-warning-text__icon" aria-hidden="true">!</span>' +
          `<strong class="govuk-warning-text__text"><span class="govuk-visually-hidden">Warning</span>${escapeHtml(m.text)}</strong></div>${items}` +
          (m.action ? `<p class="govuk-body"><button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-top="${m.action.top}">${escapeHtml(m.action.label)}</button></p>` : ""));
      } else {
        parts.push(
          `<div class="govuk-notification-banner" role="region" aria-labelledby="wb-banner-title-${i}">` +
          '<div class="govuk-notification-banner__header">' +
          `<h2 class="govuk-notification-banner__title" id="wb-banner-title-${i}">${escapeHtml(m.title || "Important")}</h2></div>` +
          `<div class="govuk-notification-banner__content"><p class="govuk-notification-banner__heading">${escapeHtml(m.text)}</p>${items}</div></div>`);
      }
    });
    $("wb-messages").innerHTML = parts.join("");
  }

  function treeNodeHtml(id, shown, matches) {
    if (!shown.has(id)) return "";
    const fn = state.index.functions[id];
    const hasKids = fn.children.length > 0;
    const collapsed = hasKids && isCollapsed(id);
    const selected = state.selected && state.selected.kind === "function" && state.selected.id === id;
    const tags = [];
    const discontinuedTag = fn.status === "Discontinued"
      ? '<strong class="govuk-tag govuk-tag--grey app-wb-tag">Discontinued</strong>' : "";
    if (isFlagged(id)) tags.push('<strong class="govuk-tag govuk-tag--orange app-wb-tag"><span aria-hidden="true">⚑ </span>Flagged</strong>');
    let counts = "";
    if (hasKids) {
      const c = groupCounts(id);
      counts = `<span class="app-wb-counts">${c.notReviewed} not reviewed · ${c.gaps} ${c.gaps === 1 ? "gap" : "gaps"}</span>`;
    }
    const context = !matches.has(id) ? " app-wb-node--context" : "";
    let html = `<li class="app-wb-item${hasKids ? " app-wb-item--group" : ""}">`;
    html += `<div class="app-wb-node${context}${selected ? " app-wb-node--selected" : ""}">`;
    if (hasKids) {
      const locked = filtersActive();
      html += `<button type="button" class="app-wb-toggle" data-toggle="${escapeHtml(id)}" aria-expanded="${!collapsed}" tabindex="-1"${locked ? " disabled" : ""}>` +
        `<span aria-hidden="true">${collapsed ? "▸" : "▾"}</span>` +
        `<span class="govuk-visually-hidden">${escapeHtml(fn.label)} group${locked ? " (expanded while filtering)" : ""}</span></button>`;
    } else {
      html += '<span class="app-wb-toggle app-wb-toggle--spacer" aria-hidden="true"></span>';
    }
    html += `<button type="button" class="app-wb-row" data-id="${escapeHtml(id)}" tabindex="-1"${selected ? ' aria-current="true"' : ""}>` +
      `<span class="app-wb-row__head"><span class="app-wb-row__label">${escapeHtml(fn.label)}${idHtml(id)}</span>${discontinuedTag}</span>` +
      `<span class="app-wb-row__state">${markerHtml(id)}</span>` +
      `${tags.length || counts ? `<span class="app-wb-row__extra">${counts}${tags.join(" ")}</span>` : ""}` +
      "</button></div>";
    if (hasKids && !collapsed) {
      html += `<ul class="app-wb-list">${fn.children.map((c) => treeNodeHtml(c, shown, matches)).join("")}</ul>`;
    }
    return html + "</li>";
  }

  function renderTree() {
    const { shown, matches } = computeVisible();
    const total = Object.keys(state.index.functions).length;
    $("wb-count").textContent = `Showing ${matches.size} of ${total} functions`;
    const treeEl = $("wb-tree");
    const hadFocus = treeEl.contains(document.activeElement);
    const focusId = hadFocus && document.activeElement.dataset ? document.activeElement.dataset : null;
    const scroll = treeEl.parentElement ? treeEl.parentElement.scrollTop : 0;
    if (!matches.size) {
      treeEl.innerHTML = '<p class="govuk-body app-wb-empty">No functions match these filters.</p>';
      return;
    }
    treeEl.innerHTML = `<ul class="app-wb-list app-wb-list--root">${state.index.roots.map((r) => treeNodeHtml(r, shown, matches)).join("")}</ul>`;
    if (treeEl.parentElement) treeEl.parentElement.scrollTop = scroll;
    // One tab stop for the whole list (arrow keys move within it): the selected row, else the first.
    const stop = treeEl.querySelector(".app-wb-row[aria-current]") || treeEl.querySelector(".app-wb-row");
    if (stop) stop.tabIndex = 0;
    // Redrawing replaces the focused button; put focus back on its twin, or, if a filter has
    // just hidden that row, on the next row down so the user keeps their place.
    if (focusId) {
      const sel = focusId.toggle ? `[data-toggle="${CSS.escape(focusId.toggle)}"]` : focusId.id ? `[data-id="${CSS.escape(focusId.id)}"]` : null;
      const again = (sel && treeEl.querySelector(sel)) || (focusId.id && rowNear(focusId.id, [...treeEl.querySelectorAll(".app-wb-row")]));
      if (again) again.focus({ preventScroll: true });
    }
  }

  const V = window.WorkbenchViews;

  // What the pane views read: state plus a few display helpers (rules stay in WorkbenchModel).
  let domainGroups = [];
  const ctx = {
    M, state, esc: escapeHtml, eff, fnLabel, domainLabel, domainChips, domainBlock, entryOf, isFlagged,
    needsDomain: NEEDS_DOMAIN,
    get groups() { return domainGroups; },
    // How many functions (any level) have each domain among their effective domains.
    domainCounts() {
      const counts = new Map();
      for (const id of Object.keys(state.index.functions)) {
        for (const ref of eff(id).domains) counts.set(ref, (counts.get(ref) || 0) + 1);
      }
      return counts;
    },
    // Descendants whose effective mapping comes straight from this function.
    inheritorCount(id) {
      return state.index.descendants(id).filter((d) => {
        const e = eff(d);
        return e.source === "inherited" && e.from === id;
      }).length;
    },
  };

  function buildDomainGroups() {
    domainGroups = state.data.taxonomy.map((layer) => {
      const sections = [];
      if (layer.domains.length) sections.push({ label: null, refs: layer.domains.map((d) => d.ref) });
      for (const sub of layer.sublayers || []) sections.push({ label: sub.label, refs: sub.domains.map((d) => d.ref) });
      return { id: layer.id, label: layer.label, colour: layer.colour, sections };
    });
  }

  function renderUnderstandPane() {
    const body = $("wb-understand-body");
    if (!state.selected) { body.innerHTML = '<p class="govuk-body app-wb-empty">Select a function to see what it covers</p>'; return; }
    body.innerHTML = V.understand(ctx);
  }

  function renderDecidePane() {
    const body = $("wb-decide-body");
    if (!state.selected) { body.innerHTML = '<p class="govuk-body app-wb-empty">Select a function to map it</p>'; return; }
    body.innerHTML = V.decide(ctx);
  }

  let domainShown = null; // the domain whose detail was last drawn
  function renderDomainView() {
    // The domain list and the selected domain's functions are long and replaced on every render;
    // keep the user's place in both (the detail restarts at the top for a different domain).
    const list = document.querySelector(".app-wb-dv__list");
    const detail = document.querySelector(".app-wb-dv__detail");
    const scroll = list ? list.scrollTop : 0;
    const detailScroll = detail && domainShown === state.domainSelected ? detail.scrollTop : 0;
    $("wb-panel-domain").innerHTML = V.domainView(ctx);
    document.querySelector(".app-wb-dv__list").scrollTop = scroll;
    document.querySelector(".app-wb-dv__detail").scrollTop = detailScroll;
    domainShown = state.domainSelected;
  }

  // Redrawing a pane replaces its controls: remember the focused control by its data-* values
  // (or id) and put focus back on its twin, or on the pane's heading if it is gone or disabled.
  function focusKey(container) {
    const a = document.activeElement;
    if (!a || a === container || !container.contains(a)) return null;
    const attrs = Object.entries(a.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join("");
    return attrs || (a.id ? `#${CSS.escape(a.id)}` : "");
  }

  function restoreFocus(container, key, fallback) {
    const again = key && container.querySelector(`${key}:not([disabled])`);
    (again || fallback || container).focus({ preventScroll: true });
  }

  const PANES = [
    ["wb-understand-body", "wb-subject", "wb-understand-heading"],
    ["wb-decide-body", "wb-placing-heading", "wb-decide-heading"],
    ["wb-panel-domain", "wb-dv-heading", "wb-panel-domain"],
  ];

  function render() {
    const keys = PANES.map(([id]) => focusKey($(id)));
    renderTabs();
    renderStatus();
    renderMessages();
    renderConfirm();
    $("wb-panel-tree").hidden = state.view !== "tree";
    $("wb-panel-domain").hidden = state.view !== "domain";
    renderTree();
    renderUnderstandPane();
    renderDecidePane();
    if (state.view === "domain") renderDomainView();
    else $("wb-panel-domain").innerHTML = ""; // no stale controls or duplicate ids while hidden
    PANES.forEach(([id, heading, fallback], n) => {
      if (keys[n] === null) return;
      restoreFocus($(id), keys[n], $(heading) || $(fallback));
    });
  }

  // ---- selection and keys ------------------------------------------------------------------

  // Every function in tree order, whether or not the filters show it. A function the filters have
  // just hidden (say, one that was confirmed under "Not reviewed") still has a place in this order.
  function allIdsInOrder() {
    const out = [];
    const walk = (id) => { out.push(id); state.index.functions[id].children.forEach(walk); };
    state.index.roots.forEach(walk);
    return out;
  }

  // The first of `rowEls` at or after `id` in tree order, else the last one.
  function rowNear(id, rowEls) {
    const rank = new Map(allIdsInOrder().map((f, i) => [f, i]));
    const pos = rank.get(id);
    return rowEls.find((el) => rank.get(el.dataset.id) >= pos) || rowEls[rowEls.length - 1] || null;
  }

  function select(id, { focusRow = false, focusSubject = false } = {}) {
    const changed = !state.selected || state.selected.id !== id;
    if (changed) {
      // Leaving a function ends service placement and drops any held edit.
      state.placing = null;
      state.held = null;
      state.showAllServices = false;
      state.showAllLegal = false;
    }
    state.selected = { kind: "function", id, fnId: id };
    setHint("");
    // Open any collapsed groups above the selection so its row exists.
    for (const a of state.index.ancestors(id)) state.collapsed.delete(a);
    render();
    // A different function starts at the top of both panes, not wherever the last one was left.
    if (changed) { $("wb-understand").scrollTop = 0; $("wb-decide").scrollTop = 0; }
    const row = $("wb-tree").querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (row) {
      if (focusRow) row.focus({ preventScroll: true });
      row.scrollIntoView({ block: "nearest" });
    }
    if (focusSubject && $("wb-subject")) $("wb-subject").focus({ preventScroll: true });
  }

  // Show a function from another view; clear filters that would hide its row.
  function gotoFunction(id) {
    state.held = null;
    state.view = "tree";
    if (!matchesFilters(id)) {
      $("wb-filters").reset();
      readFilters();
      setHint("Filters were cleared so that this function is shown.");
    }
    select(id, { focusRow: true });
  }

  function moveSelection(delta) {
    const rows = visibleRowIds();
    if (!rows.length) return;
    const at = state.selected ? rows.indexOf(state.selected.id) : -1;
    if (at !== -1) { select(rows[Math.min(rows.length - 1, Math.max(0, at + delta))], { focusRow: true }); return; }
    if (!state.selected) { select(rows[delta > 0 ? 0 : rows.length - 1], { focusRow: true }); return; }
    // The selection is hidden by a filter: step from where it sits in the tree.
    const rank = new Map(allIdsInOrder().map((f, i) => [f, i]));
    const pos = rank.get(state.selected.id);
    const after = rows.filter((r) => rank.get(r) > pos);
    const before = rows.filter((r) => rank.get(r) < pos);
    select(delta > 0 ? after[0] || rows[rows.length - 1] : before[before.length - 1] || rows[0], { focusRow: true });
  }

  // The next function that is not reviewed, after the selected one in tree order. Groups the user
  // has collapsed are included, and so is a selection the filters have since hidden.
  function nextUnreviewed() {
    const order = allIdsInOrder();
    const { shown } = computeVisible();
    const at = state.selected ? order.indexOf(state.selected.id) : -1;
    const after = order.slice(at + 1).concat(order.slice(0, at + 1));
    const hit = after.find((id) => shown.has(id) && isLeaf(id) && !eff(id).reviewed);
    if (hit) select(hit, { focusRow: true });
    else setHint(filtersActive() ? "No unreviewed functions match the current filters." : "Every function is reviewed.");
  }

  function typingTarget(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
  }

  // Collapse (←) or expand (→) the group whose row has focus; the toggle buttons are not tab stops.
  function toggleGroupFromKey(ev) {
    const id = ev.target.dataset.id;
    if (!state.index.functions[id].children.length || filtersActive()) return;
    const collapsed = state.collapsed.has(id);
    if (ev.key === "ArrowLeft" && !collapsed) state.collapsed.add(id);
    else if (ev.key === "ArrowRight" && collapsed) state.collapsed.delete(id);
    else return;
    ev.preventDefault();
    renderTree();
  }

  function onKeydown(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || typingTarget(ev.target) || state.view !== "tree") return;
    // Arrows move through the list only from the list (or from nowhere): elsewhere they scroll the pane.
    const inList = ev.target === document.body || $("wb-tree").contains(ev.target);
    if (ev.key === "ArrowDown" && inList) { ev.preventDefault(); moveSelection(1); }
    else if (ev.key === "ArrowUp" && inList) { ev.preventDefault(); moveSelection(-1); }
    else if ((ev.key === "ArrowLeft" || ev.key === "ArrowRight") && ev.target.classList && ev.target.classList.contains("app-wb-row")) toggleGroupFromKey(ev);
    else if (ev.key === "c" || ev.key === "C") {
      if (state.placing) setHint("Finish or cancel placing the service before confirming.");
      else confirmSelected();
    }
    else if (ev.key === "n" || ev.key === "N") { nextUnreviewed(); }
    else if (ev.key === "Enter" && ev.target.classList && ev.target.classList.contains("app-wb-row") && state.selected) {
      ev.preventDefault();
      focusDecidePane();
    }
  }

  // Land on the pane's own heading, never on a button: a second Enter must not edit the mapping.
  function focusDecidePane() {
    ($("wb-mapped-heading") || $("wb-placing-heading") || $("wb-decide-heading")).focus();
  }

  // ---- events ------------------------------------------------------------------------------

  function readFilters() {
    const form = $("wb-filters");
    const f = state.filters;
    f.text = form.elements.text.value.trim();
    f.domain = form.elements.domain.value || null;
    for (const k of ["notReviewed", "gapsOnly", "inheritedOnly", "flagged", "showDiscontinued", "showIds"]) {
      f[k] = form.elements[k].checked;
    }
  }

  function populateDomainSelect() {
    const select = $("wb-filter-domain");
    const groups = new Map();
    for (const ref of state.index.domainOrder) {
      const d = state.index.domains[ref];
      if (!groups.has(d.layerLabel)) groups.set(d.layerLabel, []);
      groups.get(d.layerLabel).push(`<option value="${escapeHtml(ref)}">${escapeHtml(d.label)}</option>`);
    }
    let html = '<option value="">Any domain</option>';
    for (const [layer, options] of groups) html += `<optgroup label="${escapeHtml(layer)}">${options.join("")}</optgroup>`;
    select.innerHTML = html;
  }

  // Every button in the understand and decide panes and the By domain view carries a
  // data-action; this is the one place they are turned into edits.
  function handleAction(el) {
    const { action, id, ref, fn } = el.dataset;
    const sel = state.selected;
    const fnId = sel && sel.id;
    switch (action) {
      case "confirm": {
        confirmSelected();
        // The button is now disabled and focus has fallen to the heading; carry on to the next step.
        const next = $("wb-decide-body").querySelector('[data-action="next"]');
        if (next && document.activeElement === $("wb-decide-heading")) next.focus();
        break;
      }
      case "no-domain": case "remove-mapping": attempt(fnId, "no-domain"); break;
      case "parent-default": attempt(fnId, "parent-default"); break;
      case "remove-domain": attempt(fnId, "remove", ref); break;
      case "assign": attempt(fnId, "assign", ref); break;
      case "unassign": attempt(fn, "unassign", ref); break;
      case "apply-hold": applyHeld(); break;
      case "cancel-hold": state.held = null; render(); break;
      case "next": nextUnreviewed(); break;
      case "keep-fn": commit(M.keepDiscontinued(state.index, state.mapping, "function", fnId)); break;
      case "remove-svc-mapping": commit(M.setException(state.index, state.mapping, id, serviceFunction(id), [])); break;
      case "placing-no-domain": commit(M.setException(state.index, state.mapping, state.placing, serviceFunction(state.placing), [])); break;
      case "keep-svc": commit(M.keepDiscontinued(state.index, state.mapping, "service", id)); break;
      case "select-fn": select(id, { focusSubject: true }); break;
      case "goto-fn": gotoFunction(id); break;
      case "toggle-services": state.showAllServices = !state.showAllServices; render(); break;
      case "toggle-legal": state.showAllLegal = !state.showAllLegal; render(); break;
      case "toggle-desc":
        if (state.expandedSvc.has(id)) state.expandedSvc.delete(id); else state.expandedSvc.add(id);
        render();
        break;
      case "place":
        state.placing = id;
        state.held = null;
        render();
        $("wb-placing-heading").focus();
        break;
      case "back": {
        const svc = state.placing;
        state.placing = null;
        render();
        const again = $("wb-understand-body").querySelector(`[data-action="place"][data-id="${CSS.escape(svc)}"]`);
        (again || $("wb-subject")).focus({ preventScroll: true });
        break;
      }
      case "clear-exception": commit(M.clearException(state.index, state.mapping, state.placing)); break;
      case "remove-exception": {
        const ex = state.mapping.serviceExceptions[state.placing];
        setServiceDomains(state.placing, ex.domains.filter((r) => r !== ref));
        break;
      }
      case "see-domain":
        state.domainSelected = ref;
        setView("domain");
        $("wb-dv-heading").focus();
        break;
      case "select-domain": state.domainSelected = ref; state.held = null; render(); break;
      case "toggle-layer": {
        if (state.openLayers.has(el.dataset.layer)) state.openLayers.delete(el.dataset.layer); else state.openLayers.add(el.dataset.layer);
        const open = state.openLayers.has(el.dataset.layer);
        el.setAttribute("aria-expanded", String(open));
        $(el.getAttribute("aria-controls")).hidden = !open;
        break;
      }
      default: break;
    }
  }

  function onDomainToggle(box) {
    const ref = box.dataset.ref;
    if (state.placing) {
      const ex = state.mapping.serviceExceptions && state.mapping.serviceExceptions[state.placing];
      const now = ex ? ex.domains : [];
      setServiceDomains(state.placing, box.checked ? [...now, ref] : now.filter((r) => r !== ref));
    } else {
      attempt(state.selected.id, box.checked ? "assign" : "remove", ref);
    }
  }

  function bindPanes() {
    const onClick = (ev) => {
      const el = ev.target.closest("[data-action]");
      if (el && !el.disabled && el.type !== "checkbox") {
        if (el.tagName === "A") ev.preventDefault();
        handleAction(el);
      }
    };
    for (const id of ["wb-understand-body", "wb-decide-body", "wb-panel-domain"]) $(id).addEventListener("click", onClick);

    const decide = $("wb-decide-body");
    decide.addEventListener("change", (ev) => {
      const t = ev.target;
      const sel = state.selected;
      if (t.dataset.action === "toggle-domain") onDomainToggle(t);
      else if (t.dataset.action === "flag") commit(M.setFlag(state.index, state.mapping, sel.id, t.checked));
      else if (t.id === "wb-note") commit(M.setNote(state.index, state.mapping, sel.id, t.value.trim()), { quiet: true });
    });
    decide.addEventListener("input", (ev) => {
      if (ev.target.id !== "wb-dfilter") return;
      state.domainFilter = ev.target.value;
      $("wb-dtree").innerHTML = V.domainTree(ctx);
    });

    $("wb-tabs").addEventListener("keydown", (ev) => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      setView(state.view === "tree" ? "domain" : "tree");
      $(`wb-tab-${state.view}`).focus();
    });
  }

  function bind() {
    const form = $("wb-filters");
    const onFilter = () => { readFilters(); setHint(""); renderTree(); };
    form.addEventListener("submit", (ev) => ev.preventDefault());
    // The filters are sticky inside the tree pane; keep the pane's scroll-padding as tall as they are,
    // so scrollIntoView never leaves a row underneath them.
    const pane = form.closest(".app-wb-pane--tree");
    const syncFilterHeight = () => {
      if (form.offsetHeight) pane.style.setProperty("--wb-filters-height", `${form.offsetHeight}px`);
    };
    if (window.ResizeObserver) new ResizeObserver(syncFilterHeight).observe(form);
    syncFilterHeight();
    form.addEventListener("input", onFilter);
    // The text box already redrew on every keystroke; redrawing again when it loses focus would
    // replace the row the user is clicking and swallow that click.
    form.addEventListener("change", (ev) => { if (ev.target.name !== "text") onFilter(); });

    $("wb-tree").addEventListener("click", (ev) => {
      const toggle = ev.target.closest("[data-toggle]");
      if (toggle) {
        if (filtersActive()) return;
        const id = toggle.dataset.toggle;
        if (state.collapsed.has(id)) state.collapsed.delete(id); else state.collapsed.add(id);
        renderTree();
        return;
      }
      const row = ev.target.closest("[data-id]");
      if (row) select(row.dataset.id, { focusRow: true });
    });

    bindPanes();

    $("wb-tabs").addEventListener("click", (ev) => {
      const tab = ev.target.closest("[data-view]");
      if (tab && !tab.disabled) { setView(tab.dataset.view); }
    });

    document.addEventListener("keydown", onKeydown);

    // Another tab wrote the draft: stop saving from this one rather than overwrite it.
    window.addEventListener("storage", (ev) => {
      if ((ev.key !== DRAFT_KEY && ev.key !== null) || state.otherTab) return;
      state.otherTab = true;
      renderMessages();
    });

    window.addEventListener("beforeunload", (ev) => {
      // With working storage the draft survives a close, so only warn when it can't.
      if ((!state.storageOk || state.otherTab) && isDirty()) { ev.preventDefault(); ev.returnValue = ""; }
    });
  }

  function init(data) {
    state.data = data;
    state.index = M.indexData(data);
    state.savedSnapshot = M.serialise(data.baseline);
    state.mapping = loadInitialMapping();
    $("wb-attribution").textContent = data.meta.attribution;
    buildDomainGroups();
    populateDomainSelect();
    buildActions();
    bindTop();
    bind();
    render();
  }

  return { init };
})();
