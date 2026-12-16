const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const M = require("../../../experiments/taxonomy-workbench/workbench-model.js");
const { makeData, HOUSING, WASTE, PHONE } = require("./fixture.js");

const data = makeData();
const index = M.indexData(data);
const mk = (functions, extra) => ({ ...M.emptyMapping("1.0.0"), functions, ...(extra || {}) });
const own = (...domains) => ({ domains, reviewed: false });

test("indexData: functions, domains, leaves, ancestors and descendants", () => {
  assert.deepEqual(index.leaves.slice().sort(), ["130", "200", "46", "54", "60"]);
  assert.deepEqual(index.ancestors("130"), ["2", "1"]);
  assert.deepEqual(index.descendants("1").slice().sort(), ["130", "2", "46", "54", "60"]);
  assert.deepEqual(index.domainOrder, [HOUSING, WASTE, PHONE]);
  assert.equal(index.domains[PHONE].sublayerLabel, "Remote");
  assert.equal(index.domains[PHONE].colour, "#AA00AA");
  assert.equal(index.domains[HOUSING].sublayerLabel, null);
  assert.equal(index.domains[HOUSING].layerLabel, "Business Areas");
});

test('effective: own domains are "own"', () => {
  const r = M.effective(index, mk({ "54": own(HOUSING) }), "54");
  assert.deepEqual(r, { domains: [HOUSING], source: "own", from: null, reviewed: false });
});

test("effective: no entry inherits from the nearest mapped ancestor", () => {
  const r = M.effective(index, mk({ "1": own(HOUSING) }), "54");
  assert.equal(r.source, "inherited");
  assert.equal(r.from, "1");
  assert.deepEqual(r.domains, [HOUSING]);
  assert.equal(M.effective(index, mk({ "1": own(HOUSING), "2": own(WASTE) }), "130").from, "2");
});

test('effective: domains [] is "none" and does not inherit', () => {
  const r = M.effective(index, mk({ "1": own(HOUSING), "54": own() }), "54");
  assert.equal(r.source, "none");
  assert.deepEqual(r.domains, []);
});

test("effective: an ancestor with [] does not block inheritance", () => {
  const r = M.effective(index, mk({ "1": own(HOUSING), "2": own() }), "130");
  assert.equal(r.source, "inherited");
  assert.equal(r.from, "1");
});

test('effective: no mapped ancestor is "unmapped"', () => {
  const r = M.effective(index, mk({ "1": own(HOUSING) }), "200");
  assert.deepEqual(r, { domains: [], source: "unmapped", from: null, reviewed: false });
});

test("effective: reviewed reflects the function's own entry, not the ancestor's", () => {
  const m = mk({ "1": { domains: [HOUSING], reviewed: true } });
  assert.equal(M.effective(index, m, "54").reviewed, false);
  const m2 = mk({ "1": own(HOUSING), "54": { reviewed: true } });
  const r = M.effective(index, m2, "54");
  assert.equal(r.reviewed, true);
  assert.equal(r.source, "inherited");
});

test("serviceEffective: an exception replaces inherited domains wherever the service appears", () => {
  const m = mk({ "1": own(HOUSING) }, {
    serviceExceptions: { "330": { function: "46", domains: [PHONE], reviewed: true } },
  });
  for (const fnId of ["46", "130"]) {
    const r = M.serviceEffective(index, m, "330", fnId);
    assert.deepEqual(r, { domains: [PHONE], source: "exception", from: null, reviewed: true });
  }
  assert.equal(M.serviceEffective(index, m, "319", "54").source, "inherited");
});

test("edits: assignDomain marks the entry reviewed and leaves the input unchanged", () => {
  const before = mk({ "54": own(HOUSING) });
  const snapshot = JSON.stringify(before);
  const after = M.assignDomain(index, before, "54", WASTE);
  assert.equal(JSON.stringify(before), snapshot);
  assert.deepEqual(after.functions["54"], { domains: [HOUSING, WASTE], reviewed: true });
  assert.deepEqual(M.assignDomain(index, after, "54", WASTE).functions["54"].domains, [HOUSING, WASTE]);
});

test("edits: assignDomain on an inheriting function does not copy inherited domains", () => {
  const m = M.assignDomain(index, mk({ "1": own(HOUSING) }), "54", WASTE);
  assert.deepEqual(m.functions["54"].domains, [WASTE]);
});

test("edits: removing the last own domain returns to inheriting", () => {
  let m = M.assignDomain(index, mk({ "1": own(HOUSING) }), "54", WASTE);
  m = M.removeDomain(index, m, "54", WASTE);
  assert.equal("domains" in m.functions["54"], false);
  assert.equal(m.functions["54"].reviewed, true);
  assert.equal(M.effective(index, m, "54").source, "inherited");
});

test("edits: setNoDomain stores an explicit empty list", () => {
  const m = M.setNoDomain(index, mk({ "1": own(HOUSING) }), "54");
  assert.deepEqual(m.functions["54"], { domains: [], reviewed: true });
  assert.equal(M.effective(index, m, "54").source, "none");
});

test("edits: useParentDefault removes own domains but keeps note and flag", () => {
  const before = mk({ "1": own(WASTE), "54": { domains: [HOUSING], reviewed: false, note: "n", flagged: true } });
  const after = M.useParentDefault(index, before, "54");
  assert.deepEqual(after.functions["54"], { reviewed: true, note: "n", flagged: true });
  assert.deepEqual(before.functions["54"].domains, [HOUSING]);
});

test("edits: confirm on an inheriting function stores {reviewed: true} without domains", () => {
  const m = M.confirm(index, mk({ "1": own(HOUSING) }), "54");
  assert.deepEqual(m.functions["54"], { reviewed: true });
});

test("edits: setNote does not mark reviewed and an empty note removes it", () => {
  let m = M.setNote(index, mk({}), "54", "check");
  assert.deepEqual(m.functions["54"], { reviewed: false, note: "check" });
  m = M.setNote(index, m, "54", "");
  assert.deepEqual(m.functions, {});
});

