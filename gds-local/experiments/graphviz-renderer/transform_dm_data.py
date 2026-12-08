#!/usr/bin/env python3
"""
Transform dm-data.json: subcontainer model — type as single string,
splits, new components, multi-container membership, uses edges.
"""
import json, copy, os

DATA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dm-data.json')

with open(DATA_PATH) as f:
    d = json.load(f)

# -----------------------------------------------------------------------
# Step 2: Reclassify existing components
# -----------------------------------------------------------------------

TYPE_MAP = {
    # pure process
    'portal_intake':        'process',
    'cms_reg':              'process',
    'cms_assess':           'process',
    'cms_determ':           'process',
    'enforce_investigate':  'process',
    # pure technology → reusable
    'rules_engine':         'reusable',
    'cms_payment':          'reusable',
    'cms_workflow':         'reusable',
    'gis':                  'reusable',
    'pubrec_spatial':       'reusable',
    'portal_forms':         'reusable',
    'notify_dispatch':      'reusable',
    'doc_mgmt':             'reusable',
    # dual-typed → process
    'portal_fees':          'process',
    'portal_spatial':       'process',
    'rules_check':          'process',
    'cms_alloc':            'process',
    'cms_conditions':       'process',
    'cms_reporting':        'process',
    'consult_public':       'process',
    'consult_statutory':    'process',
    'enforce_action':       'process',
    'pubrec_register':      'process',
    'pubrec_data':          'process',
}

for comp in d['components']:
    cid = comp['id']
    if cid in TYPE_MAP:
        comp['type'] = TYPE_MAP[cid]
    # Remove reusable boolean field
    comp.pop('reusable', None)

# -----------------------------------------------------------------------
# Step 2b: Update multi-container memberships for shared capabilities
# -----------------------------------------------------------------------
# cms_payment → also in PORTAL
# portal_forms → also in CONSULT, ENFORCE
# gis → also in PORTAL, PUBREC

for comp in d['components']:
    if comp['id'] == 'cms_payment':
        comp['containers'] = ['CMS', 'PORTAL']
    elif comp['id'] == 'portal_forms':
        comp['containers'] = ['PORTAL', 'CONSULT', 'ENFORCE']
    elif comp['id'] == 'gis':
        comp['containers'] = ['CMS', 'PORTAL', 'PUBREC']

# -----------------------------------------------------------------------
# Step 3: Add 4 new domain capability components
# -----------------------------------------------------------------------

