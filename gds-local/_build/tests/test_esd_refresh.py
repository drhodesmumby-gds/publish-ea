import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from esd_refresh import (EsdRefreshError, annotate_list, build_hierarchy, build_proclass,  # noqa: E402
                         check_hierarchy, build_service_legislation, contains_links, dump_json,
                         legislation_kind, parse_status_csv, service_legislation)

# A cut-down standards.esd.org.uk CSV: a BOM, a quoted description with a comma and a line break
STATUS_CSV = ("﻿Identifier,Label,Status,Description,Created,Modified,History notes,Type,IsLive\n"
              '1,Alpha,Live,"One, with a comma\nand a line break",2013-04-03,2013-04-03,,Service,1\n'
              "2,Beta,Discontinued,,2013-04-03,2020-04-01,Discontinued in April 2020.  Merged into service ID 1,"
              "Service,0\n")

MAPPING_CSV = ("Identifier,Label,Status,Mapping type,Mapped identifier,Mapped label,Mapped status\n"
               "10,Parent,Live,,,,\n"
               "11,Child,Live,contains,1,Alpha,Live\n"
               "11,Child,Live,contains,2,Beta,Discontinued\n")


def ref(identifier, label, kind="function", item_type=True):
    out = {"identifier": identifier, "label": label, "uri": f"http://id.esd.org.uk/{kind}/{identifier}"}
    if item_type:
        out["itemType"] = {"identifier": kind, "label": kind.capitalize(), "uri": f"http://def.esd.org.uk/{kind}"}
    return out


def page(identifier, label, parents=(), children=(), mappings=None):
    return {"identifier": identifier, "label": label, "uri": f"http://id.esd.org.uk/function/{identifier}",
            "children": list(children), "parents": list(parents), "mappings": mappings or {}}


PAGES = [
    page("10", "Parent", children=[ref("11", "Child")]),
    page("11", "Child", parents=[ref("10", "Parent")], mappings={
        "contains": {"label": "contains", "items": [
            dict(ref("1", "Alpha", "service"), description="One"), ref("2", "Beta", "service")]},
        "isPerformedBy": {"label": "is performed by", "items": [ref("38", "District council", "organisationType")]},
        "mappingRelation": {"label": "maps to", "items": [ref("260000", "HR", "proClassClassification")]},
        "subjectOf": {"label": "is a subject of", "items": [ref("9", "A metric", "metricType")]},
    }),
]
FN_STATUS = {"10": {"status": "Live"}, "11": {"status": "Live"}}
SVC_STATUS = {"1": {"status": "Live"}, "2": {"status": "Discontinued", "historyNotes": "Merged into 1"}}


class ParseStatusCsvTest(unittest.TestCase):
    def test_reads_status_for_each_identifier(self):
        self.assertEqual(parse_status_csv(STATUS_CSV)["1"]["status"], "Live")
        self.assertEqual(parse_status_csv(STATUS_CSV)["2"]["status"], "Discontinued")

    def test_keeps_history_notes_only_when_present(self):
        statuses = parse_status_csv(STATUS_CSV)
        self.assertNotIn("historyNotes", statuses["1"])
        self.assertEqual(statuses["2"]["historyNotes"], "Discontinued in April 2020.  Merged into service ID 1")

    def test_rejects_a_repeated_identifier(self):
        with self.assertRaises(EsdRefreshError):
            parse_status_csv(STATUS_CSV + "2,Beta again,Live,,,,,Service,1\n")

    def test_rejects_an_unknown_status(self):
        with self.assertRaises(EsdRefreshError):
            parse_status_csv(STATUS_CSV + "3,Gamma,Pending,,,,,Service,0\n")


class AnnotateListTest(unittest.TestCase):
    LIST = {"list": {"identifier": "services", "items": [ref("1", "Alpha", "service", False),
                                                        ref("2", "Beta", "service", False)]}}

    def test_adds_status_and_history_notes_to_each_item(self):
        items = annotate_list(self.LIST, SVC_STATUS)["list"]["items"]
        self.assertEqual(items[0]["status"], "Live")
        self.assertNotIn("historyNotes", items[0])
        self.assertEqual(items[1]["status"], "Discontinued")
        self.assertEqual(items[1]["historyNotes"], "Merged into 1")

    def test_does_not_change_its_input(self):
        annotate_list(self.LIST, SVC_STATUS)
        self.assertNotIn("status", self.LIST["list"]["items"][0])

    def test_rejects_an_item_with_no_status(self):
        with self.assertRaisesRegex(EsdRefreshError, "3"):
            annotate_list({"list": {"items": [ref("3", "Gamma", "service", False)]}}, SVC_STATUS)

    def test_rejects_a_status_with_no_item(self):
        with self.assertRaisesRegex(EsdRefreshError, "2"):
            annotate_list({"list": {"items": [ref("1", "Alpha", "service", False)]}}, SVC_STATUS)