test("edits: setFlag does not mark reviewed and false removes the flag", () => {
  let m = M.setFlag(index, mk({ "54": own(HOUSING) }), "54", true);
  assert.deepEqual(m.functions["54"], { domains: [HOUSING], reviewed: false, flagged: true });
  m = M.setFlag(index, m, "54", false);
  assert.deepEqual(m.functions["54"], { domains: [HOUSING], reviewed: false });
});

test("edits: empty entries are pruned", () => {
  const m = M.setFlag(index, M.setFlag(index, mk({}), "54", true), "54", false);
  assert.deepEqual(m.functions, {});
});

test("edits: entry keys are written in file order", () => {
  const m = M.setFlag(index, M.setNote(index, M.assignDomain(index, mk({}), "54", HOUSING), "54", "x"), "54", true);
  assert.deepEqual(Object.keys(m.functions["54"]), ["domains", "reviewed", "note", "flagged"]);
});

test("edits: changing a parent unreviews reviewed children whose effective mapping changes", () => {
  const m0 = mk({
    "1": own(HOUSING),
    "54": { reviewed: true },
    "46": { domains: [WASTE], reviewed: true },
  });
  const m1 = M.assignDomain(index, m0, "1", PHONE);
  assert.equal(M.effective(index, m1, "54").reviewed, false);
  assert.equal(m1.functions["54"], undefined); // nothing left in the entry, so it is pruned
  assert.equal(m1.functions["46"].reviewed, true);
  assert.equal(m1.functions["1"].reviewed, true);
  assert.equal(m0.functions["54"].reviewed, true);
});

test("edits: a reviewed child whose effective mapping is unchanged stays reviewed", () => {
  const m0 = mk({ "1": own(HOUSING), "54": { reviewed: true } });
  const m1 = M.confirm(index, m0, "1");
  assert.equal(m1.functions["54"].reviewed, true);
});

test("edits: setException and clearException", () => {
  let m = M.setException(index, mk({}), "330", "46", [PHONE]);
  assert.deepEqual(m.serviceExceptions["330"], { function: "46", domains: [PHONE], reviewed: true });
  m = M.clearException(index, m, "330");
  assert.deepEqual(m.serviceExceptions, {});
});

test("edits: keepDiscontinued records functions and services", () => {
  let m = M.keepDiscontinued(index, mk({}), "function", "60");
  assert.deepEqual(m.functions["60"], { reviewed: false, keep: true });
  m = M.keepDiscontinued(index, m, "service", "340");
  m = M.keepDiscontinued(index, m, "service", "340");
  m = M.keepDiscontinued(index, m, "service", "9");
  assert.deepEqual(m.keptDiscontinuedServices, ["9", "340"]);
});

test("impactOf counts affected and reviewed-affected descendants", () => {
  const m = mk({
    "1": own(HOUSING),
    "54": { reviewed: true },
    "46": { domains: [WASTE], reviewed: true },
    "130": { reviewed: false },
  });
  assert.deepEqual(M.impactOf(index, m, "1", [PHONE]), { affected: 4, reviewedAffected: 1 });
  assert.deepEqual(M.impactOf(index, m, "1", [HOUSING]), { affected: 0, reviewedAffected: 0 });
  assert.deepEqual(M.impactOf(index, m, "1", null), { affected: 4, reviewedAffected: 1 });
  assert.deepEqual(M.impactOf(index, m, "2", [WASTE]), { affected: 1, reviewedAffected: 0 });
  // [] on a parent does not block inheritance below it, so 130 keeps inheriting from 1.
  assert.deepEqual(M.impactOf(index, m, "2", []), { affected: 0, reviewedAffected: 0 });
  assert.equal(JSON.stringify(m.functions["1"]), JSON.stringify(own(HOUSING)));
});

test("progress counts leaves only", () => {
  const m = mk({
    "1": { domains: [HOUSING], reviewed: true },
    "46": { domains: [WASTE], reviewed: true },
    "130": { domains: [], reviewed: false },
    "54": { reviewed: false },
    "60": { domains: [], reviewed: false },
  });
  // 200 is a root leaf with nothing mapped above it. Service 340 under 54 is discontinued and inherits.
  assert.deepEqual(M.progress(index, m), {
    total: 5, reviewed: 1, own: 1, inherited: 1, noDomain: 2, unmapped: 1, discontinuedMapped: 1,
  });
});

test("progress counts discontinued items mapped and not kept", () => {
  const m = mk({ "1": own(HOUSING) });
  // Leaf 60 inherits; service 340 under 54 inherits.
  assert.equal(M.progress(index, m).discontinuedMapped, 2);
  const kf = M.keepDiscontinued(index, m, "function", "60");
  assert.equal(M.progress(index, kf).discontinuedMapped, 1);
  const ks = M.keepDiscontinued(index, kf, "service", "340");
  assert.equal(M.progress(index, ks).discontinuedMapped, 0);
});

test("progress counts a discontinued service once, and not when it has no domains", () => {
  const d = makeData();
  d.services["330"].status = "Discontinued";
  const idx = M.indexData(d);
  const m = mk({ "46": own(HOUSING), "130": own(WASTE) });
  assert.equal(M.progress(idx, m).discontinuedMapped, 1); // 330 sits under two mapped functions; 60 and 340 map to nothing
});

test("serialise round-trips through parseMappingFile", () => {
  let m = M.assignDomain(index, mk({}), "54", HOUSING);
  m = M.setNote(index, m, "54", "n");
  m = M.setException(index, m, "330", "46", [PHONE]);
  m = M.keepDiscontinued(index, m, "service", "340");
  const text = M.serialise(m);
  assert.ok(text.endsWith("}\n"));
  const r = M.parseMappingFile(text, index, data);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.mapping, m);
  assert.equal(M.serialise(r.mapping), text);
});

