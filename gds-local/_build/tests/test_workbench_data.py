import json
import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GDS_LOCAL = os.path.dirname(BUILD_DIR)
sys.path.insert(0, BUILD_DIR)

from workbench_data import (LEGACY_DOMAINS, WorkbenchDataError, build_bundle, dump_mapping,  # noqa: E402
                            hierarchy_indexes, mapping_warnings, migrate_legacy_mapping, render_bundle,
                            taxonomy_refs, validate_mapping)


def load(*parts):
    with open(os.path.join(GDS_LOCAL, *parts), encoding="utf-8") as f:
        return json.load(f)


def old_mapping(**groups):
    return {"metadata": {}, "mappings": {
        key: {"domain_id": key, "functions": [{"function_id": fid} for fid in fids]}
        for key, fids in groups.items()}}


class MigrationTests(unittest.TestCase):
    def test_legacy_table_matches_taxonomy(self):
        refs = set(taxonomy_refs(load("resources", "lgam-taxonomy.json")))
        self.assertEqual(len(LEGACY_DOMAINS), 22)
        self.assertLessEqual(set(LEGACY_DOMAINS.values()), refs)

    def test_taxonomy_refs_lists_all_86_in_order(self):
        taxonomy = load("resources", "lgam-taxonomy.json")
        refs = taxonomy_refs(taxonomy)
        self.assertEqual(len(refs), 86)
        self.assertTrue(refs[0].startswith("public-channels/"))
        sub = taxonomy["layers"][5]["sublayers"][0]["domains"][0]["id"]
        self.assertIn(f"foundational-technology/{sub}", refs)

    def test_migrate_collects_domains_per_function_in_order(self):
        old = old_mapping(FG_Housing=["60"], FG_AdultSocial=["60", "148"])
        refs = set(LEGACY_DOMAINS.values())
        new = migrate_legacy_mapping(old, refs, "1.0.0")
        self.assertEqual(new["functions"]["60"]["domains"],
                         ["business-areas/housing", "business-areas/adult-social-care"])
        self.assertEqual(new["functions"]["148"],
                         {"domains": ["business-areas/adult-social-care"], "reviewed": False})

    def test_migrate_output_header(self):
        old = old_mapping(FG_Housing=["100", "9"])
        new = migrate_legacy_mapping(old, set(LEGACY_DOMAINS.values()), "2.3.4")
        self.assertEqual(new["schema"], "lgam-esd-mapping/2.0")
        self.assertEqual(new["taxonomyVersion"], "2.3.4")
        self.assertEqual(new["serviceExceptions"], {})
        self.assertEqual(list(new["functions"]), ["9", "100"])

    def test_migrate_rejects_unknown_legacy_key(self):
        with self.assertRaisesRegex(WorkbenchDataError, "FG_Nope"):
            migrate_legacy_mapping(old_mapping(FG_Nope=["1"]), set(LEGACY_DOMAINS.values()), "1.0.0")

    def test_migrate_rejects_reference_missing_from_taxonomy(self):
        with self.assertRaisesRegex(WorkbenchDataError, "business-areas/housing"):
            migrate_legacy_mapping(old_mapping(FG_Housing=["1"]), set(), "1.0.0")