class BuildHierarchyTest(unittest.TestCase):
    def setUp(self):
        self.hierarchy = build_hierarchy(PAGES, FN_STATUS, SVC_STATUS)

    def test_is_keyed_by_identifier_in_page_order(self):
        self.assertEqual(list(self.hierarchy), ["10", "11"])

    def test_keeps_the_existing_fields_in_order_then_adds_the_new_ones(self):
        self.assertEqual(list(self.hierarchy["11"]), [
            "identifier", "label", "uri", "description", "status", "parents", "children", "services",
            "isPerformedBy"])

    def test_gives_each_function_its_status(self):
        self.assertEqual(self.hierarchy["11"]["status"], "Live")

    def test_lists_services_as_references_with_their_status(self):
        self.assertEqual(self.hierarchy["11"]["services"], [
            {"identifier": "1", "label": "Alpha", "uri": "http://id.esd.org.uk/service/1", "status": "Live"},
            {"identifier": "2", "label": "Beta", "uri": "http://id.esd.org.uk/service/2", "status": "Discontinued"}])

    def test_lists_organisation_types_as_plain_references(self):
        self.assertEqual(self.hierarchy["11"]["isPerformedBy"],
                         [{"identifier": "38", "label": "District council",
                           "uri": "http://id.esd.org.uk/organisationType/38"}])

    def test_leaves_out_metric_types(self):
        self.assertNotIn("subjectOf", self.hierarchy["11"])

    def test_leaves_out_proclass(self):
        self.assertNotIn("mappingRelation", self.hierarchy["11"])
        self.assertNotIn("proclass", repr(self.hierarchy).lower())

    def test_gives_empty_lists_where_a_page_has_no_mappings(self):
        self.assertEqual(self.hierarchy["10"]["services"], [])
        self.assertEqual(self.hierarchy["10"]["isPerformedBy"], [])

    def test_keeps_parents_and_children_as_the_page_gives_them(self):
        self.assertEqual(self.hierarchy["11"]["parents"], [ref("10", "Parent")])
        self.assertEqual(self.hierarchy["10"]["children"], [ref("11", "Child")])

    def test_rejects_a_function_with_no_status(self):
        with self.assertRaisesRegex(EsdRefreshError, "11"):
            build_hierarchy(PAGES, {"10": {"status": "Live"}}, SVC_STATUS)

    def test_rejects_a_service_with_no_status(self):
        with self.assertRaisesRegex(EsdRefreshError, "2"):
            build_hierarchy(PAGES, FN_STATUS, {"1": {"status": "Live"}})


def proclass(code, label, description=None):
    out = ref(code, label, "proClassClassification")
    if description is not None:
        out["description"] = description
    return out


def with_proclass(identifier, *items):
    return page(identifier, f"Function {identifier}",
                mappings={"mappingRelation": {"label": "maps to", "items": list(items)}})


class BuildProclassTest(unittest.TestCase):
    def setUp(self):
        self.pages = [with_proclass("30", proclass("261000", "Accommodation", "Rooms"), proclass("260000", "HR")),
                      page("31", "No ProClass"),
                      with_proclass("32", proclass("260000", "HR"))]
        self.proclass = build_proclass(self.pages)

    def test_records_that_the_list_is_discontinued(self):
        self.assertEqual(self.proclass["metadata"]["status"], "Discontinued")

    def test_lists_each_classification_once_in_code_order(self):
        self.assertEqual(list(self.proclass["classifications"]), ["260000", "261000"])

    def test_keeps_a_classifications_description_only_when_present(self):
        self.assertEqual(self.proclass["classifications"]["261000"], {
            "identifier": "261000", "label": "Accommodation",
            "uri": "http://id.esd.org.uk/proClassClassification/261000", "description": "Rooms"})
        self.assertNotIn("description", self.proclass["classifications"]["260000"])

    def test_maps_function_identifiers_to_codes_in_page_order_skipping_functions_with_none(self):
        self.assertEqual(self.proclass["functions"], {"30": ["261000", "260000"], "32": ["260000"]})

    def test_rejects_a_mapping_to_another_list(self):
        pages = [with_proclass("30", ref("5", "Something else", "otherList"))]
        with self.assertRaisesRegex(EsdRefreshError, "otherList"):
            build_proclass(pages)

    def test_rejects_a_code_with_two_labels(self):
        pages = [with_proclass("30", proclass("260000", "HR")), with_proclass("31", proclass("260000", "People"))]
        with self.assertRaisesRegex(EsdRefreshError, "260000"):
            build_proclass(pages)


class ContainsLinksTest(unittest.TestCase):
    def test_reads_function_to_service_links_and_skips_unmapped_rows(self):
        self.assertEqual(contains_links(MAPPING_CSV), {("11", "1"), ("11", "2")})