test("serialise orders keys and omits empty keptDiscontinuedServices", () => {
  const m = mk({ "54": { reviewed: true, domains: [HOUSING] }, "9": { reviewed: false, note: "a" }, "100": { reviewed: false, note: "b" } });
  const parsed = JSON.parse(M.serialise(m));
  assert.deepEqual(Object.keys(parsed), ["schema", "taxonomyVersion", "functions", "serviceExceptions"]);
  assert.deepEqual(Object.keys(parsed.functions), ["9", "54", "100"]);
  assert.deepEqual(Object.keys(parsed.functions["54"]), ["domains", "reviewed"]);
});

test("parseMappingFile converts the old format using data.legacyDomains, all unreviewed", () => {
  const old = JSON.stringify({
    metadata: {},
    mappings: { FG_Housing: { label: "Housing", functions: [{ function_id: "54", label: "x" }, { function_id: 46 }] },
                FG_Waste: { functions: [{ function_id: "54" }] } },
  });
  const r = M.parseMappingFile(old, index, data);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.mapping.functions, {
    "46": { domains: [HOUSING], reviewed: false },
    "54": { domains: [HOUSING, WASTE], reviewed: false },
  });
  assert.equal(r.mapping.schema, "lgam-esd-mapping/2.0");
});

test("parseMappingFile reports unknown legacy keys, bad JSON and foreign files", () => {
  const e1 = M.parseMappingFile(JSON.stringify({ mappings: { FG_Nope: { functions: [] } } }), index, data);
  assert.equal(e1.mapping, null);
  assert.ok(e1.errors.some((e) => e.includes("FG_Nope")));
  assert.deepEqual(M.parseMappingFile("{nope", index, data).errors, ["The file isn't valid JSON."]);
  assert.deepEqual(M.parseMappingFile('{"a":1}', index, data).errors, ["This isn't a workbench mapping file."]);
  assert.deepEqual(M.parseMappingFile("[]", index, data).errors, ["This isn't a workbench mapping file."]);
});

test("parseMappingFile rejects unknown references without partial load", () => {
  const bad = mk({ "54": { domains: ["business-areas/nope"], reviewed: false }, "999": { reviewed: true } });
  const r = M.parseMappingFile(JSON.stringify(bad), index, data);
  assert.equal(r.mapping, null);
  assert.ok(r.errors.some((e) => e.includes("business-areas/nope")));
  assert.ok(r.errors.some((e) => e.includes("999")));
});

test("parseMappingFile rejects bad exceptions and kept services", () => {
  const bad = mk({}, {
    serviceExceptions: { "319": { function: "54", domains: [HOUSING], reviewed: "yes" }, "777": { function: "1" } },
    keptDiscontinuedServices: ["888"],
  });
  const r = M.parseMappingFile(JSON.stringify(bad), index, data);
  assert.equal(r.mapping, null);
  assert.ok(r.errors.includes("Service 319 has a reviewed value that is not true or false"));
  assert.ok(r.errors.includes("Service 777 is not in the ESD hierarchy"));
  assert.ok(r.errors.includes("Service 777 has no domains list"));
  assert.ok(r.errors.includes("Kept service 888 is not in the ESD hierarchy"));
});

test("parseMappingFile warns on taxonomy version mismatch", () => {
  const r = M.parseMappingFile(JSON.stringify({ ...mk({}), taxonomyVersion: "0.9.0" }), index, data);
  assert.ok(r.mapping);
  assert.deepEqual(r.warnings, ["This mapping was saved against LGAM taxonomy version 0.9.0. The workbench uses version 1.0.0."]);
});

test("parseDraft converts the old draft and notes", () => {
  const draft = JSON.stringify({ timestamp: "t", mappings: { FG_Housing: { functions: [{ function_id: "54" }] } } });
  const r = M.parseDraft(draft, JSON.stringify({ "54": "check this" }), index, data);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.mapping.functions["54"], { domains: [HOUSING], reviewed: false, note: "check this" });
});

test("parseDraft handles missing parts, notes-only drafts and unknown note IDs", () => {
  assert.deepEqual(M.parseDraft(null, null, index, data), { mapping: null, errors: [], warnings: [] });
  const r = M.parseDraft(null, JSON.stringify({ "46": "hello", "999": "lost" }), index, data);
  assert.deepEqual(r.mapping.functions, { "46": { reviewed: false, note: "hello" } });
  assert.equal(r.warnings.length, 1);
  assert.ok(r.warnings[0].includes("999"));
});

test("parseMappingFile rejects prototype-named IDs", () => {
  const cases = {
    function: '{"schema":"lgam-esd-mapping/2.0","taxonomyVersion":"1.0.0","functions":{"constructor":{"reviewed":true},"__proto__":{"reviewed":true}},"serviceExceptions":{}}',
    service: '{"schema":"lgam-esd-mapping/2.0","taxonomyVersion":"1.0.0","functions":{},"serviceExceptions":{"toString":{"function":"46","domains":[],"reviewed":true}},"keptDiscontinuedServices":["constructor"]}',
    domain: '{"schema":"lgam-esd-mapping/2.0","taxonomyVersion":"1.0.0","functions":{"54":{"domains":["constructor","__proto__"],"reviewed":true}},"serviceExceptions":{}}',
  };
  const r1 = M.parseMappingFile(cases.function, index, data);
  assert.equal(r1.mapping, null);
  assert.ok(r1.errors.includes("Function constructor is not in the ESD hierarchy"));
  assert.ok(r1.errors.includes("Function __proto__ is not in the ESD hierarchy"));
  const r2 = M.parseMappingFile(cases.service, index, data);
  assert.equal(r2.mapping, null);
  assert.ok(r2.errors.includes("Service toString is not in the ESD hierarchy"));
  assert.ok(r2.errors.includes("Kept service constructor is not in the ESD hierarchy"));
  const r3 = M.parseMappingFile(cases.domain, index, data);
  assert.equal(r3.mapping, null);
  assert.ok(r3.errors.includes("Function 54 uses unknown domain constructor"));
  assert.ok(r3.errors.includes("Function 54 uses unknown domain __proto__"));
  const legacy = JSON.stringify({ mappings: { FG_Housing: { functions: [{ function_id: "constructor" }] }, constructor: { functions: [] } } });
  const r4 = M.parseMappingFile(legacy, index, data);
  assert.equal(r4.mapping, null);
  assert.ok(r4.errors.includes("Function constructor is not in the ESD hierarchy"));
  assert.ok(r4.errors.includes("Unknown legacy domain key constructor"));
  assert.equal(M.effective(index, M.emptyMapping("1.0.0"), "constructor").source, "unmapped");
});

