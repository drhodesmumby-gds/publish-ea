/**
 * LGAM Architecture Model — Development Management (Proposed Refactor)
 *
 * Refactored data model containing:
 * 1. 100% Source-Centric Archetype Blocks (zero flat { from, to } edges).
 * 2. Complete statutory 1-15 workflow spine (intake progression, consultation symmetry,
 *    reporting KPI trigger, enforcement progression, data publication trigger).
 * 3. Strict capability decoupling (pubrec_spatial uses -> data; process steps consume capabilities).
 *
 * Note: Non-destructive proposed schema for review and comparison.
 */
(function(global) {
  'use strict';

  var baseData = global.DM_DATA;
  if (!baseData && typeof require !== 'undefined') {
    var fs = require('node:fs');
    var vm = require('node:vm');
    var path = require('node:path');
    var dmCode = fs.readFileSync(path.join(__dirname, 'dm-data.js'), 'utf8');
    var sandbox = { window: {} };
    vm.createContext(sandbox);
    vm.runInContext(dmCode, sandbox);
    baseData = sandbox.window.DM_DATA;
  }

  var proposedRelationships = [
    {
      "source": "applicant",
      "containers": {
        "INGRESS_REF": [
          {
            "to": "portal_intake",
            "type": "primary",
            "label": "Submit application",
            "processOrder": 1
          }
        ]
      }
    },
    {
      "source": "natportal",
      "edges": [
        {
          "to": "portal_intake",
          "type": "external"
        }
      ]
    },
    {
      "source": "portal_intake",
      "edges": [
        {
          "to": "portal_spatial",
          "type": "primary",
          "label": "Check constraints",
          "processOrder": 2
        },
        {
          "to": "portal_forms",
          "type": "uses"
        },
        {
          "to": "identity_access",
          "type": "uses"
        }
      ]
    },
    {
      "source": "portal_spatial",
      "edges": [
        {
          "to": "portal_fees",
          "type": "primary",
          "label": "Calculate & pay fee",
          "processOrder": 3
        },
        {
          "to": "portal_constraint_rules",
          "type": "uses"
        },
        {
          "to": "gis",
          "type": "uses"
        }
      ]
    },
    {
      "source": "portal_fees",
      "edges": [
        {
          "to": "rules_check",
          "type": "primary",
          "label": "Verify completeness",
          "processOrder": 4
        },
        {
          "to": "portal_fee_rules",
          "type": "uses"
        },
        {
          "to": "cms_payment",
          "type": "uses"
        }
      ]
    },
    {
      "source": "rules_check",
      "edges": [
        {
          "to": "cms_reg",
          "type": "primary",
          "label": "Validated",
          "processOrder": 5
        },
        {
          "to": "portal_validation_checklist",
          "type": "uses"
        },
        {
          "to": "portal_forms",
          "type": "uses"
        },
        {
          "to": "rules_engine",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_reg",
      "edges": [
        {
          "to": "cms_alloc",
          "type": "primary",
          "label": "Allocate case",
          "processOrder": 6
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_alloc",
      "edges": [
        {
          "to": "consult_statutory",
          "type": "primary",
          "label": "Statutory consultation",
          "processOrder": 7
        },
        {
          "to": "consult_public",
          "type": "primary",
          "label": "Public notification",
          "processOrder": 7
        },
        {
          "to": "cms_assess",
          "type": "primary",
          "processOrder": 7
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        }
      ]
    },
    {
      "source": "consultees",
      "edges": [
        {
          "to": "consult_statutory",
          "type": "primary"
        }
      ]
    },
    {
      "source": "public",
      "containers": {
        "CONSULT_REF": [
          {
            "to": "consult_public",
            "type": "primary",
            "label": "Comments"
          }
        ]
      }
    },
    {
      "source": "consult_statutory",
      "edges": [
        {
          "to": "cms_assess",
          "type": "primary",
          "label": "Consultation responses",
          "processOrder": 8
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        },
        {
          "to": "inbound_messaging",
          "type": "uses"
        },
        {
          "to": "consult_consultee_rules",
          "type": "uses"
        }
      ]
    },
    {
      "source": "consult_public",
      "edges": [
        {
          "to": "cms_assess",
          "type": "primary",
          "label": "Public comments",
          "processOrder": 8
        },
        {
          "to": "public_engagement",
          "type": "uses"
        },
        {
          "to": "portal_forms",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_assess",
      "edges": [
        {
          "to": "cms_determ",
          "type": "primary",
          "label": "Assess & recommend",
          "processOrder": 9
        },
        {
          "to": "titlereg",
          "type": "external"
        },
        {
          "to": "gis",
          "type": "uses"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        },
        {
          "to": "cms_policy_rules",
          "type": "uses"
        }
      ]
    },
    {
      "source": "gis",
      "edges": [
        {
          "to": "mapping",
          "type": "external"
        }
      ]
    },
    {
      "source": "cms_determ",
      "edges": [
        {
          "to": "pubrec_register",
          "type": "primary",
          "label": "Decisions",
          "processOrder": 10
        },
        {
          "to": "cms_reporting",
          "type": "primary",
          "label": "Performance metrics",
          "processOrder": 12
        },
        {
          "to": "pubrec_data",
          "type": "primary",
          "label": "Publish decision data",
          "processOrder": 13
        },
        {
          "to": "cms_conditions",
          "type": "primary",
          "label": "Track conditions",
          "processOrder": 14
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        },
        {
          "to": "cms_delegation_scheme",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_register",
      "edges": [
        {
          "to": "EGRESS_REF_applicant",
          "type": "primary",
          "label": "Issue decision notice",
          "processOrder": 11
        },
        {
          "to": "EGRESS_REF_public",
          "type": "external",
          "label": "Register inspection"
        },
        {
          "to": "opendata",
          "type": "external"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        },
        {
          "to": "search_public_access",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_data",
      "edges": [
        {
          "to": "opendata",
          "type": "external"
        },
        {
          "to": "api_gateway",
          "type": "uses"
        },
        {
          "to": "pubrec_data_schemas",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_spatial",
      "edges": [
        {
          "to": "gis",
          "type": "uses",
          "label": "Spatial record updates"
        }
      ]
    },
    {
      "source": "cms_conditions",
      "edges": [
        {
          "to": "enforce_investigate",
          "type": "primary",
          "label": "Breach flagged"
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        },
        {
          "to": "cms_condition_templates",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_reporting",
      "edges": [
        {
          "to": "bi_reporting",
          "type": "uses"
        }
      ]
    },
    {
      "source": "enforce_investigate",
      "edges": [
        {
          "to": "enforce_action",
          "type": "primary",
          "label": "Action expedient",
          "processOrder": 15
        },
        {
          "to": "portal_forms",
          "type": "uses"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        }
      ]
    },
    {
      "source": "enforce_action",
      "edges": [
        {
          "to": "notify_dispatch",
          "type": "uses"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        },
        {
          "to": "enforce_notice_templates",
          "type": "uses"
        }
      ]
    }
  ];

  var proposedContainers = (baseData.containers || []).map(function(c) {
    if (c.id === 'PORTAL') {
      var cIds = (c.componentIds || []).slice();
      var fIdx = cIds.indexOf('portal_fees');
      var sIdx = cIds.indexOf('portal_spatial');
      if (fIdx !== -1 && sIdx !== -1 && fIdx < sIdx) {
        cIds[fIdx] = 'portal_spatial';
        cIds[sIdx] = 'portal_fees';
      }
      return Object.assign({}, c, { componentIds: cIds });
    }
    return c;
  });

  var DM_DATA_PROPOSED = Object.assign({}, baseData, {
    containers: proposedContainers,
    relationships: proposedRelationships
  });

  global.DM_DATA_PROPOSED = DM_DATA_PROPOSED;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DM_DATA_PROPOSED;
  }
})(typeof window !== 'undefined' ? window : globalThis);
