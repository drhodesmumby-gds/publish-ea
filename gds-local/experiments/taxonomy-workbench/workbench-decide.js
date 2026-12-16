// The decide pane: the effective mapping and its actions, suggestions, the LGAM domain tree,
// and the note, flag and next controls. HTML only; workbench.js handles the events.
// The same pane edits a service's exception while `state.placing` is set.
window.WorkbenchViews = window.WorkbenchViews || {};
(() => {
  const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;

  function sourceText(c, e) {
    const review = e.reviewed ? "Reviewed" : "Not reviewed";
    if (e.source === "own") return `Own mapping · ${review}`;
    if (e.source === "inherited") return `Inherited from ${c.fnLabel(e.from)} · ${review}`;
    if (e.source === "none") return `No domain · ${review}`;
    return "Not mapped";
  }

  function domainList(c, refs, removable, removeAction) {
    return `<ul class="app-wb-mapped">${refs.map((ref) => {
      const rm = removable
        ? `<button type="button" class="app-wb-linkbutton app-wb-linkbutton--small" data-action="${removeAction}" data-ref="${c.esc(ref)}">Remove<span class="govuk-visually-hidden"> ${c.esc(c.domainLabel(ref))}</span></button>`
        : "";
      return `<li>${c.domainBlock(ref)}${rm}</li>`;
    }).join("")}</ul>`;
  }

  // What the held edit does, so the warning says which change "Apply change" will make.
  function holdAction(c, h) {
    const fn = c.fnLabel(h.fnId);
    if (h.kind === "assign") return `Adding ${c.domainLabel(h.ref)} to ${fn}`;
    if (h.kind === "remove" || h.kind === "unassign") return `Removing ${c.domainLabel(h.ref)} from ${fn}`;
    if (h.kind === "no-domain") return `Setting ${fn} to no domain`;
    return `Using the parent's default for ${fn}`;
  }

  function holdHtml(c) {
    const h = c.state.held;
    if (!h || h.view !== c.state.view) return "";
    const n = h.affected;
    return '<div class="govuk-warning-text app-wb-hold" id="wb-hold" tabindex="-1" role="alert">' +
      '<span class="govuk-warning-text__icon" aria-hidden="true">!</span>' +
      '<strong class="govuk-warning-text__text"><span class="govuk-visually-hidden">Warning</span>' +
      `${c.esc(holdAction(c, h))} changes the mapping for ${plural(n, "function")} that inherit it. ` +
      `${h.reviewedAffected} of them ${h.reviewedAffected === 1 ? "is reviewed and will be" : "are reviewed and will be"} marked not reviewed.</strong></div>` +
      '<div class="govuk-button-group app-wb-actions">' +
      '<button type="button" class="govuk-button app-wb-button" data-action="apply-hold">Apply change</button>' +
      '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="cancel-hold">Cancel</button></div>';
  }

  // ---- the domain tree -----------------------------------------------------------------------

  function matchesFilter(c, ref, q) {
    if (!q) return true;
    const d = c.state.index.domains[ref];
    return d.label.toLowerCase().includes(q) || d.definition.toLowerCase().includes(q);
  }

  function domainItem(c, ref, ctx2) {
    const d = c.state.index.domains[ref];
    const n = c.domainCounts().get(ref) || 0;
    const hint = ctx2.hints.get(ref);
    const meta = [plural(n, "function")];
    if (hint) meta.push(plural(hint, "neighbour"));
    const key = ctx2.n++;
    return '<div class="app-wb-dom">' +
      '<div class="govuk-checkboxes__item">' +
      `<input class="govuk-checkboxes__input" id="wb-dom-${key}" type="checkbox" data-action="toggle-domain" data-ref="${c.esc(ref)}" aria-describedby="wb-ddef-${key}"${ctx2.checked.has(ref) ? " checked" : ""}>` +
      `<label class="govuk-label govuk-checkboxes__label" for="wb-dom-${key}">${c.esc(d.label)} <span class="app-wb-dom__meta">${meta.join(" · ")}</span></label></div>` +
      `<div class="app-wb-dom__detail" id="wb-ddef-${key}"><p class="govuk-body-s">${c.esc(d.definition || "No definition.")}</p>` +
      `<button type="button" class="app-wb-linkbutton" data-action="see-domain" data-ref="${c.esc(ref)}">See what's in it<span class="govuk-visually-hidden"> for ${c.esc(d.label)}</span></button></div></div>`;
  }

  // Inner HTML of #wb-dtree. `checked` and `hints` are built by the caller from the mode.
  function domainTree(c, checked, hints) {
    const { state } = c;
    const q = state.domainFilter.trim().toLowerCase();
    const ctx2 = { checked, hints, n: 0 };
    let matches = 0;
    let html = "";
    for (const layer of c.groups) {
      const sections = layer.sections
        .map((s) => ({ label: s.label, refs: s.refs.filter((r) => matchesFilter(c, r, q)) }))
        .filter((s) => s.refs.length);
      const count = sections.reduce((t, s) => t + s.refs.length, 0);
      if (q && !count) continue;
      matches += count;
      const open = q ? true : state.openLayers.has(layer.id);
      html += `<div class="app-wb-layer" style="--layer-colour:${c.esc(layer.colour)}">` +
        `<h4 class="app-wb-layer__heading"><button type="button" class="app-wb-layer__toggle" data-action="toggle-layer" data-layer="${c.esc(layer.id)}" ` +
        `aria-expanded="${open}" aria-controls="wb-layer-${c.esc(layer.id)}"${q ? " disabled" : ""}>` +
        `<span class="app-wb-swatch" aria-hidden="true"></span><span>${c.esc(layer.label)}</span> ` +
        `<span class="app-wb-muted">${plural(q ? count : layer.sections.reduce((t, s) => t + s.refs.length, 0), "domain")}</span></button></h4>` +
        `<div class="app-wb-layer__body govuk-checkboxes govuk-checkboxes--small" id="wb-layer-${c.esc(layer.id)}"${open ? "" : " hidden"}>`;
      for (const s of sections) {
        if (s.label) html += `<p class="app-wb-sublayer">${c.esc(s.label)}</p>`;
        html += s.refs.map((r) => domainItem(c, r, ctx2)).join("");
      }
      html += "</div></div>";
    }
    if (q) {
      html = `<p class="govuk-body-s app-wb-muted" role="status">${matches} of 86 domains match</p>` +
        (matches ? "" : '<p class="govuk-body-s">No domains match. Try a shorter word.</p>') + html;
    }
    return html;
  }

  function treeSection(c, checked, hints) {
    return '<h4 class="govuk-heading-s app-wb-section">All LGAM domains</h4>' +
      '<div class="govuk-form-group app-wb-dfilter"><label class="govuk-label" for="wb-dfilter">Filter domains</label>' +
      `<input class="govuk-input" id="wb-dfilter" type="search" autocomplete="off" spellcheck="false" value="${c.esc(c.state.domainFilter)}"></div>` +
      `<div id="wb-dtree">${domainTree(c, checked, hints)}</div>`;
  }

  function neighbourHints(c, fnId) {
    const hints = new Map();
    for (const g of c.M.neighbours(c.state.index, c.state.mapping, fnId).groups) hints.set(g.ref, g.functions.length);
    return hints;
  }

  // ---- the two modes ---------------------------------------------------------------------------

  function placingPane(c) {
    const { state, M } = c;
    const svcId = state.placing;
    const svc = state.index.services[svcId];
    const fnId = state.selected.id;
    const ex = state.mapping.serviceExceptions && state.mapping.serviceExceptions[svcId];
    const refs = ex ? ex.domains : [];
    let html = `<h3 class="govuk-heading-s app-wb-subject" id="wb-placing-heading" tabindex="-1">Placing ${c.esc(svc.label)}</h3>` +
      `<p class="govuk-body-s">Under ${c.esc(c.fnLabel(fnId))}. Placement replaces the function's mapping for this service wherever it appears.</p>`;
    html += '<h4 class="govuk-heading-s app-wb-section">Placed in</h4>';
    html += refs.length ? domainList(c, refs, true, "remove-exception")
      : ex ? '<p class="govuk-body"><strong>No domain</strong></p>'
        : `<p class="govuk-body-s app-wb-muted">Not placed elsewhere yet. It follows ${c.esc(c.fnLabel(fnId))}'s mapping.</p>`;
    html += '<div class="govuk-button-group app-wb-actions">' +
      `<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="placing-no-domain"${ex && !refs.length ? ' disabled aria-disabled="true"' : ""}>No domain</button>` +
      `<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="clear-exception"${ex ? "" : ' disabled aria-disabled="true"'}>Use the function's mapping</button>` +
      `<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="back">Back to ${c.esc(c.fnLabel(fnId))}</button></div>`;
    return html + treeSection(c, new Set(refs), neighbourHints(c, fnId));
  }

  function mappedPane(c) {
    const { state, M } = c;
    const id = state.selected.id;
    const fn = state.index.functions[id];
    const e = c.eff(id);
    const entry = c.entryOf(id);
    const own = e.source === "own" || e.source === "none";
    const needsDomain = e.source === "unmapped" && !e.reviewed;
    const parentDefault = state.index.ancestors(id).some((a) => {
      const pe = c.entryOf(a);
      return pe && Array.isArray(pe.domains) && pe.domains.length > 0;
    });
    let html = '<h3 class="govuk-heading-s app-wb-section" id="wb-mapped-heading" tabindex="-1">Mapped to</h3>';
    html += e.domains.length ? domainList(c, e.domains, e.source === "own", "remove-domain")
      : `<p class="govuk-body"><strong>${e.source === "none" ? "No domain" : "Not mapped"}</strong></p>`;
    html += `<p class="govuk-body-s app-wb-muted">${c.esc(sourceText(c, e))}</p>`;
    const kids = c.inheritorCount(id);
    if (fn.children.length) html += `<p class="govuk-body-s">${plural(kids, "function")} inherit${kids === 1 ? "s" : ""} this mapping.</p>`;
    if (needsDomain) html += `<p class="govuk-hint" id="wb-confirm-hint">${c.needsDomain}</p>`;
    html += '<div class="govuk-button-group app-wb-actions">' +
      `<button type="button" class="govuk-button app-wb-button" data-action="confirm"${e.reviewed || e.source === "unmapped" ? ' disabled aria-disabled="true"' : ""}${needsDomain ? ' aria-describedby="wb-confirm-hint"' : ""}>Confirm</button>` +
      '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="next">Next unreviewed <span aria-hidden="true">→</span></button></div>';
    html += '<div class="govuk-button-group app-wb-actions app-wb-actions--secondary"><span class="app-wb-muted">Or:</span>' +
      '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="no-domain">No domain</button>';
    if (own && parentDefault) {
      html += '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="parent-default">Use parent\'s default</button>';
    }
    html += "</div>";
    // The domain view shows its own copy; keep the id unique.
    if (state.view === "tree") html += holdHtml(c);

    html += '<h4 class="govuk-heading-s app-wb-section">Suggested</h4>';
    const suggestions = M.suggest(state.index, state.mapping, id);
    if (!suggestions.length) html += '<p class="govuk-body-s app-wb-muted">No suggestions for this function.</p>';
    else {
      html += `<ul class="app-wb-suggest">${suggestions.map((s) => {
        const d = state.index.domains[s.ref];
        return `<li class="app-wb-suggest__item"><p class="app-wb-suggest__title">${c.domainBlock(s.ref)}</p>` +
          `<ul class="govuk-list govuk-list--bullet govuk-body-s">${s.reasons.map((r) => `<li>${c.esc(r)}</li>`).join("")}</ul>` +
          `<button type="button" class="govuk-button govuk-button--secondary app-wb-button app-wb-button--small" data-action="assign" data-ref="${c.esc(s.ref)}">` +
          `Assign<span class="govuk-visually-hidden"> ${c.esc(d.label)}</span></button></li>`;
      }).join("")}</ul>`;
    }

    html += treeSection(c, new Set(entry && Array.isArray(entry.domains) ? entry.domains : []), neighbourHints(c, id));

    html += '<div class="govuk-form-group app-wb-note"><label class="govuk-label govuk-label--s" for="wb-note">Note</label>' +
      `<textarea class="govuk-textarea" id="wb-note" rows="3">${c.esc(entry && entry.note ? entry.note : "")}</textarea></div>` +
      '<div class="govuk-checkboxes govuk-checkboxes--small"><div class="govuk-checkboxes__item">' +
      `<input class="govuk-checkboxes__input" id="wb-flag" type="checkbox" data-action="flag"${c.isFlagged(id) ? " checked" : ""}>` +
      '<label class="govuk-label govuk-checkboxes__label" for="wb-flag">Flag to revisit</label></div></div>';
    return html;
  }

  window.WorkbenchViews.decide = (c) => (c.state.placing ? placingPane(c) : mappedPane(c));
  window.WorkbenchViews.domainTree = (c) => {
    const { state } = c;
    if (state.placing) {
      const ex = state.mapping.serviceExceptions && state.mapping.serviceExceptions[state.placing];
      return domainTree(c, new Set(ex ? ex.domains : []), neighbourHints(c, state.selected.id));
    }
    const entry = c.entryOf(state.selected.id);
    return domainTree(c, new Set(entry && Array.isArray(entry.domains) ? entry.domains : []), neighbourHints(c, state.selected.id));
  };
  window.WorkbenchViews.holdHtml = holdHtml;
})();