test("parseDraft skips a note for a prototype-named function", () => {
  const r = M.parseDraft(null, '{"constructor":"hi","__proto__":"x","54":"ok"}', index, data);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(Object.keys(r.mapping.functions), ["54"]);
  assert.equal(r.warnings.length, 2);
  assert.ok(r.warnings.some((w) => w.includes("constructor")));
  assert.ok(r.warnings.some((w) => w.includes("__proto__")));
  assert.equal(Object.prototype.note, undefined);
  assert.equal(Object.note, undefined);
});

// ---- neighbours, suggestions, legal basis ------------------------------------------------

const CIVIC = "business-areas/civic";
const reviewedOwn = (...domains) => ({ domains, reviewed: true });

// The fixture plus a "civic" domain whose definition shares words with function 54, extra
// sibling functions under Admin, and a second legislation item cited by two services.
function richData(definition) {
  const d = makeData();
  d.taxonomy[0].domains.push({ ref: CIVIC, id: "civic", label: "Civic records", definition });
  return d;
}

test("indexData exposes legislation and roots, ignoring inherited properties", () => {
  assert.equal(index.legislation["799"].label, "Registration Act");
  assert.deepEqual(index.roots, ["1", "200"]);
});

test("neighbours groups siblings by effective domain and lists unmapped", () => {
  const m = mk({ "1": own(WASTE), "46": reviewedOwn(HOUSING), "2": own(HOUSING), "60": own() });
  const r = M.neighbours(index, m, "54");
  assert.equal(r.parent.id, "1");
  assert.deepEqual(r.parent.effective.domains, [WASTE]);
  assert.deepEqual(r.groups, [{ ref: HOUSING, functions: [{ id: "46", reviewed: true }, { id: "2", reviewed: false }] }]);
  assert.deepEqual(r.unmapped, ["60"]);
  const inherited = M.neighbours(index, mk({ "1": own(WASTE) }), "54");
  assert.deepEqual(inherited.groups, []);
  assert.deepEqual(inherited.unmapped, []);
});

test("neighbours: a sibling that only inherits is not evidence", () => {
  const m = mk({ "1": own(WASTE), "46": own(HOUSING) });
  const r = M.neighbours(index, m, "54");
  assert.deepEqual(r.groups, [{ ref: HOUSING, functions: [{ id: "46", reviewed: false }] }]);
  // WASTE is inherited from the parent, so it is not suggested; only HOUSING's one neighbour counts
  assert.deepEqual(M.suggest(index, m, "54").map((s) => [s.ref, s.reasons]), [[HOUSING, ["1 neighbour here, unreviewed"]]]);
});

test("neighbours orders groups by size then taxonomy order and excludes the function itself", () => {
  const m = mk({ "46": own(WASTE), "2": own(WASTE, HOUSING), "60": own(PHONE), "54": own(PHONE) });
  const r = M.neighbours(index, m, "54");
  assert.deepEqual(r.groups.map((g) => [g.ref, g.functions.length]), [[WASTE, 2], [HOUSING, 1], [PHONE, 1]]);
  assert.ok(r.groups.every((g) => g.functions.every((f) => f.id !== "54")));
});

test("neighbours treats the other roots as siblings of a root function", () => {
  const r = M.neighbours(index, mk({ "1": own(HOUSING) }), "200");
  assert.equal(r.parent, null);
  assert.deepEqual(r.groups, [{ ref: HOUSING, functions: [{ id: "1", reviewed: false }] }]);
  assert.deepEqual(r.unmapped, []);
  assert.deepEqual(M.neighbours(index, mk({}), "1").unmapped, ["200"]);
});

test("suggest ranks reviewed neighbours above unreviewed ones", () => {
  const m = mk({ "46": reviewedOwn(HOUSING), "2": own(WASTE), "60": own(WASTE) });
  const r = M.suggest(index, m, "54");
  assert.deepEqual(r.map((s) => s.ref), [HOUSING, WASTE]);
});

test("suggest reason copy", () => {
  const reasons = (m, id, idx) => M.suggest(idx || index, m, id || "54").map((s) => [s.ref, s.reasons]);
  assert.deepEqual(reasons(mk({ "46": reviewedOwn(HOUSING) })), [[HOUSING, ["1 neighbour here"]]]);
  assert.deepEqual(reasons(mk({ "46": own(HOUSING) })), [[HOUSING, ["1 neighbour here, unreviewed"]]]);
  assert.deepEqual(reasons(mk({ "46": own(HOUSING), "2": own(HOUSING) })),
    [[HOUSING, ["2 neighbours here, both unreviewed"]]]);
  assert.deepEqual(reasons(mk({ "46": reviewedOwn(HOUSING), "2": own(HOUSING) })),
    [[HOUSING, ["2 neighbours here, 1 unreviewed"]]]);
  assert.deepEqual(reasons(mk({ "46": reviewedOwn(HOUSING), "2": reviewedOwn(HOUSING) })),
    [[HOUSING, ["2 neighbours here"]]]);
  assert.deepEqual(reasons(mk({ "46": own(HOUSING), "2": own(HOUSING), "60": own(HOUSING) })),
    [[HOUSING, ["3 neighbours here, all unreviewed"]]]);
  assert.deepEqual(reasons(mk({ "1": reviewedOwn(WASTE), "46": own(WASTE), "2": own(WASTE), "60": own(WASTE), "54": own() })),
    [[WASTE, ["3 neighbours here, all unreviewed", "Its parent is mapped here"]]]);
  assert.deepEqual(reasons(mk({ "2": reviewedOwn(WASTE), "130": own() }), "130"), [[WASTE, ["Its parent is mapped here"]]]);
  assert.deepEqual(reasons(mk({ "2": own(WASTE), "130": own() }), "130"), [[WASTE, ["Its parent is mapped here (unreviewed)"]]]);
  assert.deepEqual(reasons(mk({ "1": own(WASTE) }), "200"), [[WASTE, ["1 neighbour here, unreviewed"]]]);
  assert.deepEqual(reasons(mk({ "1": own(WASTE), "46": own(WASTE), "54": own() })), [[WASTE, ["1 neighbour here, unreviewed", "Its parent is mapped here (unreviewed)"]]]);
  const rich = M.indexData(richData("Registration of births."));
  assert.deepEqual(reasons(mk({}), "54", rich), [[CIVIC, ["Shares words with the definition: registration, births"]]]);
});