class ValidateTests(unittest.TestCase):
    FUNCTIONS = {"54", "17", "148"}
    BY_FUNCTION = {"54": {"5"}, "17": set(), "148": {"1284"}}
    REFS = {"business-areas/housing", "business-areas/public-health"}

    def mapping(self, functions=None, exceptions=None, **extra):
        data = {"schema": "lgam-esd-mapping/2.0", "taxonomyVersion": "1.0.0",
                "functions": functions or {}, "serviceExceptions": exceptions or {}}
        data.update(extra)
        return data

    def check(self, mapping):
        return validate_mapping(mapping, self.FUNCTIONS, self.BY_FUNCTION, self.REFS)

    def test_names_each_bad_reference(self):
        mapping = self.mapping(
            functions={"999": {"reviewed": False}, "54": {"domains": ["business-areas/nope"], "reviewed": True}},
            exceptions={"888": {"function": "148", "domains": [], "reviewed": True},
                        "5": {"function": "148", "domains": [], "reviewed": True}})
        problems = self.check(mapping)
        self.assertEqual(len(problems), 3, problems)
        for needle in ("999", "business-areas/nope", "888"):
            self.assertTrue(any(needle in p for p in problems), needle)

    def test_valid_mapping_is_clean(self):
        mapping = self.mapping(
            functions={"148": {"domains": ["business-areas/housing"], "reviewed": True}},
            exceptions={"1284": {"function": "148", "domains": ["business-areas/public-health"],
                                 "reviewed": True, "note": ""}})
        self.assertEqual(self.check(mapping), [])

    def test_accepts_inherit_and_no_domain_entries(self):
        self.assertEqual(self.check(self.mapping(
            functions={"54": {"reviewed": True}, "17": {"domains": [], "reviewed": True}})), [])

    def test_reports_schema_and_field_types(self):
        mapping = self.mapping(functions={"54": {"domains": "business-areas/housing", "reviewed": "yes"}},
                               schema="old")
        problems = self.check(mapping)
        self.assertEqual(len(problems), 3, problems)

    def test_exception_function_that_no_longer_matches_is_not_an_error(self):
        # "function" is for information only: a stale one is repaired, not rejected
        self.assertEqual(self.check(self.mapping(exceptions={
            "1284": {"function": "777", "domains": [], "reviewed": True},
            "5": {"function": "148", "domains": [], "reviewed": True}})), [])

    def test_exception_needs_a_domains_list(self):
        problems = self.check(self.mapping(exceptions={
            "1284": {"function": "148", "reviewed": True},
            "5": {"function": "54", "domains": "business-areas/housing", "reviewed": True}}))
        self.assertEqual(problems, ["Service 1284 has no domains list",
                                    "Service 5 has domains that are not a list"])

    def test_kept_discontinued_services_checked(self):
        problems = self.check(self.mapping(keptDiscontinuedServices=["77"]))
        self.assertEqual(len(problems), 1)
        self.assertIn("77", problems[0])


class WarningTests(unittest.TestCase):
    BY_FUNCTION = {"54": {"5"}, "17": set(), "148": {"1284"}}

    def mapping(self, exceptions=None, **extra):
        data = {"schema": "lgam-esd-mapping/2.0", "taxonomyVersion": "1.0.0",
                "functions": {}, "serviceExceptions": exceptions or {}}
        data.update(extra)
        return data

    def test_stale_exception_function_is_normalised_with_one_warning_per_service(self):
        mapping = self.mapping(exceptions={
            "1284": {"function": "777", "domains": [], "reviewed": True},
            "5": {"function": "148", "domains": [], "reviewed": True},
            "7": {"function": "54", "domains": [], "reviewed": True}})
        by_function = {"54": {"5", "7"}, "17": set(), "148": {"1284", "5"}}
        fixed, warnings = mapping_warnings(mapping, by_function, "1.0.0")
        self.assertEqual(fixed["serviceExceptions"]["1284"]["function"], "148")
        self.assertEqual(fixed["serviceExceptions"]["5"]["function"], "148")  # still under 148
        self.assertEqual(fixed["serviceExceptions"]["7"]["function"], "54")
        self.assertEqual(len(warnings), 1, warnings)
        self.assertIn("1284", warnings[0])
        self.assertEqual(mapping["serviceExceptions"]["1284"]["function"], "777")  # input untouched

    def test_service_under_two_functions_takes_the_first(self):
        mapping = self.mapping(exceptions={"9": {"function": "17", "domains": [], "reviewed": True}})
        fixed, warnings = mapping_warnings(mapping, {"148": {"9"}, "54": {"9"}, "17": set()}, "1.0.0")
        self.assertEqual(fixed["serviceExceptions"]["9"]["function"], "54")
        self.assertEqual(len(warnings), 1)

    def test_taxonomy_version_mismatch_warns(self):
        _, warnings = mapping_warnings(self.mapping(taxonomyVersion="0.9.0"), self.BY_FUNCTION, "1.0.0")
        self.assertEqual(len(warnings), 1)
        self.assertIn("0.9.0", warnings[0])
        self.assertIn("1.0.0", warnings[0])
        self.assertEqual(mapping_warnings(self.mapping(), self.BY_FUNCTION, "1.0.0")[1], [])

    def test_bundle_baseline_is_normalised(self):
        args = fixture()
        args["mapping"]["serviceExceptions"] = {"10": {"function": "3", "domains": ["l1/a"], "reviewed": True}}
        bundle = build_bundle(**args)
        self.assertEqual(bundle["baseline"]["serviceExceptions"]["10"]["function"], "2")


