// The By domain view: every LGAM domain with its function count on the left; the selected
// domain's functions and placed services on the right. HTML only; events live in workbench.js.
window.WorkbenchViews = window.WorkbenchViews || {};
(() => {
  const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;

  function listHtml(c) {
    const counts = c.domainCounts();
    const sel = c.state.domainSelected;
    let html = "";
    for (const layer of c.groups) {
      html += `<div class="app-wb-dv__layer" style="--layer-colour:${c.esc(layer.colour)}"><h3 class="govuk-heading-s app-wb-dv__layer-heading"><span class="app-wb-swatch" aria-hidden="true"></span> ${c.esc(layer.label)}</h3>`;
      for (const s of layer.sections) {
        if (s.label) html += `<h4 class="app-wb-sublayer">${c.esc(s.label)}</h4>`;
        html += '<ul class="app-wb-dv__domains">' + s.refs.map((ref) =>
          `<li><button type="button" class="app-wb-dv__domain" data-action="select-domain" data-ref="${c.esc(ref)}"${sel === ref ? ' aria-current="true"' : ""}>` +
          `<span>${c.esc(c.state.index.domains[ref].label)}</span><span class="app-wb-dv__count">${counts.get(ref) || 0}<span class="govuk-visually-hidden"> functions</span></span></button></li>`).join("") + "</ul>";
      }
      html += "</div>";
    }
    return html;
  }

  function howText(c, e) {
    return e.source === "own" ? "Own mapping" : `Inherited from ${c.fnLabel(e.from)}`;
  }

  function functionsHtml(c, ref) {
    const { state } = c;
    const rows = Object.keys(state.index.functions).filter((id) => c.eff(id).domains.includes(ref));
    let html = `<h3 class="govuk-heading-s app-wb-section">Functions (${rows.length})</h3>`;
    if (!rows.length) return html + '<p class="govuk-body-s app-wb-muted">No functions are mapped here.</p>';
    html += '<ul class="app-wb-dv__fns">';
    for (const id of rows) {
      const e = c.eff(id);
      const fn = state.index.functions[id];
      const away = fn.services.filter((s) => {
        const ex = state.mapping.serviceExceptions && state.mapping.serviceExceptions[s];
        return ex && !ex.domains.includes(ref);
      }).length;
      const bits = [howText(c, e), e.reviewed ? "Reviewed" : "Not reviewed", plural(fn.services.length, "service")];
      if (away) bits.push(`${plural(away, "service")} placed elsewhere`);
      html += '<li class="app-wb-dv__fn">' +
        `<button type="button" class="app-wb-linkbutton" data-action="goto-fn" data-id="${c.esc(id)}">${c.esc(fn.label)}<span class="govuk-visually-hidden">, open in the function tree</span></button>` +
        `<p class="govuk-body-s app-wb-muted app-wb-dv__meta">${c.esc(bits.join(" · "))}</p>`;
      if (e.source === "own") {
        html += `<button type="button" class="govuk-button govuk-button--secondary app-wb-button app-wb-button--small" data-action="unassign" data-fn="${c.esc(id)}" data-ref="${c.esc(ref)}">` +
          `Unassign<span class="govuk-visually-hidden"> ${c.esc(c.domainLabel(ref))} from ${c.esc(fn.label)}</span></button>`;
      }
      html += "</li>";
    }
    return html + "</ul>";
  }

  function placedHtml(c, ref) {
    const { state } = c;
    const ex = state.mapping.serviceExceptions || {};
    const ids = Object.keys(ex).filter((s) => ex[s].domains.includes(ref) && state.index.services[s]);
    let html = `<h3 class="govuk-heading-s app-wb-section">Services placed here (${ids.length})</h3>`;
    if (!ids.length) return html + '<p class="govuk-body-s app-wb-muted">No services have been placed here.</p>';
    html += '<ul class="app-wb-dv__fns">';
    for (const s of ids) {
      const from = ex[s].function;
      html += `<li class="app-wb-dv__fn"><strong>${c.esc(state.index.services[s].label)}</strong>`;
      if (state.index.functions[from]) {
        html += ` <span class="app-wb-muted">from</span> <button type="button" class="app-wb-linkbutton" data-action="goto-fn" data-id="${c.esc(from)}">${c.esc(c.fnLabel(from))}</button>`;
      }
      html += "</li>";
    }
    return html + "</ul>";
  }

  function detailHtml(c) {
    const { state } = c;
    const ref = state.domainSelected;
    if (!ref) return '<h2 class="govuk-heading-m" id="wb-dv-heading" tabindex="-1">Domain</h2><p class="govuk-body app-wb-empty">Select a domain to see its functions</p>';
    const d = state.index.domains[ref];
    return `<h2 class="govuk-heading-m" id="wb-dv-heading" tabindex="-1">${c.esc(d.label)}</h2>` +
      `<p class="govuk-body-s app-wb-muted app-wb-domain-block__path">${c.esc(d.sublayerLabel ? `${d.layerLabel} › ${d.sublayerLabel}` : d.layerLabel)}</p><p class="govuk-body">${c.esc(d.definition || "No definition.")}</p>` +
      window.WorkbenchViews.holdHtml(c) + functionsHtml(c, ref) + placedHtml(c, ref);
  }

  window.WorkbenchViews.domainView = (c) =>
    `<nav class="app-wb-pane app-wb-dv__list" aria-label="LGAM domains">${listHtml(c)}</nav>` +
    `<section class="app-wb-pane app-wb-dv__detail" aria-labelledby="wb-dv-heading">${detailHtml(c)}</section>`;
})();