test("suggest scores reviewed parents above unreviewed neighbours", () => {
  const top = M.suggest(index, mk({ "2": reviewedOwn(WASTE), "130": own() }), "130");
  assert.equal(top[0].ref, WASTE);
  const mixed = mk({ "1": own(HOUSING), "46": own(WASTE), "2": own(PHONE), "54": own() });
  assert.deepEqual(M.suggest(index, mixed, "54").map((s) => s.ref), [HOUSING, WASTE, PHONE]);
});

test("suggest ignores stop words", () => {
  const d = makeData();
  d.functions["54"].label = "Council services and local authority management";
  d.services["319"].description = "The provision of support for general services in the council";
  d.taxonomy[0].domains.push({ ref: CIVIC, id: "civic", label: "Civic",
    definition: "The services and council local authority management provision support general of for to in" });
  assert.deepEqual(M.suggest(M.indexData(d), mk({}), "54"), []);
});

test("suggest ignores common English words", () => {
  const d = makeData();
  d.functions["54"].label = "That this registration";
  d.taxonomy[0].domains.push({ ref: CIVIC, id: "civic", label: "Civic", definition: "That this and which with would" });
  assert.deepEqual(M.suggest(M.indexData(d), mk({}), "54"), []);
});

test("suggest lists words in definition order, at most three, from labels and descriptions", () => {
  const d = richData("Zebra inspections: registration, deaths, births and also trading.");
  d.services["321"].description = "Trading permits";
  const r = M.suggest(M.indexData(d), mk({}), "54");
  assert.deepEqual(r[0].reasons, ["Shares words with the definition: registration, deaths, births"]);
});

test("suggest excludes domains already mapped", () => {
  const m = mk({ "54": own(HOUSING), "46": reviewedOwn(HOUSING), "2": own(WASTE) });
  assert.deepEqual(M.suggest(index, m, "54").map((s) => s.ref), [WASTE]);
});

test("suggest never offers a domain the function inherits", () => {
  const inh = mk({ "1": own(HOUSING), "46": reviewedOwn(HOUSING), "2": own(WASTE) });
  assert.deepEqual(M.suggest(index, inh, "54").map((s) => s.ref), [WASTE]);
  assert.deepEqual(M.suggest(index, mk({ "1": own(HOUSING), "46": reviewedOwn(HOUSING) }), "54"), []);
});

test("suggest breaks ties by taxonomy order, honours the limit and drops weak scores", () => {
  const m = mk({ "46": own(WASTE), "2": own(HOUSING) });
  assert.deepEqual(M.suggest(index, m, "54").map((s) => s.ref), [HOUSING, WASTE]);
  assert.equal(M.suggest(index, m, "54", 1).length, 1);
  assert.deepEqual(M.suggest(index, mk({}), "54"), []);
  assert.deepEqual(M.suggest(index, mk({}), "constructor"), []);
});

test("legalBasis counts services citing each item", () => {
  const d = makeData();
  d.legislation["800"] = { label: "Births Act", kind: "power", status: "Live" };
  d.legislation["801"] = { label: "Another Act", kind: "duty", status: "Live" };
  d.services["319"].legislation = [["799", "r"], ["800", "a"]];
  d.services["321"].legislation = [["799", "a"], ["801", "r"]];
  d.services["340"].legislation = [["799", "r"], ["799", "a"]];
  const r = M.legalBasis(M.indexData(d), "54");
  assert.deepEqual(r, [
    { id: "799", label: "Registration Act", kind: "duty", count: 3, of: 3 },
    { id: "801", label: "Another Act", kind: "duty", count: 1, of: 3 },
    { id: "800", label: "Births Act", kind: "power", count: 1, of: 3 },
  ].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "en-GB")));
  assert.deepEqual(M.legalBasis(index, "1"), []);
  assert.deepEqual(M.legalBasis(index, "constructor"), []);
});

// ---- export rows ---------------------------------------------------------------------------

const SHEET_NAMES = ["Mapping", "Functions", "Not reviewed", "Unmapped functions",
  "Discontinued still mapped", "Domain summary", "Services with no ESD function", "LGAM domains"];

test("exportRows has a sheet per SHEETS entry with matching keys", () => {
  assert.deepEqual(M.SHEETS.map((s) => s.name), SHEET_NAMES);
  const m = mk({ "1": own(HOUSING), "46": reviewedOwn(WASTE) }, {
    serviceExceptions: { "330": { function: "46", domains: [PHONE], reviewed: true, note: "Phone only" } },
  });
  const rows = M.exportRows(index, m, data);
  assert.deepEqual(Object.keys(rows), SHEET_NAMES);
  for (const sheet of M.SHEETS) {
    const keys = sheet.columns.map((c) => c.key);
    for (const c of sheet.columns) assert.ok(c.header && c.width > 0);
    for (const row of rows[sheet.name]) {
      assert.deepEqual(Object.keys(row).sort(), [...keys].sort(), sheet.name);
      for (const v of Object.values(row)) assert.ok(typeof v === "string" || typeof v === "number", sheet.name);
    }
  }
});

test("exportRows Mapping carries the service description, blank for function-only rows", () => {
  const m = mk({ "1": own(HOUSING), "54": own(PHONE) });
  const rows = M.exportRows(index, m, data).Mapping;
  const births = rows.find((r) => r.serviceId === "319");
  assert.equal(births.serviceDescription, "Register a birth.");
  assert.equal(rows.find((r) => r.serviceId === "321").serviceDescription, "");
  const fnOnly = rows.find((r) => r.functionId === "1" && r.serviceId === "");
  assert.equal(fnOnly.serviceDescription, "");
});