NEW_DOMAIN_COMPONENTS = [
    {
        "id": "portal_fee_rules",
        "label": "Planning fee schedule",
        "type": "domain",
        "containers": ["PORTAL"],
        "lgam": {"layer": "Business Areas", "domain": "Planning and development"},
        "views": {
            "container": {"label": "Planning fee schedule", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Statutory fee calculation rules for planning applications",
                "content": [
                    "Encodes the fee schedule from the Town and Country Planning (Fees) Regulations",
                    "Calculates fees based on application type, floor area, site area, and other parameters",
                    "Handles exemptions, concessions, and fee variations"
                ]
            },
            "functions": {
                "summary": "Fee lookup, calculation, exemption handling",
                "items": [
                    "Application type to fee category mapping",
                    "Floor area and site area calculations",
                    "Exemption and concession rules",
                    "Fee variation for amendments and renewals"
                ]
            },
            "landscape": {
                "summary": "Embedded in case management or submission portal",
                "content": [
                    "Fee schedules may be hard-coded, configurable, or dynamically queried",
                    "The national fee schedule is updated periodically by regulation"
                ]
            },
            "reusability": {
                "summary": "Fee schedule structure is planning-specific",
                "content": [
                    "The fee calculation pattern (apply a schedule of rates to application parameters) exists in other services",
                    "The specific planning fee regulations are unique to this domain"
                ],
                "confidence": "medium"
            }
        }
    },
    {
        "id": "portal_validation_checklist",
        "label": "Planning validation checklist",
        "type": "domain",
        "containers": ["PORTAL"],
        "lgam": {"layer": "Business Areas", "domain": "Planning and development"},
        "views": {
            "container": {"label": "Planning validation checklist", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Local and national validation requirements for planning applications",
                "content": [
                    "Defines what documents, data, and certificates are required for each application type",
                    "Combines the national validation checklist with local authority requirements",
                    "Provides the ruleset that the Rules Engine executes against"
                ]
            },
            "functions": {
                "summary": "Document requirements, data requirements, local additions",
                "items": [
                    "National validation checklist requirements per application type",
                    "Local authority additional requirements",
                    "Conditional requirements based on site constraints",
                    "Required certificate and ownership declaration rules"
                ]
            },
            "landscape": {
                "summary": "Maintained per authority; partially standardised nationally",
                "content": [
                    "Each LPA maintains its own local validation checklist",
                    "MHCLG publishes national information requirements",
                    "ODP aims to standardise and encode these as machine-readable rules"
                ]
            },
            "reusability": {
                "summary": "Checklist content is planning-specific; checklist pattern is generic",
                "content": [
                    "The concept of a validation checklist exists in building control, licensing, and other regulatory submissions",
                    "The specific requirements are unique to planning"
                ],
                "confidence": "medium"
            }
        }
    },
    {
        "id": "consult_consultee_rules",
        "label": "Statutory consultee rules",
        "type": "domain",
        "containers": ["CONSULT"],
        "lgam": {"layer": "Business Areas", "domain": "Planning and development"},
        "views": {
            "container": {"label": "Statutory consultee rules", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Rules determining which statutory bodies must be consulted",
                "content": [
                    "Encodes the requirements from DMPO 2015 Schedule 4",
                    "Determines which consultees are triggered by application type, location, and constraints",
                    "Defines consultation timescales and standing advice applicability"
                ]
            },
            "functions": {
                "summary": "Consultee identification, timescale rules, standing advice",
                "items": [
                    "Application type to consultee mapping",
                    "Spatial trigger rules (flood zone → EA, listed building → Historic England)",
                    "Consultation period timescale management",
                    "Standing advice identification (when a full consultation is not required)"
                ]
            },
            "landscape": {
                "summary": "Encoded in case management systems or as configurable rules",
                "content": [
                    "Most CMS platforms have consultee configuration modules",
                    "The rules are nationally defined but LPAs may add voluntary consultees"
                ]
            },
            "reusability": {
                "summary": "Consultation rules pattern exists in other regulatory services",
                "content": [
                    "Building control, licensing, and environmental health all have statutory consultation requirements",
                    "The specific consultee list and trigger rules are planning-specific"
                ],
                "confidence": "medium"
            }
        }
    },
    {
        "id": "portal_constraint_rules",
        "label": "Planning constraint rules",
        "type": "domain",
        "containers": ["PORTAL"],
        "lgam": {"layer": "Business Areas", "domain": "Planning and development"},
        "views": {
            "container": {"label": "Planning constraint rules", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Rules mapping spatial constraints to application requirements",
                "content": [
                    "Defines how each constraint type (conservation area, TPO, flood zone, listed building) affects the application",
                    "Maps constraints to additional document requirements, consultation triggers, and policy considerations",
                    "Provides the domain logic that the spatial query results are evaluated against"
                ]
            },
            "functions": {
                "summary": "Constraint-to-requirement mapping, policy triggers",
                "items": [
                    "Conservation area → heritage statement required",
                    "Flood zone → EA consultation triggered, flood risk assessment required",
                    "TPO → arboricultural impact assessment may be required",
                    "Listed building → listed building consent application required"
                ]
            },
            "landscape": {
                "summary": "Encoded in submission portals or case management rules",
                "content": [
                    "PlanX encodes these as rules-as-code in the submission flow",
                    "Legacy systems often rely on officers identifying constraints manually post-submission"
                ]
            },
            "reusability": {
                "summary": "Constraint mapping is planning-specific; spatial rule pattern is generic",
                "content": [
                    "The pattern of querying spatial data and applying rules based on results is reusable",
                    "The specific planning constraints and their consequences are unique to this domain"
                ],
                "confidence": "medium"
            }
        }
    }
]

d['components'].extend(NEW_DOMAIN_COMPONENTS)

# -----------------------------------------------------------------------
# Step 4: Add 6 new reusable capability components
# -----------------------------------------------------------------------