class CheckHierarchyTest(unittest.TestCase):
    def setUp(self):
        self.hierarchy = build_hierarchy(PAGES, FN_STATUS, SVC_STATUS)

    def test_accepts_a_consistent_hierarchy(self):
        check_hierarchy(self.hierarchy, {("11", "1"), ("11", "2")}, ["10", "11"])

    def test_rejects_links_that_differ_from_the_bulk_download(self):
        with self.assertRaisesRegex(EsdRefreshError, "11.*2"):
            check_hierarchy(self.hierarchy, {("11", "1")}, ["10", "11"])

    def test_rejects_children_that_disagree_with_parents(self):
        self.hierarchy["10"]["children"] = []
        with self.assertRaisesRegex(EsdRefreshError, "10"):
            check_hierarchy(self.hierarchy, {("11", "1"), ("11", "2")}, ["10", "11"])

    def test_rejects_functions_that_differ_from_the_list(self):
        with self.assertRaisesRegex(EsdRefreshError, "12"):
            check_hierarchy(self.hierarchy, {("11", "1"), ("11", "2")}, ["10", "11", "12"])


SVC_HEADER = ("Identifier,Label,Status,Description,Created,Modified,History notes,Type,IsLive,"
              "Mapping type,Mapped identifier,Mapped label,Mapped status,Mapped type\n")


def svc_row(service, relation, legislation):
    # Mapped status and Mapped type are swapped in the real download: status holds Duty/Power, type holds Live
    return f"{service},Svc,Live,,2013-04-03,2019-01-25,,Service,1,{relation},{legislation},Leg,Duty,Live\n"


class LegislationKindTest(unittest.TestCase):
    def test_kind_comes_from_the_uri(self):
        self.assertEqual(legislation_kind("http://id.esd.org.uk/duty/12"), "duty")
        self.assertEqual(legislation_kind("http://id.esd.org.uk/power/7"), "power")
        with self.assertRaises(EsdRefreshError):
            legislation_kind("http://id.esd.org.uk/service/7")


class ServiceLegislationTest(unittest.TestCase):
    def links(self, rows, known=("9", "8", "99")):
        return service_legislation(SVC_HEADER + "".join(rows), set(known))

    def test_drops_repeated_rows(self):
        links, dropped = self.links([svc_row("1", "is required by", "9")] * 3)
        self.assertEqual(links, {"1": [{"identifier": "9", "relation": "requiredBy"}]})
        self.assertEqual(dropped, [])

    def test_maps_both_relations(self):
        links, _ = self.links([svc_row("1", "is allowed by", "9"), svc_row("2", "", "")])
        self.assertEqual(links, {"1": [{"identifier": "9", "relation": "allowedBy"}]})
        with self.assertRaisesRegex(EsdRefreshError, "is blocked by"):
            self.links([svc_row("1", "is blocked by", "9")])

    def test_reads_ids_not_the_swapped_status_columns(self):
        links, _ = self.links([svc_row("1", "is required by", "8")])
        self.assertEqual(links["1"][0]["identifier"], "8")

    def test_drops_and_lists_links_to_unknown_legislation(self):
        links, dropped = self.links([svc_row("1", "is required by", "77")], known=("9",))
        self.assertEqual(links, {})
        self.assertEqual(dropped, [{"service": "1", "legislation": "77", "relation": "requiredBy"}])

    def test_orders_services_numerically_and_links_stably(self):
        links, _ = self.links([svc_row("10", "is required by", "9"), svc_row("9", "is required by", "99"),
                               svc_row("9", "is allowed by", "8"), svc_row("9", "is required by", "9")])
        self.assertEqual(list(links), ["9", "10"])
        self.assertEqual(links["9"], [{"identifier": "8", "relation": "allowedBy"},
                                      {"identifier": "9", "relation": "requiredBy"},
                                      {"identifier": "99", "relation": "requiredBy"}])

    def test_drops_and_lists_links_from_unknown_services(self):
        links, dropped = service_legislation(SVC_HEADER + svc_row("5", "is allowed by", "9"), {"9"}, {"1"})
        self.assertEqual(links, {})
        self.assertEqual(dropped, [{"service": "5", "legislation": "9", "relation": "allowedBy"}])

    def test_metadata_counts(self):
        links = {"1": [{"identifier": "9", "relation": "requiredBy"}, {"identifier": "8", "relation": "allowedBy"}],
                 "2": [{"identifier": "9", "relation": "requiredBy"}]}
        dropped = [{"service": "3", "legislation": "5", "relation": "allowedBy"}]
        out = build_service_legislation(links, dropped, "2019-05-01T00:00:00")
        meta = out["metadata"]
        self.assertEqual((meta["services"], meta["links"], meta["duties"], meta["powers"]), (2, 3, 2, 1))
        self.assertEqual(meta["droppedLinks"], dropped)
        self.assertEqual(meta["sourceModified"], "2019-05-01T00:00:00")
        self.assertEqual(out["services"], links)


class DumpJsonTest(unittest.TestCase):
    def test_matches_the_existing_files_two_space_indent_unescaped_and_no_final_newline(self):
        self.assertEqual(dump_json({"a": ["é"]}), '{\n  "a": [\n    "é"\n  ]\n}')


if __name__ == "__main__":
    unittest.main()