test("exportRows Discontinued still mapped gives service rows a description and function rows none", () => {
  const m = mk({ "1": own(HOUSING), "54": own(PHONE) });
  const rows = M.exportRows(index, m, data)["Discontinued still mapped"];
  const svc = rows.find((r) => r.kind === "Service");
  const fn = rows.find((r) => r.kind === "Function");
  assert.equal(svc.serviceDescription, "Retired service.");
  assert.equal(fn.serviceDescription, "");
});

test("exportRows Services with no ESD function carries the description", () => {
  const rows = M.exportRows(index, mk({}), data)["Services with no ESD function"];
  assert.equal(rows.find((r) => r.id === "900").serviceDescription, "Orphan description.");
  assert.equal(rows.find((r) => r.id === "901").serviceDescription, "");
});

test("exportRows LGAM domains lists every domain once, in taxonomy order, with its definition", () => {
  const rows = M.exportRows(index, mk({}), data)["LGAM domains"];
  assert.deepEqual(rows.map((r) => r.domainRef), index.domainOrder);
  for (const r of rows) {
    assert.deepEqual(Object.keys(r).sort(), ["definition", "domainLabel", "domainRef", "layer", "sublayer"]);
  }
  const phone = rows.find((r) => r.domainRef === PHONE);
  assert.deepEqual(phone, { layer: "Public Channels", sublayer: "Remote", domainRef: PHONE, domainLabel: "Phone", definition: "Calls." });
  assert.equal(rows.find((r) => r.domainRef === HOUSING).sublayer, "");
});

test("exportRows Mapping has one row per domain x function x service", () => {
  const m = mk({ "1": { domains: [HOUSING, WASTE], reviewed: true, note: "Top" }, "54": own(PHONE) });
  const rows = M.exportRows(index, m, data).Mapping;
  const key = (r) => [r.domainRef, r.functionId, r.serviceId, r.howMapped, r.reviewed, r.note].join("|");
  assert.deepEqual(rows.map(key), [
    `${HOUSING}|1||own|Yes|Top`, `${WASTE}|1||own|Yes|Top`,
    `${PHONE}|54|319|own|No|`, `${PHONE}|54|321|own|No|`, `${PHONE}|54|340|own|No|`,
    `${HOUSING}|46|330|inherited from Admin|No|`, `${WASTE}|46|330|inherited from Admin|No|`,
    `${HOUSING}|2||inherited from Admin|No|`, `${WASTE}|2||inherited from Admin|No|`,
    `${HOUSING}|130|330|inherited from Admin|No|`, `${WASTE}|130|330|inherited from Admin|No|`,
    `${HOUSING}|60||inherited from Admin|No|`, `${WASTE}|60||inherited from Admin|No|`,
  ]);
  const r = rows[2];
  assert.equal(r.layer, "Public Channels");
  assert.equal(r.sublayer, "Remote");
  assert.equal(r.domainLabel, "Phone");
  assert.equal(r.group, "Admin");
  assert.equal(r.functionLabel, "Registration");
  assert.equal(r.serviceLabel, "Births");
  assert.equal(rows[0].sublayer, "");
});

test("exportRows a mapped function with no services gives one row with blank service columns", () => {
  const m = mk({ "200": own(WASTE) });
  const rows = M.exportRows(index, m, data).Mapping;
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].serviceId, rows[0].serviceLabel, rows[0].serviceStatus], ["", "", ""]);
  assert.equal(rows[0].functionId, "200");
  assert.equal(rows[0].group, "Other");
});

test("exportRows lists a shared service's exception under both functions", () => {
  const m = mk({ "1": own(HOUSING) }, {
    serviceExceptions: { "330": { function: "46", domains: [PHONE], reviewed: true, note: "Phone only" } },
  });
  const rows = M.exportRows(index, m, data).Mapping.filter((r) => r.serviceId === "330");
  assert.deepEqual(rows.map((r) => [r.functionId, r.domainRef, r.howMapped, r.reviewed, r.note]), [
    ["46", PHONE, "exception", "Yes", "Phone only"],
    ["130", PHONE, "exception", "Yes", "Phone only"],
  ]);
});

test("exportRows Functions covers every level in ESD tree order", () => {
  const m = mk({ "1": own(HOUSING), "130": { domains: [], reviewed: true, flagged: true, note: "Check" } });
  const rows = M.exportRows(index, m, data).Functions;
  assert.deepEqual(rows.map((r) => r.id), ["1", "54", "46", "2", "130", "60", "200"]);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.deepEqual([byId["1"].level, byId["130"].level, byId["1"].parent, byId["130"].parent, byId["130"].group], [1, 3, "", "Fire safety", "Admin"]);
  assert.deepEqual([byId["1"].source, byId["54"].source, byId["130"].source, byId["200"].source], ["own", "inherited", "no domain", "unmapped"]);
  assert.equal(byId["54"].effectiveDomains, "Housing");
  assert.equal(byId["130"].reviewed, "Yes");
  assert.equal(byId["130"].flagged, "Yes");
  assert.equal(byId["130"].note, "Check");
  assert.equal(byId["54"].serviceCount, 3);
  assert.equal(M.exportRows(index, mk({ "1": own(HOUSING, WASTE) }), data).Functions[0].effectiveDomains, "Housing; Waste");
});

test("exportRows Not reviewed lists unreviewed leaves, Unmapped lists unmapped and no-domain functions", () => {
  const m = mk({ "1": own(HOUSING), "54": reviewedOwn(WASTE), "130": { domains: [], reviewed: false } });
  const rows = M.exportRows(index, m, data);
  assert.deepEqual(rows["Not reviewed"].map((r) => r.id), ["46", "130", "60", "200"]);
  assert.deepEqual(rows["Unmapped functions"].map((r) => r.id), ["130", "200"]);
});

