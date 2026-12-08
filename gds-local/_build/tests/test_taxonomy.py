import copy
import json
import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from taxonomy import (TaxonomyError, dump_taxonomy, iter_domains, reference_ids,  # noqa: E402
                      slugify, validate)


def minimal():
    """A small valid taxonomy: one plain layer, one layer with a sublayer."""
    return {
        "schema": "lgam-taxonomy/0.1",
        "version": "1.0.0",
        "layers": [
            {"id": "l1", "label": "Layer one", "colour": "#CC00CC", "definition": "First layer.",
             "domains": [
                 {"id": "email", "label": "Email", "definition": "Messages."},
                 {"id": "phone", "label": "Phone", "definition": "Calls."},
             ]},
            {"id": "l2", "label": "Layer two", "colour": "#008080", "definition": "Second layer.",
             "sublayers": [
                 {"id": "s1", "label": "S label", "colour": "#006400", "definition": "A sublayer.",
                  "domains": [{"id": "email", "label": "Email", "definition": "Other messages."}]},
             ]},
        ],
    }


class SlugifyTests(unittest.TestCase):
    def test_slugify(self):
        self.assertEqual(slugify("Childrens’ social care"), "childrens-social-care")
        self.assertEqual(slugify("Infrastructure & Hosting"), "infrastructure-and-hosting")
        self.assertEqual(slugify("AI/ML  ops"), "ai-ml-ops")
        self.assertEqual(slugify("User's account"), "users-account")
        self.assertEqual(slugify("  (Edge) case!  "), "edge-case")


class ValidateTests(unittest.TestCase):
    def assertInvalid(self, data, fragment):
        with self.assertRaisesRegex(TaxonomyError, fragment):
            validate(data)

    def test_minimal_is_valid(self):
        self.assertIsNone(validate(minimal()))

    def test_ids_are_shape_checked_only(self):
        # IDs are frozen once assigned, so a renamed label need not match its ID
        d = minimal()
        d["layers"][0]["domains"][0]["label"] = "Electronic mail"
        self.assertIsNone(validate(d))

    def test_same_domain_id_in_two_layers_is_valid(self):
        self.assertIsNone(validate(minimal()))  # "email" is in L1 and L2

    def test_wrong_schema(self):
        d = minimal()
        d["schema"] = "lgam-taxonomy/9"
        self.assertInvalid(d, "schema")

    def test_bad_version(self):
        for bad in (None, "1.0", "v1.0.0", 1):
            d = minimal()
            if bad is None:
                del d["version"]
            else:
                d["version"] = bad
            self.assertInvalid(d, "version")

    def test_missing_definition(self):
        d = minimal()
        del d["layers"][0]["definition"]
        self.assertInvalid(d, "definition")
        d = minimal()
        d["layers"][0]["domains"][1]["definition"] = ""
        self.assertInvalid(d, "definition")

    def test_bad_domain_id(self):
        for bad in ("Email", "e mail", "-email", "email-", ""):
            d = minimal()
            d["layers"][0]["domains"][0]["id"] = bad
            self.assertInvalid(d, "id")

    def test_duplicate_domain_id_in_layer(self):
        d = minimal()
        d["layers"][0]["domains"][1]["id"] = "email"
        self.assertInvalid(d, "duplicate")

    def test_duplicate_domain_id_across_sublayers_of_a_layer(self):
        d = minimal()
        d["layers"][1]["sublayers"].append(
            {"id": "s2", "label": "S two", "colour": "#008000", "definition": "Another.",
             "domains": [{"id": "email", "label": "Email", "definition": "Again."}]})
        self.assertInvalid(d, "duplicate")

    def test_duplicate_layer_id(self):
        d = minimal()
        d["layers"][1]["id"] = d["layers"][0]["id"]
        self.assertInvalid(d, "duplicate")

    def test_sublayer_id_clashes_with_layer_id(self):
        d = minimal()
        d["layers"][1]["sublayers"][0]["id"] = "l1"
        self.assertInvalid(d, "duplicate")

    def test_both_domains_and_sublayers(self):
        d = minimal()
        d["layers"][1]["domains"] = [{"id": "x", "label": "X", "definition": "X."}]
        self.assertInvalid(d, "both")

    def test_neither_domains_nor_sublayers(self):
        d = minimal()
        del d["layers"][0]["domains"]
        self.assertInvalid(d, "domains")

    def test_bad_colour(self):
        for bad in ("red", "#12345", "#GGGGGG", "008080"):
            d = minimal()
            d["layers"][0]["colour"] = bad
            self.assertInvalid(d, "colour")

    def test_intro_must_be_string(self):
        d = minimal()
        d["layers"][0]["intro"] = ["<p>x</p>"]
        self.assertInvalid(d, "intro")

    def test_only_one_layer_may_have_sublayers(self):
        d = minimal()
        extra = copy.deepcopy(d["layers"][1])
        extra["id"] = "l3"
        extra["sublayers"][0]["id"] = "s3"
        d["layers"].append(extra)
        self.assertInvalid(d, "sublayers")

    def test_non_object_entries(self):
        for path, value in ((("layers",), ["oops"]),
                            (("layers", 0, "domains"), ["oops"]),
                            (("layers", 1, "sublayers"), [1])):
            d = minimal()
            target = d
            for key in path[:-1]:
                target = target[key]
            target[path[-1]] = value
            self.assertInvalid(d, "must be an object")

    def test_duplicate_label_in_layer(self):
        d = minimal()
        d["layers"][0]["domains"][1]["label"] = "email"  # normalises to the same label as "Email"
        self.assertInvalid(d, "duplicate domain label")
        d = minimal()  # across sublayers of one layer
        d["layers"][1]["sublayers"].append(
            {"id": "s2", "label": "S two", "colour": "#008000", "definition": "Another.",
             "domains": [{"id": "mail", "label": "Email", "definition": "Again."}]})
        self.assertInvalid(d, "duplicate domain label")

    def test_error_names_the_item(self):
        d = minimal()
        d["layers"][0]["domains"][1]["id"] = "email"
        with self.assertRaises(TaxonomyError) as cm:
            validate(d)
        self.assertIn("l1", str(cm.exception))
        self.assertIn("email", str(cm.exception))


class HelperTests(unittest.TestCase):
    def test_iter_domains(self):
        got = [(layer, sub["id"] if sub else None, dom["id"]) for layer, sub, dom in iter_domains(minimal())]
        self.assertEqual(got, [("l1", None, "email"), ("l1", None, "phone"), ("l2", "s1", "email")])

    def test_reference_ids(self):
        self.assertEqual(reference_ids(minimal()),
                         {"l1", "l2", "s1", "l1/email", "l1/phone", "l2/email"})

    def test_dump_round_trip(self):
        d = minimal()
        d["layers"][0]["domains"][0]["definition"] = "Childrens’ things"
        text = dump_taxonomy(d)
        self.assertEqual(json.loads(text), d)
        self.assertIn("’", text)
        self.assertTrue(text.endswith("}\n"))


if __name__ == "__main__":
    unittest.main()