NEW_REUSABLE_COMPONENTS = [
    {
        "id": "identity_access",
        "label": "Identity and access",
        "type": "reusable",
        "containers": ["PORTAL", "CMS", "ENFORCE"],
        "lgam": {"layer": "Security", "domain": "Identity and access management"},
        "views": {
            "container": {"label": "Identity and access", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Authentication and authorisation for users and systems",
                "content": [
                    "Authenticates applicants, agents, officers, and external system connections",
                    "Manages role-based access control (public vs officer vs admin)",
                    "Supports agent SSO for high-frequency planning agents"
                ]
            },
            "functions": {
                "summary": "Authentication, authorisation, SSO, role management",
                "items": [
                    "User authentication (applicant, agent, officer)",
                    "Role-based access control",
                    "Agent single sign-on (OIDC/SAML)",
                    "API authentication for system integrations"
                ]
            },
            "landscape": {
                "summary": "Council-wide IAM or built into individual systems",
                "content": [
                    "Some councils have corporate identity platforms",
                    "Others rely on per-system authentication",
                    "Agent SSO is an emerging requirement driven by high-volume agents"
                ]
            },
            "reusability": {
                "summary": "Corporate capability shared across all council services",
                "content": [
                    "Identity and access management is a Security layer capability",
                    "Authentication infrastructure is shared; authorisation rules are per-service"
                ],
                "confidence": "high"
            }
        }
    },
    {
        "id": "api_gateway",
        "label": "API gateway",
        "type": "reusable",
        "containers": ["PORTAL", "CMS", "CONSULT", "PUBREC"],
        "lgam": {"layer": "Integration", "domain": "API management"},
        "views": {
            "container": {"label": "API gateway", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Manages API traffic between internal and external systems",
                "content": [
                    "Routes data between submission portals, case management, and external services",
                    "Provides a single auditable egress/ingress point for all API traffic",
                    "Enforces rate limits, authentication, and schema validation"
                ]
            },
            "functions": {
                "summary": "API routing, authentication, rate limiting, schema validation",
                "items": [
                    "Inbound API routing from national portals",
                    "Outbound API calls to statutory consultees and data platforms",
                    "Rate limiting and throttling",
                    "Request/response logging and audit"
                ]
            },
            "landscape": {
                "summary": "Corporate API gateway or per-system integration",
                "content": [
                    "May be a corporate API management platform",
                    "Or implemented as integration middleware within the case management system"
                ]
            },
            "reusability": {
                "summary": "Corporate integration infrastructure",
                "content": [
                    "API gateway is an Integration layer capability shared across all council services"
                ],
                "confidence": "high"
            }
        }
    },
    {
        "id": "public_engagement",
        "label": "Public engagement platform",
        "type": "reusable",
        "containers": ["CONSULT"],
        "lgam": {"layer": "Capabilities", "domain": "Forms"},
        "views": {
            "container": {"label": "Public engagement platform", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Enables public participation in consultation processes",
                "content": [
                    "Provides the platform for publishing items for public comment",
                    "Manages comment submission, moderation, and display",
                    "Not planning-specific — any service needing public input can use this pattern"
                ]
            },
            "functions": {
                "summary": "Comment collection, moderation, display, notification",
                "items": [
                    "Publish consultation items with supporting documents",
                    "Accept and store public comments",
                    "Moderate comments before publication",
                    "Display comments for officer review"
                ]
            },
            "landscape": {
                "summary": "Built into planning public access or standalone consultation tools",
                "content": [
                    "Most planning back-office systems include a public access comment module",
                    "Some councils use dedicated consultation platforms (e.g., Citizen Space)"
                ]
            },
            "reusability": {
                "summary": "Public consultation pattern reusable across many services",
                "content": [
                    "Local plans, licensing, traffic orders, and other services all need public consultation",
                    "The consultation pattern is generic; the statutory requirements differ per service"
                ],
                "confidence": "high"
            }
        }
    },
    {
        "id": "inbound_messaging",
        "label": "Inbound message handling",
        "type": "reusable",
        "containers": ["CONSULT"],
        "lgam": {"layer": "Integration", "domain": "Asynchronous messaging"},
        "views": {
            "container": {"label": "Inbound message handling", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Receives and routes inbound messages from external parties",
                "content": [
                    "Receives consultation responses from statutory bodies via API, email, or letter",
                    "Routes inbound messages to the correct case for officer review",
                    "Tracks receipt against consultation deadlines"
                ]
            },
            "functions": {
                "summary": "Message receipt, routing, deadline tracking",
                "items": [
                    "API response ingestion from statutory consultees",
                    "Email parsing and attachment extraction",
                    "Case matching and routing",
                    "Receipt confirmation and deadline tracking"
                ]
            },
            "landscape": {
                "summary": "Moving from email to API-based exchange",
                "content": [
                    "Legacy: consultation responses arrive by email or letter and are manually indexed",
                    "Emerging: API-based exchange with automatic case matching"
                ]
            },
            "reusability": {
                "summary": "Inbound message handling is a generic integration pattern",
                "content": [
                    "Any service receiving external responses needs inbound message handling",
                    "The routing rules and case matching are service-specific"
                ],
                "confidence": "high"
            }
        }
    },
    {
        "id": "bi_reporting",
        "label": "BI and reporting platform",
        "type": "reusable",
        "containers": ["CMS"],
        "lgam": {"layer": "Data and Information", "domain": "Business intelligence and analytics"},
        "views": {
            "container": {"label": "BI and reporting platform", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Dashboards, reports, and analytics for performance and statutory returns",
                "content": [
                    "Provides the reporting infrastructure for management dashboards and statutory returns",
                    "Aggregates case data for performance monitoring and trend analysis",
                    "Supports PS1/PS2 statutory return generation"
                ]
            },
            "functions": {
                "summary": "Dashboards, KPI tracking, statutory returns, data export",
                "items": [
                    "Performance dashboards (speed of determination, caseload)",
                    "Statutory return generation (PS1/PS2)",
                    "Trend analysis and benchmarking",
                    "Data export for external analytics tools"
                ]
            },
            "landscape": {
                "summary": "CMS built-in reporting or external BI tools",
                "content": [
                    "Most case management systems include basic reporting modules",
                    "Many councils supplement with external BI platforms (Power BI, Tableau)"
                ]
            },
            "reusability": {
                "summary": "BI infrastructure is corporate; metrics are domain-specific",
                "content": [
                    "Reporting and dashboard infrastructure is shared across all council services",
                    "The specific KPIs, statutory return formats, and data models are planning-specific"
                ],
                "confidence": "high"
            }
        }
    },
    {
        "id": "search_public_access",
        "label": "Search and public access",
        "type": "reusable",
        "containers": ["PUBREC"],
        "lgam": {"layer": "Data and Information", "domain": "Enterprise search and data indexing"},
        "views": {
            "container": {"label": "Search and public access", "showTags": True},
            "process": {"visible": False}
        },
        "detail": {
            "purpose": {
                "summary": "Public search interface for the planning register and documents",
                "content": [
                    "Provides search and browse functionality for the statutory planning register",
                    "Indexes applications, decisions, and documents for public discovery",
                    "Supports advanced search by location, application type, status, and date"
                ]
            },
            "functions": {
                "summary": "Full-text search, spatial search, filtering, indexing",
                "items": [
                    "Application search by reference, address, or postcode",
                    "Spatial search (map-based application discovery)",
                    "Status filtering and date range queries",
                    "Document indexing and retrieval"
                ]
            },
            "landscape": {
                "summary": "Built into public access module or standalone search",
                "content": [
                    "Most planning back-office systems include a public access search interface",
                    "Some councils use dedicated search platforms for improved user experience"
                ]
            },
            "reusability": {
                "summary": "Search infrastructure is corporate; index schema is domain-specific",
                "content": [
                    "Enterprise search is shared across council services",
                    "The specific index schema, facets, and spatial search configuration are planning-specific"
                ],
                "confidence": "high"
            }
        }
    }
]