test("exportRows Discontinued still mapped matches progress().discontinuedMapped", () => {
  const d = makeData();
  d.services["330"].status = "Discontinued";
  const idx = M.indexData(d);
  const m = mk({ "1": own(HOUSING) });
  const check = (mm) => {
    const rows = M.exportRows(idx, mm, d)["Discontinued still mapped"];
    assert.equal(rows.length, M.progress(idx, mm).discontinuedMapped);
    return rows;
  };
  const rows = check(m);
  assert.deepEqual(rows.map((r) => [r.kind, r.id]), [["Function", "60"], ["Service", "340"], ["Service", "330"]]);
  assert.equal(rows[0].historyNote, "Retired in 2019");
  assert.equal(rows[0].howMapped, "inherited from Admin");
  assert.equal(rows[2].underFunctions, "Comms; Fire attendance");
  assert.equal(rows[2].effectiveDomains, "Housing");
  const kept = M.keepDiscontinued(idx, M.keepDiscontinued(idx, m, "function", "60"), "service", "340");
  assert.deepEqual(check(kept).map((r) => r.id), ["330"]);
  assert.equal(check(mk({})).length, 0);
});

test("exportRows Domain summary lists all domains including zero counts", () => {
  const m = mk({ "1": own(HOUSING), "54": own(HOUSING, WASTE) }, {
    serviceExceptions: { "330": { function: "46", domains: [PHONE], reviewed: true } },
  });
  const rows = M.exportRows(index, m, data)["Domain summary"];
  assert.deepEqual(rows.map((r) => r.domainRef), [HOUSING, WASTE, PHONE]);
  // Housing: 1 own, 54 own, plus 46, 2, 130, 60 inheriting from 1 (not 54, whose own domains replace it).
  assert.deepEqual([rows[0].functionsMapped, rows[0].directlyMapped, rows[0].services], [6, 2, 3]);
  assert.deepEqual([rows[1].functionsMapped, rows[1].directlyMapped, rows[1].services], [1, 1, 3]);
  assert.deepEqual([rows[2].functionsMapped, rows[2].directlyMapped, rows[2].services], [0, 0, 1]);
  assert.equal(rows[2].sublayer, "Remote");
  const zero = M.exportRows(index, mk({}), data)["Domain summary"];
  assert.deepEqual(zero.map((r) => [r.functionsMapped, r.directlyMapped, r.services]), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
});

test("exportRows Services with no ESD function comes from data.orphanServices", () => {
  const rows = M.exportRows(index, mk({}), data)["Services with no ESD function"];
  assert.deepEqual(rows, [
    { id: "900", label: "Lost service", serviceDescription: "Orphan description.", status: "Live" },
    { id: "901", label: "Gone service", serviceDescription: "", status: "Discontinued" },
  ]);
});

test("exportRows tolerates prototype-named IDs and never yields undefined", () => {
  const m = mk({ constructor: own(HOUSING), toString: { reviewed: true } });
  const rows = M.exportRows(index, m, data);
  for (const sheet of Object.values(rows)) for (const r of sheet) for (const v of Object.values(r)) assert.notEqual(v, undefined);
});

function loadReal() {
  const root = path.join(__dirname, "../../..");
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, "experiments/taxonomy-workbench/workbench-data.js"), "utf8"), sandbox);
  return { root, real: sandbox.window.WORKBENCH_DATA };
}

test("real data: 144 leaves and baseline progress", () => {
  const { real } = loadReal();
  const idx = M.indexData(real);
  assert.equal(idx.leaves.length, 144);
  assert.equal(idx.domainOrder.length, 86);
  const p = M.progress(idx, real.baseline);
  assert.equal(p.total, 144);
  assert.equal(p.reviewed, 0);
  assert.equal(p.own + p.inherited + p.noDomain + p.unmapped, 144);
});

