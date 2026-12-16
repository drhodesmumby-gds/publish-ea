// The understand pane: what the selected function covers, its legal basis and where its
// neighbours went. Returns HTML only; every figure comes from WorkbenchModel through `c`
// (the context built in workbench.js). Events are wired in workbench.js via data-action.
window.WorkbenchViews = window.WorkbenchViews || {};
(() => {
  const SERVICES_SHOWN = 6;
  const LEGAL_SHOWN = 5;

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;

  function statusTag(status) {
    const colour = status === "Live" ? " govuk-tag--green" : status === "Discontinued" ? " govuk-tag--grey" : "";
    return `<strong class="govuk-tag${colour} app-wb-tag">${status}</strong>`;
  }

  // One line: the fixed ESD ancestors (buttons), then the function, with the status tag on the right.
  function headerHtml(c, id, fn) {
    const ancestors = c.state.index.ancestors(id).slice().reverse();
    const trail = ancestors.map((a) =>
      `<button type="button" class="app-wb-linkbutton app-wb-path__link" data-action="select-fn" data-id="${c.esc(a)}">${c.esc(c.fnLabel(a))}</button><span class="app-wb-path__sep" aria-hidden="true">›</span>`).join("");
    return '<div class="app-wb-pane-head">' +
      `<h3 class="govuk-heading-s app-wb-subject" id="wb-subject" tabindex="-1">${ancestors.length ? `<span class="govuk-visually-hidden">ESD path: </span>${trail}` : '<span class="app-wb-path__top">Top-level group</span> '}` +
      `<span class="govuk-visually-hidden">, function: </span><strong>${c.esc(fn.label)}</strong> <span class="app-wb-id">${c.esc(id)}</span></h3>${fn.status === "Discontinued" ? statusTag(fn.status) : ""}</div>`;
  }

  function discontinuedBanner(c, id) {
    const fn = c.state.index.functions[id];
    if (fn.status !== "Discontinued") return "";
    const e = c.eff(id);
    const entry = c.entryOf(id);
    const kept = !!(entry && entry.keep);
    let html = '<div class="govuk-inset-text app-wb-discontinued"><p class="govuk-body"><strong>This function is discontinued in ESD.</strong></p>';
    if (fn.historyNotes) html += `<p class="govuk-body-s">ESD history note: ${c.esc(fn.historyNotes)}</p>`;
    if (e.domains.length) {
      html += `<p class="govuk-body-s">It is still mapped to ${c.esc(e.domains.map(c.domainLabel).join(", "))}.</p>`;
      if (kept) html += '<p class="govuk-body"><strong>Kept, though discontinued.</strong></p>';
      else {
        html += '<div class="govuk-button-group app-wb-actions">' +
          '<button type="button" class="govuk-button govuk-button--warning app-wb-button" data-action="remove-mapping">Remove mapping</button>' +
          '<button type="button" class="govuk-button govuk-button--secondary app-wb-button" data-action="keep-fn">Keep</button></div>';
      }
    } else {
      html += '<p class="govuk-body-s">It has no domain mapping, so there is nothing to remove.</p>';
    }
    return html + "</div>";
  }

  // Duties and powers cited by one service, from the legislation lookup (no mapping rules here).
  function serviceKinds(c, svc) {
    let duties = 0;
    let powers = 0;
    for (const pair of svc.legislation || []) {
      const item = c.state.index.legislation[pair[0]];
      if (!item) continue;
      if (item.kind === "duty") duties += 1; else powers += 1;
    }
    return { duties, powers };
  }

  function howMapped(c, svcId, svc, fnId) {
    const { state, M } = c;
    const parts = [];
    const ex = state.mapping.serviceExceptions && state.mapping.serviceExceptions[svcId];
    if (ex) {
      const where = M.serviceEffective(state.index, state.mapping, svcId, fnId).domains.map(c.domainLabel);
      parts.push(`Placed elsewhere: ${where.length ? c.esc(where.join(", ")) : "no domain"}`);
    } else {
      parts.push("Inherits this function's mapping");
    }
    const others = svc.functions.filter((f) => f !== fnId && state.index.functions[f]);
    if (others.length) parts.push(`Also under ${others.map((f) => c.esc(c.fnLabel(f))).join(", ")}`);
    return parts;
  }

  function serviceHtml(c, svcId, fnId) {
    const { state } = c;
    const svc = state.index.services[svcId];
    if (!svc) return "";
    const open = state.expandedSvc.has(svcId);
    const { duties, powers } = serviceKinds(c, svc);
    const legal = [duties ? plural(duties, "duty", "duties") : "", powers ? plural(powers, "power") : ""].filter(Boolean).join(" · ");
    const hasEx = !!(state.mapping.serviceExceptions && state.mapping.serviceExceptions[svcId]);
    const placing = state.placing === svcId;
    const kept = (state.mapping.keptDiscontinuedServices || []).includes(svcId);
    let html = `<li class="app-wb-service${placing ? " app-wb-service--placing" : ""}">`;
    html += `<p class="app-wb-service__title"><strong>${c.esc(svc.label)}</strong> ${svc.status === "Discontinued" ? statusTag("Discontinued") : ""}</p>`;
    if (svc.description) {
      html += `<p class="app-wb-service__desc${open ? " app-wb-service__desc--open" : ""}" id="wb-svc-desc-${c.esc(svcId)}">${c.esc(svc.description)}</p>` +
        `<button type="button" class="app-wb-linkbutton" data-action="toggle-desc" data-id="${c.esc(svcId)}" aria-expanded="${open}" aria-controls="wb-svc-desc-${c.esc(svcId)}">` +
        `${open ? "Show less" : "Show more"}<span class="govuk-visually-hidden"> of the description of ${c.esc(svc.label)}</span></button>`;
    }
    html += `<p class="govuk-body-s app-wb-muted app-wb-service__meta">${legal || "No legislation cited"}</p>`;
    html += `<p class="govuk-body-s app-wb-muted app-wb-service__meta">${howMapped(c, svcId, svc, fnId).join(" · ")}</p>`;
    if (placing) {
      html += '<p class="govuk-body-s"><strong>Being placed now</strong> (see the decision pane)</p>';
    } else {
      html += '<div class="app-wb-service__actions">' +
        `<button type="button" class="govuk-button govuk-button--secondary app-wb-button app-wb-button--small" data-action="place" data-id="${c.esc(svcId)}">` +
        `${hasEx ? "Change placement" : "Place elsewhere"}<span class="govuk-visually-hidden"> for ${c.esc(svc.label)}</span></button>`;
      if (svc.status === "Discontinued" && !kept) {
        html += `<button type="button" class="govuk-button govuk-button--secondary app-wb-button app-wb-button--small" data-action="keep-svc" data-id="${c.esc(svcId)}">` +
          `Keep<span class="govuk-visually-hidden"> ${c.esc(svc.label)}, though discontinued</span></button>`;
      } else if (svc.status === "Discontinued") {
        html += '<span class="govuk-body-s">Kept, though discontinued</span>';
      }
      if (svc.status === "Discontinued" && c.M.serviceEffective(state.index, state.mapping, svcId, fnId).domains.length) {
        html += `<button type="button" class="govuk-button govuk-button--secondary app-wb-button app-wb-button--small" data-action="remove-svc-mapping" data-id="${c.esc(svcId)}">` +
          `Remove mapping<span class="govuk-visually-hidden"> for ${c.esc(svc.label)}</span></button>`;
      }
      html += "</div>";
    }
    return html + "</li>";
  }

  function coversHtml(c, id) {
    const fn = c.state.index.functions[id];
    const n = fn.services.length;
    let html = '<h4 class="govuk-heading-s app-wb-section">What it covers</h4>';
    if (!n) {
      html += '<p class="govuk-body-s app-wb-muted">This function has no services of its own.</p>';
      if (fn.children.length) {
        html += `<p class="govuk-body-s">Its ${plural(fn.children.length, "sub-function")}:</p><ul class="govuk-list govuk-list--bullet govuk-body-s">` +
          fn.children.map((k) => `<li><button type="button" class="app-wb-linkbutton" data-action="select-fn" data-id="${c.esc(k)}">${c.esc(c.fnLabel(k))}</button></li>`).join("") + "</ul>";
      }
      return html;
    }
    const all = c.state.showAllServices || n <= SERVICES_SHOWN;
    const shown = all ? fn.services : fn.services.slice(0, SERVICES_SHOWN);
    html += `<ul class="app-wb-services">${shown.map((s) => serviceHtml(c, s, id)).join("")}</ul>`;
    if (n > SERVICES_SHOWN) {
      html += `<button type="button" class="app-wb-linkbutton" data-action="toggle-services" aria-expanded="${all}">` +
        `${all ? `Show first ${SERVICES_SHOWN} services` : `Show all ${n} services`}</button>`;
    }
    return html;
  }

  function legalHtml(c, rows) {
    let html = '<h4 class="govuk-heading-s app-wb-section">Legal basis</h4>';
    if (!rows.length) return html + '<p class="govuk-body-s app-wb-muted">No legislation is cited by these services.</p>';
    const all = c.state.showAllLegal || rows.length <= LEGAL_SHOWN;
    const shown = all ? rows : rows.slice(0, LEGAL_SHOWN);
    html += '<ul class="app-wb-legal">';
    for (const r of shown) {
      const item = c.state.index.legislation[r.id];
      html += `<li class="app-wb-legal__item"><p class="app-wb-legal__title"><strong>${c.esc(r.label)}</strong> ` +
        `<strong class="govuk-tag govuk-tag--${r.kind === "duty" ? "blue" : "purple"} app-wb-tag">${r.kind === "duty" ? "Duty" : "Power"}</strong></p>` +
        `<p class="govuk-body-s app-wb-muted app-wb-legal__meta">cited by ${r.count} of ${plural(r.of, "service")}</p>`;
      if (item && item.description) {
        html += '<details class="govuk-details app-wb-details"><summary class="govuk-details__summary">' +
          `<span class="govuk-details__summary-text">Description<span class="govuk-visually-hidden"> of ${c.esc(r.label)}</span></span></summary>` +
          `<div class="govuk-details__text">${c.esc(item.description)}</div></details>`;
      }
      html += "</li>";
    }
    html += "</ul>";
    if (rows.length > LEGAL_SHOWN) {
      html += `<button type="button" class="app-wb-linkbutton" data-action="toggle-legal" aria-expanded="${all}">` +
        `${all ? `Show first ${LEGAL_SHOWN}` : `Show all ${rows.length}`}</button>`;
    }
    return html;
  }

  function neighboursHtml(c, id) {
    const { state, M } = c;
    const nb = M.neighbours(state.index, state.mapping, id);
    let html = '<h4 class="govuk-heading-s app-wb-section">Where its neighbours went</h4>';
    if (!nb.parent && !nb.groups.length && !nb.unmapped.length) return html + '<p class="govuk-body-s app-wb-muted">It has no siblings.</p>';
    const link = (fid) => `<button type="button" class="app-wb-linkbutton" data-action="select-fn" data-id="${c.esc(fid)}">${c.esc(c.fnLabel(fid))}</button>`;
    const row = (fid, lgam, reviewed, prefix) =>
      `<tr class="govuk-table__row"><td class="govuk-table__cell">${prefix || ""}${link(fid)}</td>` +
      `<td class="govuk-table__cell">${lgam}</td><td class="govuk-table__cell">${reviewed ? "Reviewed" : "Not reviewed"}</td></tr>`;
    const muted = (t) => `<span class="app-wb-muted">${t}</span>`;
    let body = "";
    if (nb.parent) {
      const pe = nb.parent.effective;
      body += row(nb.parent.id, pe.domains.length ? c.domainChips(pe.domains) : muted(pe.source === "none" ? "No domain" : "Not mapped"),
        pe.reviewed, '<span class="app-wb-muted">Parent: </span>');
    }
    for (const g of nb.groups) {
      for (const s of g.functions) body += row(s.id, c.domainChips([g.ref]), s.reviewed);
    }
    for (const sid of nb.unmapped) {
      const e = c.eff(sid);
      body += row(sid, muted(e.source === "none" ? "No domain" : "Not mapped"), e.reviewed);
    }
    return html + '<table class="govuk-table app-wb-table--compact"><caption class="govuk-table__caption govuk-visually-hidden">ESD neighbours and their LGAM domains</caption>' +
      '<thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">ESD function</th>' +
      '<th scope="col" class="govuk-table__header">LGAM domain</th><th scope="col" class="govuk-table__header">Review</th></tr></thead>' +
      `<tbody class="govuk-table__body">${body}</tbody></table>`;
  }

  window.WorkbenchViews.understand = (c) => {
    const { state, M } = c;
    const id = state.selected.id;
    const fn = state.index.functions[id];
    const rows = M.legalBasis(state.index, id);
    const duties = rows.filter((r) => r.kind === "duty").length;
    const powers = rows.length - duties;
    const facts = [plural(fn.services.length, "service")];
    if (duties) facts.push(plural(duties, "duty", "duties"));
    if (powers) facts.push(plural(powers, "power"));
    const domains = c.eff(id).domains.length;
    if (domains) facts.push(plural(domains, "domain"));
    let html = headerHtml(c, id, fn);
    if (fn.performedBy && fn.performedBy.length) html += `<p class="govuk-body-s app-wb-status"><span class="app-wb-muted">Performed by:</span> ${c.esc(fn.performedBy.join(", "))}</p>`;
    html += discontinuedBanner(c, id);
    html += `<p class="govuk-body-s app-wb-facts">${facts.join(" · ")}</p>`;
    html += coversHtml(c, id) + legalHtml(c, rows) + neighboursHtml(c, id);
    return html;
  };
})();