d['components'].extend(NEW_REUSABLE_COMPONENTS)

# -----------------------------------------------------------------------
# Step 4b: Update container componentIds
# -----------------------------------------------------------------------

# Build a lookup for easy manipulation
container_map = {c['id']: c for c in d['containers']}

def add_to_container(cont_id, comp_id):
    if comp_id not in container_map[cont_id]['componentIds']:
        container_map[cont_id]['componentIds'].append(comp_id)

# PORTAL additions
add_to_container('PORTAL', 'portal_fee_rules')
add_to_container('PORTAL', 'portal_validation_checklist')
add_to_container('PORTAL', 'portal_constraint_rules')
add_to_container('PORTAL', 'identity_access')
add_to_container('PORTAL', 'api_gateway')
add_to_container('PORTAL', 'cms_payment')   # multi-container
add_to_container('PORTAL', 'gis')            # multi-container

# CMS additions
add_to_container('CMS', 'identity_access')
add_to_container('CMS', 'api_gateway')
add_to_container('CMS', 'bi_reporting')

# CONSULT additions
add_to_container('CONSULT', 'consult_consultee_rules')
add_to_container('CONSULT', 'public_engagement')
add_to_container('CONSULT', 'inbound_messaging')
add_to_container('CONSULT', 'api_gateway')
add_to_container('CONSULT', 'portal_forms')   # multi-container

# ENFORCE additions
add_to_container('ENFORCE', 'identity_access')
add_to_container('ENFORCE', 'portal_forms')   # multi-container