class DumpTests(unittest.TestCase):
    def test_dump_mapping_format(self):
        text = dump_mapping({"a": {"b": "é"}})
        self.assertEqual(text, '{\n  "a": {\n    "b": "é"\n  }\n}\n')


class CommittedMappingTests(unittest.TestCase):
    def test_committed_mapping_is_valid(self):
        mapping = load("resources", "taxonomy", "lgam-to-esd-mapping.json")
        self.assertEqual(mapping["schema"], "lgam-esd-mapping/2.0")
        hierarchy = load("resources", "taxonomy", "esd-functions-hierarchy.json")
        services = {fid: {s["identifier"] for s in fn["services"]} for fid, fn in hierarchy.items()}
        problems = validate_mapping(
            mapping, set(hierarchy), services,
            set(taxonomy_refs(load("resources", "lgam-taxonomy.json"))))
        self.assertEqual(problems, [])

    def test_committed_mapping_has_no_build_warnings(self):
        hierarchy = load("resources", "taxonomy", "esd-functions-hierarchy.json")
        _, by_function = hierarchy_indexes(hierarchy)
        taxonomy = load("resources", "lgam-taxonomy.json")
        _, warnings = mapping_warnings(load("resources", "taxonomy", "lgam-to-esd-mapping.json"),
                                       by_function, taxonomy["version"])
        self.assertEqual(warnings, [])


def fixture(**over):
    taxonomy = {"version": "1.0.0", "layers": [
        {"id": "l1", "label": "L1", "definition": "d1", "colour": "#111111",
         "domains": [{"id": "a", "label": "A", "definition": "da"}]},
        {"id": "l2", "label": "L2", "definition": "d2", "colour": "#222222",
         "sublayers": [{"id": "s", "label": "S", "definition": "ds", "colour": "#333333",
                        "domains": [{"id": "b", "label": "B", "definition": "db"}]}]}]}

    def fn(i, status="Live"):
        return {"identifier": i, "label": f"F{i}", "status": status}

    functions_list = {"list": {"modified": "2016-09-01T00:00:00", "items": [fn("1"), fn("2"), fn("3", "Discontinued")]}}
    org = {"identifier": "38", "label": "District council"}

    def hn(i, parents, children, services):
        return {"identifier": i, "parents": [{"identifier": p} for p in parents], "children": children,
                "services": [{"identifier": s} for s in services], "isPerformedBy": [org]}
    hierarchy = {"1": hn("1", [], ["2"], []), "2": hn("2", ["1"], ["3"], ["10", "11"]), "3": hn("3", ["2"], [], ["11"])}
    svc = lambda i, **k: {"identifier": i, "label": f"S{i}", "description": f"desc {i}", "status": "Live", **k}
    services_list = {"list": {"modified": "2024-03-11T00:00:00",
                              "items": [svc("10"), svc("11", historyNotes="Added."), svc("12")]}}
    pd = lambda i, kind, **k: {"identifier": i, "label": f"P{i}", "uri": f"http://id.esd.org.uk/{kind}/{i}",
                               "status": "Live", **k}
    powers_list = {"list": {"modified": "2019-05-01T00:00:00",
                            "items": [pd("1", "duty", description="x"), pd("2", "power"), pd("3", "power")]}}
    legislation = {"services": {"10": [{"identifier": "1", "relation": "requiredBy"},
                                       {"identifier": "2", "relation": "allowedBy"}],
                                "12": [{"identifier": "3", "relation": "allowedBy"}]}}
    mapping = {"schema": "lgam-esd-mapping/2.0", "taxonomyVersion": "1.0.0",
               "functions": {"2": {"domains": ["l1/a"], "reviewed": False}}, "serviceExceptions": {}}
    args = dict(taxonomy=taxonomy, functions_list=functions_list, hierarchy=hierarchy,
                services_list=services_list, powers_list=powers_list, service_legislation=legislation,
                mapping=mapping)
    args.update(over)
    return args