test("real data: serialising the baseline equals the committed mapping file", () => {
  const { root, real } = loadReal();
  const text = fs.readFileSync(path.join(root, "resources/taxonomy/lgam-to-esd-mapping.json"), "utf8");
  assert.equal(M.serialise(real.baseline), text);
  const r = M.parseMappingFile(text, M.indexData(real), real);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

test("real data: suggestions and legal basis for Registration (54)", () => {
  const { real } = loadReal();
  const idx = M.indexData(real);
  const sug = M.suggest(idx, real.baseline, "54");
  assert.ok(sug.length <= 3);
  for (const s of sug) assert.ok(s.reasons.length >= 1);
  const legal = M.legalBasis(idx, "54");
  for (const l of legal) assert.equal(l.of, 14);
  if (process.env.SHOW_REAL) console.log(JSON.stringify({ sug, legal: legal.slice(0, 3) }, null, 1));
});

test("real data: export sheets have the SHEETS keys and the expected counts", () => {
  const { real } = loadReal();
  const idx = M.indexData(real);
  const rows = M.exportRows(idx, real.baseline, real);
  const counts = {};
  for (const sheet of M.SHEETS) {
    const keys = sheet.columns.map((c) => c.key).sort();
    counts[sheet.name] = rows[sheet.name].length;
    for (const r of rows[sheet.name]) {
      assert.deepEqual(Object.keys(r).sort(), keys, sheet.name);
      for (const v of Object.values(r)) assert.ok(typeof v === "string" || typeof v === "number", sheet.name);
    }
  }
  assert.equal(rows["Domain summary"].length, 86);
  assert.equal(rows["LGAM domains"].length, 86);
  assert.equal(rows["Mapping"].length, 1286);
  assert.equal(rows["Services with no ESD function"].length, 450);
  assert.equal(rows["Functions"].length, Object.keys(idx.functions).length);
  assert.equal(rows["Discontinued still mapped"].length, M.progress(idx, real.baseline).discontinuedMapped);
  if (process.env.SHOW_REAL) console.log(JSON.stringify(counts));
});

// ---- final review fixes -------------------------------------------------------------------

test("F2: an edit that leaves a function unmapped stores reviewed false", () => {
  const m1 = M.assignDomain(index, mk({}), "54", HOUSING);
  assert.equal(M.effective(index, m1, "54").reviewed, true);
  const m2 = M.removeDomain(index, m1, "54", HOUSING);
  const e = M.effective(index, m2, "54");
  assert.equal(e.source, "unmapped");
  assert.equal(e.reviewed, false);
  const m3 = M.useParentDefault(index, M.assignDomain(index, mk({}), "54", HOUSING), "54");
  assert.equal(M.effective(index, m3, "54").reviewed, false);
  // with a mapped ancestor the function inherits, and the edit still counts as review
  const m4 = M.removeDomain(index, M.assignDomain(index, mk({ "1": own(WASTE) }), "54", HOUSING), "54", HOUSING);
  assert.deepEqual([M.effective(index, m4, "54").source, M.effective(index, m4, "54").reviewed], ["inherited", true]);
  // confirming a function that has nothing does not review it
  assert.equal(M.effective(index, M.confirm(index, mk({}), "54"), "54").reviewed, false);
});

test("F4: removeDomain with review false does not review the function", () => {
  const base = mk({ "54": own(HOUSING, WASTE) });
  const r = M.removeDomain(index, base, "54", HOUSING, { review: false });
  assert.deepEqual(r.functions["54"], { domains: [WASTE], reviewed: false });
  const kept = M.removeDomain(index, mk({ "54": reviewedOwn(HOUSING, WASTE) }), "54", HOUSING, { review: false });
  assert.equal(kept.functions["54"].reviewed, false);
  assert.equal(M.removeDomain(index, base, "54", HOUSING).functions["54"].reviewed, true);
});

const stale = (extra) => mk({}, { serviceExceptions: { "330": { function: "999", domains: [PHONE], reviewed: true }, ...extra } });

test("F1c: an exception naming the wrong function is repaired with a warning list, not rejected", () => {
  const r = M.parseMappingFile(JSON.stringify(stale({ "319": { function: "46", domains: [], reviewed: true } })), index, data);
  assert.deepEqual(r.errors, []);
  assert.equal(r.mapping.serviceExceptions["330"].function, "46"); // 330 sits under 46 and 130: the first
  assert.equal(r.mapping.serviceExceptions["319"].function, "54");
  assert.deepEqual(r.updatedServices, [
    { id: "319", label: "Births", from: "46", to: "54" },
    { id: "330", label: "Press", from: "999", to: "46" },
  ]);
  const ok = M.parseMappingFile(JSON.stringify(mk({}, { serviceExceptions: { "330": { function: "130", domains: [], reviewed: true } } })), index, data);
  assert.deepEqual(ok.updatedServices, []);
  assert.equal(ok.mapping.serviceExceptions["330"].function, "130");
});

test("F1c: validateMapping no longer rejects a stale exception function", () => {
  assert.deepEqual(M.validateMapping(stale(), index), []);
});

test("F1c: parseDraft repairs the same way", () => {
  const draft = JSON.stringify({ timestamp: "t", mappings: { FG_Housing: { functions: [{ function_id: "54" }] } } });
  assert.deepEqual(M.parseDraft(draft, null, index, data).updatedServices, []);
});

test("F8: a version mismatch warns, reports the saved version and stamps the current one", () => {
  const r = M.parseMappingFile(JSON.stringify({ ...mk({}), taxonomyVersion: "0.9.0" }), index, data);
  assert.equal(r.mapping.taxonomyVersion, "1.0.0");
  assert.equal(r.savedVersion, "0.9.0");
  assert.equal(JSON.parse(M.serialise(r.mapping)).taxonomyVersion, "1.0.0");
  const same = M.parseMappingFile(JSON.stringify(mk({})), index, data);
  assert.equal(same.savedVersion, null);
  assert.deepEqual(same.warnings, []);
});

test("M1: an exception needs a domains list", () => {
  const bad = mk({}, { serviceExceptions: { "319": { function: "54", reviewed: true }, "321": { function: "54", domains: "x", reviewed: true } } });
  assert.deepEqual(M.validateMapping(bad, index), ["Service 319 has no domains list", "Service 321 has domains that are not a list"]);
  assert.equal(M.parseMappingFile(JSON.stringify(bad), index, data).mapping, null);
});

test("M2: null and non-object entries are errors, not exceptions", () => {
  const legacy = (mappings) => JSON.stringify({ mappings });
  for (const text of [
    legacy({ FG_Housing: { functions: [null] } }),
    legacy({ FG_Housing: { functions: [5] } }),
    legacy({ FG_Housing: { functions: {} } }),
    legacy({ FG_Housing: null }),
    legacy({ FG_Housing: { functions: "x" } }),
  ]) {
    let r;
    assert.doesNotThrow(() => { r = M.parseMappingFile(text, index, data); }, text);
    if (text !== legacy({ FG_Housing: null })) assert.equal(r.mapping, null, text);
    assert.doesNotThrow(() => M.parseDraft(text, null, index, data), text);
  }
  for (const text of ["null", "5", '"x"', "[null]"]) {
    assert.doesNotThrow(() => M.parseMappingFile(text, index, data), text);
    assert.doesNotThrow(() => M.parseDraft(text, null, index, data), text);
    assert.ok(M.parseDraft(text, null, index, data).errors.length, text);
  }
  const nulls = '{"schema":"lgam-esd-mapping/2.0","taxonomyVersion":"1.0.0","functions":{"54":null},"serviceExceptions":{"319":null}}';
  assert.doesNotThrow(() => M.parseMappingFile(nulls, index, data));
  assert.equal(M.parseMappingFile(nulls, index, data).mapping, null);
});

test("F7: setException with no domains removes a discontinued service from the still-mapped list", () => {
  const m = M.setException(index, mk({ "54": own(HOUSING) }), "340", "54", []);
  assert.deepEqual(m.serviceExceptions["340"], { function: "54", domains: [], reviewed: true });
  assert.equal(M.progress(index, mk({ "54": own(HOUSING) })).discontinuedMapped, 1);
  assert.equal(M.progress(index, m).discontinuedMapped, 0);
});