# PUBREC additions
add_to_container('PUBREC', 'api_gateway')
add_to_container('PUBREC', 'search_public_access')
add_to_container('PUBREC', 'gis')             # multi-container

# -----------------------------------------------------------------------
# Step 5: Add 32 "uses" relationships
# -----------------------------------------------------------------------

USES_EDGES = [
    {"from": "portal_fees",          "to": "portal_fee_rules",          "type": "uses"},
    {"from": "portal_fees",          "to": "cms_payment",               "type": "uses"},
    {"from": "portal_spatial",       "to": "portal_constraint_rules",   "type": "uses"},
    {"from": "portal_spatial",       "to": "gis",                       "type": "uses"},
    {"from": "rules_check",          "to": "portal_validation_checklist","type": "uses"},
    {"from": "rules_check",          "to": "portal_forms",              "type": "uses"},
    {"from": "rules_check",          "to": "rules_engine",              "type": "uses"},
    {"from": "portal_intake",        "to": "portal_forms",              "type": "uses"},
    {"from": "portal_intake",        "to": "identity_access",           "type": "uses"},
    {"from": "cms_reg",              "to": "cms_workflow",              "type": "uses"},
    {"from": "cms_alloc",            "to": "cms_workflow",              "type": "uses"},
    {"from": "cms_assess",           "to": "gis",                       "type": "uses"},
    {"from": "cms_assess",           "to": "doc_mgmt",                  "type": "uses"},
    {"from": "cms_determ",           "to": "cms_workflow",              "type": "uses"},
    {"from": "cms_determ",           "to": "notify_dispatch",           "type": "uses"},
    {"from": "cms_determ",           "to": "doc_mgmt",                  "type": "uses"},
    {"from": "cms_conditions",       "to": "cms_workflow",              "type": "uses"},
    {"from": "cms_conditions",       "to": "notify_dispatch",           "type": "uses"},
    {"from": "cms_reporting",        "to": "bi_reporting",              "type": "uses"},
    {"from": "consult_public",       "to": "public_engagement",         "type": "uses"},
    {"from": "consult_public",       "to": "portal_forms",              "type": "uses"},
    {"from": "consult_statutory",    "to": "notify_dispatch",           "type": "uses"},
    {"from": "consult_statutory",    "to": "inbound_messaging",         "type": "uses"},
    {"from": "consult_statutory",    "to": "consult_consultee_rules",   "type": "uses"},
    {"from": "enforce_investigate",  "to": "portal_forms",              "type": "uses"},
    {"from": "enforce_investigate",  "to": "doc_mgmt",                  "type": "uses"},
    {"from": "enforce_action",       "to": "notify_dispatch",           "type": "uses"},
    {"from": "enforce_action",       "to": "doc_mgmt",                  "type": "uses"},
    {"from": "pubrec_register",      "to": "doc_mgmt",                  "type": "uses"},
    {"from": "pubrec_register",      "to": "search_public_access",      "type": "uses"},
    {"from": "pubrec_data",          "to": "api_gateway",               "type": "uses"},
    {"from": "pubrec_spatial",       "to": "gis",                       "type": "uses"},
]

d['relationships'].extend(USES_EDGES)

# -----------------------------------------------------------------------
# Step 6: Remove superseded data relationships
# -----------------------------------------------------------------------
# Remove: cms_assess -> gis (type: data)
# Remove: cms_determ -> doc_mgmt (type: data)
# Remove: cms_assess -> doc_mgmt (type: data)  (also superseded by uses)

def is_superseded(r):
    if r.get('type') == 'data':
        if r['from'] == 'cms_assess' and r['to'] == 'gis':
            return True
        if r['from'] == 'cms_determ' and r['to'] == 'doc_mgmt':
            return True
        if r['from'] == 'cms_assess' and r['to'] == 'doc_mgmt':
            return True
    return False

d['relationships'] = [r for r in d['relationships'] if not is_superseded(r)]

# -----------------------------------------------------------------------
# Write output
# -----------------------------------------------------------------------
with open(DATA_PATH, 'w') as f:
    json.dump(d, f, indent=2)
    f.write('\n')

print('Transform complete.')
print(f'Components: {len(d["components"])}')
print(f'Relationships: {len(d["relationships"])} (uses: {len([r for r in d["relationships"] if r["type"] == "uses"])})')
types = {}
for c in d['components']:
    types[c['type']] = types.get(c['type'], 0) + 1
print(f'Types: {types}')
