// The workbench mapping model: pure functions over the generated bundle (window.WORKBENCH_DATA)
// and a format 2.0 mapping. No DOM, no storage; every edit returns a new mapping.
const WorkbenchModel = (() => {
  const SCHEMA = "lgam-esd-mapping/2.0";
  const ENTRY_KEYS = ["function", "domains", "reviewed", "note", "flagged", "keep"];
  const NOT_A_MAPPING = "This isn't a workbench mapping file.";

  // Words that never count as a match between a function and a domain definition (sorted).
  const STOP_WORDS = new Set([
    "about", "after", "also", "and", "area", "areas", "authority", "been", "before", "being",
    "between", "both", "could", "council", "does", "each", "ensure", "ensures", "for", "from",
    "general", "have", "here", "in", "include", "includes", "including", "into", "local",
    "management", "more", "most", "much", "must", "of", "only", "other", "over", "people", "person",
    "provide", "provided", "provides", "provision", "same", "service", "services", "should", "some",
    "such", "support", "than", "that", "the", "their", "them", "then", "there", "these", "they",
    "this", "those", "through", "to", "under", "upon", "very", "were", "what", "when", "where",
    "which", "while", "will", "with", "within", "without", "would", "your",
  ]);

  const byNumber = (a, b) => Number(a) - Number(b);
  // IDs come from files and storage, so every ID-keyed lookup must ignore inherited properties
  // such as "constructor" and "toString".
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const get = (obj, key) => (obj && has(obj, key) ? obj[key] : undefined);
  const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

  // ---- index -------------------------------------------------------------------------------

  function indexData(data) {
    const domains = {};
    const domainOrder = [];
    for (const layer of data.taxonomy) {
      const add = (d, sublayer, colour) => {
        domains[d.ref] = {
          ref: d.ref, label: d.label, definition: d.definition || "", layerId: layer.id,
          layerLabel: layer.label, sublayerLabel: sublayer ? sublayer.label : null, colour,
        };
        domainOrder.push(d.ref);
      };
      for (const d of layer.domains) add(d, null, layer.colour);
      for (const s of layer.sublayers || []) for (const d of s.domains) add(d, s, s.colour);
    }
    const functions = data.functions;
    const ancestorCache = new Map();
    const descendantCache = new Map();
    const ancestors = (id) => {
      if (!ancestorCache.has(id)) {
        const out = [];
        const fn = get(functions, id);
        for (let p = fn && fn.parent; p; p = functions[p].parent) out.push(p);
        ancestorCache.set(id, out);
      }
      return ancestorCache.get(id).slice();
    };
    const descendants = (id) => {
      if (!descendantCache.has(id)) {
        const out = [];
        const fn = get(functions, id);
        for (const c of (fn && fn.children) || []) out.push(c, ...descendants(c));
        descendantCache.set(id, out);
      }
      return descendantCache.get(id).slice();
    };
    const leaves = Object.keys(functions).filter((id) => functions[id].children.length === 0);
    const roots = Object.keys(functions).filter((id) => !functions[id].parent);
    return {
      functions, services: data.services, legislation: data.legislation || {}, domains, domainOrder,
      leaves, roots, ancestors, descendants,
    };
  }

  // ---- effective mapping -------------------------------------------------------------------

  function effective(index, mapping, fnId) {
    const entry = get(mapping.functions, fnId);
    const reviewed = !!(entry && entry.reviewed === true);
    if (entry && Array.isArray(entry.domains)) {
      if (entry.domains.length === 0) return { domains: [], source: "none", from: null, reviewed };
      return { domains: entry.domains.slice(), source: "own", from: null, reviewed };
    }
    for (const a of index.ancestors(fnId)) {
      const ae = get(mapping.functions, a);
      if (ae && Array.isArray(ae.domains) && ae.domains.length) {
        return { domains: ae.domains.slice(), source: "inherited", from: a, reviewed };
      }
    }
    return { domains: [], source: "unmapped", from: null, reviewed };
  }

  function serviceEffective(index, mapping, svcId, fnId) {
    const ex = get(mapping.serviceExceptions, svcId);
    if (ex) {
      return { domains: (ex.domains || []).slice(), source: "exception", from: null, reviewed: ex.reviewed === true };
    }
    return effective(index, mapping, fnId);
  }

  // ---- edits -------------------------------------------------------------------------------

  function canonicalEntry(entry) {
    const out = {};
    for (const k of ENTRY_KEYS) {
      if (entry[k] !== undefined) out[k] = Array.isArray(entry[k]) ? entry[k].slice() : entry[k];
    }
    return out;
  }

  function isEmptyEntry(e) {
    return e.reviewed !== true && e.domains === undefined && !e.note && !e.flagged && !e.keep;
  }

  function copyMapping(mapping) {
    const copy = { ...mapping, functions: {}, serviceExceptions: {} };
    for (const [k, e] of Object.entries(mapping.functions)) copy.functions[k] = canonicalEntry(e);
    for (const [k, e] of Object.entries(mapping.serviceExceptions || {})) copy.serviceExceptions[k] = canonicalEntry(e);
    if (mapping.keptDiscontinuedServices) copy.keptDiscontinuedServices = mapping.keptDiscontinuedServices.slice();
    return copy;
  }

  // The one place function edits happen: apply `change` to a copy of the entry, tidy, then
  // unreview reviewed descendants whose effective domains changed.
  function editFunction(index, mapping, fnId, change) {
    const next = copyMapping(mapping);
    const entry = next.functions[fnId] || { reviewed: false };
    change(entry);
    let tidy = canonicalEntry(entry);
    // A function that ends up with no domains at all (nothing of its own, nothing inherited) is
    // not reviewed, whatever the edit was.
    next.functions[fnId] = tidy;
    if (effective(index, next, fnId).source === "unmapped") tidy = canonicalEntry({ ...tidy, reviewed: false });
    if (isEmptyEntry(tidy)) delete next.functions[fnId];
    else next.functions[fnId] = tidy;
    for (const d of index.descendants(fnId)) {
      const e = next.functions[d];
      if (!e || e.reviewed !== true) continue;
      const before = effective(index, mapping, d).domains;
      const after = effective(index, next, d).domains;
      if (before.join("\n") !== after.join("\n")) {
        e.reviewed = false;
        if (isEmptyEntry(e)) delete next.functions[d];
      }
    }
    return next;
  }

  const assignDomain = (index, mapping, fnId, ref) => editFunction(index, mapping, fnId, (e) => {
    const list = Array.isArray(e.domains) ? e.domains : [];
    e.domains = list.includes(ref) ? list : [...list, ref];
    e.reviewed = true;
  });

  // `review: false` is for an edit made without seeing the rest of the function's mapping.
  const removeDomain = (index, mapping, fnId, ref, { review = true } = {}) => editFunction(index, mapping, fnId, (e) => {
    const list = (Array.isArray(e.domains) ? e.domains : []).filter((r) => r !== ref);
    if (list.length) e.domains = list;
    else delete e.domains;
    e.reviewed = review;
  });

  const setNoDomain = (index, mapping, fnId) => editFunction(index, mapping, fnId, (e) => {
    e.domains = [];
    e.reviewed = true;
  });

  const useParentDefault = (index, mapping, fnId) => editFunction(index, mapping, fnId, (e) => {
    delete e.domains;
    e.reviewed = true;
  });

  const confirm = (index, mapping, fnId) => editFunction(index, mapping, fnId, (e) => {
    e.reviewed = true;
  });

  const setNote = (index, mapping, fnId, text) => editFunction(index, mapping, fnId, (e) => {
    if (text) e.note = text;
    else delete e.note;
  });

  const setFlag = (index, mapping, fnId, flagged) => editFunction(index, mapping, fnId, (e) => {
    if (flagged) e.flagged = true;
    else delete e.flagged;
  });

  function keepDiscontinued(index, mapping, kind, id) {
    if (kind === "function") return editFunction(index, mapping, id, (e) => { e.keep = true; });
    const next = copyMapping(mapping);
    const kept = new Set(next.keptDiscontinuedServices || []);
    kept.add(String(id));
    next.keptDiscontinuedServices = [...kept].sort(byNumber);
    return next;
  }

  function setException(index, mapping, svcId, fromFnId, refs) {
    const next = copyMapping(mapping);
    const old = next.serviceExceptions[svcId] || {};
    next.serviceExceptions[svcId] = canonicalEntry({ ...old, function: fromFnId, domains: refs.slice(), reviewed: true });
    return next;
  }

  function clearException(index, mapping, svcId) {
    const next = copyMapping(mapping);
    delete next.serviceExceptions[svcId];
    return next;
  }

  // What would change if fnId's own domains became newDomains ([] is "none", null is "inherit").
  function impactOf(index, mapping, fnId, newDomains) {
    const sim = copyMapping(mapping);
    const entry = sim.functions[fnId] || { reviewed: false };
    if (newDomains === null) delete entry.domains;
    else entry.domains = newDomains.slice();
    sim.functions[fnId] = entry;
    let affected = 0;
    let reviewedAffected = 0;
    for (const d of index.descendants(fnId)) {
      const before = effective(index, mapping, d);
      const after = effective(index, sim, d);
      if (before.domains.join("\n") === after.domains.join("\n")) continue;
      affected += 1;
      if (before.reviewed) reviewedAffected += 1;
    }
    return { affected, reviewedAffected };
  }

  // ---- progress ----------------------------------------------------------------------------

  // ESD tree order: depth first from the roots, following each function's children order.
  function treeOrder(index) {
    const out = [];
    const walk = (id) => { out.push(id); for (const c of index.functions[id].children) walk(c); };
    for (const r of index.roots) walk(r);
    return out;
  }

  // Discontinued functions and services that still have effective domains and are not marked
  // keep. A service counts once, using its first function that gives it domains.
  function discontinuedMappedItems(index, mapping) {
    const items = [];
    for (const id of treeOrder(index)) {
      if (index.functions[id].status !== "Discontinued") continue;
      const eff = effective(index, mapping, id);
      const entry = get(mapping.functions, id);
      if (eff.domains.length && !(entry && entry.keep)) items.push({ kind: "function", id, eff, fnId: id });
    }
    const kept = new Set(mapping.keptDiscontinuedServices || []);
    const ordered = new Set();
    for (const fid of treeOrder(index)) for (const sid of index.functions[fid].services) ordered.add(sid);
    for (const sid of Object.keys(index.services)) ordered.add(sid);
    for (const id of ordered) {
      const svc = get(index.services, id);
      if (!svc || svc.status !== "Discontinued" || kept.has(id)) continue;
      for (const f of svc.functions) {
        const eff = serviceEffective(index, mapping, id, f);
        if (eff.domains.length) { items.push({ kind: "service", id, eff, fnId: f }); break; }
      }
    }
    return items;
  }

  function progress(index, mapping) {
    const p = { total: 0, reviewed: 0, own: 0, inherited: 0, noDomain: 0, unmapped: 0, discontinuedMapped: 0 };
    const sourceCounter = { own: "own", inherited: "inherited", none: "noDomain", unmapped: "unmapped" };
    for (const id of index.leaves) {
      const eff = effective(index, mapping, id);
      p.total += 1;
      if (eff.reviewed) p.reviewed += 1;
      p[sourceCounter[eff.source]] += 1;
    }
    p.discontinuedMapped = discontinuedMappedItems(index, mapping).length;
    return p;
  }

  // ---- neighbours, suggestions and legal basis ---------------------------------------------

  const siblingIds = (index, fnId) => {
    const fn = get(index.functions, fnId);
    if (!fn) return [];
    const ids = fn.parent ? get(index.functions, fn.parent).children : index.roots;
    return ids.filter((id) => id !== fnId);
  };

  const orderOf = (index, ref) => {
    const i = index.domainOrder.indexOf(ref);
    return i < 0 ? Infinity : i;
  };

  function neighbours(index, mapping, fnId) {
    const fn = get(index.functions, fnId);
    const parent = fn && fn.parent ? { id: fn.parent, effective: effective(index, mapping, fn.parent) } : null;
    const byRef = new Map();
    const unmapped = [];
    for (const id of siblingIds(index, fnId)) {
      const eff = effective(index, mapping, id);
      if (eff.source === "unmapped" || eff.source === "none") unmapped.push(id);
      // Only a sibling's own domains are evidence; what it inherits is not.
      if (eff.source !== "own") continue;
      for (const ref of eff.domains) {
        if (!byRef.has(ref)) byRef.set(ref, []);
        byRef.get(ref).push({ id, reviewed: eff.reviewed });
      }
    }
    const groups = [...byRef].map(([ref, functions]) => ({ ref, functions }))
      .sort((a, b) => b.functions.length - a.functions.length || orderOf(index, a.ref) - orderOf(index, b.ref));
    return { parent, groups, unmapped };
  }

  const tokens = (text) => (String(text || "").toLowerCase().match(/\p{L}+/gu) || [])
    .filter((t) => t.length >= 4 && !STOP_WORDS.has(t));

  function neighbourReason(functions) {
    const n = functions.length;
    const u = functions.filter((f) => !f.reviewed).length;
    if (n === 1) return u ? "1 neighbour here, unreviewed" : "1 neighbour here";
    if (u === 0) return `${n} neighbours here`;
    if (u === n) return n === 2 ? "2 neighbours here, both unreviewed" : `${n} neighbours here, all unreviewed`;
    return `${n} neighbours here, ${u} unreviewed`;
  }

  function suggest(index, mapping, fnId, limit = 3) {
    const fn = get(index.functions, fnId);
    if (!fn) return [];
    const mine = new Set(effective(index, mapping, fnId).domains);
    const found = new Map();
    const slot = (ref) => {
      if (!found.has(ref)) found.set(ref, { ref, score: 0, neighbours: null, parent: null, words: null });
      return found.get(ref);
    };
    const nb = neighbours(index, mapping, fnId);
    for (const g of nb.groups) {
      if (mine.has(g.ref) || !has(index.domains, g.ref)) continue;
      const s = slot(g.ref);
      s.neighbours = neighbourReason(g.functions);
      for (const f of g.functions) s.score += f.reviewed ? 3 : 1;
    }
    if (nb.parent) {
      const pe = nb.parent.effective;
      const own = get(mapping.functions, nb.parent.id);
      const reviewed = !!(own && own.reviewed === true);
      for (const ref of pe.domains) {
        if (mine.has(ref) || !has(index.domains, ref)) continue;
        const s = slot(ref);
        s.score += reviewed ? 4 : 1.5;
        s.parent = reviewed ? "Its parent is mapped here" : "Its parent is mapped here (unreviewed)";
      }
    }
    const mineWords = new Set(tokens(fn.label));
    for (const sid of fn.services) {
      const svc = get(index.services, sid);
      if (svc) for (const t of [...tokens(svc.label), ...tokens(svc.description)]) mineWords.add(t);
    }
    for (const ref of index.domainOrder) {
      if (mine.has(ref)) continue;
      const d = index.domains[ref];
      const shared = [...new Set(tokens(`${d.label} ${d.definition}`))].filter((t) => mineWords.has(t));
      if (!shared.length) continue;
      const s = slot(ref);
      s.score += shared.length;
      s.words = `Shares words with the definition: ${shared.slice(0, 3).join(", ")}`;
    }
    return [...found.values()].filter((s) => s.score >= 1)
      .sort((a, b) => b.score - a.score || orderOf(index, a.ref) - orderOf(index, b.ref))
      .slice(0, limit)
      .map((s) => ({ ref: s.ref, reasons: [s.neighbours, s.parent, s.words].filter(Boolean) }));
  }

  function legalBasis(index, fnId) {
    const fn = get(index.functions, fnId);
    if (!fn) return [];
    const counts = new Map();
    for (const sid of fn.services) {
      const svc = get(index.services, sid);
      const cited = new Set(((svc && svc.legislation) || []).map((pair) => pair[0]));
      for (const id of cited) counts.set(id, (counts.get(id) || 0) + 1);
    }
    const rows = [];
    for (const [id, count] of counts) {
      const item = get(index.legislation, id);
      if (item) rows.push({ id, label: item.label, kind: item.kind, count, of: fn.services.length });
    }
    return rows.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "en-GB"));
  }

  // ---- spreadsheet export ------------------------------------------------------------------

  const col = (key, header, width) => ({ key, header, width });
  const FUNCTION_COLUMNS = [
    col("group", "Group", 30), col("level", "Level", 8), col("parent", "Parent", 40), col("id", "ID", 10),
    col("label", "Label", 40), col("status", "Status", 14), col("effectiveDomains", "Effective domains (joined)", 45),
    col("source", "Source", 12), col("reviewed", "Reviewed", 10), col("serviceCount", "Service count", 10),
    col("flagged", "Flagged", 10), col("note", "Note", 50),
  ];
  const SHEETS = [
    {
      name: "Mapping",
      columns: [
        col("layer", "Layer", 24), col("sublayer", "Sublayer", 28), col("domainRef", "Domain reference", 45),
        col("domainLabel", "Domain label", 40), col("group", "ESD top-level group", 30),
        col("functionId", "Function ID", 10), col("functionLabel", "Function label", 40),
        col("functionStatus", "Function status", 14), col("serviceId", "Service ID", 10),
        col("serviceLabel", "Service label", 40), col("serviceDescription", "Service description", 60),
        col("serviceStatus", "Service status", 14),
        col("howMapped", "How mapped", 30), col("reviewed", "Reviewed", 10), col("note", "Note", 50),
      ],
    },
    { name: "Functions", columns: FUNCTION_COLUMNS },
    { name: "Not reviewed", columns: FUNCTION_COLUMNS },
    { name: "Unmapped functions", columns: FUNCTION_COLUMNS },
    {
      name: "Discontinued still mapped",
      columns: [
        col("kind", "Kind", 10), col("id", "ID", 10), col("label", "Label", 40),
        col("serviceDescription", "Service description", 60), col("historyNote", "History note", 50),
        col("effectiveDomains", "Effective domains (joined)", 45), col("underFunctions", "Under functions", 50),
        col("howMapped", "How mapped", 30),
      ],
    },
    {
      name: "Domain summary",
      columns: [
        col("layer", "Layer", 24), col("sublayer", "Sublayer", 28), col("domainRef", "Domain reference", 45),
        col("domainLabel", "Domain label", 40), col("functionsMapped", "Functions mapped", 12),
        col("directlyMapped", "Directly mapped", 12), col("services", "Services", 12),
      ],
    },
    {
      name: "Services with no ESD function",
      columns: [
        col("id", "Service ID", 10), col("label", "Label", 40), col("serviceDescription", "Service description", 60),
        col("status", "Status", 14),
      ],
    },
    {
      name: "LGAM domains",
      columns: [
        col("layer", "Layer", 24), col("sublayer", "Sublayer", 28), col("domainRef", "Domain reference", 45),
        col("domainLabel", "Domain label", 40), col("definition", "Definition", 80),
      ],
    },
  ];

  const yesNo = (v) => (v ? "Yes" : "No");
  const SOURCE_NAMES = { own: "own", inherited: "inherited", none: "no domain", unmapped: "unmapped" };

  function exportRows(index, mapping, data) {
    const order = treeOrder(index);
    const labelOf = (id) => (has(index.functions, id) ? index.functions[id].label : "");
    const domainLabel = (ref) => (has(index.domains, ref) ? index.domains[ref].label : ref);
    const groupOf = (id) => {
      const up = index.ancestors(id);
      return labelOf(up.length ? up[up.length - 1] : id);
    };
    const howMapped = (eff) => {
      if (eff.source === "exception") return "exception";
      if (eff.source === "inherited") return `inherited from ${labelOf(eff.from)}`;
      return "own";
    };

    const functionRow = (id) => {
      const fn = index.functions[id];
      const eff = effective(index, mapping, id);
      const entry = get(mapping.functions, id) || {};
      return {
        group: groupOf(id), level: index.ancestors(id).length + 1, parent: fn.parent ? labelOf(fn.parent) : "",
        id, label: fn.label, status: fn.status || "", effectiveDomains: eff.domains.map(domainLabel).join("; "),
        source: SOURCE_NAMES[eff.source], reviewed: yesNo(eff.reviewed), serviceCount: fn.services.length,
        flagged: yesNo(entry.flagged === true), note: entry.note || "",
      };
    };

    const mappingRows = [];
    for (const id of order) {
      const fn = index.functions[id];
      const eff = effective(index, mapping, id);
      const entry = get(mapping.functions, id) || {};
      const base = (ref) => {
        const d = get(index.domains, ref);
        return {
          layer: d ? d.layerLabel : "", sublayer: d && d.sublayerLabel ? d.sublayerLabel : "", domainRef: ref,
          domainLabel: d ? d.label : "", group: groupOf(id), functionId: id, functionLabel: fn.label,
          functionStatus: fn.status || "", serviceId: "", serviceLabel: "", serviceDescription: "", serviceStatus: "",
        };
      };
      if (fn.services.length === 0) {
        for (const ref of eff.domains) {
          mappingRows.push({ ...base(ref), howMapped: howMapped(eff), reviewed: yesNo(eff.reviewed), note: entry.note || "" });
        }
        continue;
      }
      for (const sid of fn.services) {
        const svc = get(index.services, sid) || { label: "", status: "" };
        const seff = serviceEffective(index, mapping, sid, id);
        const ex = seff.source === "exception" ? get(mapping.serviceExceptions, sid) : null;
        for (const ref of seff.domains) {
          mappingRows.push({
            ...base(ref), serviceId: sid, serviceLabel: svc.label, serviceDescription: svc.description || "", serviceStatus: svc.status || "",
            howMapped: howMapped(seff), reviewed: yesNo(seff.reviewed), note: (ex ? ex.note : entry.note) || "",
          });
        }
      }
    }

    const functionRows = order.map(functionRow);
    const leafSet = new Set(index.leaves);
    const notReviewed = order.filter((id) => leafSet.has(id) && !effective(index, mapping, id).reviewed).map(functionRow);
    const unmapped = functionRows.filter((r) => r.source === "unmapped" || r.source === "no domain");

    const discontinued = discontinuedMappedItems(index, mapping).map(({ kind, id, eff, fnId }) => {
      const item = kind === "function" ? index.functions[id] : index.services[id];
      return {
        kind: kind === "function" ? "Function" : "Service", id, label: item.label,
        serviceDescription: kind === "service" ? item.description || "" : "",
        historyNote: item.historyNotes || "",
        effectiveDomains: eff.domains.map(domainLabel).join("; "),
        underFunctions: kind === "service" ? item.functions.map(labelOf).join("; ") : "",
        howMapped: howMapped(eff),
      };
    });

    const fnCount = new Map();
    const directCount = new Map();
    const svcCount = new Map();
    const bump = (m, ref) => m.set(ref, (m.get(ref) || 0) + 1);
    for (const id of order) {
      for (const ref of effective(index, mapping, id).domains) bump(fnCount, ref);
      const entry = get(mapping.functions, id);
      if (entry && Array.isArray(entry.domains)) for (const ref of new Set(entry.domains)) bump(directCount, ref);
    }
    for (const [sid, svc] of Object.entries(index.services)) {
      const refs = new Set();
      for (const f of svc.functions) for (const ref of serviceEffective(index, mapping, sid, f).domains) refs.add(ref);
      for (const ref of refs) bump(svcCount, ref);
    }
    const summary = index.domainOrder.map((ref) => {
      const d = index.domains[ref];
      return {
        layer: d.layerLabel, sublayer: d.sublayerLabel || "", domainRef: ref, domainLabel: d.label,
        functionsMapped: fnCount.get(ref) || 0, directlyMapped: directCount.get(ref) || 0, services: svcCount.get(ref) || 0,
      };
    });

    const orphans = (data.orphanServices || []).map(([id, label, status, description]) => ({
      id: String(id), label: label || "", serviceDescription: description || "", status: status || "",
    }));

    const domains = index.domainOrder.map((ref) => {
      const d = index.domains[ref];
      return { layer: d.layerLabel, sublayer: d.sublayerLabel || "", domainRef: ref, domainLabel: d.label, definition: d.definition || "" };
    });

    return {
      "Mapping": mappingRows, "Functions": functionRows, "Not reviewed": notReviewed,
      "Unmapped functions": unmapped, "Discontinued still mapped": discontinued,
      "Domain summary": summary, "Services with no ESD function": orphans, "LGAM domains": domains,
    };
  }

  // ---- file formats ------------------------------------------------------------------------

  const emptyMapping = (taxonomyVersion) => ({
    schema: SCHEMA, taxonomyVersion, functions: {}, serviceExceptions: {},
  });

  // Matches Python dump_mapping: indent 2, numeric key order, final newline.
  function serialise(mapping) {
    const sortedEntries = (obj) => {
      const out = {};
      for (const k of Object.keys(obj || {}).sort(byNumber)) out[k] = canonicalEntry(obj[k]);
      return out;
    };
    const out = {
      schema: mapping.schema, taxonomyVersion: mapping.taxonomyVersion,
      functions: sortedEntries(mapping.functions), serviceExceptions: sortedEntries(mapping.serviceExceptions),
    };
    if (mapping.keptDiscontinuedServices && mapping.keptDiscontinuedServices.length) {
      out.keptDiscontinuedServices = mapping.keptDiscontinuedServices.slice().sort(byNumber);
    }
    return JSON.stringify(out, null, 2) + "\n";
  }

  function checkEntry(label, entry, refs, problems, { needsDomains = false } = {}) {
    if (!isObject(entry)) { problems.push(`${label} is not an object`); return; }
    if ("domains" in entry) {
      if (!Array.isArray(entry.domains)) problems.push(`${label} has domains that are not a list`);
      else for (const ref of entry.domains) if (!refs.has(ref)) problems.push(`${label} uses unknown domain ${ref}`);
    } else if (needsDomains) problems.push(`${label} has no domains list`);
    if ("reviewed" in entry && typeof entry.reviewed !== "boolean") {
      problems.push(`${label} has a reviewed value that is not true or false`);
    }
  }

  // Mirrors validate_mapping in _build/workbench_data.py. An exception's `function` is for
  // information only, so a stale one is repaired by repairExceptions, not rejected here.
  function validateMapping(mapping, index) {
    const refs = new Set(index.domainOrder);
    const problems = [];
    if (mapping.schema !== SCHEMA) problems.push(`Schema is '${mapping.schema}', not '${SCHEMA}'`);
    if (!isObject(mapping.functions)) problems.push("Functions is not an object");
    if (mapping.serviceExceptions !== undefined && !isObject(mapping.serviceExceptions)) {
      problems.push("Service exceptions is not an object");
    }
    if (mapping.keptDiscontinuedServices !== undefined && !Array.isArray(mapping.keptDiscontinuedServices)) {
      problems.push("Kept services is not a list");
    }
    if (problems.length) return problems;
    for (const [fid, entry] of Object.entries(mapping.functions)) {
      if (!has(index.functions, fid)) problems.push(`Function ${fid} is not in the ESD hierarchy`);
      checkEntry(`Function ${fid}`, entry, refs, problems);
    }
    for (const [sid, entry] of Object.entries(mapping.serviceExceptions || {})) {
      if (!has(index.services, sid)) problems.push(`Service ${sid} is not in the ESD hierarchy`);
      checkEntry(`Service ${sid}`, entry, refs, problems, { needsDomains: true });
    }
    for (const sid of mapping.keptDiscontinuedServices || []) {
      if (!has(index.services, sid)) problems.push(`Kept service ${sid} is not in the ESD hierarchy`);
    }
    return problems;
  }

  // Points each exception at a function that still lists its service (the first, if the service
  // sits under two). Returns a copy and the services changed. Assumes the shape is valid.
  function repairExceptions(mapping, index) {
    const updated = [];
    const exceptions = {};
    for (const [sid, entry] of Object.entries(mapping.serviceExceptions || {})) {
      exceptions[sid] = entry;
      const svc = isObject(entry) ? get(index.services, sid) : undefined;
      if (!svc || entry.function === undefined || entry.function === null || svc.functions.includes(entry.function)) continue;
      exceptions[sid] = { ...entry, function: svc.functions[0] };
      updated.push({ id: sid, label: svc.label, from: String(entry.function), to: svc.functions[0] });
    }
    return { mapping: { ...mapping, serviceExceptions: exceptions }, updated };
  }

  // Old format: {mappings: {FG_*: {functions: [{function_id}]}}}. Labels and counts are ignored.
  function convertLegacy(legacy, index, data, errors) {
    const mapping = emptyMapping(data.meta.taxonomyVersion);
    if (!isObject(legacy.mappings)) { errors.push(NOT_A_MAPPING); return null; }
    const known = new Set(index.domainOrder);
    for (const [key, group] of Object.entries(legacy.mappings)) {
      const ref = get(data.legacyDomains, key);
      if (!ref) { errors.push(`Unknown legacy domain key ${key}`); continue; }
      if (!known.has(ref)) { errors.push(`Legacy domain ${key} maps to ${ref}, which is not in the taxonomy`); continue; }
      if (!isObject(group) || !Array.isArray(group.functions)) { errors.push(`Legacy domain ${key} has no list of functions`); continue; }
      for (const f of group.functions) {
        if (!isObject(f)) { errors.push(`Legacy domain ${key} has an entry that is not an object`); continue; }
        const id = String(f.function_id);
        if (!has(index.functions, id)) { errors.push(`Function ${id} is not in the ESD hierarchy`); continue; }
        const entry = get(mapping.functions, id) || (mapping.functions[id] = { domains: [], reviewed: false });
        if (!entry.domains.includes(ref)) entry.domains.push(ref);
      }
    }
    return mapping;
  }

  // Tidies a validated mapping into canonical shape (drops unknown keys, fixes key order).
  function normalise(mapping, data) {
    const out = emptyMapping(mapping.taxonomyVersion === undefined ? data.meta.taxonomyVersion : mapping.taxonomyVersion);
    for (const [k, e] of Object.entries(mapping.functions)) out.functions[k] = canonicalEntry(e);
    for (const [k, e] of Object.entries(mapping.serviceExceptions || {})) out.serviceExceptions[k] = canonicalEntry(e);
    if (mapping.keptDiscontinuedServices && mapping.keptDiscontinuedServices.length) {
      out.keptDiscontinuedServices = mapping.keptDiscontinuedServices.slice();
    }
    return out;
  }

  // `updatedServices`: exceptions whose function was repaired. `savedVersion`: the taxonomy version
  // the mapping was saved against when it differs (the returned mapping carries the current one).
  function finish(mapping, index, data, errors, warnings) {
    if (mapping && !errors.length) errors.push(...validateMapping(mapping, index));
    if (errors.length || !mapping) return { mapping: null, errors, warnings, updatedServices: [], savedVersion: null };
    const repaired = repairExceptions(mapping, index);
    const result = normalise(repaired.mapping, data);
    let savedVersion = null;
    if (result.taxonomyVersion !== data.meta.taxonomyVersion) {
      savedVersion = String(result.taxonomyVersion);
      warnings.push(`This mapping was saved against LGAM taxonomy version ${result.taxonomyVersion}. ` +
        `The workbench uses version ${data.meta.taxonomyVersion}.`);
      result.taxonomyVersion = data.meta.taxonomyVersion;
    }
    return { mapping: result, errors, warnings, updatedServices: repaired.updated, savedVersion };
  }

  function parseMappingFile(text, index, data) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { return { mapping: null, errors: ["The file isn't valid JSON."], warnings: [] }; }
    const errors = [];
    const warnings = [];
    if (!isObject(parsed)) return { mapping: null, errors: [NOT_A_MAPPING], warnings };
    let mapping;
    if (parsed.schema === SCHEMA) mapping = parsed;
    else if ("mappings" in parsed) mapping = convertLegacy(parsed, index, data, errors);
    else return { mapping: null, errors: [NOT_A_MAPPING], warnings };
    return finish(mapping, index, data, errors, warnings);
  }

  // The old localStorage draft ({timestamp, mappings}) and notes ({"<function id>": text}), as raw strings.
  function parseDraft(draftJson, notesJson, index, data) {
    if (draftJson == null && notesJson == null) return { mapping: null, errors: [], warnings: [] };
    const errors = [];
    const warnings = [];
    let mapping = emptyMapping(data.meta.taxonomyVersion);
    if (draftJson != null) {
      let draft;
      try { draft = JSON.parse(draftJson); } catch (e) { errors.push("The saved draft isn't valid JSON."); }
      if (!errors.length) mapping = isObject(draft) ? convertLegacy(draft, index, data, errors) : (errors.push(NOT_A_MAPPING), null);
    }
    if (notesJson != null && mapping) {
      let notes = null;
      try { notes = JSON.parse(notesJson); } catch (e) { warnings.push("The saved notes aren't valid JSON, so they were skipped."); }
      if (isObject(notes)) {
        for (const [id, text] of Object.entries(notes)) {
          if (typeof text !== "string" || !text) continue;
          if (!has(index.functions, id)) { warnings.push(`A note for function ${id} was skipped because it isn't in the ESD hierarchy.`); continue; }
          const entry = get(mapping.functions, id) || (mapping.functions[id] = { reviewed: false });
          entry.note = text;
          mapping.functions[id] = canonicalEntry(entry);
        }
      }
    }
    return finish(mapping, index, data, errors, warnings);
  }

  return {
    indexData, effective, serviceEffective,
    assignDomain, removeDomain, setNoDomain, useParentDefault, confirm,
    setException, clearException, setNote, setFlag, keepDiscontinued,
    impactOf, progress, SHEETS, exportRows, neighbours, suggest, legalBasis, emptyMapping, validateMapping, serialise, parseMappingFile, parseDraft,
  };
})();

if (typeof module !== "undefined") module.exports = WorkbenchModel; else window.WorkbenchModel = WorkbenchModel;