class BundleTests(unittest.TestCase):
    def test_bundle_keys(self):
        self.assertEqual(set(build_bundle(**fixture())), {
            "meta", "taxonomy", "functions", "services", "legislation", "orphanServices",
            "legacyDomains", "baseline"})

    def test_functions_carry_tree_and_depth(self):
        fns = build_bundle(**fixture())["functions"]
        self.assertEqual(list(fns), ["1", "2", "3"])
        self.assertEqual([fns[i]["depth"] for i in "123"], [0, 1, 2])
        self.assertEqual((fns["2"]["parent"], fns["2"]["children"], fns["2"]["services"]), ("1", ["3"], ["10", "11"]))
        self.assertIsNone(fns["1"]["parent"])
        self.assertEqual(fns["2"]["performedBy"], ["District council"])
        self.assertEqual(fns["3"]["status"], "Discontinued")

    def test_two_parents_stop_the_build(self):
        args = fixture()
        args["hierarchy"]["3"]["parents"].append({"identifier": "1"})
        with self.assertRaises(WorkbenchDataError):
            build_bundle(**args)

    def test_only_services_under_functions_are_included_and_others_are_orphans(self):
        bundle = build_bundle(**fixture())
        self.assertEqual(list(bundle["services"]), ["10", "11"])
        self.assertEqual(bundle["orphanServices"], [["12", "S12", "Live", "desc 12"]])
        self.assertEqual(bundle["services"]["11"]["functions"], ["2", "3"])
        self.assertEqual(bundle["services"]["11"]["historyNotes"], "Added.")
        self.assertNotIn("historyNotes", bundle["services"]["10"])

    def test_orphan_without_a_description_carries_an_empty_string(self):
        args = fixture()
        del args["services_list"]["list"]["items"][2]["description"]
        self.assertEqual(build_bundle(**args)["orphanServices"], [["12", "S12", "Live", ""]])

    def test_service_legislation_is_compacted(self):
        self.assertEqual(build_bundle(**fixture())["services"]["10"]["legislation"], [["1", "r"], ["2", "a"]])

    def test_only_linked_legislation_is_included(self):
        leg = build_bundle(**fixture())["legislation"]
        self.assertEqual(set(leg), {"1", "2"})
        self.assertEqual(leg["1"]["kind"], "duty")
        self.assertEqual(leg["2"]["kind"], "power")
        self.assertEqual(leg["1"]["description"], "x")
        self.assertNotIn("description", leg["2"])

    def test_taxonomy_shape(self):
        tax = build_bundle(**fixture())["taxonomy"]
        self.assertEqual(tax[0]["domains"], [{"ref": "l1/a", "id": "a", "label": "A", "definition": "da"}])
        self.assertIsNone(tax[0]["sublayers"])
        self.assertEqual(tax[1]["domains"], [])
        self.assertEqual(tax[1]["sublayers"][0]["colour"], "#333333")
        self.assertEqual(tax[1]["sublayers"][0]["domains"][0]["ref"], "l2/b")

    def test_render_is_deterministic(self):
        a = render_bundle(build_bundle(**fixture()))
        self.assertEqual(a, render_bundle(build_bundle(**fixture())))
        self.assertTrue(a.startswith("window.WORKBENCH_DATA = "))
        self.assertTrue(a.endswith(";\n"))

    def test_invalid_mapping_stops_the_build(self):
        args = fixture()
        args["mapping"]["functions"]["2"]["domains"] = ["l1/nope"]
        with self.assertRaises(WorkbenchDataError) as ctx:
            build_bundle(**args)
        self.assertIn("unknown domain l1/nope", str(ctx.exception))

    def test_real_bundle_counts(self):
        r = lambda *p: load("resources", *p)
        bundle = build_bundle(r("lgam-taxonomy.json"), r("taxonomy", "esd-functions.json"),
                              r("taxonomy", "esd-functions-hierarchy.json"), r("taxonomy", "esd-services.json"),
                              r("taxonomy", "esd-powers-and-duties.json"),
                              r("taxonomy", "esd-service-legislation.json"),
                              r("taxonomy", "lgam-to-esd-mapping.json"))
        self.assertEqual(len(bundle["functions"]), 176)
        self.assertEqual(len(bundle["services"]), 1161)
        self.assertEqual(len(bundle["orphanServices"]), 450)
        refs = [d["ref"] for layer in bundle["taxonomy"]
                for d in layer["domains"] + [d for s in layer["sublayers"] or [] for d in s["domains"]]]
        self.assertEqual(len(refs), 86)


if __name__ == "__main__":
    unittest.main()
