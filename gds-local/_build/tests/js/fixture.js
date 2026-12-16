// A small hand-built workbench bundle for the model tests.
//
//   1 Admin (root)
//     54 Registration       services 319, 321, 340 (340 discontinued)
//     46 Comms              service 330
//     2 Fire safety
//       130 Fire attendance service 330 (330 sits under two functions)
//     60 Old duty           discontinued leaf
//   200 Other (root, leaf, nothing above it)
const HOUSING = "business-areas/housing";
const WASTE = "business-areas/waste";
const PHONE = "public-channels/phone";

function fn(label, parent, children, services, depth, status) {
  return { label, status: status || "Live", parent, children, performedBy: [], services, depth };
}

function makeData() {
  return {
    meta: { taxonomyVersion: "1.0.0", mappingSchema: "lgam-esd-mapping/2.0" },
    taxonomy: [
      {
        id: "business-areas", label: "Business Areas", definition: "", colour: "#0000FF", sublayers: null,
        domains: [
          { ref: HOUSING, id: "housing", label: "Housing", definition: "Homes." },
          { ref: WASTE, id: "waste", label: "Waste", definition: "Bins." },
        ],
      },
      {
        id: "public-channels", label: "Public Channels", definition: "", colour: "#CC00CC",
        sublayers: [{
          id: "remote", label: "Remote", definition: "", colour: "#AA00AA",
          domains: [{ ref: PHONE, id: "phone", label: "Phone", definition: "Calls." }],
        }],
        domains: [],
      },
    ],
    functions: {
      "1": fn("Admin", null, ["54", "46", "2", "60"], [], 0),
      "54": fn("Registration", "1", [], ["319", "321", "340"], 1),
      "46": fn("Comms", "1", [], ["330"], 1),
      "2": fn("Fire safety", "1", ["130"], [], 1),
      "130": fn("Fire attendance", "2", [], ["330"], 2),
      "60": { ...fn("Old duty", "1", [], [], 1, "Discontinued"), historyNotes: "Retired in 2019" },
      "200": fn("Other", null, [], [], 0),
    },
    services: {
      "319": { label: "Births", description: "Register a birth.", status: "Live", functions: ["54"], legislation: [["799", "r"]] },
      "321": { label: "Deaths", description: "", status: "Live", functions: ["54"], legislation: [] },
      "340": { label: "Old service", description: "Retired service.", status: "Discontinued", functions: ["54"], legislation: [] },
      "330": { label: "Press", description: "", status: "Live", functions: ["46", "130"], legislation: [] },
    },
    legislation: { "799": { label: "Registration Act", kind: "duty", status: "Live" } },
    orphanServices: [["900", "Lost service", "Live", "Orphan description."], ["901", "Gone service", "Discontinued"]],
    legacyDomains: { FG_Housing: HOUSING, FG_Waste: WASTE },
    baseline: { schema: "lgam-esd-mapping/2.0", taxonomyVersion: "1.0.0", functions: {}, serviceExceptions: {} },
  };
}

module.exports = { makeData, HOUSING, WASTE, PHONE };
