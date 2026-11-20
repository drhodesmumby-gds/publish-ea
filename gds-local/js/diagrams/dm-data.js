var _root = (typeof window !== "undefined") ? window : (typeof global !== "undefined" ? global : this);
_root.DM_DATA = {
  "meta": {
    "id": "dm",
    "system": "Planning and Development",
    "subarea": "Development Management",
    "version": "3.0",
    "model": "Local Government Architecture Model (LGAM) v3 — Development Management",
    "framework": "Cabinet Office LGAM Reference Architecture (86 Published Landing-Page Nodes)"
  },
  "actors": [
    {
      "id": "applicant",
      "label": "Applicant / Agent",
      "type": "actor",
      "containers": [
        "INGRESS_REF",
        "EGRESS_REF"
      ],
      "containerOverrides": {
        "INGRESS_REF": {
          "label": "Applicant / Agent (Submission)"
        },
        "EGRESS_REF": {
          "label": "Applicant / Agent (Decision Notice)"
        }
      }
    },
    {
      "id": "public",
      "label": "Public",
      "type": "actor",
      "containers": [
        "CONSULT_REF",
        "EGRESS_REF"
      ],
      "containerOverrides": {
        "CONSULT_REF": {
          "label": "Public (Comments)"
        },
        "EGRESS_REF": {
          "label": "Public (Register Inspection)"
        }
      }
    },
    {
      "id": "consultees",
      "label": "Statutory Consultees",
      "type": "actor",
      "containers": [
        "CONSULT_REF"
      ]
    }
  ],
  "external": [
    {
      "id": "natportal",
      "label": "Commercial Submission Portal (e.g. Planning Portal / TerraQuest)",
      "type": "external",
      "containers": [
        "INGRESS_REF"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        }
      ],
      "specificityGapId": "G-09",
      "specificityGapNote": "Privately owned commercial submission portals (e.g. Planning Portal Ltd / TerraQuest) ingest applicant filings under commercial SLA; distinct from national open data platforms."
    },
    {
      "id": "mapping",
      "label": "Corporate GIS & OS MasterMap / UPRN Gazetteer (CA-07)",
      "type": "external",
      "containers": [
        "CONSULT_REF"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        }
      ],
      "specificityGapId": "G-10",
      "specificityGapNote": "Council corporate GIS infrastructure and definitive LLPG/UPRN gazetteer service providing spatial boundaries and address resolution."
    },
    {
      "id": "opendata",
      "label": "MHCLG Planning Data Platform",
      "type": "external",
      "containers": [
        "EGRESS_REF"
      ],
      "lgamNodes": [
        {
          "id": "INT-02",
          "name": "Data integration and pipelines (ETL/ELT)",
          "layer": "Integration"
        }
      ],
      "specificityGapId": "G-09",
      "specificityGapNote": "National statutory planning open data platform aggregating standardized open planning feeds across local planning authorities."
    },
    {
      "id": "titlereg",
      "label": "HM Land Registry — National LLC & Title Register (INT-07)",
      "type": "external",
      "containers": [
        "CONSULT_REF"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "differenceId": "D-15",
      "specificityGapNote": "National digital register of local land charges; receiving authority for planning charges, bilateral S106 deeds, and title boundary verifications."
    },
    {
      "id": "ext_pins",
      "label": "The Planning Inspectorate (PINS) (INT-07 / INT-04)",
      "type": "external",
      "containers": [
        "EGRESS_REF"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "INT-04",
          "name": "File transfer management",
          "layer": "Integration"
        }
      ],
      "differenceId": "D-14",
      "specificityGapNote": "National appellate tribunal adjudicating Section 78 planning appeals, enforcement appeals, and Secretary of State call-ins."
    },
    {
      "id": "ext_pp_bc",
      "label": "Peer Subdomains: Planning Policy (PP) & Building Control (BC) (BA-09)",
      "type": "external",
      "containers": [
        "CONSULT_REF"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "specificityGapNote": "Sister subdomains within Planning and Development (BA-09): Planning Policy provides Local Plan designations and policies (PP-P19); Building Control receives commencement & completion handoffs (BC-P01/P13)."
    }
  ],
  "components": [
    {
      "id": "portal_intake",
      "label": "Validate Submission Schema & Issue Receipt",
      "type": "function",
      "containers": [
        "PORTAL"
      ],
      "detail": {
        "purpose": {
          "summary": "Final submission package gatekeeping, cryptographic timestamping, and dispatch",
          "content": [
            "Applies Day 0 submission timestamp, generates reference receipt, and dispatches structured package to validation."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Validate Submission Schema & Issue Receipt",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Validate schema & receipt",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Planning application intake & gatekeeping"
      },
      "stages": [
        2
      ],
      "reuseScope": "pattern",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Receives submitted payload and registers initial intake timestamp.",
      "dmContext": "Validates payload schema completeness, records submission timestamp, and dispatches intake package to the back office.",
      "domainObjects": [
        "Application",
        "Applicant"
      ],
      "occurrences": [
        {
          "stage": 1,
          "stageName": "Stage 1: Pre-App & Advice",
          "purpose": "Ingests pre-application enquiries and permitted development preliminary check requests.",
          "reusableScope": "Pattern reusable",
          "confidence": "High confidence",
          "rules": "Local pre-application charging schedule and scope guidelines"
        },
        {
          "stage": 2,
          "stageName": "Stage 2: Submission & Validation",
          "purpose": "Ingests statutory 1App planning application and triggers automated validation pre-flight checks.",
          "reusableScope": "Pattern reusable",
          "confidence": "High confidence",
          "rules": "DMPO 2015 Art. 7 mandatory particulars, red-line polygon validation, ownership certificates A-D"
        }
      ],
      "reuseAssessment": {
        "verdict": "Submission intake pattern is reusable across all regulatory casework; question set is planning-specific.",
        "confidence": "Medium confidence",
        "rulesAndConfig": "Requires configuration of 1App question hierarchies, national fee tables, and GIS spatial constraint triggers.",
        "constraints": "Coupled to national planning submission formats and statutory ownership certificate legal rules."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Applicant",
          "Site",
          "Evidence",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Applicant submission payload & digital certificates",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 7"
          },
          {
            "direction": "produces",
            "record": "Draft Planning Application Submission Record",
            "standard": "Structured planning application dataset with verified submission receipt",
            "basis": "DMPO 2015 Art. 7"
          },
          {
            "direction": "exchanges",
            "record": "Portal intake submission feed",
            "standard": "Secure Service Interface submission payload",
            "basis": "Local Government Act 1972 s111"
          }
        ]
      },
      "currentLandscape": {
        "summary": "National Planning Portal (Planning Portal Ltd) dominant; PlanX / Open Digital Planning emerging modular alternative; bespoke local e-forms for pre-app (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Flat PDF attachments submitted via national portals strip machine-readable parameters and require manual re-keying into back-office case files (~50% initial invalidation rate across England)."
      ],
      "genericTitle": "Application Submission Gatekeeping",
      "genericRealisation": "Web portal form engine",
      "genericConfiguration": "Dynamic form schemas, file attachment size limits & validation rules",
      "dataContract": {
        "consumes": [
          "Applicant profile",
          "Proposal details",
          "Evidence documents"
        ],
        "produces": [
          "Validated submission package",
          "Submission receipt declaration"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "function",
      "statutoryClock": "Initial receipt timestamping (Day 0)",
      "visibility": "Public / Authenticated applicant & agent portal",
      "enables": [
        "stage_1_submission"
      ],
      "deployedOnto": [
        "form_builder",
        "api_gateway"
      ],
      "usesPlatformServices": [
        "address_lookup_service",
        "malware_scanning",
        "rate_limited_api_ingestion"
      ],
      "parameterisedBy": [
        "portal_validation_checklist"
      ],
      "reuse": {
        "category": "Pattern",
        "reason": "Standard digital form submission and gatekeeping pattern adaptable across regulatory casework regimes."
      },
      "advancesStage": "stage_1_submission",
      "servedByLacs": [
        "portal_forms",
        "portal_citizen_id"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-09",
      "specificityGapNote": "Specific gap G-09: Cryptographically timestamps Day 0 submission package and verifies payload integrity from commercial portals (Planning Portal) or local digital front-ends.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P03",
        "DM-02-01",
        "CP-02"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedByLtcs": [
        "form_builder",
        "api_gateway"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP",
        "CON-PORTAL-LOCKIN"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Validate Submission Schema & Issue Receipt"
    },
    {
      "id": "portal_fees",
      "label": "Statutory Fee Calculation",
      "type": "reusable",
      "containers": [
        "PORTAL"
      ],
      "detail": {
        "purpose": {
          "summary": "Statutory fee calculation integrated into the submission flow",
          "content": [
            "Calculates planning application fees based on application type, floor area, and other parameters from the Fees Regulations",
            "Integrated into the submission flow so applicants see the exact fee before paying"
          ]
        },
        "functions": {
          "summary": "Fee schedule application, exemption handling, real-time calculation",
          "items": [
            "Applies the statutory fee schedule from the Town and Country Planning (Fees) Regulations 2012",
            "Handles fee exemptions (listed building consent, tree works)",
            "Calculates fees in real-time as the applicant completes the form"
          ]
        },
        "landscape": {
          "summary": "Built into PlanX; manual in legacy portals",
          "content": [
            "<strong>PlanX</strong> calculates fees dynamically based on structured application data",
            "The Planning Portal calculates fees but using a less dynamic approach",
            "Under legacy systems, fee calculation is often manual or semi-automated with lookup tables"
          ]
        },
        "reusability": {
          "summary": "Fee calculation logic is domain-specific; pattern is reusable",
          "content": [
            "The configurable fee schedule pattern is reusable across council services that charge fees",
            "The specific fee rules (Fees Regulations 2012) are unique to planning"
          ],
          "confidence": "medium"
        },
        "information": {
          "summary": "Reads proposal characteristics; produces statutory fee assessment and payment receipt",
          "items": [
            "Reads: Application category, site area (ha), dwelling count, and gross floor space (sqm)",
            "Produces: Itemised statutory fee calculation breakdown and payment reconciliation receipt",
            "Exchanges with: Corporate payment gateway for transaction settlement and Proof of payment"
          ]
        },
        "constraints": {
          "summary": "Complex statutory fee schedules and non-standard concession edge cases",
          "items": [
            "Statutory driver: Town and Country Planning (Fees for Applications, Deemed Applications, Requests and Site Visits) (England) Regulations 2012 (as amended)",
            "Pain point: Ambiguous mixed-use floor area metrics and complex exemption rules (parish council or disability exemptions) cause frequent fee discrepancy disputes"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Statutory Fee Calculation",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Calculate fee",
          "showTags": false,
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Payments",
        "component": "Statutory fee calculation"
      },
      "stages": [
        1,
        2
      ],
      "reuseScope": "pattern",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Multi-variable calculation engine applying category-based formulas, site area thresholds, and statutory fee caps.",
      "dmContext": "Computes statutory fees under Town and Country Planning (Fees for Applications) Regulations, handling mixed-use proposals, prior approvals, and exemptions.",
      "domainObjects": [
        "Application",
        "Development"
      ],
      "occurrences": [
        {
          "stage": 1,
          "branch": null,
          "title": "Pre-application fee calculation",
          "context": "Estimates fee payable for informal planning enquiries under local authority pre-application charging schedules.",
          "referenceData": [
            "portal_fee_rules"
          ],
          "creates": [
            "Fee assessment"
          ],
          "reads": [
            "Proposal",
            "Site"
          ]
        },
        {
          "stage": 2,
          "branch": null,
          "title": "Statutory application fee calculation",
          "context": "Computes mandatory statutory fee under Town and Country Planning (Fees for Applications...) Regulations 2012 before validation.",
          "referenceData": [
            "portal_fee_rules"
          ],
          "creates": [
            "Fee assessment"
          ],
          "reads": [
            "Application",
            "Proposal",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment fee calculation",
          "context": "Determines statutory fee for non-material and minor material amendments under Regulation 11D of the 2012 Regulations.",
          "referenceData": [
            "portal_fee_rules"
          ],
          "creates": [
            "Fee assessment"
          ],
          "reads": [
            "Application",
            "Proposal"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Calculation engine logic is reusable across council charging services with domain-specific fee schedule tables.",
        "confidence": "High confidence",
        "rulesAndConfig": "Complex statutory rules including mixed-use formulas, floor space bands, site area max caps, and charity/disability exemptions.",
        "constraints": "Statutory instrument revisions must be propagated simultaneously across all council submission points."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Application parameters (category, area, units)",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "Planning Fees Regulations 2012"
          },
          {
            "direction": "produces",
            "record": "Fee assessment record & receipt statement",
            "standard": "Statutory fee assessment receipt",
            "basis": "TCPA 1990 s303"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Calculated within national portals (Planning Portal fee calculator) or back-office fee assessment screens; payment via corporate card merchant (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Incorrect fee calculations on complex mixed-use developments remain a primary cause of application invalidation and administrative friction."
      ],
      "realisedBy": [
        "Planning Application Submission Portal (PORTAL)",
        "Case Management System (CMS)"
      ],
      "configuredBy": "Statutory planning fee calculation rules",
      "genericTitle": "Dynamic Casework Fee Calculation Engine",
      "genericRealisation": "Rules engine / Billing calculator",
      "genericConfiguration": "Tiered calculation matrices, area thresholds & statutory caps",
      "dataContract": {
        "consumes": [
          "Development proposal parameter",
          "Site boundary polygon",
          "Application metadata"
        ],
        "produces": [
          "Fee assessment calculation",
          "Fee exemption audit statement"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Submission portal",
      "reuse": {
        "category": "Common",
        "reason": "Tiered charging calculations recur across council fees; only the fee schedule and exemption criteria vary by service."
      },
      "deployedOnto": [
        "rules_engine_ltc",
        "api_gateway"
      ],
      "usesPlatformServices": [
        "card_payment_authorisation",
        "rate_limited_api_ingestion"
      ],
      "dataEntities": {
        "creates": [
          "Fee assessment"
        ],
        "reads": [
          "Proposal",
          "Site",
          "Application"
        ]
      },
      "statutoryClock": "Fee assessment reconciliation prior to statutory clock activation",
      "visibility": "Public / Authenticated applicant & agent portal",
      "enables": [
        "stage_1_submission"
      ],
      "parameterisedBy": [
        "portal_fee_rules"
      ],
      "servesFunctions": [
        "portal_fee_settle"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "api_gateway"
      ],
      "commonality": "Variant",
      "differenceId": "D-02",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-02: Evaluates complex statutory planning fee formulas, mixed-use schedules, concession rates, and exemption rules.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P04",
        "DM-02-02",
        "CP-03"
      ],
      "lgamNodes": [
        {
          "id": "CAP-06",
          "name": "Cap_Payments",
          "layer": "Capabilities"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "LEG-FEES-2012",
        "RULE-FEE-2012"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Statutory Fee Calculation"
    },
    {
      "id": "portal_spatial",
      "label": "Spatial & Gazetteer Lookup",
      "type": "reusable",
      "containers": [
        "PORTAL",
        "VALID"
      ],
      "detail": {
        "purpose": {
          "summary": "Real-time spatial constraint queries during submission",
          "content": [
            "Queries spatial constraint datasets at the point of submission based on the application site boundary",
            "Enables the submission form to adapt dynamically — asking additional questions and requiring additional documents when constraints apply"
          ]
        },
        "functions": {
          "summary": "Constraint detection, form adaptation, data enrichment",
          "items": [
            "Queries conservation areas, TPOs, listed buildings, Article 4 directions, and flood zones",
            "Adapts the form to show additional questions relevant to detected constraints",
            "Enriches the application data with spatial context before submission"
          ]
        },
        "landscape": {
          "summary": "Built into PlanX via GIS API; not available in legacy portals",
          "content": [
            "<strong>PlanX</strong> queries the council's GIS layers via API during form completion",
            "The Planning Portal does not perform real-time spatial constraint queries at submission",
            "Legacy council portals have no spatial integration at the submission stage"
          ]
        },
        "reusability": {
          "summary": "Spatial query pattern reusable for location-dependent services",
          "content": [
            "The real-time spatial query pattern is reusable for building control, licensing, and environmental health",
            "The specific constraint datasets queried are planning-specific"
          ],
          "confidence": "medium"
        },
        "information": {
          "summary": "Reads red-line site boundary geometry; produces planning constraint intersection report",
          "items": [
            "Reads: Digital red-line boundary polygon (GeoJSON / GML format) and UPRN",
            "Produces: Machine-readable Planning Constraints Intersection Report (Article 4, Conservation Area, Flood Zones 2/3, SSSI, TPO)",
            "Flows to: Completeness check and dynamic question generator to prompt statutory submission documents"
          ]
        },
        "constraints": {
          "summary": "Cadastral data latency, spatial precision, and cross-boundary designation alignment",
          "items": [
            "Statutory driver: DMPO 2015 Article 5 requirement for location plan identifying land to which application relates",
            "Pain point: Discrepancies between Ordnance Survey MasterMap base revisions and council GIS layers trigger false-positive constraint flags"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Spatial & Gazetteer Lookup",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Screen constraints",
          "showTags": false,
          "visible": false
        }
      },
      "lgam": {
        "layer": "Corporate Areas",
        "domain": "FG_GIS",
        "component": "Boundary capture & spatial query"
      },
      "stages": [
        1,
        2
      ],
      "reuseScope": "pattern",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Enables digital boundary polygon drawing, snap-to-OS MasterMap topography, and spatial georeferencing against coordinate systems.",
      "dmContext": "Captures the statutory red-line planning application boundary and blue-line contiguous land ownership boundary.",
      "domainObjects": [
        "Site",
        "Application"
      ],
      "occurrences": [
        {
          "stage": 1,
          "branch": null,
          "title": "Pre-application site boundary plotting",
          "context": "Informal red-line boundary definition against Ordnance Survey MasterMap for preliminary zoning and constraint checks.",
          "referenceData": [
            "portal_constraint_rules"
          ],
          "creates": [
            "Site"
          ],
          "reads": [
            "Site"
          ]
        },
        {
          "stage": 2,
          "branch": null,
          "title": "Statutory application boundary capture",
          "context": "Captures mandatory red-line application boundary and blue-line contiguous ownership polygons under DMPO 2015 Article 7.",
          "referenceData": [
            "portal_constraint_rules"
          ],
          "creates": [
            "Site"
          ],
          "reads": [
            "Application",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Alleged breach boundary delineation",
          "context": "Georeferenced site perimeter capture for enforcement investigation dossiers and statutory notice plans.",
          "referenceData": [
            "portal_constraint_rules"
          ],
          "creates": [
            "Site"
          ],
          "reads": [
            "Enforcement case",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal boundary verification",
          "context": "Verification of appeal site extent against original application boundary for Planning Inspectorate submission.",
          "referenceData": [
            "portal_constraint_rules"
          ],
          "creates": [
            "Site"
          ],
          "reads": [
            "Appeal",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment boundary comparison",
          "context": "Spatial boundary differential overlay between approved scheme and proposed Section 73 / Section 96A amendment.",
          "referenceData": [
            "portal_constraint_rules"
          ],
          "creates": [
            "Site"
          ],
          "reads": [
            "Application",
            "Site"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Spatial point-in-polygon intersection pattern is reusable across any spatially bounded council service (licensing, highways, environmental health).",
        "confidence": "High confidence",
        "rulesAndConfig": "Spatial layers require authoritative GIS synchronization; buffers and geometric tolerance rules vary by constraint category.",
        "constraints": "Dependent on high-quality vector boundaries for local constraints, which often suffer from format obsolescence or boundary imprecision."
      },
      "materialInformation": {
        "domainObjects": [
          "Site",
          "Constraint",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Red-line boundary polygon & OS base mapping",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 7"
          },
          {
            "direction": "produces",
            "record": "Spatial constraint intersection report",
            "standard": "Authoritative constraint intersection record",
            "basis": "Planning (Listed Buildings and Conservation Areas) Act 1990"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Embedded in modern digital services (PlanX); traditionally performed manually by Technical Support Officers looking up corporate GIS desktops (named products illustrative only).",
        "confidence": "Medium confidence"
      },
      "painPoints": [
        "Legacy submission portals lack real-time GIS lookup, causing applicants to submit unaware of conservation areas or TPOs until notified of invalidation weeks later."
      ],
      "realisedBy": [
        "Corporate GIS Platform (GIS)",
        "Planning Application Submission Portal (PORTAL)"
      ],
      "configuredBy": "Spatial constraint intersection & buffer rules",
      "genericTitle": "Geographic Constraint Screening Engine",
      "genericRealisation": "GIS spatial database & vector map engine",
      "genericConfiguration": "Spatial coordinate systems, layer schemas & buffer tolerances",
      "dataContract": {
        "consumes": [
          "Site boundary polygon",
          "Cadastral land parcel",
          "Application reference"
        ],
        "produces": [
          "Authoritative site polygon",
          "Intersected planning constraint set"
        ]
      },
      "spurs": [
        "appeals",
        "enforcement",
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Submission portal",
      "reuse": {
        "category": "Pattern",
        "reason": "Digital red-line boundary capture is a shared pattern for location-based regulatory regimes, while planning boundary conventions are domain-specific."
      },
      "deployedOnto": [
        "geoprocessing_engine",
        "map_server"
      ],
      "usesPlatformServices": [
        "address_lookup_service",
        "map_rendering",
        "spatial_query"
      ],
      "dataEntities": {
        "creates": [
          "Site"
        ],
        "reads": [
          "Site",
          "Application",
          "Enforcement case",
          "Appeal"
        ]
      },
      "visibility": "Public / Authenticated applicant & agent portal",
      "enables": [
        "stage_0_preapp",
        "stage_1_submission"
      ],
      "parameterisedBy": [
        "portal_constraint_rules"
      ],
      "servesFunctions": [
        "portal_boundary_screen",
        "portal_intake"
      ],
      "servedByLtcs": [
        "geoprocessing_engine",
        "map_server"
      ],
      "commonality": "Shared",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Specificity gap G-10: Distinguishes corporate GIS infrastructure and UPRN address gazetteer services (CA-07) from spatial constraint datasets (DAT-08) fed by Planning Policy (PP-P19).",
      "lifecycleStage": "S01 Engage and advise",
      "dmProcessIds": [
        "DM-P01",
        "DM-P03",
        "DM-01-01",
        "DM-02-01"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        }
      ],
      "servedBy": [
        {
          "id": "geoprocessing_engine",
          "label": "Spatial Database & Geoprocessing Engine"
        },
        {
          "id": "map_server",
          "label": "Web Map Tile & Feature Server"
        }
      ],
      "sharedSubdomains": [
        "DM",
        "PP"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-UPRN-BS7666"
      ],
      "exchangeIds": [
        "EX-04"
      ],
      "title": "Spatial & Gazetteer Lookup"
    },
    {
      "id": "rules_check",
      "label": "Check Completeness Against Validation Lists",
      "type": "function",
      "containers": [
        "VALID"
      ],
      "detail": {
        "purpose": {
          "summary": "Automated completeness checking against national and local validation criteria",
          "content": [
            "Checks submitted materials against national and local checklists before casework docketing."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Check Completeness Against Validation Lists",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Check validation lists",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Completeness check & checklist evaluation"
      },
      "stages": [
        2
      ],
      "reuseScope": "pattern",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Reviews submitted materials against mandatory validation criteria.",
      "dmContext": "Technical verification against national statutory requirements and adopted Local Validation List under DMPO 2015 Article 11.",
      "domainObjects": [
        "Application",
        "Evidence"
      ],
      "occurrences": [
        {
          "stage": 2,
          "stageName": "Stage 2: Submission & Validation",
          "purpose": "Verifies presence of mandatory fee, plans, ownership certificates, and constraint-triggered reports before starting statutory clock.",
          "reusableScope": "Pattern reusable",
          "confidence": "High confidence",
          "rules": "DMPO 2015 Article 11 validation requirements; local list 2-year review cycle"
        }
      ],
      "reuseAssessment": {
        "verdict": "Intake validation checklist pattern is reusable across regulatory casework; specific rules are planning-specific.",
        "confidence": "Medium confidence",
        "rulesAndConfig": "National mandatory requirements + LPA Local Validation List criteria (e.g. Biodiversity Net Gain metrics, tree surveys).",
        "constraints": "Document quality evaluation (e.g. validating scaled architectural drawings) still requires human officer appraisal in edge cases."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Evidence",
          "Site"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Submitted application dataset, plans, and fee receipt",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 7"
          },
          {
            "direction": "produces",
            "record": "Validation checklist evaluation trace / discrepancy report",
            "standard": "Statutory validation assessment record",
            "basis": "DMPO 2015 Art. 11"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Manual checklist ticking in back-office systems (Uniform, M3, legacy back-office system); automated rule evaluation emerging in BOPS (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Discretionary local validation requirements lead to high inconsistency across neighbouring councils, driving agent confusion and repeat invalidations."
      ],
      "genericTitle": "Completeness Checklist Verification",
      "genericRealisation": "Validation triage processor",
      "genericConfiguration": "Mandatory document checklists & triage matrices",
      "dataContract": {
        "consumes": [
          "Submitted documents",
          "Mandatory requirements list"
        ],
        "produces": [
          "Completeness appraisal checklist",
          "Triage discrepancy notes"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "function",
      "statutoryClock": "Validation review target: 3–5 working days from receipt",
      "visibility": "Internal (Technical support and validation officers)",
      "enables": [
        "stage_2_validation"
      ],
      "deployedOnto": [
        "rules_engine_ltc",
        "form_builder"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing"
      ],
      "parameterisedBy": [
        "portal_validation_checklist"
      ],
      "reuse": {
        "category": "Pattern",
        "reason": "Pre-flight validation against mandatory checklists is a transferable pattern across regulatory and licensing casework."
      },
      "advancesStage": "stage_2_validation",
      "servedByLacs": [
        "rules_engine",
        "valid_docketing"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Executes automated and officer-assisted validation checklist checks against national statutory requirements and adopted local validation lists.",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "DM-P05",
        "DM-03-01",
        "CP-04"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "FT-AI-04",
          "name": "Intelligent automation",
          "layer": "Foundational Technology"
        }
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "form_builder"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "LEG-FEES-2012",
        "STD-1APP",
        "RULE-FEE-2012",
        "RULE-VAL-LIST"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Check Completeness Against Validation Lists"
    },
    {
      "id": "rules_engine",
      "label": "Submission & Checklist Validation",
      "type": "domain",
      "containers": [
        "VALID"
      ],
      "detail": {
        "purpose": {
          "summary": "Configurable rules execution engine for automated validation",
          "content": [
            "Powers the Validation Engine container by encoding local and national validation checklist requirements as executable rules",
            "Enables automated data validation without hard-coding business logic into the application"
          ]
        },
        "functions": {
          "summary": "Rule encoding, execution, and validation result reporting",
          "items": [
            "Encodes validation checklist requirements as executable rules",
            "Evaluates submitted data against the rule set",
            "Returns structured pass/fail results with specific error messages"
          ]
        },
        "landscape": {
          "summary": "Integrated within BOPS; no standalone products",
          "content": [
            "In the ODP stack, the rules engine is part of BOPS rather than a standalone product",
            "Legacy systems have no equivalent — validation is entirely manual"
          ]
        },
        "reusability": {
          "summary": "Pattern reusable across any regulatory submission",
          "content": [
            "Externalising business rules from application code is reusable across building control, licensing, and environmental permits",
            "The rule sets themselves are domain-specific but the engine pattern is not"
          ],
          "confidence": "medium"
        },
        "information": {
          "summary": "Executes declarative validation logic; produces deterministic pass, fail, or referral evaluations",
          "items": [
            "Reads: Declarative validation rule schemas, statutory fee matrices, and local validation criteria",
            "Produces: Structured rule execution traces and validation discrepancy logs",
            "Flows to: Case management and portal intake components as verified assertions"
          ]
        },
        "constraints": {
          "summary": "Hardcoded vendor rule logic and slow propagation of legislative updates",
          "items": [
            "Statutory driver: Statutory instrument updates altering permitted development thresholds or fee tables",
            "Pain point: Monolithic legacy back-office systems embed validation rules in compiled code, preventing agile local checklist updates"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Submission & Checklist Validation",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Automated checklist evaluation"
      },
      "stages": [
        2
      ],
      "reuseScope": "pattern",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Appraises submitted application payloads against rule-based criteria to confirm whether mandatory evidence items are present and valid.",
      "dmContext": "Checks submitted plans, certificates, and fee receipts against national and local validation lists; halts the statutory clock if invalid.",
      "domainObjects": [
        "Application",
        "Evidence"
      ],
      "occurrences": [
        {
          "stage": 2,
          "branch": null,
          "title": "Statutory completeness verification",
          "context": "Evaluates submission completeness against national requirements and adopted Local Validation List under DMPO 2015 Article 11.",
          "referenceData": [
            "portal_validation_checklist"
          ],
          "creates": [
            "Validation check"
          ],
          "reads": [
            "Application",
            "Document",
            "Fee assessment",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment checklist triage",
          "context": "Verifies completeness of Section 73 / 96A amendment documentation and revised plans against validation criteria.",
          "referenceData": [
            "portal_validation_checklist"
          ],
          "creates": [
            "Validation check"
          ],
          "reads": [
            "Application",
            "Document",
            "Fee assessment"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Declarative rules execution engine is highly reusable across regulatory services (building control, environmental health, licensing).",
        "confidence": "High confidence",
        "rulesAndConfig": "Externalizes validation logic from core code, allowing planning policy teams to update local validation checklists without vendor software changes.",
        "constraints": "Requires clean, structured machine-readable input data rather than flat unindexed PDF scans."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Evidence",
          "Constraint"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Declarative validation rule criteria & local list matrices",
            "standard": "Local Validation List specification",
            "basis": "DMPO 2015 Art. 11"
          },
          {
            "direction": "produces",
            "record": "Structured validation execution traces & discrepancy logs",
            "standard": "Automated validation report",
            "basis": "DMPO 2015 Art. 11"
          },
          {
            "direction": "exchanges",
            "record": "Validation assessment payload to casework queue",
            "standard": "Internal JSON event payload",
            "basis": "Local Government Act 1972"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Embedded rules in modern open platforms (PlanX, BOPS); legacy monolithic systems rely entirely on manual officer checklist ticking (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Monolithic legacy back-office systems embed validation rules in compiled code, preventing agile local checklist updates when national legislation shifts."
      ],
      "realisedBy": [
        "Planning Application Submission Portal (PORTAL)",
        "Case Management System (CMS)"
      ],
      "configuredBy": "Validation checklist appraisal criteria",
      "genericTitle": "Completeness Validation Rules",
      "genericRealisation": "Validation rules engine",
      "genericConfiguration": "Validation criteria, mandatory document checklists & exception rules",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Supporting evidence document",
          "Fee assessment calculation",
          "Site boundary polygon"
        ],
        "produces": [
          "Validation check result",
          "Validation defect notice"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Submission portal",
      "reuse": {
        "category": "Pattern",
        "reason": "Automated checklist evaluation against mandatory criteria is a transferable pattern across regulatory casework and licensing intake."
      },
      "deployedOnto": [
        "rules_engine_ltc",
        "form_builder"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing"
      ],
      "dataEntities": {
        "creates": [
          "Validation check"
        ],
        "reads": [
          "Application",
          "Document",
          "Fee assessment",
          "Site"
        ]
      },
      "visibility": "Internal (Automated validation engine)",
      "enables": [
        "stage_2_validation"
      ],
      "parameterisedBy": [
        "portal_validation_checklist"
      ],
      "servesFunctions": [
        "rules_check"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "form_builder"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Automated validation checklist verification matching submitted document types and scales against statutory DMPO requirements.",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "DM-P05",
        "DM-03-01",
        "CP-04"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "FT-AI-04",
          "name": "Intelligent automation",
          "layer": "Foundational Technology"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "form_builder",
          "label": "Schema-Driven Form & Validation Engine"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP",
        "RULE-VAL-LIST"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Submission & Checklist Validation"
    },
    {
      "id": "cms_reg",
      "label": "Register Application & Allocate Officer",
      "type": "function",
      "containers": [
        "VALID"
      ],
      "detail": {
        "purpose": {
          "summary": "Official registration, parcel binding, and dossier instantiation",
          "content": [
            "Mints statutory reference, indexes documents, and formally registers valid application."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Register Application & Allocate Officer",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Register & allocate officer",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Registration & invalidation loop"
      },
      "stages": [
        2
      ],
      "reuseScope": "pattern",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Assigns statutory reference number, confirms validity, or issues invalidation letter with specific defect details.",
      "dmContext": "Generates official planning reference number, binds UPRN and NLPG gazetteer data, and enters application into the statutory registry.",
      "domainObjects": [
        "Application",
        "Evidence"
      ],
      "occurrences": [
        {
          "stage": 2,
          "stageName": "Stage 2: Submission & Validation",
          "purpose": "Formal registration of valid applications, setting statutory expiry date (8, 13, or 16 weeks); or issuing Invalidation Notice pausing clock.",
          "reusableScope": "Pattern reusable",
          "confidence": "High confidence",
          "rules": "DMPO 2015 Article 34 (time periods for determination); statutory clock pause on invalidation loop"
        }
      ],
      "reuseAssessment": {
        "verdict": "Formal registration and statutory clock management pattern is shared across licensing, building control, and environmental permits.",
        "confidence": "High confidence",
        "rulesAndConfig": "Strict statutory determination deadlines (8 weeks for minor, 13 for major, 16 for EIA); mandatory invalidation loop protocol.",
        "constraints": "Legal risk of non-determination appeals if clock management is inaccurate."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Applicant",
          "Site"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Validated application payload & fee confirmation",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 11"
          },
          {
            "direction": "produces",
            "record": "Registered Planning Application Case Record",
            "standard": "Statutory planning application record with unique case ID",
            "basis": "TCPA 1990 s69"
          },
          {
            "direction": "produces",
            "record": "Invalidation Notice (Invalidation request loop)",
            "standard": "Statutory notice detailing validation defects & clock pause",
            "basis": "DMPO 2015 Art. 11"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Managed within core back-office case management systems (legacy casework system, NEC, legacy casework system) or modern modular platforms (BOPS) (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Invalidation communication is frequently conducted via unstructured emails, leading to lost attachments and disputed clock-start dates."
      ],
      "genericTitle": "Casework Docketing & Registration",
      "genericRealisation": "Casework intake processor",
      "genericConfiguration": "Invalidation SLA countdown rules & fee discrepancy workflows",
      "dataContract": {
        "consumes": [
          "Validated application payload",
          "Proof of payment"
        ],
        "produces": [
          "Unique statutory application reference",
          "Active statutory clock"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "function",
      "statutoryClock": "Statutory clock initiation (Day 1 upon validation under DMPO 2015 Art. 34)",
      "visibility": "Internal (Technical support and registration officers)",
      "enables": [
        "spur_invalid_remediation",
        "stage_2_validation"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "job_scheduler"
      ],
      "usesPlatformServices": [
        "address_lookup_service",
        "role_based_access",
        "statutory_clock_service"
      ],
      "parameterisedBy": [
        "portal_validation_checklist"
      ],
      "reuse": {
        "category": "Pattern",
        "reason": "Formal case registration and statutory clock initiation is a shared pattern across regulatory casework regimes."
      },
      "advancesStage": "stage_2_validation",
      "servedByLacs": [
        "valid_docketing",
        "lac_statutory_clocks"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-05",
      "specificityGapNote": "Mints unique statutory application reference number, starts official statutory clock (8/13/16 weeks), and creates legal case docket.",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "DM-P03",
        "DM-03-03",
        "CP-04"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        }
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "job_scheduler"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-DMPO-8-13-16W",
        "STD-1APP",
        "RULE-VAL-LIST"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Register Application & Allocate Officer"
    },
    {
      "id": "cms_alloc",
      "label": "Casework Allocation & Dispatch",
      "type": "function",
      "containers": [],
      "detail": {
        "purpose": {
          "summary": "Case officer assignment and team dispatch",
          "content": [
            "Routes case to designated case officer and initiates statutory determination clocks."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Officer Allocation",
          "showTags": true,
          "visible": false
        },
        "process": {
          "label": "Allocate to officer",
          "showTags": false,
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Caseload allocation & routing"
      },
      "stages": [
        2,
        4
      ],
      "reuseScope": "pattern",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Rules-based work distribution based on caseload balancing, geographic ward specialization, or application tier.",
      "dmContext": "Assigns registered casework to named planning officers based on seniority, geographic patch, specialist skills, and team caseload balancing.",
      "domainObjects": [
        "Application"
      ],
      "occurrences": [
        {
          "stage": 2,
          "branch": null,
          "title": "Initial case officer allocation",
          "context": "Assigns validated planning applications to case officers based on ward specialism, caseload weighting, and complexity thresholds.",
          "referenceData": [],
          "creates": [
            "Casework allocation"
          ],
          "reads": [
            "Application",
            "Site"
          ]
        },
        {
          "stage": 4,
          "branch": null,
          "title": "Casework reallocation and review assignment",
          "context": "Reassigns complex cases requiring specialist senior review or reallocates unassigned work to maintain statutory determination targets.",
          "referenceData": [],
          "creates": [
            "Casework allocation"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal case officer assignment",
          "context": "Designates lead appeal officer for preparing council written statements or hearing attendance within PINS deadlines.",
          "referenceData": [],
          "creates": [
            "Casework allocation"
          ],
          "reads": [
            "Appeal"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Enforcement officer allocation",
          "context": "Routes suspected planning breach to area enforcement officer based on complaint priority matrix.",
          "referenceData": [],
          "creates": [
            "Casework allocation"
          ],
          "reads": [
            "Enforcement case"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Casework allocation is a standard generic CRM / casework pattern across all council regulatory services.",
        "confidence": "High confidence",
        "rulesAndConfig": "Rules based on officer seniority, team specialism (major applications, conservation, enforcement), and current open caseload.",
        "constraints": "Requires integration with council active directory and organizational role hierarchy."
      },
      "materialInformation": {
        "domainObjects": [
          "Application"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Registered case record & classification",
            "standard": "Statutory planning application record",
            "basis": "DMPO 2015 Art. 34"
          },
          {
            "direction": "produces",
            "record": "Officer assignment record & case team audit entry",
            "standard": "Internal casework assignment ledger",
            "basis": "LPA Scheme of Delegation"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Core feature of all back-office casework suites; often supplemented with spreadsheet tracking by planning team leaders (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Lack of intelligent capacity forecasting in legacy systems leads to unbalanced officer caseloads and missed statutory determination targets."
      ],
      "realisedBy": [
        "Case Management System (CMS)"
      ],
      "genericTitle": "Workforce Allocation & Case Assignment",
      "genericRealisation": "Workforce routing engine",
      "genericConfiguration": "Officer specialisms, ward geographic routing & team caseload quotas",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Site constraint profile",
          "Officer workload register"
        ],
        "produces": [
          "Casework allocation record",
          "Task assignment notification"
        ]
      },
      "spurs": [
        "appeals",
        "enforcement"
      ],
      "entityType": "function",
      "groupArea": "Case management",
      "reuse": {
        "category": "Pattern",
        "reason": "Casework routing by officer capacity, geography, and complexity is a shared pattern across local authority regulatory services."
      },
      "deployedOnto": [
        "workflow_orchestrator"
      ],
      "usesPlatformServices": [
        "role_based_access"
      ],
      "dataEntities": {
        "creates": [
          "Casework allocation"
        ],
        "reads": [
          "Application",
          "Site",
          "Appeal",
          "Enforcement case"
        ]
      },
      "statutoryClock": "Casework allocation target: within 2 working days of registration",
      "visibility": "Internal (Planning team leaders and development managers)",
      "enables": [
        "stage_4_assessment"
      ],
      "parameterisedBy": [],
      "advancesStage": "stage_2_validation",
      "servedByLacs": [
        "cms_workflow"
      ],
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Matches application complexity, ward geography, and officer caseload competence classes to assign responsible case officer.",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "DM-P25",
        "DM-03-03",
        "CP-19"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        },
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        }
      ],
      "servedByLtcs": [
        "workflow_orchestrator"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-DMPO-8-13-16W",
        "TIME-GUARANTEE-26W"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "cms_assess",
      "label": "Assess Against Development Plan & Material Considerations",
      "type": "function",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Professional planning appraisal against adopted planning policies",
          "content": [
            "Synthesizes representations, consultee advice, and planning policies to formulate planning recommendation."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Assess Against Development Plan & Material Considerations",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Assess material considerations",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Planning policy appraisal"
      },
      "stages": [
        4
      ],
      "reuseScope": "domain",
      "elementKind": "Business function",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Structured appraisal framework for weighing statutory policies against evidence and material considerations.",
      "dmContext": "Case officer conducts site visit, appraises proposal against Local Plan policies and material considerations, and authors officer report.",
      "domainObjects": [
        "Policy",
        "Consideration",
        "Development",
        "Site"
      ],
      "occurrences": [
        {
          "stage": 4,
          "branch": null,
          "title": "Officer planning balance appraisal",
          "context": "Synthesises development plan policies, consultee advice, public representations, and material considerations under PCPA 2004 s38(6).",
          "referenceData": [
            "cms_policy_rules"
          ],
          "creates": [
            "Officer assessment",
            "Condition"
          ],
          "reads": [
            "Application",
            "Site",
            "Proposal",
            "Consultation response",
            "Representation",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee report recommendation formulation",
          "context": "Prepares detailed officer recommendation report and draft conditions for planning committee agenda publication 5 days prior to meeting.",
          "referenceData": [
            "cms_policy_rules"
          ],
          "creates": [
            "Officer assessment"
          ],
          "reads": [
            "Application",
            "Consultation response",
            "Representation"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Rule 6 appeal statement synthesis",
          "context": "Defends council decision in statutory statement of case against grounds of appeal under TCPA 1990 s78.",
          "referenceData": [
            "cms_policy_rules"
          ],
          "creates": [
            "Officer assessment"
          ],
          "reads": [
            "Application",
            "Appeal",
            "Officer assessment"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Inherently specific to planning law: requires exercising professional planning judgment across development plan policies, national guidance, and site-specific material considerations.",
        "statutoryDriver": "Planning and Compulsory Purchase Act 2004 s38(6) & Town and Country Planning Act 1990 s70",
        "rulesAndConfig": "Local plan policy hierarchy, supplementary planning documents, national design guide, spatial site history, and planning balance appraisal."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Consideration",
          "Policy",
          "Consultation",
          "Evidence"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Development plan policies, consultee feedback, public comments",
            "standard": "Statutory consultation and policy record",
            "basis": "PCPA 2004 s38(6)"
          },
          {
            "direction": "produces",
            "record": "Officer Assessment Report & Recommendation",
            "standard": "Comprehensive statutory appraisal report",
            "basis": "TCPA 1990 s70"
          },
          {
            "direction": "exchanges",
            "record": "PINS Appeal questionnaire & case file",
            "standard": "Planning Inspectorate Appeal submission packet",
            "basis": "TCPA 1990 s78"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Traditionally drafted as freeform Microsoft Word documents using local templates, saved back into EDRMS/CMS; BOPS introduces structured assessment flows (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Unstructured text reports lock up planning rationale in PDFs, preventing analytics on policy effectiveness and hindering automated appeal defence."
      ],
      "realisedBy": [
        "Case Management System (CMS)"
      ],
      "configuredBy": "Development plan policy criteria & material considerations",
      "genericTitle": "Policy Appraisal & Balancing",
      "genericRealisation": "Casework appraisal engine",
      "genericConfiguration": "Local plan policy criteria, material considerations & weight matrices",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Consultation response",
          "Public representation",
          "Officer site inspection note",
          "Local plan policy criteria"
        ],
        "produces": [
          "Planning officer recommendation report",
          "Draft planning condition"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "function",
      "groupArea": "Case management",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Appraisal relies entirely on statutory planning balance, development plan policies, and discretionary material considerations."
      },
      "deployedOnto": [
        "rules_engine_ltc",
        "workflow_orchestrator"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "role_based_access"
      ],
      "dataEntities": {
        "creates": [
          "Officer assessment",
          "Condition"
        ],
        "reads": [
          "Application",
          "Site",
          "Proposal",
          "Consultation response",
          "Representation",
          "Document",
          "Appeal",
          "Officer assessment"
        ]
      },
      "statutoryClock": "Statutory determination window (8 weeks minor, 13 weeks major, 16 weeks EIA) or agreed Extension of Time (TCPA 1990 s78)",
      "visibility": "Internal (Case officers and specialist advisors)",
      "enables": [
        "stage_4_assessment"
      ],
      "parameterisedBy": [
        "cms_policy_rules"
      ],
      "advancesStage": "stage_4_assessment",
      "servedByLacs": [
        "cms_policy_engine",
        "cms_workflow"
      ],
      "commonality": "Specific",
      "differenceId": null,
      "specificityGapId": "DM-P10",
      "specificityGapNote": "Specificity gap DM-P10: Substantive planning balance synthesis weighing statutory Development Plan policies (fed by PP-P19), NPPF, representations, and material considerations.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P10",
        "DM-P23",
        "DM-05-02",
        "CP-10"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        },
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        }
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "workflow_orchestrator"
      ],
      "constraintIds": [
        "LEG-PCPA-2004",
        "LEG-ENV-2021",
        "TIME-DMPO-8-13-16W",
        "TIME-PLAN-30M",
        "STD-BNG-METRIC",
        "RULE-LOCAL-PLAN",
        "RULE-BNG-10PCT",
        "CON-OFFLINE-FIELD"
      ],
      "exchangeIds": [
        "EX-04"
      ],
      "title": "Assess Against Development Plan & Material Considerations"
    },
    {
      "id": "cms_determ",
      "label": "Determine Under Delegated Powers or Committee",
      "type": "function",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Formal governance determination and managerial decision sign-off",
          "content": [
            "Verifies constitutional scheme of delegation and executes formal casework determination."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Determine Under Delegated Powers or Committee",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Determine application",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Delegation & committee routing"
      },
      "stages": [
        5
      ],
      "reuseScope": "domain",
      "elementKind": "Business function",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Governance routing logic evaluating whether a determination can be made under delegated officer powers or requires committee referral.",
      "dmContext": "Routes recommendation through Scheme of Delegation for delegated manager sign-off or escalation to Planning Committee.",
      "domainObjects": [
        "Application",
        "Consultation",
        "Decision"
      ],
      "occurrences": [
        {
          "stage": 5,
          "branch": null,
          "title": "Delegated decision sign-off",
          "context": "Validates officer decision recommendation against local scheme of delegation criteria under Local Government Act 1972 s101.",
          "referenceData": [
            "cms_delegation_scheme"
          ],
          "creates": [
            "Decision notice"
          ],
          "reads": [
            "Application",
            "Officer assessment",
            "Condition"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Planning committee decision recording",
          "context": "Records member resolution, overturning of officer recommendation, or deferral reasons during formal planning committee.",
          "referenceData": [
            "cms_delegation_scheme"
          ],
          "creates": [
            "Decision notice"
          ],
          "reads": [
            "Application",
            "Officer assessment",
            "Representation"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Non-determination appeal escalation",
          "context": "Escalates case to senior leadership and legal services upon receipt of non-determination appeal notice under TCPA 1990 s78.",
          "referenceData": [
            "cms_delegation_scheme"
          ],
          "creates": [
            "Appeal"
          ],
          "reads": [
            "Decision notice",
            "Application"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Planning determinations create formal property rights running with the land, subject to strict statutory requirements on conditions, reasons, and statutory rights of appeal.",
        "statutoryDriver": "TCPA 1990 s70 and DMPO 2015 Article 35",
        "rulesAndConfig": "Delegation thresholds (objection count, councillor call-in, officer grade); formal committee minuting; mandatory six tests for conditions."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision",
          "Conditions",
          "Consideration"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Officer recommendation report & proposed condition list",
            "standard": "Officer appraisal report",
            "basis": "TCPA 1990 s70"
          },
          {
            "direction": "produces",
            "record": "Statutory Decision Notice (Grant / Refusal)",
            "standard": "Sealed Legal Instrument under DMPO Art. 35",
            "basis": "DMPO 2015 Art. 35"
          },
          {
            "direction": "exchanges",
            "record": "Local Land Charges registration record",
            "standard": "Local Land Charges Register feed",
            "basis": "Local Land Charges Act 1975 s5 / TCPA 1990 s69"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Generated by mail-merge templates within back-office systems, digitally signed by Head of Planning or Committee clerk (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Ambiguous or poorly drafted conditions trigger Section 73 variation applications or appeal defeats; legacy systems lack condition dependency validation."
      ],
      "realisedBy": [
        "Case Management System (CMS)"
      ],
      "configuredBy": "Scheme of delegation rules & member call-in thresholds",
      "genericTitle": "Determination Governance & Sign-Off",
      "genericRealisation": "Governance workflow engine",
      "genericConfiguration": "Scheme of delegation, committee trigger thresholds & member call-in rules",
      "dataContract": {
        "consumes": [
          "Planning officer recommendation report",
          "Draft planning condition",
          "Scheme of delegation thresholds",
          "Committee cycle calendar"
        ],
        "produces": [
          "Decision notice record",
          "Statutory appeal notice"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "function",
      "groupArea": "Case management",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Governance routing implements local constitutional schemes of delegation and member call-in rules unique to planning committees."
      },
      "deployedOnto": [
        "workflow_orchestrator",
        "audit_ledger",
        "single_sign_on"
      ],
      "usesPlatformServices": [
        "role_based_access"
      ],
      "dataEntities": {
        "creates": [
          "Decision notice",
          "Appeal"
        ],
        "reads": [
          "Application",
          "Officer assessment",
          "Condition",
          "Representation",
          "Decision notice"
        ]
      },
      "statutoryClock": "Statutory determination notice issue; Planning Guarantee refund threshold (16/26 weeks under TCPA 1990 s70A)",
      "legalChallengeWindow": "6 months for Section 78 planning appeals; 12 weeks for householder appeals; 6 weeks for High Court Section 288 judicial review",
      "visibility": "Internal officer delegation / Public committee deliberation",
      "enables": [
        "spur_committee",
        "stage_5_determination"
      ],
      "parameterisedBy": [
        "cms_delegation_scheme"
      ],
      "advancesStage": "stage_5_determination",
      "servedByLacs": [
        "cms_delegation_router",
        "cms_workflow",
        "lac_statutory_clocks",
        "notify_dispatch"
      ],
      "commonality": "Common",
      "differenceId": "D-13",
      "specificityGapId": "G-11",
      "specificityGapNote": "Difference D-13 & Gap G-11: Executes formal determination sign-off under officer delegated powers or records ratified committee resolution.",
      "lifecycleStage": "S05 Decide",
      "dmProcessIds": [
        "DM-P13",
        "DM-P14",
        "DM-06-01",
        "CP-12"
      ],
      "lgamNodes": [
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        },
        {
          "id": "CA-03",
          "name": "Corporate governance and risk",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "audit_ledger",
        "single_sign_on"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015",
        "LEG-LGA-1972",
        "TIME-DMPO-8-13-16W",
        "TIME-GUARANTEE-26W",
        "RULE-MODEL-CONDITIONS",
        "CON-DELEGATION-S101"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Determine Under Delegated Powers or Committee"
    },
    {
      "id": "cms_payment",
      "label": "Payment Processing & Settlement",
      "type": "reusable",
      "containers": [
        "PORTAL",
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Computes and collects statutory planning fees",
          "content": [
            "Planning application fees are set nationally by the Town and Country Planning (Fees) Regulations 2012 and calculated from application parameters: type, floor area, number of dwellings, and site area. Incorrect fee calculation is a common cause of invalid applications under legacy systems.",
            "This component automates the fee calculation from structured application data and triggers payment collection, typically via <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">Payment gateway</a> or the council&rsquo;s existing corporate payment gateway",
            "Handles edge cases that frequently trip manual calculation: fee exemptions for listed building consent and tree works, reduced fees for alternative applications (Section 70A), and refunds when applications are withdrawn before validation",
            "Correct fee payment is a validation prerequisite &mdash; an application cannot be registered until the fee is verified, making this a gateway step in the workflow"
          ]
        },
        "functions": {
          "summary": "Calculation, collection, exemptions, and refunds",
          "items": [
            "<strong>Fee calculation</strong> &mdash; applies the fee schedule from the Fees Regulations, handling the different calculation bases for each application type (e.g. per dwelling for new housing, per 75 sq m for commercial floor space, flat rate for householder)",
            "<strong>Payment collection</strong> &mdash; integrates with <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">Payment gateway</a> or the corporate payment gateway to process card payments online, issuing a payment reference that links to the application record",
            "<strong>Exemption handling</strong> &mdash; identifies fee-exempt application types (listed building consent, tree works, some reserved matters) and processes applications without requiring payment",
            "<strong>Refund processing</strong> &mdash; handles refunds for withdrawn applications and fee recalculations where the original amount was incorrect"
          ]
        },
        "landscape": {
          "summary": "Payment gateway, corporate gateway, or CMS-integrated",
          "content": [
            "<strong><a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">Payment gateway</a></strong> &mdash; the government&rsquo;s shared payment platform, used by ODP/BOPS and an increasing number of authorities. Provides PCI-DSS compliance, Stripe backend, and standard API integration. No per-transaction fee for government organisations.",
            "<strong>Corporate payment gateway</strong> &mdash; some authorities route all council payments (council tax, parking, planning fees, licensing fees) through a single corporate gateway, providing consolidated financial reporting and reconciliation",
            "<strong>CMS-integrated</strong> &mdash; legacy back-office systems may include built-in payment processing, but this is typically limited to recording payment receipt rather than collecting payment online",
            "The Planning Portal handles fee collection for applications submitted through it, passing payment confirmation to the LPA alongside the application data"
          ]
        },
        "reusability": {
          "summary": "Payment infrastructure shared; fee schedule is DM-specific",
          "content": [
            "Payment processing is an <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">LGAM Capabilities</a> layer component &mdash; every council service that collects money (council tax, parking fines, licensing fees, planning fees) uses the same underlying payment infrastructure",
            "The fee calculation logic is domain-specific: planning fees follow the Fees Regulations 2012 schedule; building control has its own fee regime; licensing fees are set locally. Each service needs its own fee calculator but can share the payment collection and reconciliation pipeline.",
            "Councils that already use Payment gateway for other services can add planning fee collection with minimal infrastructure work &mdash; only the fee calculation API endpoint and the CMS integration need to be planning-specific"
          ],
          "confidence": "high"
        },
        "information": {
          "summary": "Collects application fees and post-decision charges; produces general ledger payment vouchers",
          "items": [
            "Reads: Case fee ledger liabilities (pre-app fees, condition discharge fees, non-material amendments)",
            "Modifies: Case account balance upon receipt of gateway payment authorization",
            "Produces: Corporate financial ledger settlement feed and applicant VAT/receipt voucher"
          ]
        },
        "constraints": {
          "summary": "PCI-DSS compliance, refund handling on invalidation, and split payment tracking",
          "items": [
            "Statutory driver: Local Government Finance Act 1982 and PCI-DSS Level 1 payment security mandates",
            "Pain point: Manual reconciliation between corporate finance BACS/card payments and back-office planning case records causes operational lag"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Payment Processing & Settlement",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Payments",
        "component": "Payment collection & reconciliation"
      },
      "stages": [
        2,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Handles citizen card payments, refunds, and corporate financial reconciliation across council services.",
      "dmContext": "Processes online application payments, discharges payment authorisations, issues VAT receipts, and reconciles settlement with council finance general ledgers.",
      "domainObjects": [
        "Application",
        "Applicant"
      ],
      "occurrences": [
        {
          "stage": 2,
          "branch": null,
          "title": "Validation fee settlement",
          "context": "Enforces card payment settlement for planning application fee prior to statutory registration; PCI-DSS compliant.",
          "referenceData": [],
          "creates": [
            "Payment record"
          ],
          "reads": [
            "Fee assessment",
            "Application"
          ]
        },
        {
          "stage": 6,
          "branch": null,
          "title": "Post-consent discharge fee settlement",
          "context": "Processes fee payment for condition discharge requests under Regulation 16 of the Planning Fees Regulations 2012.",
          "referenceData": [],
          "creates": [
            "Payment record"
          ],
          "reads": [
            "Fee assessment",
            "Condition"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment fee settlement",
          "context": "Reconciles card payment for non-material or minor material amendment submissions before processing.",
          "referenceData": [],
          "creates": [
            "Payment record"
          ],
          "reads": [
            "Fee assessment",
            "Application"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Established common capability: enterprise card payment gateways (e.g. Payment gateway) are identical across all council services.",
        "confidence": "High confidence",
        "rulesAndConfig": "Domain logic is restricted to passing the calculated fee amount and planning application identifier into the generic payment session.",
        "constraints": "Reconciliation with council general ledger requires automated batch financial feeds."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Fee assessment sum & Proof of payment",
            "standard": "Planning fee calculation",
            "basis": "Planning Fees Regulations 2012"
          },
          {
            "direction": "produces",
            "record": "Payment settlement receipt & ledger posting entry",
            "standard": "Corporate financial transaction record",
            "basis": "Local Government Finance Act 1988"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Shared corporate card payment provider (Payment gateway, Capita, corporate income management system, Worldpay) integrated via secure service interfaces into intake portals (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Manual reconciliation between disconnected payment gateways and back-office case management systems delays statutory validation by 2-5 days."
      ],
      "realisedBy": [
        "Corporate payment gateway (e.g. Payment gateway)",
        "Council income management system"
      ],
      "genericTitle": "Card Payment Settlement",
      "genericRealisation": "Payment gateway connector",
      "genericConfiguration": "Financial ledger GL codes, merchant account parameters & refund schedules",
      "dataContract": {
        "consumes": [
          "Fee assessment calculation",
          "Application case record",
          "Proof of payment"
        ],
        "produces": [
          "Fee settlement ledger entry",
          "Financial receipt statement"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Submission portal",
      "reuse": {
        "category": "Common",
        "reason": "Online card payment collection and income reconciliation infrastructure is common across all fee-paying council services."
      },
      "deployedOnto": [
        "payment_gateway",
        "audit_ledger"
      ],
      "usesPlatformServices": [
        "card_payment_authorisation"
      ],
      "dataEntities": {
        "creates": [
          "Payment record"
        ],
        "reads": [
          "Fee assessment",
          "Application",
          "Condition"
        ]
      },
      "statutoryClock": "Fee settlement reconciliation within 24 hours of payment authorization",
      "dataRetentionClass": "7-year financial audit trail (CIPFA & National Audit Office compliance)",
      "visibility": "Public hosted checkout / Internal finance reconciliation",
      "enables": [
        "spur_conditions",
        "stage_1_submission"
      ],
      "parameterisedBy": [
        "portal_fee_rules"
      ],
      "servesFunctions": [
        "portal_fee_settle",
        "cms_obligations_fn"
      ],
      "servedByLtcs": [
        "payment_gateway",
        "audit_ledger"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Corporate payment integration handling statutory fee collection, refund processing, and financial ledger reconciliation.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P04",
        "DM-02-02",
        "CP-03"
      ],
      "lgamNodes": [
        {
          "id": "CAP-06",
          "name": "Payments",
          "layer": "Capabilities"
        },
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        }
      ],
      "servedBy": [
        {
          "id": "payment_gateway",
          "label": "Payment Gateway & Ledger Connector"
        },
        {
          "id": "audit_ledger",
          "label": "Cryptographic Audit & Compliance Log"
        }
      ],
      "constraintIds": [
        "TIME-GUARANTEE-26W"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Payment Processing & Settlement"
    },
    {
      "id": "cms_workflow",
      "label": "Case Management & Workflow",
      "type": "reusable",
      "containers": [
        "CMS",
        "ENFORCE"
      ],
      "detail": {
        "purpose": {
          "summary": "Enforces the statutory timescales and process sequence",
          "content": [
            "The planning application lifecycle has a strict statutory sequence (register &rarr; validate &rarr; consult &rarr; assess &rarr; determine) with legally mandated timescales. The workflow engine ensures applications progress through this sequence in the correct order and within the required timeframes.",
            "Tracks the statutory clock: 8 weeks for householder/minor, 13 weeks for major, 16 weeks for EIA applications. When deadlines approach, the engine triggers alerts and escalation actions.",
            "Manages extensions of time (EoT) agreements with applicants &mdash; a formal mechanism under DMPO 2015 that extends the determination deadline without triggering a non-determination appeal right",
            "Failure to manage the workflow correctly has real consequences: breached timescales expose the authority to non-determination appeals, impact government performance monitoring, and can lead to MHCLG designation as an underperforming authority"
          ]
        },
        "functions": {
          "summary": "Timescale enforcement, task routing, and escalation",
          "items": [
            "<strong>Statutory timescale tracking</strong> &mdash; starts the clock at registration, pauses for invalid applications awaiting resubmission, and monitors elapsed time against the 8/13/16 week targets per application type",
            "<strong>Task generation</strong> &mdash; creates tasks at each lifecycle stage (e.g. &ldquo;validate application&rdquo;, &ldquo;conduct site visit&rdquo;, &ldquo;draft officer report&rdquo;) and assigns them to the responsible officer",
            "<strong>Status management</strong> &mdash; transitions the application through defined states (received, valid, under consultation, under assessment, determined) and prevents out-of-sequence actions (e.g. cannot determine before consultation period has closed)",
            "<strong>Deadline alerting</strong> &mdash; notifies officers and team leaders when applications approach their statutory deadline, enabling proactive extension of time requests before the breach date",
            "<strong>EoT management</strong> &mdash; records extension of time agreements, updates the effective deadline, and adjusts alerting thresholds accordingly"
          ]
        },
        "landscape": {
          "summary": "Hard-coded in legacy CMS; configurable in modern platforms",
          "content": [
            "In legacy systems (legacy casework vendor, NEC), the workflow is typically hard-coded into the application &mdash; changing the process steps, timescales, or routing logic requires vendor development work, which is expensive and slow",
            "Modern platforms increasingly expose the workflow as configurable rules that can be changed by administrators without code changes, enabling authorities to adapt processes to legislative updates and local requirements",
            "ODP/BOPS separates workflow configuration from application code entirely, storing process definitions as data that can be versioned, tested, and deployed independently of the application codebase",
            "This separation is architecturally significant: when legislation changes (e.g. new application types, revised timescales), a configurable workflow engine can be updated in days rather than months"
          ]
        },
        "reusability": {
          "summary": "Engine is shared infrastructure; process definitions are per-service",
          "content": [
            "<a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">Workflow</a>/orchestration is an LGAM Capabilities layer component &mdash; the engine that manages state transitions, task assignment, deadline tracking, and escalation is the same infrastructure pattern regardless of which service uses it",
            "Each service configures its own process definitions: planning has registration&ndash;validation&ndash;consultation&ndash;assessment&ndash;determination with 8/13/16 week timescales; building control has initial notice&ndash;plan check&ndash;inspection&ndash;completion with different deadlines; licensing has application&ndash;consultation&ndash;hearing&ndash;determination",
            "A council-wide configurable workflow engine could serve planning, building control, licensing, environmental health, and social care &mdash; each service deploying its own process definitions onto shared infrastructure, reducing per-service technology cost and maintenance burden"
          ],
          "confidence": "high"
        },
        "information": {
          "summary": "Enforces statutory lifecycle progression; produces milestone notifications and escalation alerts",
          "items": [
            "Reads: Case lifecycle states, statutory calendar deadlines, and extension of time (EoT) agreements",
            "Modifies: Active case progression stage (Consultation, Assessment, Sign-off, Closed)",
            "Produces: Statutory clock breach warnings and automated stage escalation triggers"
          ]
        },
        "constraints": {
          "summary": "Extension of time agreement dependencies and statutory refund risk thresholds",
          "items": [
            "Statutory driver: Town and Country Planning (Fees) Regulations 2012 Regulation 16 Planning Guarantee fee refund at 26 weeks",
            "Pain point: Informal officer email agreements for Extensions of Time are not systematically tracked in legacy workflows, exposing LPAs to refund claims"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Case Management & Workflow",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Statutory casework orchestration"
      },
      "stages": [
        2,
        3,
        4,
        5
      ],
      "reuseScope": "pattern",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Time-bound task orchestration, target date calculation, statutory clock pausing/resumption, and milestone tracking.",
      "dmContext": "Calculates statutory 8, 13, and 16-week determination deadlines, tracks Extension of Time (EoT) agreements, and coordinates officer actions.",
      "domainObjects": [
        "Application",
        "Decision"
      ],
      "occurrences": [
        {
          "stage": 2,
          "branch": null,
          "title": "Statutory clock initiation",
          "context": "Initialises 8-week (minor) or 13-week (major) statutory determination timetable upon registration under DMPO 2015 Article 34.",
          "referenceData": [],
          "creates": [
            "Application"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": 3,
          "branch": null,
          "title": "Publicity window tracking",
          "context": "Tracks mandatory 21-day publicity and statutory consultee consultation window; pauses determination until window expires.",
          "referenceData": [],
          "creates": [
            "Application"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": 4,
          "branch": null,
          "title": "Extension of time management",
          "context": "Monitors statutory target date and logs mutually agreed written extensions of time under DMPO 2015 Article 34(2)(c).",
          "referenceData": [],
          "creates": [
            "Application"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": 5,
          "branch": null,
          "title": "Statutory deadline expiry monitoring",
          "context": "Flags impending statutory expiry to avoid planning guarantee fee refund triggers and prevent non-determination appeals.",
          "referenceData": [],
          "creates": [
            "Application"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal questionnaire deadline tracking",
          "context": "Tracks statutory PINS submission deadlines for council appeal questionnaire (1-2 weeks from notice).",
          "referenceData": [],
          "creates": [
            "Appeal"
          ],
          "reads": [
            "Application",
            "Appeal"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee cycle scheduling",
          "context": "Aligns determination date with monthly committee reporting cycles and constitutional publication deadlines.",
          "referenceData": [],
          "creates": [
            "Application"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment determination tracking",
          "context": "Enforces statutory 28-day determination target for Section 96A non-material amendments.",
          "referenceData": [],
          "creates": [
            "Application"
          ],
          "reads": [
            "Application"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Regulatory casework state engine is a reusable architectural pattern across licensing, trading standards, and building control.",
        "confidence": "High confidence",
        "rulesAndConfig": "Configured with planning-specific statutory clock pause rules, committee deadline cut-offs, and extension of time protocols.",
        "constraints": "Clocks must rigorously reflect legislative amendments, as inaccurate dates jeopardize non-determination appeal defences."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Application registration date & validation event",
            "standard": "Statutory case file",
            "basis": "DMPO 2015 Art. 34"
          },
          {
            "direction": "produces",
            "record": "Statutory expiry date calculation & milestone calendar",
            "standard": "Casework SLA audit log",
            "basis": "DMPO 2015 Art. 34"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Core engine of legacy planning suites (Uniform, NEC, legacy back-office system); modern workflow engines (Camunda, Temporal, BOPS state machine) (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Rigid legacy workflow engines lock planning authorities into vendor-dictated steps, preventing agile adoption of modern triage patterns."
      ],
      "realisedBy": [
        "Case Management System (CMS)"
      ],
      "genericTitle": "Statutory Casework Workflow Engine",
      "genericRealisation": "BPMN workflow orchestrator",
      "genericConfiguration": "Statutory 8/13/16-week SLA timers, Planning Guarantee rules & milestones",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Statutory clock milestone",
          "Process transition event"
        ],
        "produces": [
          "Casework SLA milestone schedule",
          "Statutory clock expiry warning"
        ]
      },
      "spurs": [
        "appeals",
        "committee",
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Case management",
      "reuse": {
        "category": "Pattern",
        "reason": "Tracking statutory clocks, SLA deadlines, and procedural pauses follows a pattern shared by regulatory casework regimes."
      },
      "deployedOnto": [
        "workflow_orchestrator",
        "job_scheduler",
        "audit_ledger"
      ],
      "usesPlatformServices": [
        "message_delivery",
        "role_based_access",
        "statutory_clock_service"
      ],
      "dataEntities": {
        "creates": [
          "Application",
          "Appeal"
        ],
        "reads": [
          "Application",
          "Appeal"
        ]
      },
      "statutoryClock": "Statutory determination periods: 8 weeks (minor), 13 weeks (major), 16 weeks (EIA development); Planning Guarantee 16/26 weeks",
      "visibility": "Internal casework orchestration",
      "enables": [
        "stage_2_validation",
        "stage_3_consultation",
        "stage_4_assessment",
        "stage_5_determination"
      ],
      "parameterisedBy": [],
      "servesFunctions": [
        "rules_check",
        "cms_reg",
        "cms_alloc",
        "consult_statutory",
        "cms_assess",
        "cms_determ",
        "enforce_investigate"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "job_scheduler",
        "audit_ledger"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Casework workflow engine enforcing 8-week (minor), 13-week (major), and 16-week (EIA) statutory determination clocks, clock pauses, and extensions of time (EOT). Distinct from the case dossier (valid_docketing).",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00",
        "CP-09",
        "CP-19"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Cap_Workflow",
          "layer": "Capabilities"
        }
      ],
      "servedBy": [
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        },
        {
          "id": "job_scheduler",
          "label": "Job & Clock Scheduler"
        },
        {
          "id": "audit_ledger",
          "label": "Cryptographic Audit & Compliance Log"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-LURA-2023",
        "TIME-ENF-10Y",
        "RULE-ENF-EXPEDIENCY"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Case Management & Workflow"
    },
    {
      "id": "gis",
      "label": "Geospatial Platform Archetype",
      "type": "reusable",
      "containers": [],
      "detail": {
        "purpose": {
          "summary": "Spatial querying, constraint mapping, and GIS platform",
          "content": [
            "Determines which policies, designations, and constraints apply to a site based on geographic location",
            "Provides the underlying GIS platform for spatial analysis across council services",
            "Integrates with OS base mapping, Land Registry boundaries, and council constraint datasets"
          ]
        },
        "functions": {
          "summary": "Constraint lookup, boundary checks, and neighbour notification",
          "items": [
            "<strong>Constraint identification</strong> &mdash; queries multiple spatial layers to build a complete constraint profile for the site, determining which local plan policies and national designations are engaged",
            "<strong>Boundary validation</strong> &mdash; compares the submitted red-line boundary against OS MasterMap topographic features to flag potential errors (e.g. boundary extending beyond the applicant&rsquo;s ownership)",
            "<strong>Neighbour identification</strong> &mdash; calculates a buffer zone around the site and identifies all residential properties within it for statutory consultation notification under DMPO 2015",
            "<strong>Spatial policy application</strong> &mdash; determines which area-specific policies apply (e.g. town centre boundary, employment area, green belt) and feeds these into the policy assessment workflow"
          ]
        },
        "landscape": {
          "summary": "Corporate GIS shared across the council; multiple data suppliers",
          "content": [
            "<strong>Ordnance Survey</strong> &mdash; provides base mapping (MasterMap), property-level addressing (AddressBase Premium), and the UPRN framework. Consumed via the OS Data Hub APIs or bulk data supply under the PSGA agreement.",
            "<strong>HM Land Registry</strong> &mdash; registered title boundaries used for ownership verification and Certificate B notification under DMPO 2015",
            "<strong>Environment Agency</strong> &mdash; Flood Map for Planning (Flood Zones 2 and 3), surface water flood risk, and contaminated land registers",
            "<strong>Council-held datasets</strong> &mdash; locally maintained constraint layers including conservation area boundaries, TPO locations, Article 4 direction areas, and local plan policy area boundaries",
            "<strong>Planning Data Platform</strong> (planning.data.gov.uk) &mdash; provides nationally standardised datasets for conservation areas, listed buildings, and tree preservation orders as the ODP priority dataset programme matures"
          ]
        },
        "reusability": {
          "summary": "Corporate platform is shared; constraint queries are DM-specific",
          "content": [
            "The underlying GIS platform (ESRI ArcGIS, Cadcorp, or QGIS Server) is a corporate asset shared with highways, environmental services, housing, and asset management",
            "What is DM-specific is the query layer: the particular constraint datasets queried, the buffer distances used for neighbour notification, and the logic that maps spatial intersections to planning policy requirements",
            "Building control shares some of the same spatial infrastructure (site location, flood risk) but queries different constraint sets (e.g. building regulation compliance zones rather than conservation areas)"
          ],
          "confidence": "high"
        },
        "information": {
          "summary": "Processes spatial geometry; produces geospatial layers and boundary buffers",
          "items": [
            "Creates: Digital site polygon geometries (GML/GeoJSON) snapped to OS MasterMap topographic layers",
            "Modifies: Council planning constraint and planning history spatial layers",
            "Produces: Spatial neighbour notification buffer lists (e.g. 20m/50m perimeter queries)"
          ]
        },
        "constraints": {
          "summary": "INSPIRE compliance, Ordnance Survey Public Sector Geospatial Agreement (PSGA) licensing",
          "items": [
            "Statutory driver: INSPIRE Regulations 2009 spatial data interoperability and metadata standards",
            "Pain point: Manual red-line digitisation from paper/scanned PDF site plans introduces boundary inaccuracies and delayed GIS publication"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Corporate GIS & spatial database",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Corporate Areas",
        "domain": "FG_GIS",
        "component": "Geospatial platform & GIS server"
      },
      "stages": [
        1,
        2,
        3,
        4,
        5,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Platform",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Corporate geospatial platform serving authoritative map layers, coordinate transformation, spatial indexing, and geometry intersection services.",
      "dmContext": "Hosts OS MasterMap topography, statutory constraint layers (Conservation Areas, Flood Zones, SSSIs, Listed Buildings), and Local Land Charges.",
      "domainObjects": [
        "Site",
        "Constraint",
        "Policy"
      ],
      "reuseAssessment": {
        "verdict": "Established common corporate infrastructure: corporate spatial database (spatial database / Esri ArcGIS / QGIS Server) serves all council departments.",
        "confidence": "High confidence",
        "rulesAndConfig": "Provides standardized OGC API Features / spatial query endpoints to planning intake and back-office services.",
        "constraints": "Requires regular synchronization with national spatial datasets (Environment Agency, Historic England, Natural England)."
      },
      "materialInformation": {
        "domainObjects": [
          "Site",
          "Constraint",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "OS MasterMap base mapping & national spatial constraint layers",
            "standard": "National Geospatial Data Specification",
            "basis": "Public Sector Geospatial Agreement"
          },
          {
            "direction": "produces",
            "record": "Authoritative planning constraint polygons & site boundary layers",
            "standard": "Planning Data Platform spatial schema",
            "basis": "TCPA 1990 s69"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Corporate Esri ArcGIS Enterprise, Cadcorp SIS, or open-source QGIS / spatial database stack connected to back-office systems via spatial connectors (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Disconnected spatial layers between corporate GIS and back-office planning databases lead to synchronization lags and outdated constraint lookups."
      ],
      "realises": [
        "Spatial geometry capture & boundary query",
        "Spatial constraint intersection & buffer query"
      ],
      "genericTitle": "Geospatial Platform Archetype",
      "genericRealisation": "Enterprise GIS & Spatial Database Platform",
      "genericConfiguration": "Spatial coordinate systems, statutory constraint layers & spatial query indices",
      "dataContract": {
        "consumes": [
          "Site boundary polygon",
          "Cadastral land parcels"
        ],
        "produces": [
          "Intersected statutory constraints",
          "Spatial buffer notifications"
        ]
      },
      "spurs": [
        "appeals",
        "enforcement",
        "amendments"
      ],
      "entityType": "platform",
      "combines": [
        "geoprocessing_engine",
        "map_server",
        "spatial_database"
      ],
      "supplies": [
        "address_lookup_service",
        "map_rendering",
        "spatial_query"
      ],
      "architecturalRole": "Integrated Geospatial Foundation Platform",
      "operatingProfile": "High-throughput spatial query processing and dynamic cartographic tile streaming with real-time topological analysis",
      "boundary": "Cross-cutting council GIS boundary governing spatial reference data, coordinate geometry, and cartographic presentation",
      "platformEnvironment": "Enterprise Geospatial Platform combining spatial database engine and web map server",
      "visibility": "Corporate shared geospatial platform",
      "reuse": {
        "category": "Common",
        "reason": "Geospatial platform archetype combining spatial relational database, map server, and geoprocessing capabilities."
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Enterprise GIS platform composite combining spatial database, map server, and geoprocessing capabilities.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "cms_conditions",
      "label": "Draft Planning Conditions & Negotiate Amendments",
      "type": "function",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Drafting statutory planning conditions and formal reasons",
          "content": [
            "Applies NPPF 6 tests to draft conditions and formulate defensible reasons for decision notice."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Draft Planning Conditions & Negotiate Amendments",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Draft planning conditions",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Condition & covenant tracking"
      },
      "stages": [
        5,
        6
      ],
      "reuseScope": "domain",
      "elementKind": "Business function",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Tracks post-determination legal covenants, staged compliance milestones, trigger conditions, and discharge approvals.",
      "dmContext": "Formulates precise, enforceable planning conditions mitigating development impact and drafts statutory reasons for decisions.",
      "domainObjects": [
        "Conditions",
        "Decision",
        "Development",
        "Site"
      ],
      "occurrences": [
        {
          "stage": 5,
          "branch": null,
          "title": "Pre-commencement condition drafting",
          "context": "Formulates statutory conditions meeting six NPPF tests and logs Section 106 legal deed trigger clauses under TCPA 1990 s106.",
          "referenceData": [
            "cms_condition_templates"
          ],
          "creates": [
            "Condition",
            "Legal agreement"
          ],
          "reads": [
            "Application",
            "Officer assessment"
          ]
        },
        {
          "stage": 6,
          "branch": null,
          "title": "Condition discharge determination",
          "context": "Determines formal application to discharge planning condition within statutory 8-week target under DMPO 2015 Article 27.",
          "referenceData": [
            "cms_condition_templates"
          ],
          "creates": [
            "Condition"
          ],
          "reads": [
            "Condition",
            "Document",
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Condition variation tracking",
          "context": "Tracks statutory modification of condition wording under Section 73 minor material amendment applications.",
          "referenceData": [
            "cms_condition_templates"
          ],
          "creates": [
            "Condition"
          ],
          "reads": [
            "Condition",
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Condition breach referral",
          "context": "Flags non-compliance with pre-commencement or occupancy conditions to enforcement officers for breach of condition notice.",
          "referenceData": [
            "cms_condition_templates"
          ],
          "creates": [
            "Enforcement case"
          ],
          "reads": [
            "Condition",
            "Legal agreement"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Planning conditions attach to the land and bind successors in title; discharging them requires formal statutory notices and technical review of submitted details.",
        "statutoryDriver": "TCPA 1990 s70(1)(a) and DMPO 2015 Article 27",
        "rulesAndConfig": "Statutory 8-week deemed discharge clock; pre-commencement condition notice requirements; financial Section 106 indexation."
      },
      "materialInformation": {
        "domainObjects": [
          "Conditions",
          "Decision",
          "Development",
          "Application"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Statutory Decision Notice & approved condition schedule",
            "standard": "Sealed Legal Instrument",
            "basis": "DMPO 2015 Art. 35"
          },
          {
            "direction": "produces",
            "record": "Condition Discharge Notice / Compliance Confirmation",
            "standard": "Statutory condition discharge decision instrument",
            "basis": "DMPO 2015 Art. 27"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Handled as separate application cases (DOC / DISCON) within CMS; S106 tracking often relegated to separate bespoke databases or spreadsheets (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Condition discharge backlogs delay physical construction commencements; poor S106 tracking leads to unclaimed infrastructure contributions."
      ],
      "realisedBy": [
        "Case Management System (CMS)"
      ],
      "configuredBy": "Standard condition library & model reasons",
      "genericTitle": "Planning Condition & Reason Formulation",
      "genericRealisation": "Obligation tracking service",
      "genericConfiguration": "Standard condition templates, discharge triggers & S106 financial indices",
      "dataContract": {
        "consumes": [
          "Decision notice record",
          "Draft planning condition",
          "Section 106 legal agreement",
          "Compliance verification report"
        ],
        "produces": [
          "Discharged condition record",
          "Legal obligation compliance audit"
        ]
      },
      "spurs": [
        "amendments",
        "enforcement"
      ],
      "entityType": "function",
      "groupArea": "Case management",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Planning conditions and legal obligations run with the land and require domain-specific discharge and compliance lifecycles."
      },
      "deployedOnto": [
        "rules_engine_ltc",
        "doc_storage_indexing"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "statutory_clock_service"
      ],
      "dataEntities": {
        "creates": [
          "Condition",
          "Legal agreement",
          "Enforcement case"
        ],
        "reads": [
          "Application",
          "Officer assessment",
          "Condition",
          "Document",
          "Legal agreement"
        ]
      },
      "statutoryClock": "8-week statutory determination period for discharge of condition applications (DMPO 2015 Art. 35)",
      "legalChallengeWindow": "6 months to appeal against refusal or non-determination of condition discharge under Section 78",
      "visibility": "Internal compliance officer / Public condition discharge register",
      "enables": [
        "spur_conditions",
        "stage_6_post_decision"
      ],
      "parameterisedBy": [
        "cms_condition_templates"
      ],
      "advancesStage": "stage_4_assessment",
      "servedByLacs": [
        "cms_condition_formulator",
        "cms_workflow"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Drafts bespoke and standard model planning conditions satisfying the 6 statutory NPPF tests (necessary, relevant, enforceable, precise, reasonable).",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P12",
        "DM-05-05",
        "CP-11"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        }
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "doc_storage_indexing"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015",
        "LEG-ENV-2021",
        "TIME-DOC-8W-S96A-28D",
        "RULE-BNG-10PCT",
        "RULE-MODEL-CONDITIONS"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Draft Planning Conditions & Negotiate Amendments"
    },
    {
      "id": "pubrec_reporting",
      "label": "Submit PS1/PS2 Statutory Returns & Archive Case File",
      "type": "function",
      "containers": [
        "PUBREC"
      ],
      "detail": {
        "purpose": {
          "summary": "Quarterly statutory returns and caseload reporting",
          "content": [
            "Aggregates statutory performance against speed and quality thresholds for national reporting."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Submit PS1/PS2 Statutory Returns & Archive Case File",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Submit PS1/PS2 returns",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Businessintelligenceandanalytics",
        "component": "Statutory returns analytics"
      },
      "stages": [
        5
      ],
      "reuseScope": "implementation",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Aggregates operational databases into an analytical schema to compute key performance indicators, dashboards, and returns.",
      "dmContext": "Generates mandatory quarterly national statistics (PS1 / PS2 returns to MHCLG) and internal caseload management metrics.",
      "domainObjects": [
        "Application",
        "Decision"
      ],
      "occurrences": [
        {
          "stage": 5,
          "branch": null,
          "title": "Statutory determination speed reporting",
          "context": "Calculates quarterly determination timeliness against national 8-week (minor) and 13-week (major) benchmarks for DLUHC PS1/PS2 returns.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Application",
            "Decision notice"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee overturn and delegation metrics",
          "context": "Monitors percentage of decisions made under delegated powers vs committee, and tracks member overturn rates.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Application",
            "Decision notice"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal performance analytics",
          "context": "Tracks percentage of council refusals upheld at appeal by Planning Inspectorate to measure decision quality.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Appeal",
            "Decision notice"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Regulatory statistical reporting and government return generation is a common capability across local public services.",
        "confidence": "High confidence",
        "rulesAndConfig": "Strict statutory definitions of major, minor, other applications; calculation of extensions of time and Planning Performance Agreements (PPAs).",
        "constraints": "Under-performance risks designation of the LPA under Section 62A of the TCPA 1990 (direct application to PINS)."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Completed case ledger, determination dates, and appeal outcomes",
            "standard": "Internal casework database",
            "basis": "Local Government Act 1972"
          },
          {
            "direction": "produces",
            "record": "MHCLG PS1 / PS2 quarterly statutory performance return",
            "standard": "National statutory statistical return schema",
            "basis": "TCPA 1990 s76A"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Built-in reporting modules in legacy CMS, supplemented by corporate BI dashboards (Power BI / Tableau) querying replicated SQL databases (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Extracting accurate statutory returns from legacy relational databases requires fragile SQL scripts and extensive manual reconciliations."
      ],
      "realisedBy": [
        "BI & Statutory Performance Reporting Platform (BI)"
      ],
      "genericTitle": "Performance Analytics & Statutory Reporting",
      "genericRealisation": "Analytics data warehouse",
      "genericConfiguration": "MHCLG PS1/PS2 return formulas, speed/quality target thresholds",
      "dataContract": {
        "consumes": [
          "Determined casework record",
          "Statutory clock milestone log",
          "Decision notice record"
        ],
        "produces": [
          "Statutory performance return (PS1/PS2)",
          "Planning authority monitoring report"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "function",
      "groupArea": "Publication and records",
      "reuse": {
        "category": "Common",
        "reason": "Casework speed and performance reporting is an established common reporting function, parameterized by statutory return metrics."
      },
      "deployedOnto": [
        "bi_reporting",
        "job_scheduler"
      ],
      "usesPlatformServices": [
        "analytical_query"
      ],
      "dataEntities": {
        "creates": [
          "Public register record"
        ],
        "reads": [
          "Application",
          "Decision notice",
          "Appeal"
        ]
      },
      "statutoryClock": "Quarterly statutory performance reporting return (MHCLG PS1/PS2)",
      "visibility": "Internal management dashboards / Public statutory performance returns",
      "enables": [
        "stage_6_post_decision"
      ],
      "parameterisedBy": [
        "pubrec_data_schemas"
      ],
      "advancesStage": "stage_6_post_decision",
      "servedByLacs": [
        "pubrec_reporting_eng",
        "doc_mgmt"
      ],
      "commonality": "Shared [DM/BC]",
      "differenceId": "D-10",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-10: Generates statutory quarterly PS1 (casework volumes) and PS2 (decision timeliness and major application percentages) returns for central government.",
      "lifecycleStage": "S10 Record and report",
      "dmProcessIds": [
        "DM-10-01",
        "CP-18"
      ],
      "lgamNodes": [
        {
          "id": "DAT-01",
          "name": "Business intelligence and analytics",
          "layer": "Data and Information"
        },
        {
          "id": "CA-01",
          "name": "Business planning and performance",
          "layer": "Corporate Areas"
        }
      ],
      "servedByLtcs": [
        "bi_reporting",
        "job_scheduler"
      ],
      "constraintIds": [
        "STD-ODP-SPEC",
        "CON-PUBLIC-REGISTER"
      ],
      "exchangeIds": [
        "EX-07",
        "EX-12"
      ],
      "title": "Submit PS1/PS2 Statutory Returns & Archive Case File"
    },
    {
      "id": "consult_public",
      "label": "Notify Neighbours & Capture Representations",
      "type": "function",
      "containers": [
        "CONSULT"
      ],
      "detail": {
        "purpose": {
          "summary": "Citizen representation and public comment ingestion",
          "content": [
            "Ingests public comments, objection letters, and representations on live planning applications."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Notify Neighbours & Capture Representations",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Notify neighbours & capture comments",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Messaging",
        "component": "Public representation intake"
      },
      "stages": [
        3
      ],
      "reuseScope": "pattern",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Public submission intake, anti-abuse filtering, sentiment/topic tagging, and structured response ingestion.",
      "dmContext": "Publishes neighbour notification letters, posts site notices, and ingests online comments and representations from the public.",
      "domainObjects": [
        "Consultation",
        "Applicant"
      ],
      "occurrences": [
        {
          "stage": 3,
          "branch": null,
          "title": "Statutory public consultation comment intake",
          "context": "Captures public objections, support, and representations during 21-day statutory publicity window under DMPO 2015 Article 15.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Application",
            "Site",
            "Proposal",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Public speaking registration intake",
          "context": "Captures requests from members of the public to address planning committee under constitutional standing orders.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Application",
            "Representation"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal representation forward intake",
          "context": "Collects and forwards third-party representations to Planning Inspectorate for section 78 planning appeals.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Appeal",
            "Application"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Public representation intake is an established pattern across local government licensing, traffic orders, and planning.",
        "confidence": "High confidence",
        "rulesAndConfig": "Must enforce statutory 21-day cut-off, automated personal data sanitization (PII redaction), and case officer notification.",
        "constraints": "Public representations are subject to high volume spikes on controversial applications; comments must be published while protecting citizen privacy."
      },
      "materialInformation": {
        "domainObjects": [
          "Consultation",
          "Application",
          "Evidence"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Registered planning application details & architectural plans",
            "standard": "Public planning register file",
            "basis": "DMPO 2015 Art. 15"
          },
          {
            "direction": "produces",
            "record": "Public representations & comments log",
            "standard": "Citizen representation dataset (sanitized)",
            "basis": "DMPO 2015 Art. 15"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Public Access web portals linked to legacy back-office CMS; modern citizen engagement platforms (Commonplace, Bang the Table) used for major schemes (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Mass manual redaction of email addresses, signatures, and phone numbers from public objection letters consumes hundreds of officer hours monthly."
      ],
      "realisedBy": [
        "Public Consultation Hub (CONSULT)"
      ],
      "genericTitle": "Public Comments & Representation Intake",
      "genericRealisation": "Public feedback portal",
      "genericConfiguration": "Statutory 21-day consultation countdowns, neighbour notification radius",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Site boundary polygon",
          "Public representation submission"
        ],
        "produces": [
          "Verified public representation",
          "Redacted representation record"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "function",
      "groupArea": "Consultation",
      "reuse": {
        "category": "Pattern",
        "reason": "Citizen feedback intake during statutory windows is a reusable pattern across public consultations and licensing regimes."
      },
      "deployedOnto": [
        "form_builder",
        "messaging_gateway"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "map_rendering",
        "pii_redaction_service"
      ],
      "dataEntities": {
        "creates": [
          "Representation"
        ],
        "reads": [
          "Application",
          "Site",
          "Proposal",
          "Document",
          "Representation",
          "Appeal"
        ]
      },
      "statutoryClock": "21-day statutory public publicity and neighbour notification period (DMPO 2015 Art. 15)",
      "visibility": "Public (Citizen consultation portal)",
      "enables": [
        "stage_3_consultation"
      ],
      "parameterisedBy": [],
      "advancesStage": "stage_3_consultation",
      "servedByLacs": [
        "public_engagement",
        "notify_dispatch"
      ],
      "commonality": "Shared [DM/PP]",
      "differenceId": null,
      "specificityGapId": "G-06",
      "specificityGapNote": "Specificity gap G-06: LGAM lacks a dedicated consultation capability. Coordinates neighbour letters, site notice placards, and press advertisements.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P06",
        "DM-P08",
        "DM-04-02",
        "DM-04-04",
        "CP-07"
      ],
      "lgamNodes": [
        {
          "id": "CAP-04",
          "name": "Forms",
          "layer": "Capabilities"
        },
        {
          "id": "CA-02",
          "name": "Communications and PR",
          "layer": "Corporate Areas"
        }
      ],
      "servedByLtcs": [
        "form_builder",
        "messaging_gateway"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "LEG-GDPR-2018",
        "TIME-CONSULT-21D",
        "CON-GDPR-REDACT"
      ],
      "exchangeIds": [
        "EX-03"
      ],
      "title": "Notify Neighbours & Capture Representations"
    },
    {
      "id": "consult_statutory",
      "label": "Consult Statutory & Internal Consultees",
      "type": "function",
      "containers": [
        "CONSULT"
      ],
      "detail": {
        "purpose": {
          "summary": "Statutory consultee referral dispatch and response tracking",
          "content": [
            "Dispatches consultation packages to statutory bodies (EA, Historic England, Highways) and tracks 21-day clock."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Consult Statutory & Internal Consultees",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Consult statutory consultees",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Messaging",
        "component": "Consultee exchange orchestration"
      },
      "stages": [
        3
      ],
      "reuseScope": "pattern",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Automates external partner consultation requests, tracks statutory response windows, and captures structured technical appraisals.",
      "dmContext": "Identifies mandatory statutory bodies under Schedule 4 DMPO 2015, dispatches technical consultation packs, and monitors 21-day response clocks.",
      "domainObjects": [
        "Consultation",
        "Constraint",
        "Evidence"
      ],
      "occurrences": [
        {
          "stage": 3,
          "branch": null,
          "title": "Statutory consultee referral dispatch",
          "context": "Dispatches automated consultations to mandatory bodies under DMPO 2015 Schedule 4 and tracks 21-day substantive response deadline.",
          "referenceData": [
            "consult_consultee_rules"
          ],
          "creates": [
            "Consultation response"
          ],
          "reads": [
            "Application",
            "Site",
            "Proposal",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Late consultee representation update",
          "context": "Logs supplementary consultee representations received after agenda publication for committee addendum report.",
          "referenceData": [
            "consult_consultee_rules"
          ],
          "creates": [
            "Consultation response"
          ],
          "reads": [
            "Application",
            "Consultation response"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal consultee notification",
          "context": "Notifies statutory consultees of lodged appeal to allow direct submission of evidence to the Planning Inspectorate.",
          "referenceData": [
            "consult_consultee_rules"
          ],
          "creates": [
            "Consultation response"
          ],
          "reads": [
            "Appeal",
            "Consultation response"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Statutory referral routing and response tracking pattern is applicable across multi-agency regulatory processes.",
        "confidence": "Medium confidence",
        "rulesAndConfig": "Complex statutory trigger matrices based on spatial intersections (e.g. 20m from railway, flood zone 3, listed curtilage).",
        "constraints": "External statutory agencies lack standardized two-way APIs, relying heavily on emailed PDFs."
      },
      "materialInformation": {
        "domainObjects": [
          "Consultation",
          "Constraint",
          "Application"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Application case file & specialist technical assessments",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Schedule 4"
          },
          {
            "direction": "produces",
            "record": "Statutory consultation package & referral notice",
            "standard": "Consultee Digital Referral Protocol",
            "basis": "DMPO 2015 Schedule 4"
          },
          {
            "direction": "exchanges",
            "record": "Statutory consultee formal response & standing advice",
            "standard": "Consultee response instrument with recommended conditions",
            "basis": "DMPO 2015 Art. 16"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Email-based dispatch from CMS with manual attachment handling; limited portal-based consultee workspaces (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Statutory consultees miss the 21-day window due to email volume, halting planning determinations or leading to late objections post-committee."
      ],
      "realisedBy": [
        "Public Consultation Hub (CONSULT)",
        "Case Management System (CMS)"
      ],
      "configuredBy": "Schedule 4 statutory consultee trigger matrix",
      "genericTitle": "Statutory Consultee Referral Management",
      "genericRealisation": "Stakeholder messaging gateway",
      "genericConfiguration": "Schedule 4 statutory referral triggers, 21-day consultation deadlines",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Site constraint profile",
          "Schedule 4 referral trigger"
        ],
        "produces": [
          "Statutory consultee referral dispatch",
          "Consultee advice record"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "function",
      "groupArea": "Consultation",
      "reuse": {
        "category": "Pattern",
        "reason": "Managing automated consultee referrals and tracking response deadlines is a transferable pattern across regulatory consultations."
      },
      "deployedOnto": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "message_delivery",
        "statutory_clock_service"
      ],
      "dataEntities": {
        "creates": [
          "Consultation response"
        ],
        "reads": [
          "Application",
          "Site",
          "Proposal",
          "Document",
          "Consultation response",
          "Appeal"
        ]
      },
      "statutoryClock": "21-day statutory response clock for external consultees (DMPO 2015 Art. 16)",
      "visibility": "Internal officer / External statutory consultee portal",
      "enables": [
        "stage_3_consultation"
      ],
      "parameterisedBy": [
        "consult_consultee_rules"
      ],
      "advancesStage": "stage_3_consultation",
      "servedByLacs": [
        "consult_referral_engine",
        "notify_dispatch"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Dispatches consultation notifications based on DMPO Schedule 4 statutory thresholds and tracks mandatory 21-day response clocks.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P07",
        "DM-P09",
        "DM-04-01",
        "CP-06"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "BA-05",
          "name": "Highways and transport",
          "layer": "Business Areas"
        },
        {
          "id": "BA-08",
          "name": "Licensing and regulation",
          "layer": "Business Areas"
        }
      ],
      "servedByLtcs": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-CONSULT-21D",
        "RULE-CONSULTEE-MATRIX"
      ],
      "exchangeIds": [
        "EX-02"
      ],
      "title": "Consult Statutory & Internal Consultees"
    },
    {
      "id": "enforce_investigate",
      "label": "Investigate Breach & Inspect Site",
      "type": "function",
      "containers": [
        "ENFORCE"
      ],
      "detail": {
        "purpose": {
          "summary": "Site inspection, PACE caution interviews, and immunity calculations",
          "content": [
            "Conducts formal site investigation, logs photographic evidence, and verifies 4/10 year immunity rules."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Investigate Breach & Inspect Site",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Investigate site breach",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Enforcement investigation"
      },
      "stages": [
        6
      ],
      "reuseScope": "domain",
      "elementKind": "Business function",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Confidential complaint intake, site investigation logging, planning history correlation, and harm assessment.",
      "dmContext": "Enforcement officer conducts physical site inspection, gathers evidence under PACE guidelines, and calculates statutory immunity periods.",
      "domainObjects": [
        "Site",
        "Development",
        "Conditions"
      ],
      "occurrences": [
        {
          "stage": 6,
          "branch": null,
          "title": "Breach complaint logging and site triage",
          "context": "Logs alleged unauthorised development and conducts preliminary triage against planning history and immunity time limits under TCPA 1990 s171B.",
          "referenceData": [],
          "creates": [
            "Enforcement case"
          ],
          "reads": [
            "Site",
            "Application",
            "Condition"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "On-site investigation and PCN issuance",
          "context": "Conducts site inspection, records photographic evidence, and issues Planning Contravention Notice under TCPA 1990 s171C.",
          "referenceData": [],
          "creates": [
            "Enforcement case"
          ],
          "reads": [
            "Site",
            "Enforcement case",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Enforcement appeal evidence assembly",
          "context": "Assembles investigation logs, site photographs, and notice evidence for Planning Inspectorate enforcement appeal inquiry.",
          "referenceData": [],
          "creates": [
            "Appeal"
          ],
          "reads": [
            "Enforcement case"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Governed by unique planning statutory tests of 'expediency' (is enforcement in the public interest?), development definitions, and strict statutory immunity timetables.",
        "statutoryDriver": "Town and Country Planning Act 1990 Part VII",
        "rulesAndConfig": "Immunity time limits; Planning Contravention Notice (PCN) interrogatories; PACE interview rules for criminal non-compliance."
      },
      "materialInformation": {
        "domainObjects": [
          "Site",
          "Development",
          "Evidence",
          "Conditions"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Breach complaint report & historic planning permission register",
            "standard": "Statutory planning history register",
            "basis": "TCPA 1990 s69"
          },
          {
            "direction": "produces",
            "record": "Enforcement investigation case file & site photographic evidence",
            "standard": "Evidential breach log",
            "basis": "TCPA 1990 s171C"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Enforcement module within core CMS or standalone casework tool; mobile inspection apps for field officers (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Poor linkage between enforcement logs and historic planning permissions results in duplicated investigations and missed immunity deadlines."
      ],
      "realisedBy": [
        "Planning Enforcement System (ENFORCE)"
      ],
      "configuredBy": "Statutory enforcement notice templates",
      "genericTitle": "Breach Site Investigation & Evidence Logging",
      "genericRealisation": "Field investigation module",
      "genericConfiguration": "Immunity period rules (4-year / 10-year rule), site inspection rubrics",
      "dataContract": {
        "consumes": [
          "Alleged breach complaint",
          "Site boundary polygon",
          "Planning history record",
          "Site inspection evidence"
        ],
        "produces": [
          "Breach investigation report",
          "Planning contravention notice"
        ]
      },
      "spurs": [
        "enforcement",
        "appeals"
      ],
      "entityType": "function",
      "groupArea": "Enforcement",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Breach investigation is governed by planning-specific statutory tests of expediency and 4-year/10-year immunity time limits."
      },
      "deployedOnto": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "role_based_access",
        "spatial_query"
      ],
      "dataEntities": {
        "creates": [
          "Enforcement case",
          "Appeal"
        ],
        "reads": [
          "Site",
          "Application",
          "Condition",
          "Enforcement case",
          "Document"
        ]
      },
      "statutoryClock": "Statutory immunity clocks: 4-year rule (operational development/dwellinghouse) and 10-year rule (use/conditions) under TCPA 1990 s171B",
      "dataRetentionClass": "Permanent enforcement register record; 20-year case evidence retention",
      "visibility": "Internal strictly confidential (PACE & investigation security)",
      "enables": [
        "spur_enforcement"
      ],
      "parameterisedBy": [
        "enforce_notice_templates"
      ],
      "advancesStage": "spur_enforcement",
      "servedByLacs": [
        "enforce_ledger_register",
        "cms_workflow"
      ],
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": "G-07",
      "specificityGapNote": "Specificity gap G-07: LGAM lacks a dedicated field inspection node. Orchestrates site visits, mobile photo logging, witness statements, and owner interviews.",
      "lifecycleStage": "S08 Enforce",
      "dmProcessIds": [
        "DM-P21",
        "DM-08-02",
        "CP-08",
        "CP-13"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "FT-EU-02",
          "name": "End-user devices",
          "layer": "Foundational Technology"
        },
        {
          "id": "CI-01",
          "name": "Apps",
          "layer": "Council Interfaces"
        }
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-LURA-2023",
        "TIME-ENF-10Y",
        "RULE-ENF-EXPEDIENCY",
        "CON-OFFLINE-FIELD"
      ],
      "exchangeIds": [
        "EX-07"
      ],
      "title": "Investigate Breach & Inspect Site"
    },
    {
      "id": "enforce_action",
      "label": "Serve Enforcement Notice or Prosecute",
      "type": "function",
      "containers": [
        "ENFORCE"
      ],
      "detail": {
        "purpose": {
          "summary": "Serving statutory enforcement notices and managing compliance",
          "content": [
            "Drafts formal statutory notices, manages appeal/compliance periods, and initiates prosecution if breached."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Serve Enforcement Notice or Prosecute",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Serve enforcement notice",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Enforcement notice tracking"
      },
      "stages": [
        6
      ],
      "reuseScope": "domain",
      "elementKind": "Business function",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Drafting statutory notices with precise operational directives, calculating compliance periods, and monitoring remediation.",
      "dmContext": "Formulates and serves formal statutory notices (PCN, Enforcement Notice, Stop Notice, BCN) and initiates prosecution for non-compliance.",
      "domainObjects": [
        "Site",
        "Development",
        "Conditions"
      ],
      "occurrences": [
        {
          "stage": 6,
          "branch": null,
          "title": "Enforcement register logging",
          "context": "Enters formal enforcement notice particulars onto statutory register of enforcement notices under TCPA 1990 s188.",
          "referenceData": [
            "enforce_notice_templates"
          ],
          "creates": [
            "Enforcement notice"
          ],
          "reads": [
            "Enforcement case",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Statutory enforcement notice service",
          "context": "Serves formal Enforcement Notice or Stop Notice specifying remedial steps, compliance period, and appeal rights under TCPA 1990 s172.",
          "referenceData": [
            "enforce_notice_templates"
          ],
          "creates": [
            "Enforcement notice"
          ],
          "reads": [
            "Enforcement case",
            "Site",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Section 174 enforcement appeal processing",
          "context": "Suspends notice enforcement effect pending determination of appeal on statutory grounds under TCPA 1990 s174.",
          "referenceData": [
            "enforce_notice_templates"
          ],
          "creates": [
            "Appeal"
          ],
          "reads": [
            "Enforcement notice"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "High legal stakes: defectively drafted notices are null and void or easily quashed at appeal, exposing council to significant costs.",
        "statutoryDriver": "TCPA 1990 Sections 171A-196D",
        "rulesAndConfig": "Precise legal description of breach; remedial steps; statutory 28-day notice window before taking effect; appeal grounds A-G."
      },
      "materialInformation": {
        "domainObjects": [
          "Site",
          "Decision",
          "Conditions"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Investigation case report & Land Registry ownership title",
            "standard": "HM Land Registry title deed",
            "basis": "TCPA 1990 s330"
          },
          {
            "direction": "produces",
            "record": "Statutory Planning Enforcement Notice",
            "standard": "Sealed statutory legal notice",
            "basis": "TCPA 1990 s172"
          },
          {
            "direction": "exchanges",
            "record": "Local Land Charges registration record",
            "standard": "Local Land Charges Register feed",
            "basis": "Local Land Charges Act 1975 s5"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Managed by specialized enforcement officers working closely with council legal services; notices generated from standard precedent libraries (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Section 174 enforcement appeals to PINS cause prolonged delays during which unlawful development often continues unhindered."
      ],
      "realisedBy": [
        "Planning Enforcement System (ENFORCE)"
      ],
      "configuredBy": "Statutory enforcement notice templates",
      "genericTitle": "Statutory Enforcement Notice Formulation",
      "genericRealisation": "Legal notice generation engine",
      "genericConfiguration": "Statutory notice templates, compliance period matrices & appeal deadlines",
      "dataContract": {
        "consumes": [
          "Breach investigation report",
          "Enforcement notice template",
          "Site boundary polygon"
        ],
        "produces": [
          "Enforcement notice record",
          "Stop notice compliance order"
        ]
      },
      "spurs": [
        "enforcement",
        "appeals"
      ],
      "entityType": "function",
      "groupArea": "Enforcement",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Formal enforcement notices create criminal liabilities and require strict adherence to planning statutory formats."
      },
      "deployedOnto": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "message_delivery"
      ],
      "dataEntities": {
        "creates": [
          "Enforcement notice",
          "Appeal"
        ],
        "reads": [
          "Enforcement case",
          "Site",
          "Document",
          "Enforcement notice"
        ]
      },
      "statutoryClock": "Minimum 28-day notice period before enforcement notice takes effect (TCPA 1990 s172)",
      "legalChallengeWindow": "Right of appeal to Secretary of State under Section 174 before notice effective date (28 days)",
      "visibility": "Public statutory enforcement register upon service",
      "enables": [
        "spur_enforcement"
      ],
      "parameterisedBy": [
        "enforce_notice_templates"
      ],
      "advancesStage": "spur_enforcement",
      "servedByLacs": [
        "enforce_ledger_register",
        "notify_dispatch"
      ],
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Formulates statutory notices (Planning Contravention Notice, Breach of Condition Notice, Section 172 Enforcement Notice, Stop Notice) and prepares prosecution files.",
      "lifecycleStage": "S08 Enforce",
      "dmProcessIds": [
        "DM-P22",
        "DM-08-03",
        "DM-08-04",
        "CP-13"
      ],
      "lgamNodes": [
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        }
      ],
      "servedByLtcs": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-LURA-2023",
        "TIME-ENF-10Y",
        "RULE-ENF-EXPEDIENCY"
      ],
      "exchangeIds": [
        "EX-07"
      ],
      "title": "Serve Enforcement Notice or Prosecute"
    },
    {
      "id": "pubrec_register",
      "label": "Issue Decision Notice & Publish on Public Register",
      "type": "function",
      "containers": [
        "PUBREC"
      ],
      "detail": {
        "purpose": {
          "summary": "Publication of planning decisions on statutory public register",
          "content": [
            "Maintains public planning register open for public inspection with decision notice and approved drawings."
          ]
        }
      },
      "views": {
        "container": {
          "label": "Issue Decision Notice & Publish on Public Register",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Publish on public register",
          "showTags": false,
          "visible": true
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Public planning register"
      },
      "stages": [
        3,
        5,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Business function",
      "reuseCategory": "Candidate reusable · Implementation hypothesis",
      "genericAbility": "Publicly accessible search interface and document viewer fulfilling statutory public access obligations.",
      "dmContext": "Publishes formal decision notice, approved plans, and officer reports to the statutory public register under DMPO 2015 Article 40.",
      "domainObjects": [
        "Application",
        "Site",
        "Decision",
        "Conditions"
      ],
      "occurrences": [
        {
          "stage": 3,
          "branch": null,
          "title": "Live consultation register publishing",
          "context": "Publishes live planning application details, drawings, and consultation dates on statutory planning register under DMPO 2015 Art. 40.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Application",
            "Site",
            "Proposal",
            "Document"
          ]
        },
        {
          "stage": 5,
          "branch": null,
          "title": "Determined application register publishing",
          "context": "Updates statutory register with decision notice, approved drawings, officer report, and conditions within 3 days of determination.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Decision notice",
            "Condition",
            "Officer assessment"
          ]
        },
        {
          "stage": 6,
          "branch": null,
          "title": "Post-consent register updates",
          "context": "Publishes condition discharge approvals and details of commencement on the public record.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Condition",
            "Enforcement notice"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal status and decision publishing",
          "context": "Displays appeal lodgement notice and PINS appeal decision letter on statutory public register.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Appeal",
            "Decision notice"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee schedule and minutes publishing",
          "context": "Links published committee agenda items and officer recommendation reports to live public register cases.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Application",
            "Officer assessment"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Enforcement notice statutory register",
          "context": "Maintains public register of enforcement and stop notices served under TCPA 1990 s188.",
          "referenceData": [],
          "creates": [
            "Public register record"
          ],
          "reads": [
            "Enforcement notice"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Public register publishing pattern is shared across statutory registers (Licensing register, HMO register, Local Land Charges register).",
        "confidence": "High confidence",
        "rulesAndConfig": "Configured for planning statutory fields: application type, decision codes, condition texts, appeal status, and spatial map display.",
        "constraints": "Must guarantee 24/7 public accessibility and high availability for conveyancing searches, while preventing publication of unredacted PII."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision",
          "Site",
          "Conditions"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Validated application records, plans, and sealed decision notices",
            "standard": "Statutory planning case file",
            "basis": "DMPO 2015 Art. 40"
          },
          {
            "direction": "produces",
            "record": "Statutory Public Planning Register record & search index",
            "standard": "Public planning register entry under TCPA 1990 s69",
            "basis": "TCPA 1990 s69"
          }
        ]
      },
      "currentLandscape": {
        "summary": "legacy casework vendor Public Access, NEC Citizen Access, or legacy back-office system Public Portal; Open Digital Planning developing modern ODP Planning Register (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Legacy public portals suffer from poor mobile responsiveness, inaccessible PDF documents, and frequent downtime during high-traffic controversial decisions."
      ],
      "realises": [
        "Public register inspection",
        "Spatial planning history search"
      ],
      "genericTitle": "Public Register Publication",
      "genericRealisation": "Public portal & search indexer",
      "genericConfiguration": "Statutory Part 1 / Part 2 register publication fields & redaction rules",
      "dataContract": {
        "consumes": [
          "Determined casework record",
          "Site boundary polygon",
          "Decision notice record",
          "Section 106 agreement",
          "Public representation"
        ],
        "produces": [
          "Statutory planning register entry",
          "Public inspection index"
        ]
      },
      "spurs": [
        "appeals",
        "committee",
        "enforcement"
      ],
      "entityType": "function",
      "groupArea": "Publication and records",
      "reuse": {
        "category": "Implementation hypothesis",
        "reason": "Publishing statutory registers with spatial search is a common pattern across planning, licensing, and environmental health."
      },
      "deployedOnto": [
        "search_indexing",
        "doc_storage_indexing"
      ],
      "usesPlatformServices": [
        "map_rendering",
        "open_data_syndication_service",
        "pii_redaction_service",
        "search_indexing"
      ],
      "dataEntities": {
        "creates": [
          "Public register record"
        ],
        "reads": [
          "Application",
          "Site",
          "Proposal",
          "Document",
          "Decision notice",
          "Condition",
          "Officer assessment",
          "Enforcement notice",
          "Appeal"
        ]
      },
      "statutoryClock": "Statutory duty to update register within 14 days of decision (DMPO 2015 Art. 40)",
      "legalChallengeWindow": "High Court judicial review window: 6 weeks from date of decision notice publication",
      "dataRetentionClass": "Permanent statutory retention (TCPA 1990 s69; Local Government Act 1972 s225)",
      "visibility": "Public (Unauthenticated open public register)",
      "enables": [
        "stage_3_consultation",
        "stage_6_post_decision"
      ],
      "parameterisedBy": [
        "pubrec_data_schemas"
      ],
      "advancesStage": "stage_6_post_decision",
      "servedByLacs": [
        "pubrec_register_portal",
        "pubrec_public_search",
        "doc_mgmt"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-08",
      "specificityGapNote": "Specificity gap G-08: Publishes statutory register entry, approved drawings, and decision notice for permanent public inspection.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-P14",
        "DM-04-03",
        "DM-06-05",
        "CP-14"
      ],
      "lgamNodes": [
        {
          "id": "CI-06",
          "name": "Websites",
          "layer": "Council Interfaces"
        },
        {
          "id": "DAT-06",
          "name": "Document and records management",
          "layer": "Data and Information"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedByLtcs": [
        "search_indexing",
        "doc_storage_indexing"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT",
        "CON-PUBLIC-REGISTER"
      ],
      "exchangeIds": [
        "EX-07"
      ],
      "title": "Issue Decision Notice & Publish on Public Register"
    },
    {
      "id": "pubrec_data",
      "label": "Open Data Syndication & Publishing",
      "type": "domain",
      "containers": [
        "PUBREC"
      ],
      "detail": {
        "purpose": {
          "summary": "Publishes structured decision data to national platforms",
          "content": [
            "Submits data to the Planning Data Platform (MHCLG)",
            "Generates PS1/PS2 statutory statistical returns",
            "Updates land charges register"
          ]
        },
        "functions": {
          "summary": "National platform feeds, statistical returns, land charges",
          "items": [
            "Planning Data Platform publication",
            "PS1/PS2 statutory returns to MHCLG",
            "Land charges register updates",
            "Performance monitoring data"
          ]
        },
        "landscape": {
          "summary": "Automated API feeds or manual CSV exports",
          "content": [
            "Modern architectures use event-driven API publication to planning.data.gov.uk",
            "Legacy systems require manual CSV exports and uploads",
            "Statistical returns (PS1/PS2) submitted to MHCLG"
          ]
        },
        "reusability": {
          "summary": "Data publication pattern is reusable; schemas are planning-specific",
          "content": [
            "The pattern of publishing structured data to national platforms exists across local government",
            "The specific data schemas and target platforms are planning-specific"
          ],
          "confidence": "medium"
        },
        "information": {
          "summary": "Extracts local planning records; produces standardized open data feeds for national aggregation",
          "items": [
            "Reads: Back-office planning applications, decisions, Tree Preservation Orders, and conservation areas",
            "Produces: Open Digital Planning schema CSV/JSON-LD feeds aligned with national data standards",
            "Flows to: MHCLG Planning Data Platform (planning.data.gov.uk) via daily harvest endpoint"
          ]
        },
        "constraints": {
          "summary": "National planning data schema conformance and open government licensing",
          "items": [
            "Statutory driver: Levelling-up and Regeneration Act 2023 Part 3 planning data standards mandates",
            "Pain point: Divergent database schemas across proprietary legacy back-office vendors require complex bespoke ETL pipelines to publish conformant open data"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Open Data Syndication & Publishing",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Publish data",
          "showTags": false,
          "visible": false
        }
      },
      "lgam": {
        "layer": "Integration",
        "domain": "INT_DataintegrationandpipelinesETLELT",
        "component": "Open data transformation pipeline"
      },
      "stages": [
        5
      ],
      "reuseScope": "pattern",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Extracts, maps, and serializes relational database records into standardized open data formats.",
      "dmContext": "Transforms local planning decisions and spatial geometries into MHCLG Open Data Platform specifications.",
      "domainObjects": [
        "Application",
        "Site",
        "Decision"
      ],
      "occurrences": [
        {
          "stage": 5,
          "branch": null,
          "title": "Statutory decision open data publication",
          "context": "Transforms granted and refused planning decisions into national schema feeds under Levelling-up and Regeneration Act 2023 s84.",
          "referenceData": [
            "pubrec_data_schemas"
          ],
          "creates": [
            "Open data extract"
          ],
          "reads": [
            "Application",
            "Decision notice",
            "Site",
            "Proposal"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment data pipeline synchronisation",
          "context": "Publishes updated application parameters and amendment records to national open data repository.",
          "referenceData": [
            "pubrec_data_schemas"
          ],
          "creates": [
            "Open data extract"
          ],
          "reads": [
            "Application",
            "Decision notice"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Open data extraction and publishing pipeline pattern is reusable across all local government transparency datasets.",
        "confidence": "High confidence",
        "rulesAndConfig": "Automated ETL converting internal relational database tables into standardized CSV / GeoJSON feeds conformant to national schemas.",
        "constraints": "Requires data quality validation checks to prevent publication of malformed geometry or missing statutory identifiers."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision",
          "Constraint",
          "Site"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Planning register database & spatial constraint layers",
            "standard": "Internal relational casework database",
            "basis": "TCPA 1990 s69"
          },
          {
            "direction": "produces",
            "record": "National Planning Data Platform open dataset feed",
            "standard": "MHCLG Planning Data Platform national standard",
            "basis": "Levelling-up and Regeneration Act 2023 s84"
          }
        ]
      },
      "currentLandscape": {
        "summary": "National Planning Data Platform (MHCLG); councils publish feeds via automated Python scripts, FME spatial pipelines, or direct API plugins (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Inconsistent data schemas across council legacy systems historically required central government to write bespoke scrapers for each LPA."
      ],
      "realisedBy": [
        "Portal Intake & ODP API Gateway (API)",
        "Case Management System (CMS)"
      ],
      "configuredBy": "National planning data schema specifications",
      "genericTitle": "Open Data Transformation",
      "genericRealisation": "ETL data pipeline",
      "genericConfiguration": "National Open Data Platform schemas, CSV/GeoJSON export mappings",
      "dataContract": {
        "consumes": [
          "Planning register entry",
          "Decision notice record",
          "Site boundary polygon",
          "National planning data schema"
        ],
        "produces": [
          "Planning open data feed",
          "Standardised CSV/GeoJSON export"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Publication and records",
      "reuse": {
        "category": "Implementation hypothesis",
        "reason": "Transforming back-office casework datasets to conform to national schema specifications is a pattern applicable across regulatory domains."
      },
      "deployedOnto": [
        "api_gateway",
        "audit_ledger"
      ],
      "usesPlatformServices": [
        "analytical_query",
        "open_data_syndication_service",
        "rate_limited_api_ingestion"
      ],
      "dataEntities": {
        "creates": [
          "Open data extract"
        ],
        "reads": [
          "Application",
          "Decision notice",
          "Site",
          "Proposal"
        ]
      },
      "statutoryClock": "Continuous automated synchronisation with Planning Data Platform",
      "visibility": "Public (Open Government Licence / Open Data Platform)",
      "enables": [
        "stage_6_post_decision"
      ],
      "parameterisedBy": [
        "pubrec_data_schemas"
      ],
      "servesFunctions": [
        "pubrec_open_data_fn"
      ],
      "servedByLtcs": [
        "api_gateway",
        "audit_ledger"
      ],
      "commonality": "Shared [DM/PP]",
      "differenceId": "D-10",
      "specificityGapId": "G-09",
      "specificityGapNote": "Extracts, transforms, and syndicates published planning data in accordance with national MHCLG open data schemas.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-06-05",
        "CP-17"
      ],
      "lgamNodes": [
        {
          "id": "INT-02",
          "name": "Data integration and pipelines (ETL/ELT)",
          "layer": "Integration"
        },
        {
          "id": "DAT-05",
          "name": "Data storage and warehousing",
          "layer": "Data and Information"
        }
      ],
      "servedBy": [
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        },
        {
          "id": "audit_ledger",
          "label": "Cryptographic Audit & Compliance Log"
        }
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "STD-ODP-SPEC"
      ],
      "exchangeIds": [
        "EX-10"
      ],
      "title": "Open Data Syndication & Publishing"
    },
    {
      "id": "pubrec_spatial",
      "label": "Local Land Charges Registration (HMLR Sync)",
      "type": "domain",
      "containers": [
        "PUBREC"
      ],
      "detail": {
        "purpose": {
          "summary": "Updates spatial datasets following planning decisions",
          "content": [
            "Updates constraint datasets when decisions create new constraints (e.g., new conservation area, TPO)",
            "Reflects completed developments in the spatial record",
            "Feeds updated spatial data back to the GIS platform"
          ]
        },
        "functions": {
          "summary": "Constraint updates, spatial record maintenance",
          "items": [
            "Conservation area boundary updates",
            "TPO record updates",
            "Development completion spatial recording",
            "GIS platform data feeds"
          ]
        },
        "landscape": {
          "summary": "GIS platform updates, typically manual",
          "content": [
            "Currently often a manual process — officers update the GIS after decisions",
            "Modern architectures could automate this via event-driven updates from the case management system"
          ]
        },
        "reusability": {
          "summary": "GIS update patterns are corporate",
          "content": [
            "Spatial data maintenance is a shared capability across council services",
            "The specific constraint types and update triggers are planning-specific"
          ],
          "confidence": "medium"
        },
        "information": {
          "summary": "Publishes verified boundary and policy geometry; produces corporate GIS layer updates",
          "items": [
            "Reads: Approved application red-line boundaries, Section 106 obligations, and Article 4 direction polygons",
            "Modifies: Corporate Enterprise GIS operational layers and Spatial Data Infrastructure (SDI)",
            "Produces: WMS/WFS spatial feeds for public map viewers and statutory search engines"
          ]
        },
        "constraints": {
          "summary": "Coordinate reference system precision (OSGB36) and spatial transaction latency",
          "items": [
            "Statutory driver: Open Geospatial Consortium (OGC) and INSPIRE standards for interoperable spatial publication",
            "Pain point: Batch-oriented GIS synchronisation leaves interactive public mapping portals out of sync with real-time planning register determinations"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Local Land Charges Registration (HMLR Sync)",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Sync land charges",
          "showTags": false,
          "visible": false
        }
      },
      "lgam": {
        "layer": "Corporate Areas",
        "domain": "FG_GIS",
        "component": "Local Land Charges update"
      },
      "stages": [
        5,
        6
      ],
      "reuseScope": "domain",
      "elementKind": "Application component",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Registers statutory legal restrictions, financial charges, and conservation designations against land parcel titles.",
      "dmContext": "Registers planning consents, Section 106 planning obligations, and tree preservation orders onto Part 3 of the Local Land Charges register.",
      "domainObjects": [
        "Site",
        "Decision",
        "Conditions"
      ],
      "occurrences": [
        {
          "stage": 5,
          "branch": null,
          "title": "Planning permission charge registration",
          "context": "Registers conditional planning permissions and Section 106 agreements on Part 3 of the Local Land Charges register under LLC Act 1975.",
          "referenceData": [],
          "creates": [
            "Land charge entry"
          ],
          "reads": [
            "Decision notice",
            "Condition",
            "Site",
            "Legal agreement"
          ]
        },
        {
          "stage": 6,
          "branch": null,
          "title": "Charge discharge and cancellation",
          "context": "Cancels or amends local land charge entries following successful condition discharge or obligation release.",
          "referenceData": [],
          "creates": [
            "Land charge entry"
          ],
          "reads": [
            "Condition",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Enforcement notice charge registration",
          "context": "Registers served enforcement notices, breach of condition notices, and stop notices on statutory land charges register.",
          "referenceData": [],
          "creates": [
            "Land charge entry"
          ],
          "reads": [
            "Enforcement notice",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment charge update",
          "context": "Updates land charge register entries with modified permission details under Section 73 approvals.",
          "referenceData": [],
          "creates": [
            "Land charge entry"
          ],
          "reads": [
            "Decision notice",
            "Site"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Directly implements statutory local land charge registration rules: charges attach to land parcels and legally bind purchasers; failure to register risks council liability for compensation.",
        "statutoryDriver": "Local Land Charges Act 1975 and TCPA 1990 s69",
        "rulesAndConfig": "Charge categorization (Part 3 planning charges, Part 4 listed building charges); spatial polygon binding; HMLR API integration."
      },
      "materialInformation": {
        "domainObjects": [
          "Site",
          "Decision",
          "Conditions",
          "Constraint"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Sealed Decision Notice, S106 legal agreement, and spatial parcel ID",
            "standard": "Sealed Legal Instrument",
            "basis": "DMPO 2015 Art. 35"
          },
          {
            "direction": "produces",
            "record": "Local Land Charges registration record",
            "standard": "Local Land Charges Register entry",
            "basis": "Local Land Charges Act 1975 s5"
          },
          {
            "direction": "exchanges",
            "record": "HM Land Registry digital Local Land Charges Register feed",
            "standard": "HMLR national digital LLC API schema",
            "basis": "Infrastructure Act 2015 Schedule 5"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Traditionally managed by dedicated Local Land Charges teams re-keying planning decisions into separate LLC databases; now migrating to HM Land Registry central register (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Manual re-keying of planning decisions into separate land charges systems creates delays of up to 4 weeks in conveyancing search responses."
      ],
      "realisedBy": [
        "Case Management System (CMS)",
        "Corporate GIS Platform (GIS)"
      ],
      "genericTitle": "National Land Charges & Spatial Register Sync",
      "genericRealisation": "Spatial database & Land Registry connector",
      "genericConfiguration": "HM Land Registry LLC1 schema specifications, spatial indexing rules",
      "dataContract": {
        "consumes": [
          "Decision notice record",
          "Conditional approval",
          "Section 106 agreement",
          "Enforcement notice record"
        ],
        "produces": [
          "Local land charge register entry",
          "Land charge search certificate"
        ]
      },
      "spurs": [
        "enforcement",
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Publication and records",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Registering planning decisions on the statutory Local Land Charges Register (LLC1) is domain-specific."
      },
      "deployedOnto": [
        "geoprocessing_engine",
        "api_gateway"
      ],
      "usesPlatformServices": [
        "address_lookup_service",
        "map_rendering",
        "spatial_query"
      ],
      "dataEntities": {
        "creates": [
          "Land charge entry"
        ],
        "reads": [
          "Decision notice",
          "Condition",
          "Site",
          "Legal agreement",
          "Enforcement notice"
        ]
      },
      "statutoryClock": "Statutory search response target: within 10 working days (Local Land Charges Act 1975)",
      "legalChallengeWindow": "Statutory compensation claim period under Local Land Charges Act 1975",
      "visibility": "Public statutory register / Official local authority search",
      "enables": [
        "stage_6_post_decision"
      ],
      "parameterisedBy": [],
      "servesFunctions": [
        "pubrec_land_charges"
      ],
      "servedByLtcs": [
        "geoprocessing_engine",
        "api_gateway"
      ],
      "commonality": "Variant",
      "differenceId": "D-15",
      "specificityGapId": "INT-07",
      "specificityGapNote": "Specificity gap G-10 & Difference D-15: Spatial boundary geometries of planning permissions, tree preservation orders, and enforcement notices maintained for HMLR LLC register sync.",
      "lifecycleStage": "S07 Monitor and inspect",
      "dmProcessIds": [
        "DM-07-04",
        "CP-20"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        }
      ],
      "servedBy": [
        {
          "id": "geoprocessing_engine",
          "label": "Spatial Database & Geoprocessing Engine"
        },
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        }
      ],
      "constraintIds": [
        "STD-UPRN-BS7666"
      ],
      "exchangeIds": [
        "EX-07",
        "EX-10"
      ],
      "title": "Local Land Charges Registration (HMLR Sync)"
    },
    {
      "id": "portal_forms",
      "label": "Dynamic Forms & Schema Intake",
      "type": "reusable",
      "containers": [
        "PORTAL",
        "CONSULT",
        "ENFORCE"
      ],
      "detail": {
        "purpose": {
          "summary": "Dynamic form technology for application submission",
          "content": [
            "Provides the form interface for applicants to enter application data",
            "Modern implementations use rules-as-code to adapt questions based on site constraints and application type",
            "Captures structured data rather than generating static PDFs"
          ]
        },
        "functions": {
          "summary": "Form rendering, conditional logic, data capture",
          "items": [
            "Dynamic form rendering with conditional questions",
            "Real-time validation of form inputs",
            "Structured data capture in standard schemas",
            "File upload for supporting documents"
          ]
        },
        "landscape": {
          "summary": "GOV.UK Forms pattern; PlanX uses rules-as-code approach",
          "content": [
            "Generic council forms platforms handle simple submissions",
            "<strong>PlanX</strong> (ODP) provides a planning-specific rules-as-code form engine",
            "The Planning Portal has its own form interface"
          ]
        },
        "reusability": {
          "summary": "Form technology is a generic LGAM capability",
          "content": [
            "Forms is an LGAM Capabilities layer component used across all council services",
            "The conditional logic and schema for planning applications is domain-specific"
          ],
          "confidence": "high"
        },
        "information": {
          "summary": "Renders dynamic submission forms; produces validated application data structures",
          "items": [
            "Reads: Digital application schemas, site constraints, and conditional form branching rules",
            "Creates: User submission state with client-side field validation and accessibility metadata",
            "Produces: Validated application payload conformant to ODP planning form schemas"
          ]
        },
        "constraints": {
          "summary": "WCAG 2.2 AA accessibility mandates and GDS design system standards",
          "items": [
            "Statutory driver: Public Sector Bodies (Websites and Mobile Applications) Accessibility Regulations 2018 (WCAG 2.2 AA compliance)",
            "Pain point: Multi-step complex planning forms risk high citizen drop-off when jargon is not translated into plain English question paths"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Dynamic Forms & Schema Intake",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Forms",
        "component": "Rule-based form capture"
      },
      "stages": [
        1,
        2,
        3,
        6
      ],
      "reuseScope": "pattern",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Collects structured citizen inputs using dynamic branching, conditional validation, and progressive disclosure without hardcoded logic.",
      "dmContext": "Guides applicants through statutory planning questions (proposal description, ownership certificates, agricultural declarations, materials) based on application category.",
      "domainObjects": [
        "Application",
        "Applicant",
        "Development"
      ],
      "occurrences": [
        {
          "stage": 1,
          "branch": null,
          "title": "Pre-application enquiry dynamic form",
          "context": "Captures site address, applicant contact details, and proposed development narrative for informal council advice.",
          "referenceData": [],
          "creates": [
            "Proposal"
          ],
          "reads": [
            "Site"
          ]
        },
        {
          "stage": 2,
          "branch": null,
          "title": "1App statutory application dynamic form",
          "context": "Presents conditional question sets for householder, full, and outline applications with inline validation under DMPO 2015 Art. 7.",
          "referenceData": [
            "portal_validation_checklist"
          ],
          "creates": [
            "Application",
            "Proposal"
          ],
          "reads": [
            "Site"
          ]
        },
        {
          "stage": 3,
          "branch": null,
          "title": "Public consultation feedback form",
          "context": "Guides citizens through structured objection and support questionnaires with automated address verification.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": 6,
          "branch": null,
          "title": "Condition discharge dynamic form",
          "context": "Captures formal application details, technical reports, and drawings required to discharge planning conditions.",
          "referenceData": [],
          "creates": [
            "Application"
          ],
          "reads": [
            "Condition"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Section 73 / 96A amendment form",
          "context": "Captures proposed changes against approved plans and details of modified conditions.",
          "referenceData": [],
          "creates": [
            "Application",
            "Proposal"
          ],
          "reads": [
            "Application"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Dynamic spatial form engine pattern is reusable across any spatially governed application service (tree works, skip licences, dropped kerbs).",
        "confidence": "High confidence",
        "rulesAndConfig": "Engine evaluates declarative decision trees; planning-specific configuration provides question flows for householder, full, and outline applications.",
        "constraints": "Requires embedded interactive mapping component capable of snapping to Ordnance Survey parcel polygons."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Applicant",
          "Site",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Applicant input answers, property UPRN, and red-line boundary",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 7"
          },
          {
            "direction": "produces",
            "record": "Validated application submission dataset",
            "standard": "Structured planning application dataset",
            "basis": "DMPO 2015 Art. 7"
          }
        ]
      },
      "currentLandscape": {
        "summary": "PlanX (Open Digital Planning) is the foremost exemplar of this pattern; commercial online form builders (Govstack, Formtools) lack spatial GIS integration (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Static national web forms present hundreds of irrelevant questions to simple applicants, causing confusion, omitted answers, and subsequent invalidation."
      ],
      "realisedBy": [
        "Planning Application Submission Portal (PORTAL)",
        "Public Consultation Hub (CONSULT)",
        "Planning Enforcement System (ENFORCE)"
      ],
      "genericTitle": "Application Schema Ingestion",
      "genericRealisation": "Schema-driven form builder",
      "genericConfiguration": "Form branching schemas, field validation rules & conditional logic",
      "dataContract": {
        "consumes": [
          "Site boundary polygon",
          "Application case draft",
          "Validation criteria"
        ],
        "produces": [
          "Structured application proposal payload",
          "Ownership certificate declaration"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "lac",
      "groupArea": "Submission portal",
      "reuse": {
        "category": "Common",
        "reason": "Dynamic schema-driven form capture engine presenting conditional questions is an established capability for public-facing digital services."
      },
      "deployedOnto": [
        "form_builder",
        "api_gateway"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "malware_scanning"
      ],
      "dataEntities": {
        "creates": [
          "Proposal",
          "Application",
          "Representation"
        ],
        "reads": [
          "Site",
          "Application",
          "Condition"
        ]
      },
      "statutoryClock": "Draft application autosave retention: 30 days",
      "visibility": "Public / Authenticated applicant & agent portal",
      "enables": [
        "stage_1_submission"
      ],
      "parameterisedBy": [
        "portal_validation_checklist"
      ],
      "servesFunctions": [
        "portal_formulate",
        "consult_public",
        "enforce_triage"
      ],
      "servedByLtcs": [
        "form_builder",
        "api_gateway"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Dynamic schema-driven form builder validating citizen and applicant inputs against national 1App and local planning requirements.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P03",
        "DM-02-01",
        "DM-02-03",
        "CP-02"
      ],
      "lgamNodes": [
        {
          "id": "CAP-04",
          "name": "Forms",
          "layer": "Capabilities"
        },
        {
          "id": "DAT-06",
          "name": "Document and records management",
          "layer": "Data and Information"
        }
      ],
      "servedBy": [
        {
          "id": "form_builder",
          "label": "Schema-Driven Form & Validation Engine"
        },
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        }
      ],
      "constraintIds": [
        "STD-1APP"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Dynamic Forms & Schema Intake"
    },
    {
      "id": "notify_dispatch",
      "label": "Notification & Correspondence",
      "type": "reusable",
      "containers": [
        "VALID",
        "CONSULT",
        "CMS",
        "ENFORCE"
      ],
      "detail": {
        "purpose": {
          "summary": "Dispatches notifications to stakeholders",
          "content": [
            "Sends letters, emails, and digital notifications across all process phases",
            "May delegate to a council-wide notification service or use CMS built-in capabilities"
          ]
        },
        "functions": {
          "summary": "Letter generation, email dispatch, deadline alerts",
          "items": [
            "Multi-channel notification dispatch (letter, email, SMS)",
            "Template management and personalisation",
            "Delivery tracking and audit trail"
          ]
        },
        "landscape": {
          "summary": "CMS built-in or council-wide notification service",
          "content": [
            "Most case management systems include notification modules",
            "Some councils use council-wide platforms"
          ]
        },
        "reusability": {
          "summary": "Generic notification infrastructure reusable across all services",
          "content": [
            "Notification dispatch is an LGAM Capabilities layer component",
            "Templates, triggers, and statutory requirements differ per context"
          ],
          "confidence": "high"
        },
        "containerOverrides": {
          "CMS": {
            "purpose": {
              "summary": "Sends case management notifications to applicants and officers",
              "content": [
                "Applicant status updates (registered, determined, condition discharge)",
                "Officer deadline alerts and workflow reminders",
                "Decision notice dispatch"
              ]
            },
            "functions": {
              "summary": "Status updates, deadline alerts, decision notices",
              "items": [
                "Application status change notifications to applicants",
                "Statutory determination deadline reminders to officers",
                "Decision notice dispatch to applicant and agent",
                "Condition discharge notification"
              ]
            },
            "information": {
              "summary": "Sends case management alerts; produces decision notice communications",
              "items": [
                "Reads: Case progression milestones, allocated officer deadlines, and formal determinations",
                "Produces: Applicant determination status notices and officer statutory timescale reminders",
                "Exchanges with: Message delivery service to deliver statutory email and postal decision notices"
              ]
            },
            "constraints": {
              "summary": "Statutory timescale reminder rules and applicant receipt verification",
              "items": [
                "Statutory driver: DMPO 2015 Article 35 notification of decision requirements",
                "Pain point: Outdated applicant or agent email addresses lead to missed notices and unnecessary status inquiries"
              ]
            }
          },
          "CONSULT": {
            "purpose": {
              "summary": "Dispatches consultation notifications to neighbours and statutory bodies",
              "content": [
                "Neighbour notification letters (statutory 21-day consultation requirement)",
                "Statutory consultee emails with application data and site plans",
                "Public notice generation for press and site notices"
              ]
            },
            "functions": {
              "summary": "Neighbour letters, consultee emails, public notices",
              "items": [
                "Neighbour notification letter generation and postal dispatch",
                "Statutory consultee notification via email with structured application data",
                "Site notice and press notice generation",
                "Consultation period deadline tracking"
              ]
            },
            "information": {
              "summary": "Dispatches consultation letters; produces proof of neighbour notification",
              "items": [
                "Reads: Neighbour address lists (from GIS buffer) and statutory consultee rosters",
                "Produces: Personalised neighbour notification letters, site notice placards, and consultee email packs",
                "Exchanges with: Hybrid mail provider for batch printing and postal dispatch"
              ]
            },
            "constraints": {
              "summary": "Strict 21-day consultation period and site notice display obligations",
              "items": [
                "Statutory driver: DMPO 2015 Article 15 publicity requirements (site notice and neighbour notification)",
                "Pain point: Postal dispatch delays can shorten effective neighbour consultation windows, generating procedural complaints"
              ]
            }
          },
          "ENFORCE": {
            "purpose": {
              "summary": "Dispatches enforcement correspondence including formal notices",
              "content": [
                "Formal enforcement notice dispatch (recorded delivery, proof of service)",
                "Complainant progress update letters",
                "Compliance deadline reminder notices"
              ]
            },
            "functions": {
              "summary": "Formal notices, complainant updates, compliance reminders",
              "items": [
                "Enforcement notice dispatch with recorded delivery tracking",
                "Breach of condition notice service",
                "Complainant progress notifications",
                "Compliance deadline reminders with escalation triggers"
              ]
            },
            "information": {
              "summary": "Serves enforcement notices; produces legal proof of service records",
              "items": [
                "Reads: Authorised enforcement notices, target recipient names, and registered property interests",
                "Produces: Formal notice service packs dispatched via recorded delivery or hand service",
                "Creates: Sworn Certificate of Service verifying date, time, and method of delivery"
              ]
            },
            "constraints": {
              "summary": "Strict legal service rules and proof required for magistrates courts prosecutions",
              "items": [
                "Statutory driver: Town and Country Planning Act 1990 Section 172 and Section 329 service of notices",
                "Pain point: Failure to trace all owners, lessees, and persons having an interest voids enforcement notice service"
              ]
            }
          }
        },
        "information": {
          "summary": "Dispatches statutory notices and alerts; produces delivery confirmation logs",
          "items": [
            "Reads: Stakeholder communication preferences, templated notice payloads, and postal address records",
            "Produces: Multi-channel notifications via Message delivery service (email, SMS) and hybrid mail print queues",
            "Exchanges with: Postal delivery tracking systems to record statutory proof of service"
          ]
        },
        "constraints": {
          "summary": "Strict proof-of-service evidence rules and public sector branding consistency",
          "items": [
            "Statutory driver: DMPO 2015 Article 15 and Article 35 notification requirements (electronic communications permissible under statutory conditions)",
            "Pain point: Undeliverable email addresses and bounced hybrid mail letters require manual fallback tracking to prevent procedural challenges"
          ]
        }
      },
      "views": {
        "container": {
          "label": "Notification & Correspondence",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Messaging",
        "component": "Template dispatch engine"
      },
      "stages": [
        2,
        3,
        5,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Programmatic dispatch of email, SMS, and postal batch communications with template management and delivery status tracking.",
      "dmContext": "Sends neighbour notification letters, statutory consultee alerts, acknowledgement receipts, and formal decision notices.",
      "domainObjects": [
        "Applicant",
        "Consultation"
      ],
      "occurrences": [
        {
          "stage": 2,
          "branch": null,
          "title": "Validation acknowledgement dispatch",
          "context": "Dispatches statutory receipt and case reference number to applicant within 3-5 days of valid application under DMPO 2015 Art. 7.",
          "referenceData": [],
          "creates": [
            "Notification"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": 3,
          "branch": null,
          "title": "Neighbour and statutory consultee notification",
          "context": "Dispatches neighbour notification letters, site notices, and consultee referral emails initiating 21-day window under DMPO 2015 Art. 15.",
          "referenceData": [],
          "creates": [
            "Notification"
          ],
          "reads": [
            "Application",
            "Site"
          ]
        },
        {
          "stage": 5,
          "branch": null,
          "title": "Decision notice dispatch",
          "context": "Issues formal statutory decision notice, conditions, and appeal rights documentation to applicant upon determination.",
          "referenceData": [],
          "creates": [
            "Notification"
          ],
          "reads": [
            "Decision notice",
            "Application"
          ]
        },
        {
          "stage": 6,
          "branch": null,
          "title": "Condition compliance notice dispatch",
          "context": "Dispatches formal confirmation of condition discharge or statutory enforcement warning letters.",
          "referenceData": [],
          "creates": [
            "Notification"
          ],
          "reads": [
            "Condition",
            "Enforcement notice"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee agenda notice dispatch",
          "context": "Notifies applicant, agents, and registered objectors of committee date and public speaking rules 5 days prior to meeting.",
          "referenceData": [],
          "creates": [
            "Notification"
          ],
          "reads": [
            "Application",
            "Representation"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal notification dispatch",
          "context": "Notifies interested parties and statutory consultees of lodged appeal and PINS representation deadlines.",
          "referenceData": [],
          "creates": [
            "Notification"
          ],
          "reads": [
            "Appeal",
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Enforcement notice postal service",
          "context": "Dispatches formal statutory enforcement notice by recorded delivery to landowners, occupiers, and parties with interest in the land.",
          "referenceData": [],
          "creates": [
            "Notification"
          ],
          "reads": [
            "Enforcement notice"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Established common corporate capability: Message delivery service / hybrid mail integration is shared across every council service.",
        "confidence": "High confidence",
        "rulesAndConfig": "Generic notification API is passed domain-specific templates (validation notice, neighbour letter, decision notice) with casework context parameters.",
        "constraints": "Statutory neighbour notifications require reliable hybrid print-and-post mail facilities for offline residents."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Applicant",
          "Consultation",
          "Decision"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Recipient addresses (email/postal) & notice template data",
            "standard": "Council notification dataset",
            "basis": "Local Government Act 1972 s233"
          },
          {
            "direction": "produces",
            "record": "Multi-channel dispatch delivery receipts & proof of posting log",
            "standard": "Delivery audit ledger",
            "basis": "DMPO 2015 Art. 15"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Message delivery service for digital messages; hybrid mail contracts (Docmail, Xerox, CFH Docmail) integrated via automated print drivers (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Councils spend hundreds of thousands of pounds on postal letters due to lack of verified digital contact records for neighbouring property owners."
      ],
      "realisedBy": [
        "Case Management System (CMS)",
        "Public Consultation Hub (CONSULT)",
        "Message delivery service"
      ],
      "genericTitle": "Notification Dispatch",
      "genericRealisation": "Messaging bus / Message delivery service gateway",
      "genericConfiguration": "Email/SMS templates, dispatch schedule & delivery receipt webhook tracking",
      "dataContract": {
        "consumes": [
          "Notice dispatch instruction",
          "Recipient contact profile",
          "Decision notice record",
          "Consultation invitation"
        ],
        "produces": [
          "Proof of notice delivery",
          "Notice dispatch audit log"
        ]
      },
      "spurs": [
        "committee",
        "appeals",
        "enforcement"
      ],
      "entityType": "lac",
      "groupArea": "Case management",
      "reuse": {
        "category": "Common",
        "reason": "Automated notification dispatch across communication channels is common across all council services."
      },
      "deployedOnto": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "usesPlatformServices": [
        "message_delivery"
      ],
      "dataEntities": {
        "creates": [
          "Notification"
        ],
        "reads": [
          "Application",
          "Site",
          "Decision notice",
          "Condition",
          "Enforcement notice",
          "Representation",
          "Appeal"
        ]
      },
      "statutoryClock": "Immediate electronic dispatch; 2 working days for postal distribution",
      "dataRetentionClass": "Statutory consultation audit log retained for life of the planning permission",
      "visibility": "Cross-cutting communication boundary",
      "enables": [
        "spur_invalid_remediation",
        "stage_3_consultation",
        "stage_5_determination"
      ],
      "parameterisedBy": [],
      "servesFunctions": [
        "consult_statutory",
        "cms_determ",
        "enforce_action"
      ],
      "servedByLtcs": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Multi-channel notification dispatcher generating and transmitting statutory consultation letters, email updates, and formal decision notices.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00",
        "CP-06",
        "CP-07",
        "CP-14"
      ],
      "lgamNodes": [
        {
          "id": "CAP-03",
          "name": "Email",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-07",
          "name": "Messaging",
          "layer": "Capabilities"
        }
      ],
      "servedBy": [
        {
          "id": "messaging_gateway",
          "label": "Multi-Channel Notification & Messaging Gateway"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "RULE-VAL-LIST",
        "TIME-DMPO-8-13-16W"
      ],
      "exchangeIds": [
        "EX-06",
        "EX-09"
      ],
      "title": "Notification & Correspondence"
    },
    {
      "id": "doc_mgmt",
      "label": "Document & Records Management (EDRMS)",
      "type": "reusable",
      "containers": [
        "CMS",
        "PUBREC",
        "ENFORCE"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Documentandrecordsmanagement",
        "component": "Architectural drawing & document store"
      },
      "views": {
        "container": {
          "label": "Document & Records Management (EDRMS)",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Stores, indexes, and manages documents throughout their lifecycle",
          "content": [
            "Storage, indexing, versioning, and retrieval of documents",
            "Supports both active operational use and long-term archival",
            "May be a corporate EDRMS or built into the case management platform"
          ]
        },
        "functions": {
          "summary": "Upload, indexing, versioning, retention, retrieval",
          "items": [
            "Document upload and storage",
            "Metadata indexing and classification",
            "Version control",
            "Statutory retention management",
            "Retrieval for land charges searches and FOI requests"
          ]
        },
        "landscape": {
          "summary": "Corporate EDM system or CMS-integrated; AI classification emerging",
          "content": [
            "Typically integrated within the case management system or via a corporate EDM",
            "Manual indexing of documents is a major pain point identified in user research",
            "Emerging: ML-powered document classification and parsing (MHCLG Extract tool)"
          ]
        },
        "reusability": {
          "summary": "Corporate capability; indexing taxonomy is domain-specific",
          "content": [
            "Document management is a corporate capability shared across all council services",
            "The specific indexing taxonomy, retention schedules, and retrieval patterns differ per business area",
            "The underlying storage and retrieval infrastructure is shared"
          ],
          "confidence": "high"
        },
        "containerOverrides": {
          "CMS": {
            "purpose": {
              "summary": "Stores application documents during active processing",
              "content": [
                "Architectural plans, supporting statements, environmental reports",
                "Consultation responses and officer reports",
                "Decision notices and condition discharge documents"
              ]
            },
            "information": {
              "summary": "Stores and serves active case files; produces redacted public plans and officer bundles",
              "items": [
                "Reads: Submitted application drawings, statements, consultee representations, and officer notes",
                "Modifies: Application documentation by redacting sensitive data and standardising PDF viewing formats",
                "Produces: Complete case dossier for officer evaluation and planning committee publishing"
              ]
            },
            "constraints": {
              "summary": "Case file integrity and immediate availability of revised architectural plans",
              "items": [
                "Statutory driver: DMPO 2015 Article 40 register and public inspection requirements",
                "Pain point: Version control confusion when applicants submit superseding plans without clear drawing number revisions"
              ]
            }
          },
          "ENFORCE": {
            "purpose": {
              "summary": "Stores enforcement evidence and legal correspondence",
              "content": [
                "Site visit photographs and evidence documentation",
                "Enforcement notices and legal correspondence",
                "Appeal documentation and prosecution case files"
              ]
            },
            "information": {
              "summary": "Stores confidential enforcement evidence; produces court-ready prosecution exhibits",
              "items": [
                "Creates: Secure evidence vaults containing site visit photographs, witness statements, and land registry deeds",
                "Reads: Complainant allegations and officer contemporaneous notebook logs",
                "Produces: Redacted enforcement disclosure bundles for Planning Inspectorate appeals and Crown/Magistrates Court"
              ]
            },
            "constraints": {
              "summary": "Police and Criminal Evidence Act (PACE) and criminal evidence chain of custody",
              "items": [
                "Statutory driver: Criminal Procedure and Investigations Act 1996 and PACE rules on evidence integrity",
                "Pain point: Enforcement evidence accidentally published to the public portal breaches complainant confidentiality and compromises legal cases"
              ]
            }
          },
          "PUBREC": {
            "purpose": {
              "summary": "Archives decision records for long-term retention",
              "content": [
                "Long-term storage of decision notices and officer reports",
                "Meets statutory retention requirements",
                "Supports land charges searches and FOI requests"
              ]
            },
            "information": {
              "summary": "Archives statutory decision records; produces public register document streams",
              "items": [
                "Reads: Approved decision notices, Section 106 legal agreements, and microfiche digital scans",
                "Produces: Permanent public document repository records indexed by UPRN and case reference",
                "Exchanges with: Local Land Charges search platforms for conveyancing queries"
              ]
            },
            "constraints": {
              "summary": "Permanent statutory retention mandate and PDF/A preservation standards",
              "items": [
                "Statutory driver: Public Records Act 1958 and Town and Country Planning Act 1990 Section 69",
                "Pain point: Degradation of legacy scanned documents and missing historical files complicate local land charge searches"
              ]
            }
          }
        },
        "information": {
          "summary": "Ingests planning documents; produces redacted public copies and indexed archival assets",
          "items": [
            "Reads: Raw submitted plans, drawings, statements, representations, and consultation letters",
            "Modifies: Submitted documents by applying automated and manual PII redactions (signatures, phone numbers, personal emails)",
            "Produces: Publicly viewable redacted PDF/A document streams and secured confidential internal case files"
          ]
        },
        "constraints": {
          "summary": "UK GDPR Article 5(1)(c) data minimisation and Freedom of Information Act exemptions",
          "items": [
            "Statutory driver: Data Protection Act 2018 / UK GDPR liability for accidental disclosure of special category data or personal signatures",
            "Pain point: Flawed PDF redaction (e.g. black boxes placed over text without sanitising underlying text layers) creates acute data breach risks"
          ]
        }
      },
      "stages": [
        1,
        2,
        3,
        4,
        5,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Secure, versioned binary document repository with metadata indexing, virus scanning, and digital preservation schedules.",
      "dmContext": "Stores architectural CAD/PDF drawings, site location plans, tree surveys, structural calculations, and officer reports throughout the statutory lifecycle.",
      "domainObjects": [
        "Evidence",
        "Application"
      ],
      "reuseAssessment": {
        "verdict": "Candidate reusable implementation: enterprise cloud object storage / EDRMS can serve all council regulatory services.",
        "confidence": "Medium confidence",
        "rulesAndConfig": "Requires planning-specific extensions for scaled architectural drawing calibration, layered CAD PDF handling, and specialized PII redaction models.",
        "constraints": "Architectural drawings require large file support (up to 50MB per file) and fast pan-and-zoom rendering in web browsers."
      },
      "materialInformation": {
        "domainObjects": [
          "Evidence",
          "Application",
          "Consultation"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Submitted architectural drawings, technical reports, representations",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 7"
          },
          {
            "direction": "produces",
            "record": "Redacted public documents & verified scaled drawing assets",
            "standard": "Public planning register document store",
            "basis": "TCPA 1990 s69"
          }
        ]
      },
      "currentLandscape": {
        "summary": "legacy casework vendor Information Hub, Objective Keystone, or corporate SharePoint / AWS S3 storage integrated with back-office case management (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Unscaled PDF uploads and drawings without scale bars require technical officers to manually measure or request revised plans, stalling validation."
      ],
      "realises": [
        "Document storage & indexing",
        "Automated document PII redaction"
      ],
      "genericTitle": "Content & Artifact Archival Repository",
      "genericRealisation": "Object storage with search indexer & antivirus scanner",
      "genericConfiguration": "Retention schedules, virus scanning rules & automated PII redaction heuristics",
      "dataContract": {
        "consumes": [
          "Submitted architectural drawing",
          "Specialist survey document",
          "Consultation representation file"
        ],
        "produces": [
          "Indexed document store record",
          "Redacted public document copy",
          "Court-ready enforcement exhibit bundle"
        ]
      },
      "spurs": [
        "appeals",
        "committee",
        "enforcement"
      ],
      "entityType": "lac",
      "supplies": [
        "doc_storage_indexing",
        "malware_scanning",
        "pii_redaction_service"
      ],
      "architecturalRole": "Content & Artifact Storage Layer",
      "operatingProfile": "Continuous online object store with asynchronous indexing and antivirus pipeline",
      "boundary": "Cross-cutting council content tier providing secure persistence for public submissions and officer casework records",
      "platformEnvironment": "Enterprise Electronic Document & Records Management System (EDRMS) or Cloud Object Store",
      "dataRetentionClass": "Permanent retention for approved drawings and decision notices; 10 years for superseded / withdrawn applications",
      "visibility": "Internal secure repository with public redacted publication tier",
      "reuse": {
        "category": "Common",
        "reason": "Secure document and object storage repository providing long-term archival preservation for statutory records."
      },
      "supports": [
        "cms_committee_reporting",
        "cms_condition_formulator",
        "enforce_ledger_register",
        "pubrec_register_portal",
        "valid_docketing"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-08",
      "specificityGapNote": "Underlying cryptographic document and case file repository (DAT-06) managing immutable application files, drawing versions, and decision notices. Distinct from the public web projection (pubrec_register_portal).",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00",
        "CP-14",
        "DM-10-02"
      ],
      "lgamNodes": [
        {
          "id": "DAT-06",
          "name": "DAT_Documentandrecordsmanagement",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-GDPR-2018",
        "STD-CON29",
        "CON-GDPR-REDACT",
        "CON-OFFLINE-FIELD"
      ],
      "exchangeIds": [
        "EX-01",
        "EX-03",
        "EX-05",
        "EX-07",
        "EX-09",
        "EX-11"
      ],
      "title": "Document & Records Management (EDRMS)",
      "deployedOnto": [
        "doc_storage_indexing",
        "search_indexing"
      ],
      "servedByLtcs": [
        "doc_storage_indexing",
        "search_indexing"
      ],
      "servedBy": [
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        },
        {
          "id": "search_indexing",
          "label": "Full-Text & Spatial Search Index"
        }
      ]
    },
    {
      "id": "portal_fee_rules",
      "label": "Fee Schedule and Calculation Rules",
      "type": "domain",
      "containers": [
        "PORTAL"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Payments",
        "component": "Fee calculation rules"
      },
      "views": {
        "container": {
          "label": "Statutory planning fee calculation rules",
          "showTags": true
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Maintains fee rate matrices; produces computed fee evaluation rules",
          "items": [
            "Reads: Statutory Fees Regulations amendment tables and local discretionary charging policies",
            "Produces: Machine-executable fee calculation schedules and concession/exemption decision trees",
            "Flows to: Fee calculation services in intake portals and back-office cashier modules"
          ]
        },
        "constraints": {
          "summary": "National statutory fee caps and parliamentary legislative timetable updates",
          "items": [
            "Statutory driver: The Town and Country Planning (Fees for Applications, Deemed Applications, Requests and Site Visits) (England) (Amendment) Regulations",
            "Pain point: Frequent national fee amendments (e.g. index-linked fee increases) require urgent rule updates across decoupled portal and back-office platforms"
          ]
        }
      },
      "stages": [
        2
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Domain-specific fee schedule defining statutory formulas, dwelling thresholds, commercial floor area rates, and exemption criteria.",
      "dmContext": "Prescribes fee formulas under the Town and Country Planning (Fees for Applications, Deemed Applications, Requests and Site Visits) (England) Regulations 2012 (as amended).",
      "domainObjects": [
        "Application",
        "Development"
      ],
      "occurrences": [
        {
          "stage": 2,
          "branch": null,
          "title": "Statutory fee schedule application",
          "context": "Evaluates exact statutory fee payable across multiple combined proposal categories and applies statutory exemptions under the 2012 Regulations.",
          "referenceData": [],
          "creates": [
            "Fee assessment"
          ],
          "reads": [
            "Proposal",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment fee schedule application",
          "context": "Applies flat-rate non-material amendment and minor material amendment fee schedules under Regulation 11D.",
          "referenceData": [],
          "creates": [
            "Fee assessment"
          ],
          "reads": [
            "Proposal"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Inherently planning-specific statutory formulas: mixed-use calculations require computing separate alternative sums and charging the higher amount, with unique ceiling caps.",
        "statutoryDriver": "TCPA 1990 s303 and Planning Fees Regulations 2012",
        "rulesAndConfig": "Dwelling unit thresholds (up to 50 units @ flat rate, then incremental); gross floor space tiers; parish council concessions; sports club discounts."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Development proposal metrics (category, units, area, floor space)",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "Planning Fees Regulations 2012"
          },
          {
            "direction": "produces",
            "record": "Authoritative statutory fee calculation schedule",
            "standard": "Statutory fee calculation ledger",
            "basis": "Planning Fees Regulations 2012"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Maintained by central portals (Planning Portal) or embedded in back-office calculators; frequently requires manual officer recalculation for unusual proposals (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Complex statutory fee calculation rules cause frequent calculation errors by applicants, remaining a primary driver of validation failure."
      ],
      "domainConfigFor": "Statutory planning fee calculation",
      "genericTitle": "Fee Schedule and Calculation Rules",
      "genericRealisation": "Declarative rules configuration matrix",
      "genericConfiguration": "Town & Country Planning (Fees for Applications) Regulations 2012 schedules",
      "dataContract": {
        "consumes": [
          "Development proposal parameter",
          "Site boundary polygon"
        ],
        "produces": [
          "Statutory fee schedule rate",
          "Concession and exemption rule"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Encodes statutory fee calculation formulas and concessions under the Planning Fees Regulations 2012."
      },
      "governedBy": "Town and Country Planning (Fees for Applications, Deemed Applications, Requests and Site Visits) (England) Regulations 2012 (SI 2012/2920 as amended)",
      "parameterises": [
        "cms_payment",
        "portal_preapp_fn",
        "portal_fees"
      ],
      "dataEntities": {
        "creates": [
          "Fee assessment"
        ],
        "reads": [
          "Proposal",
          "Site"
        ]
      },
      "visibility": "Public statutory reference data",
      "commonality": "Shared [DM/BC]",
      "differenceId": "D-02",
      "specificityGapId": null,
      "specificityGapNote": "Statutory fee schedule matrices, concessions, and exemption rules under national planning fees regulations.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P04",
        "DM-02-02",
        "CP-03"
      ],
      "lgamNodes": [
        {
          "id": "CAP-06",
          "name": "Payments",
          "layer": "Capabilities"
        },
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-FEES-2012",
        "RULE-FEE-2012"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "canonicalRuleId": "RULE-FEE-2012"
    },
    {
      "id": "portal_validation_checklist",
      "label": "Intake Validation Checklist",
      "type": "domain",
      "containers": [
        "PORTAL"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Validation checklist criteria"
      },
      "views": {
        "container": {
          "label": "Validation checklist appraisal & invalidation rules",
          "showTags": true
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Maintains national and local list rules; produces validation requirement criteria",
          "items": [
            "Reads: National planning practice guidance (NPPG) and local planning authority adopted validation checklists",
            "Produces: Requirement schemas determining mandatory plans, reports, and biodiversity statements per application category",
            "Flows to: Pre-application portals, completeness check engines, and officer validation screens"
          ]
        },
        "constraints": {
          "summary": "Statutory biennial local list reviews and Section 62A challenge liabilities",
          "items": [
            "Statutory driver: DMPO 2015 Article 11 and Article 12 (local validation list requirements must be reviewed every 2 years to remain enforceable)",
            "Pain point: Overly onerous local validation lists trigger formal Section 62ZA dispute notices from applicants against unreasonable documentation demands"
          ]
        }
      },
      "stages": [
        2
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "National and local list criteria specifying required drawing scales, statement types (heritage, flood risk, biodiversity net gain), and certificates.",
      "dmContext": "Implements the council's Local Validation List adopted under DMPO 2015 Article 34, specifying mandatory documents per application type.",
      "domainObjects": [
        "Application",
        "Evidence"
      ],
      "occurrences": [
        {
          "stage": 2,
          "branch": null,
          "title": "Validation criteria evaluation",
          "context": "Verifies documentary completeness against national criteria and adopted local list before starting the statutory clock under DMPO 2015 Art. 11.",
          "referenceData": [],
          "creates": [
            "Validation check"
          ],
          "reads": [
            "Application",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment validation criteria",
          "context": "Checks amendment applications against specific documentary requirements for Section 73 / 96A submissions.",
          "referenceData": [],
          "creates": [
            "Validation check"
          ],
          "reads": [
            "Application"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Validation requirements are anchored in planning procedural law; invalidating an application triggers statutory dispute procedures under Section 10A of the DMPO.",
        "statutoryDriver": "DMPO 2015 Articles 7, 11, and 12",
        "rulesAndConfig": "National requirements (form, fee, site plan, certificates) + Local List criteria (Biodiversity Net Gain, Heritage Statement, Daylight/Sunlight assessment)."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Evidence",
          "Site"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Submitted documents & evidence items against checklist schema",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 11"
          },
          {
            "direction": "produces",
            "record": "Validation / Invalidation Notice (Invalidation request loop)",
            "standard": "Statutory notice & checklist discrepancy report",
            "basis": "DMPO 2015 Art. 11"
          }
        ]
      },
      "currentLandscape": {
        "summary": "LPA Local Validation Lists published as PDF documents on council websites; manual appraisal by Technical Support Officers (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Unpublished or out-of-date local validation lists lead to formal Section 10A disputes and ombudsman complaints over invalidation delays."
      ],
      "domainConfigFor": "Automated checklist & completeness validation",
      "genericTitle": "Intake Validation Checklist",
      "genericRealisation": "Checklist validation rule matrix",
      "genericConfiguration": "National & Local Validation List criteria, scale requirements",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Submitted document schedule"
        ],
        "produces": [
          "National and local validation criteria list",
          "Mandatory evidence rule"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Pattern",
        "reason": "Declarative validation checklist structure is a reusable pattern; specific criteria reflect local planning requirements."
      },
      "governedBy": "Town and Country Planning (Development Management Procedure) (England) Order 2015 (SI 2015/595) Articles 7, 11, and 12",
      "parameterises": [
        "valid_ack_invalid_fn",
        "cms_reg",
        "portal_forms",
        "portal_intake",
        "rules_check",
        "rules_engine"
      ],
      "dataEntities": {
        "creates": [
          "Validation check"
        ],
        "reads": [
          "Application",
          "Document"
        ]
      },
      "visibility": "Public local reference data",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Statutory national and local validation checklist criteria specifying mandatory drawing scales and supporting certificates.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P05",
        "DM-03-01"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CAP-04",
          "name": "Forms",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "RULE-VAL-LIST"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "canonicalRuleId": "RULE-VAL-LIST"
    },
    {
      "id": "consult_consultee_rules",
      "label": "Consultee Referral Trigger Matrix",
      "type": "domain",
      "containers": [
        "CONSULT"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Schedule 4 consultee matrix"
      },
      "views": {
        "container": {
          "label": "Statutory consultee referral rules",
          "showTags": true
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Maintains statutory consultee mapping; produces mandatory consultation assignments",
          "items": [
            "Reads: DMPO Schedule 5 consultation table and local consultee protocol matrices",
            "Produces: Deterministic consultee trigger lists based on proposal type, location, and site constraints",
            "Flows to: Case management consultation workflows and officer notification dispatch queues"
          ]
        },
        "constraints": {
          "summary": "Statutory consultation duties under DMPO Schedule 5 and judicial review exposure",
          "items": [
            "Statutory driver: DMPO 2015 Schedule 5 consultation before the grant of permission",
            "Pain point: Failure to notify a mandatory statutory consultee (e.g. Coal Authority, Lead Local Flood Authority) renders any subsequent permission vulnerable to judicial review"
          ]
        }
      },
      "stages": [
        3
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Statutory trigger matrix mapping application types, site areas, and spatial constraints to prescribed statutory consultee bodies.",
      "dmContext": "Defines mandatory consultation triggers under Schedule 4 of the Development Management Procedure Order 2015 (e.g. Environment Agency for Flood Zone 2/3, Historic England for Grade I/II*).",
      "domainObjects": [
        "Consultation",
        "Constraint"
      ],
      "occurrences": [
        {
          "stage": 3,
          "branch": null,
          "title": "Statutory referral trigger matrix evaluation",
          "context": "Evaluates application type, scale, and spatial intersections to identify mandatory external consultees and statutory response deadlines.",
          "referenceData": [],
          "creates": [
            "Consultation response"
          ],
          "reads": [
            "Application",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee referral trigger evaluation",
          "context": "Evaluates unresolved statutory consultee objections against mandatory committee determination thresholds.",
          "referenceData": [],
          "creates": [
            "Consultation response"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal statutory notification matrix",
          "context": "Identifies mandatory statutory parties requiring formal notification upon lodgement of section 78 appeal.",
          "referenceData": [],
          "creates": [
            "Consultation response"
          ],
          "reads": [
            "Appeal"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Governed by statutory schedule of consultations: failure to consult a statutory body creates fatal procedural defects that can lead to high court quashing on judicial review.",
        "statutoryDriver": "DMPO 2015 Article 16 and Schedule 4",
        "rulesAndConfig": "Schedule 4 trigger rules: Environment Agency (flood zones, major development), Historic England (Grade I/II* listed), Natural England (SSSI, SAC), Highways Authority."
      },
      "materialInformation": {
        "domainObjects": [
          "Consultation",
          "Constraint",
          "Site"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Application proposal attributes & spatial constraint intersection",
            "standard": "Statutory application record",
            "basis": "DMPO 2015 Schedule 4"
          },
          {
            "direction": "produces",
            "record": "Mandatory consultee referral schedule",
            "standard": "Statutory referral dispatch list",
            "basis": "DMPO 2015 Schedule 4"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Determined manually by case officers or partially automated in back-office systems using spatial GIS trigger rules (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Omission of mandatory statutory consultees is discovered late in the process, forcing re-consultation and missing statutory determination deadlines."
      ],
      "domainConfigFor": "Statutory consultee referral & response management",
      "genericTitle": "Consultee Referral Trigger Matrix",
      "genericRealisation": "Referral trigger matrix",
      "genericConfiguration": "DMPO 2015 Schedule 4 statutory consultee consultation triggers",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Site constraint profile",
          "Development type classification"
        ],
        "produces": [
          "Schedule 4 statutory consultee referral rule",
          "Consultation duty threshold"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Encodes Town and Country Planning (Development Management Procedure) (England) Order 2015 Schedule 4 statutory consultee consultation triggers."
      },
      "governedBy": "Town and Country Planning (Development Management Procedure) (England) Order 2015 (SI 2015/595) Article 16 and Schedule 4",
      "parameterises": [
        "consult_statutory"
      ],
      "dataEntities": {
        "creates": [
          "Consultation response"
        ],
        "reads": [
          "Application",
          "Site",
          "Appeal"
        ]
      },
      "visibility": "Public statutory reference data",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Town and Country Planning (Development Management Procedure) Schedule 4 statutory consultee trigger rules.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P07",
        "DM-04-01",
        "CP-06"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "BA-05",
          "name": "Highways and transport",
          "layer": "Business Areas"
        }
      ],
      "constraintIds": [
        "TIME-CONSULT-21D",
        "RULE-CONSULTEE-MATRIX"
      ],
      "exchangeIds": [
        "EX-02"
      ],
      "canonicalRuleId": "RULE-CONSULTEE-MATRIX"
    },
    {
      "id": "portal_constraint_rules",
      "label": "Spatial Constraint Buffer Rules",
      "type": "domain",
      "containers": [
        "PORTAL"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Geospatialdata",
        "component": "Spatial buffer rules"
      },
      "views": {
        "container": {
          "label": "Spatial constraint intersection & buffer rules",
          "showTags": true
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Maintains spatial constraint policy triggers; produces required submission triggers",
          "items": [
            "Reads: Statutory designation criteria (Green Belt, SSSI, Ancient Woodland, Conservation Areas, Listed Building Curtilage)",
            "Produces: Rule mappings translating spatial intersections into specific mandatory submission requirements (e.g. Heritage Statement)",
            "Flows to: Dynamic application form logic and spatial validation checking"
          ]
        },
        "constraints": {
          "summary": "Dynamic statutory designation updates and cross-tier authority GIS layers",
          "items": [
            "Statutory driver: Planning (Listed Buildings and Conservation Areas) Act 1990 and Wildlife and Countryside Act 1981",
            "Pain point: Delays in importing updated external spatial polygons (e.g. Natural England SSSI impact risk zones) cause inaccurate submission prompts"
          ]
        }
      },
      "stages": [
        1,
        2,
        4
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Spatial buffer distances and intersection criteria identifying proximity to statutory designations.",
      "dmContext": "Specifies buffer zones (e.g. 250m from landfill, 50m from Ancient Woodland, direct intersection with Conservation Areas) that trigger special planning policies.",
      "domainObjects": [
        "Site",
        "Constraint",
        "Policy"
      ],
      "occurrences": [
        {
          "stage": 1,
          "branch": null,
          "title": "Permitted development constraint check",
          "context": "Intersects proposal location with Article 4 directions and conservation areas to determine whether permitted development rights are withdrawn.",
          "referenceData": [],
          "creates": [
            "Site"
          ],
          "reads": [
            "Site"
          ]
        },
        {
          "stage": 2,
          "branch": null,
          "title": "Validation constraint buffer evaluation",
          "context": "Triggers mandatory specialist assessments under local validation criteria if proposal intersects spatial constraint buffers.",
          "referenceData": [],
          "creates": [
            "Site"
          ],
          "reads": [
            "Application",
            "Site"
          ]
        },
        {
          "stage": 4,
          "branch": null,
          "title": "Policy constraint layer intersection",
          "context": "Intersects proposal boundary with flood risk zones, green belt, and SSSI layers to determine statutory appraisal requirements.",
          "referenceData": [],
          "creates": [
            "Officer assessment"
          ],
          "reads": [
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal constraint verification",
          "context": "Verifies statutory designations and environmental impact assessment constraints for appeal statement of case.",
          "referenceData": [],
          "creates": [
            "Site"
          ],
          "reads": [
            "Appeal",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Enforcement designation buffer check",
          "context": "Checks alleged breach site against listed building curtilage and TPO protections to determine criminal liability thresholds.",
          "referenceData": [],
          "creates": [
            "Site"
          ],
          "reads": [
            "Enforcement case",
            "Site"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Directly implements planning statutory instruments (GPDO Schedule 2) and local Article 4 designations that alter property development rights by location.",
        "statutoryDriver": "General Permitted Development Order 2015 and TCPA 1990",
        "rulesAndConfig": "Article 4 direction geographic boundaries, conservation area boundaries, protected trees, green belt, ancient woodland 15m buffer."
      },
      "materialInformation": {
        "domainObjects": [
          "Site",
          "Constraint",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Red-line site polygon & corporate spatial constraint layers",
            "standard": "Corporate GIS datasets",
            "basis": "GPDO 2015"
          },
          {
            "direction": "produces",
            "record": "Planning constraint applicability profile",
            "standard": "Constraint intersection report",
            "basis": "GPDO 2015 Art. 4"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Automated in modern tools (PlanX); traditionally looked up manually in desktop GIS by planning technicians (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Incomplete spatial digitization of historic Article 4 directions leads to erroneous permitted development advice."
      ],
      "domainConfigFor": "Spatial geometry capture & boundary query",
      "genericTitle": "Spatial Constraint Buffer Rules",
      "genericRealisation": "Spatial analysis rule matrix",
      "genericConfiguration": "Buffer distances, intersection tolerances, designated land policies",
      "dataContract": {
        "consumes": [
          "Site boundary polygon",
          "Cadastral boundary",
          "Permitted development class"
        ],
        "produces": [
          "Constraint buffer distance specification",
          "Statutory designation trigger"
        ]
      },
      "spurs": [
        "appeals",
        "enforcement"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Specifies spatial buffer distances and statutory designations under the GPDO 2015 that restrict permitted development."
      },
      "governedBy": "Town and Country Planning (General Permitted Development) (England) Order 2015 (SI 2015/596) Schedule 2",
      "parameterises": [
        "cms_eia_screening",
        "portal_preapp_fn",
        "portal_spatial"
      ],
      "dataEntities": {
        "creates": [
          "Site",
          "Officer assessment"
        ],
        "reads": [
          "Site",
          "Application",
          "Appeal",
          "Enforcement case"
        ]
      },
      "visibility": "Public statutory reference data",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Spatial buffer distances and intersection thresholds for listed buildings, conservation areas, and flood zones.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P03",
        "DM-02-01"
      ],
      "lgamNodes": [
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        },
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP"
      ],
      "exchangeIds": [
        "EX-01"
      ]
    },
    {
      "id": "cms_policy_rules",
      "label": "Policy Criteria and Appraisal Rules",
      "type": "domain",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Policy criteria library"
      },
      "views": {
        "container": {
          "label": "Planning policy & material consideration appraisal",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Local and national planning policies assessed at determination",
          "content": [
            "Encodes the development plan policies (local plan, neighbourhood plan, national planning policy) that officers must assess applications against under s.38(6) Planning and Compulsory Purchase Act 2004",
            "Without explicit policy mapping, officers must locate relevant policies from multiple plan documents manually, increasing inconsistency risk and the time taken to draft a report",
            "Provides the structured policy set — including saved policies from old-style plans — against which the officer’s assessment and committee report are structured",
            "Policy rules are nationally framed (NPPF) but locally applied through adopted development plan documents that vary between LPAs"
          ]
        },
        "functions": {
          "summary": "Policy identification, mapping to application type, and assessment criteria",
          "items": [
            "<strong>Policy identification</strong> &mdash; maps application type and site characteristics to the relevant development plan policies that apply",
            "<strong>Policy weight management</strong> &mdash; tracks the adopted, emerging, and saved status of each policy, which determines the weight it carries in decision-making",
            "<strong>NPPF alignment</strong> &mdash; links local plan policies to the corresponding NPPF paragraphs to support the tilted balance assessment",
            "<strong>Assessment criteria</strong> &mdash; expresses each policy as a structured set of criteria against which the proposal is measured"
          ]
        },
        "landscape": {
          "summary": "Embedded in CMS policy libraries or maintained as configurable content",
          "content": [
            "Most modern case management systems include a policy library module where policies are entered and associated with application types",
            "The NPPF and local plan are updated periodically, requiring policy libraries to be maintained — a significant ongoing administrative burden for LPAs",
            "Some LPAs use standalone policy management tools or document repositories (SharePoint) to hold policy text, with less structured integration into case management"
          ]
        },
        "reusability": {
          "summary": "Policy assessment pattern exists across regulatory services; content is planning-specific",
          "content": [
            "The pattern of assessing proposals against a structured policy framework applies in licensing, building control, environmental permitting, and other regulatory domains",
            "The specific policy content — NPPF, development plan documents, supplementary planning documents — is unique to planning and development",
            "The data model for storing policies (hierarchy, weight, criteria) could be generalised to other policy-driven assessment services"
          ],
          "confidence": "low"
        },
        "information": {
          "summary": "Maintains development plan policies; produces contextual planning policy checklists",
          "items": [
            "Reads: Adopted Local Plan policies, neighbourhood development plans, and Supplementary Planning Documents (SPDs)",
            "Produces: Structured policy criteria matrices and assessment prompts aligned with proposal types",
            "Flows to: Case assessment officer report authoring tools"
          ]
        },
        "constraints": {
          "summary": "5-year housing land supply status, NPPF tilting balance, and plan currency",
          "items": [
            "Statutory driver: National Planning Policy Framework (NPPF) paragraph 11 presumption in favour of sustainable development",
            "Pain point: Stale or unadopted local plans force reliance on national policy, increasing legal subjectivity in report drafting"
          ]
        }
      },
      "stages": [
        4
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Library of statutory Development Plan policies, supplementary planning guidance, and model policy balance criteria.",
      "dmContext": "Contains the adopted Local Plan policies, National Planning Policy Framework (NPPF) sections, and Supplementary Planning Documents (SPDs).",
      "domainObjects": [
        "Policy",
        "Consideration"
      ],
      "occurrences": [
        {
          "stage": 4,
          "branch": null,
          "title": "Development plan policy criteria evaluation",
          "context": "Assesses proposal compliance against relevant Local Plan policies, supplementary planning documents, and national policy guidance.",
          "referenceData": [],
          "creates": [
            "Officer assessment"
          ],
          "reads": [
            "Application",
            "Proposal",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Departure policy threshold criteria",
          "context": "Evaluates whether proposal constitutes a significant departure from statutory development plan requiring full council notification.",
          "referenceData": [],
          "creates": [
            "Officer assessment"
          ],
          "reads": [
            "Application"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Appeal policy justification rules",
          "context": "Identifies core conflict with statutory development plan policies supporting council refusal at appeal.",
          "referenceData": [],
          "creates": [
            "Officer assessment"
          ],
          "reads": [
            "Appeal"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Planning decision-making in England is legally required to be determined in accordance with the statutory development plan unless material considerations indicate otherwise.",
        "statutoryDriver": "Planning and Compulsory Purchase Act 2004 s38(6) & TCPA 1990 s70(2)",
        "rulesAndConfig": "Hierarchical policy weighing, housing land supply weight, emerging plan weighting, and case-law precedent."
      },
      "materialInformation": {
        "domainObjects": [
          "Policy",
          "Consideration",
          "Application",
          "Evidence"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Adopted Local Plan policies, NPPF, and site evidence",
            "standard": "Statutory Development Plan",
            "basis": "PCPA 2004 s38(6)"
          },
          {
            "direction": "produces",
            "record": "Officer planning balance & policy appraisal ledger",
            "standard": "Statutory appraisal report",
            "basis": "TCPA 1990 s70"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Maintained in text reports; BOPS provides pioneering prototype of structured policy question trees (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Policies buried in 500-page Local Plan PDF documents make automated policy cross-referencing nearly impossible for legacy case systems."
      ],
      "domainConfigFor": "Planning policy & material consideration appraisal",
      "genericTitle": "Policy Criteria and Appraisal Rules",
      "genericRealisation": "Policy appraisal rule matrix",
      "genericConfiguration": "Adopted Local Plan policies, NPPF guidance & material considerations",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Development proposal parameter",
          "Site designation profile"
        ],
        "produces": [
          "Development plan policy criteria",
          "Material consideration guidance"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Encodes local plan development criteria and material consideration weightings under the Planning and Compulsory Purchase Act 2004."
      },
      "governedBy": "Planning and Compulsory Purchase Act 2004 Section 38(6) and Town and Country Planning Act 1990 Section 70(2)",
      "parameterises": [
        "postdec_amendments_fn",
        "cms_appeals",
        "cms_assess",
        "cms_eia_screening",
        "cms_obligations_fn"
      ],
      "dataEntities": {
        "creates": [
          "Officer assessment"
        ],
        "reads": [
          "Application",
          "Proposal",
          "Site",
          "Appeal"
        ]
      },
      "visibility": "Public development plan policy",
      "commonality": "Specific",
      "differenceId": null,
      "specificityGapId": "DM-P10",
      "specificityGapNote": "Adopted Local Plan policy evaluation criteria, use class compatibility matrices, and development management guidance.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P10",
        "DM-05-02"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "TIME-PLAN-30M",
        "RULE-LOCAL-PLAN"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "canonicalRuleId": "RULE-LOCAL-PLAN"
    },
    {
      "id": "cms_delegation_scheme",
      "label": "Delegation and Escalation Rules",
      "type": "domain",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Delegation rules & thresholds"
      },
      "views": {
        "container": {
          "label": "Delegation & committee referral rules",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Rules determining whether an application goes to committee or is decided under delegated authority",
          "content": [
            "Encodes the council’s scheme of delegation, which defines the conditions under which the planning officer can determine an application under delegated authority versus referring it to the Planning Committee",
            "Without automated delegation routing, officers must manually apply delegation rules and seek sign-off, creating bottlenecks and inconsistency in high-volume applications",
            "Delegation conditions typically include application type (householder vs. major), number of material objections received, site sensitivity (conservation area, listed building), and councillor call-in requests",
            "The delegation scheme is a decision of Full Council and varies between authorities, making this an LPA-configured capability rather than a nationally standardised one"
          ]
        },
        "functions": {
          "summary": "Delegation routing, committee referral, and officer-level authority tracking",
          "items": [
            "<strong>Delegation routing</strong> &mdash; applies the scheme rules to determine whether the application should be decided under delegated authority or referred to committee",
            "<strong>Threshold monitoring</strong> &mdash; tracks objection counts, call-in requests, and sensitivity flags that trigger committee referral",
            "<strong>Officer authority levels</strong> &mdash; maps decision type and scale to the level of officer authorised to determine it (planning officer, senior officer, head of service)",
            "<strong>Committee agenda management</strong> &mdash; generates the committee report and schedules the application for the appropriate committee meeting"
          ]
        },
        "landscape": {
          "summary": "Configured in case management systems; scheme content is LPA-specific",
          "content": [
            "Case management systems typically provide a configurable delegation rules module where the council sets its own thresholds and conditions",
            "The legal framework (Local Government Act 1972, s.101 delegation) is national, but the specific scheme is adopted by each council individually",
            "Some LPAs manage delegation manually through internal procedures rather than encoding the rules in their CMS, relying on officer knowledge"
          ]
        },
        "reusability": {
          "summary": "Delegation routing pattern is common across council services; scheme content is service-specific",
          "content": [
            "The pattern of routing decisions to either delegated officer authority or elected-member committee applies across licensing, environmental health, trading standards, and other regulatory services",
            "The specific delegation scheme rules and thresholds are unique to the planning function and to each LPA’s adopted scheme",
            "A generalised delegation routing capability (apply configurable rules to route a decision) could support multiple regulatory services"
          ],
          "confidence": "medium"
        },
        "information": {
          "summary": "Encodes member referral rules and delegation limits; produces committee routing decisions",
          "items": [
            "Reads: Council constitutional scheme of delegation, objection count thresholds, and member call-in requests",
            "Produces: Determination route recommendation (Delegated Officer Decision vs Planning Committee Determination)",
            "Modifies: Case management governance pathway and target determination milestone schedule"
          ]
        },
        "constraints": {
          "summary": "Council constitutional governance, member call-in deadlines, and committee cycle calendars",
          "items": [
            "Statutory driver: Local Government Act 1972 Section 101 delegation arrangements to committees and officers",
            "Pain point: Last-minute ward councillor committee call-in requests disrupt officer determination schedules and jeopardise 8/13-week statutory targets"
          ]
        }
      },
      "stages": [
        5
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Governance threshold rules determining when planning decisions may be made by designated officers versus elected member committee.",
      "dmContext": "Encodes the local authority's constitutional Scheme of Delegation under s101 Local Government Act 1972, including objection count thresholds (e.g. 5+ objections) and councillor call-in deadlines.",
      "domainObjects": [
        "Application",
        "Decision",
        "Consultation"
      ],
      "occurrences": [
        {
          "stage": 4,
          "branch": null,
          "title": "Member call-in threshold evaluation",
          "context": "Evaluates whether objection count (e.g. 5+ objections) or ward councillor call-in within 21 days requires committee determination.",
          "referenceData": [],
          "creates": [
            "Officer assessment"
          ],
          "reads": [
            "Application",
            "Representation"
          ]
        },
        {
          "stage": 5,
          "branch": null,
          "title": "Delegated authority verification",
          "context": "Verifies officer level of delegated sign-off authority against council constitution before issuing decision notice.",
          "referenceData": [],
          "creates": [
            "Decision notice"
          ],
          "reads": [
            "Officer assessment"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee voting and departure thresholds",
          "context": "Applies constitutional rules for committee voting majorities and legal advisor referral on overturning officer advice.",
          "referenceData": [],
          "creates": [
            "Decision notice"
          ],
          "reads": [
            "Application",
            "Officer assessment"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Governed by local authority constitutional law and local schemes of delegation specific to planning committee governance.",
        "statutoryDriver": "Local Government Act 1972 s101 and LPA Constitution",
        "rulesAndConfig": "Objection count thresholds (e.g. 5+ individual objections); ward councillor call-in deadlines (within 21 days of publicity); officer departure rules."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision",
          "Consultation"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Public objection counts, councillor call-in notices, application scale",
            "standard": "Case representation ledger",
            "basis": "LPA Constitution"
          },
          {
            "direction": "produces",
            "record": "Decision pathway determination (Delegated vs. Committee)",
            "standard": "Governance audit record",
            "basis": "LGA 1972 s101"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Assessed manually by team leaders during case reviews; tracked via status flags in back-office CMS (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Missed councillor call-in deadlines cause political friction and procedural disputes regarding decision validity."
      ],
      "domainConfigFor": "Delegation & committee governance routing",
      "genericTitle": "Delegation and Escalation Rules",
      "genericRealisation": "Constitutional governance rule matrix",
      "genericConfiguration": "Member call-in objection thresholds, major development criteria",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Public representation count",
          "Officer assessment recommendation"
        ],
        "produces": [
          "Officer delegation threshold rule",
          "Planning committee referral trigger"
        ]
      },
      "spurs": [
        "committee"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Defines constitutional thresholds and member call-in criteria under Local Government Act 1972 s101."
      },
      "governedBy": "Local Government Act 1972 Section 101 and Town and Country Planning Act 1990 Section 70",
      "parameterises": [
        "cms_committee_fn",
        "cms_determ"
      ],
      "dataEntities": {
        "creates": [
          "Officer assessment",
          "Decision notice"
        ],
        "reads": [
          "Application",
          "Representation",
          "Officer assessment"
        ]
      },
      "visibility": "Public statutory governance document",
      "commonality": "Specific",
      "differenceId": "D-13",
      "specificityGapId": "G-11",
      "specificityGapNote": "Constitutional scheme of delegation rules defining monetary thresholds, objection count caps, and member call-in rules.",
      "lifecycleStage": "S05 Decide",
      "dmProcessIds": [
        "DM-P13",
        "DM-06-01",
        "CP-12"
      ],
      "lgamNodes": [
        {
          "id": "CA-03",
          "name": "Corporate governance and risk",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-03",
          "name": "Democratic services",
          "layer": "Business Areas"
        },
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        }
      ],
      "constraintIds": [
        "LEG-LGA-1972",
        "CON-DELEGATION-S101"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "cms_condition_templates",
      "label": "Standard Condition Library",
      "type": "domain",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Standard condition templates"
      },
      "views": {
        "container": {
          "label": "Section 106 & condition discharge tracking",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Standard planning condition wordings and the rules for when each applies",
          "content": [
            "Encodes the library of standard planning condition wordings and the rules governing which conditions apply to which type of development, fulfilling the requirement that conditions be necessary, relevant, enforceable, precise, and reasonable (six tests, PPG)",
            "Without condition templates, officers draft conditions freehand, introducing inconsistency in wording that can make conditions legally unenforceable and create disputes at discharge stage",
            "Condition templates encode case law and national practice guidance (PPG — Planning Conditions) into standard wordings that have been legally tested and approved by the LPA’s legal team",
            "Conditions must reference the development plan and comply with s.91 (time limits), s.92 (outline consents), and the general power under s.70(1)(a) TCPA 1990"
          ]
        },
        "functions": {
          "summary": "Condition selection, wording management, and discharge tracking",
          "items": [
            "<strong>Condition library</strong> &mdash; holds the approved set of standard condition wordings, grouped by development type and purpose (pre-commencement, pre-occupation, during construction)",
            "<strong>Selection rules</strong> &mdash; identifies which standard conditions are applicable based on application type, proposal description, and site constraints",
            "<strong>Wording versioning</strong> &mdash; tracks updates to condition wordings following case law changes or PPG revisions",
            "<strong>Discharge workflow</strong> &mdash; links each condition to a discharge trigger (approval of details before works commence) and routes discharge applications to the relevant officer"
          ]
        },
        "landscape": {
          "summary": "Condition libraries held in CMS or as managed document libraries",
          "content": [
            "Most case management systems include a condition library module where condition templates are stored and selected during report drafting",
            "The model conditions provided by the Planning Advisory Service (PAS) and MHCLG provide a nationally available starting point for condition libraries",
            "Some LPAs maintain condition libraries as Word documents or SharePoint lists outside the CMS, with manual selection by officers"
          ]
        },
        "reusability": {
          "summary": "Condition template pattern exists in other consenting regimes; content is planning-specific",
          "content": [
            "The pattern of maintaining a library of approved, legally tested standard wordings for regulatory conditions appears in building regulation completion conditions, licensing conditions, and environmental permit conditions",
            "The specific condition wordings, statutory tests, and legal framework are unique to the town and country planning system",
            "A generalised condition library capability (versioned, searchable library of standard regulatory condition wordings with selection rules) could support multiple consent regimes"
          ],
          "confidence": "low"
        },
        "information": {
          "summary": "Maintains compliant standard conditions; produces legally sound condition schedules",
          "items": [
            "Reads: Standard model planning conditions library and statutory discharge guidelines",
            "Produces: Pre-commencement, pre-occupation, and regulatory condition clauses with linked statutory reasons",
            "Flows to: Officer recommendation reports and statutory decision notices"
          ]
        },
        "constraints": {
          "summary": "The six statutory tests for conditions in NPPF paragraph 56 and pre-commencement agreement duties",
          "items": [
            "Statutory driver: Town and Country Planning Act 1990 Section 100ZA requirement for applicant written agreement to pre-commencement conditions",
            "Pain point: Non-compliant bespoke condition wording that fails the six tests (e.g. not precise or enforceable) leads to lost planning appeals"
          ]
        }
      },
      "stages": [
        5,
        6
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Pre-drafted library of model planning conditions, statutory justification reasons, and standard Section 106 covenant templates.",
      "dmContext": "Standard planning condition texts covering materials approval, contaminated land remediation, construction hours, and drainage schemes adhering to the 6 tests of NPPF paragraph 56.",
      "domainObjects": [
        "Conditions",
        "Decision"
      ],
      "occurrences": [
        {
          "stage": 5,
          "branch": null,
          "title": "Model condition drafting and selection",
          "context": "Selects standardized condition wording satisfying national tests (necessary, relevant, enforceable, precise, reasonable) under NPPF paragraph 56.",
          "referenceData": [],
          "creates": [
            "Condition"
          ],
          "reads": [
            "Application",
            "Officer assessment"
          ]
        },
        {
          "stage": 6,
          "branch": null,
          "title": "Condition discharge trigger criteria",
          "context": "Defines statutory trigger milestones for submitting discharge details under DMPO 2015 Art. 27.",
          "referenceData": [],
          "creates": [
            "Condition"
          ],
          "reads": [
            "Condition",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Condition variation model clauses",
          "context": "Provides standard legal phrasing for varying or removing conditions under TCPA 1990 s73.",
          "referenceData": [],
          "creates": [
            "Condition"
          ],
          "reads": [
            "Condition"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Breach of condition notice clauses",
          "context": "Provides statutory clause templates for Breach of Condition Notices under TCPA 1990 s187A.",
          "referenceData": [],
          "creates": [
            "Enforcement case"
          ],
          "reads": [
            "Condition"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Planning conditions and Section 106 obligations are legal covenants binding successors in title, requiring precise legal phrasing and statutory milestone tracking.",
        "statutoryDriver": "TCPA 1990 s70, s106, and DMPO 2015 Art. 35",
        "rulesAndConfig": "National condition test criteria, BCIS inflation indexation formulas, affordable housing tenure schedules, CIL demand notices."
      },
      "materialInformation": {
        "domainObjects": [
          "Conditions",
          "Decision",
          "Development"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Officer report, technical consultee conditions, developer draft S106",
            "standard": "Legal instrument drafting record",
            "basis": "TCPA 1990 s106"
          },
          {
            "direction": "produces",
            "record": "Approved condition schedule & Section 106 obligation register",
            "standard": "Statutory conditions schedule",
            "basis": "DMPO 2015 Art. 35"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Standard condition text snippets in legacy CMS; S106 tracked in standalone bespoke databases or Excel spreadsheets (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Unindexed conditions in legacy PDFs require manual auditing to verify compliance, leading to unmonitored development breaches."
      ],
      "domainConfigFor": "Planning condition & Section 106 obligation tracking",
      "genericTitle": "Standard Condition Library",
      "genericRealisation": "Condition clause repository",
      "genericConfiguration": "Model planning conditions, statutory six tests, model reasons",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Officer recommendation report",
          "Statutory constraint profile"
        ],
        "produces": [
          "Model planning condition template",
          "Standard reason for condition"
        ]
      },
      "spurs": [
        "amendments",
        "enforcement"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Standardises enforceable planning conditions and compliance triggers satisfying national legal tests."
      },
      "governedBy": "Town and Country Planning Act 1990 Sections 70 and 106, and DMPO 2015 (SI 2015/595) Article 35",
      "parameterises": [
        "postdec_amendments_fn",
        "cms_conditions"
      ],
      "dataEntities": {
        "creates": [
          "Condition",
          "Enforcement case"
        ],
        "reads": [
          "Application",
          "Officer assessment",
          "Condition",
          "Document"
        ]
      },
      "visibility": "Public model conditions library",
      "commonality": "Common",
      "differenceId": "D-04",
      "specificityGapId": null,
      "specificityGapNote": "Standard national model planning condition clause library categorized by pre-commencement, materials, and compliance.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P12",
        "DM-05-05",
        "CP-11"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "RULE-MODEL-CONDITIONS"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "canonicalRuleId": "RULE-MODEL-CONDITIONS"
    },
    {
      "id": "enforce_notice_templates",
      "label": "Statutory Notice Template Library",
      "type": "domain",
      "containers": [
        "ENFORCE"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Enforcement notice templates"
      },
      "views": {
        "container": {
          "label": "Planning enforcement notice generation & tracking",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Statutory notice formats and the legal framework for enforcement action",
          "content": [
            "Encodes the statutory notice formats prescribed under the Town and Country Planning (Enforcement Notices and Appeals) (England) Regulations 2002, and the associated legal requirements of ss.171–196 TCPA 1990",
            "Without correct statutory notice formats, enforcement notices are vulnerable to successful appeal on procedural grounds, preventing remediation of breaches and exposing the council to costs",
            "Notice types include Enforcement Notice (s.172), Stop Notice (s.183), Temporary Stop Notice (s.171E), Breach of Condition Notice (s.187A), and Planning Contravention Notice (s.171C)",
            "Each notice type has specific mandatory content requirements, prescribed periods, and appeal routes that must be correctly stated to be legally valid"
          ]
        },
        "functions": {
          "summary": "Notice template library, legal content requirements, and service record management",
          "items": [
            "<strong>Notice template library</strong> &mdash; holds the prescribed formats for each statutory notice type, populated with case-specific details by the enforcement officer",
            "<strong>Legal content rules</strong> &mdash; enforces the inclusion of mandatory elements (alleged breach, steps required, compliance period, appeal rights) for each notice type",
            "<strong>Service record management</strong> &mdash; records the method and date of service for each notice, satisfying the service requirements under s.329 TCPA 1990",
            "<strong>Compliance period tracking</strong> &mdash; monitors the compliance date for each notice and triggers follow-up actions when the period expires without compliance"
          ]
        },
        "landscape": {
          "summary": "Held in enforcement case management modules or as managed document templates",
          "content": [
            "Dedicated enforcement modules within planning CMS platforms typically include notice template libraries with statutory content validation",
            "Smaller authorities may use Word templates maintained by their legal team, with less integration into the enforcement case management workflow",
            "The statutory notice formats are nationally prescribed and do not vary between LPAs, though the LPA’s legal team may add approved supplementary language"
          ]
        },
        "reusability": {
          "summary": "Statutory notice template pattern exists across enforcement regimes; content is planning-specific",
          "content": [
            "The pattern of maintaining legally prescribed notice templates with mandatory content validation applies across environmental enforcement, licensing enforcement, and building control enforcement",
            "The specific statutory framework (TCPA 1990 ss.171–196, 2002 Regulations) and notice types are unique to planning enforcement",
            "A generalised statutory notice library (prescribed formats with mandatory content validation and service record management) could support multiple enforcement functions"
          ],
          "confidence": "low"
        },
        "information": {
          "summary": "Maintains statutory notice templates; produces legally enforceable notice drafts",
          "items": [
            "Reads: Statutory notice formatting requirements under the Town and Country Planning Act 1990",
            "Produces: Draft Planning Contravention Notices (PCN), Enforcement Notices, and Section 330 Requisitions for Information",
            "Flows to: Legal services review and enforcement action dispatch workflows"
          ]
        },
        "constraints": {
          "summary": "Strict statutory notice content rules under TCPA Section 173 and appeal vulnerability",
          "items": [
            "Statutory driver: Town and Country Planning Act 1990 Section 173 (contents and effect of enforcement notice)",
            "Pain point: Minor drafting errors in specifying steps required or compliance periods allow appellants to quash notices on ground (a)-(g) appeals"
          ]
        }
      },
      "stages": [
        6
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Statutory legal notice templates specifying required remedial steps, compliance timeframes, and statutory appeal rights under TCPA 1990.",
      "dmContext": "Standard templates for Planning Contravention Notices (PCNs), Enforcement Notices (s172), Breach of Condition Notices (s187A), and Stop Notices (s183).",
      "domainObjects": [
        "Development",
        "Conditions",
        "Site"
      ],
      "occurrences": [
        {
          "stage": 6,
          "branch": null,
          "title": "Statutory notice template selection",
          "context": "Generates legally verified notice documents with precise remedial steps, compliance timetable, and warning of criminal liability.",
          "referenceData": [],
          "creates": [
            "Enforcement notice"
          ],
          "reads": [
            "Enforcement case",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "enforcement",
          "title": "Stop notice and PCN template assembly",
          "context": "Compiles emergency Stop Notice and Planning Contravention Notice documentation adhering to statutory legal requirements.",
          "referenceData": [],
          "creates": [
            "Enforcement notice"
          ],
          "reads": [
            "Enforcement case",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Statutory ground of appeal warning notices",
          "context": "Embeds mandatory information regarding statutory grounds of appeal (a)-(g) under TCPA 1990 s174.",
          "referenceData": [],
          "creates": [
            "Appeal"
          ],
          "reads": [
            "Enforcement notice"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "High-risk statutory legal documents: non-compliance is a criminal offence; notice flaws lead to quashing at appeal with costs awarded against the council.",
        "statutoryDriver": "TCPA 1990 s172, s183, s187A, s215",
        "rulesAndConfig": "Mandatory statutory notice elements (allegation, reasons, steps to remedy, compliance period, appeal rights); Land Registry title verification."
      },
      "materialInformation": {
        "domainObjects": [
          "Site",
          "Decision",
          "Conditions"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Breach evidence dossier & Land Registry title deeds",
            "standard": "Enforcement investigation file",
            "basis": "TCPA 1990 s172"
          },
          {
            "direction": "produces",
            "record": "Statutory Planning Enforcement Notice document",
            "standard": "Sealed statutory legal notice",
            "basis": "TCPA 1990 s172"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Word templates maintained by legal departments or enforcement officers, logged manually in back-office enforcement modules (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Typographical errors in site descriptions or dates on enforcement notices invalidate proceedings, forcing councils to restart investigations."
      ],
      "domainConfigFor": "Enforcement notice generation & compliance tracking",
      "genericTitle": "Statutory Notice Template Library",
      "genericRealisation": "Legal template repository",
      "genericConfiguration": "Part VII Town & Country Planning Act 1990 statutory notice formats",
      "dataContract": {
        "consumes": [
          "Enforcement breach investigation finding",
          "Site boundary polygon",
          "Harm assessment summary"
        ],
        "produces": [
          "Statutory enforcement notice precedent",
          "Compliance requirement specification"
        ]
      },
      "spurs": [
        "enforcement",
        "appeals"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Defines statutory notice wording and mandatory legal warnings under Town and Country Planning Act 1990 Part VII."
      },
      "governedBy": "Town and Country Planning Act 1990 Part VII (Sections 171A, 172, 183, 187A, 215)",
      "parameterises": [
        "enforce_action",
        "enforce_investigate"
      ],
      "dataEntities": {
        "creates": [
          "Enforcement notice",
          "Appeal"
        ],
        "reads": [
          "Enforcement case",
          "Site",
          "Enforcement notice"
        ]
      },
      "visibility": "Internal statutory precedent library",
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Statutory legal notice templates satisfying Town and Country Planning Act 1990 Part VII requirements.",
      "lifecycleStage": "S08 Enforce",
      "dmProcessIds": [
        "DM-P22",
        "DM-08-03",
        "CP-13"
      ],
      "lgamNodes": [
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "constraintIds": [
        "RULE-ENF-EXPEDIENCY"
      ],
      "exchangeIds": [
        "EX-07"
      ],
      "canonicalRuleId": "RULE-ENF-EXPEDIENCY"
    },
    {
      "id": "pubrec_data_schemas",
      "label": "Open Data Schema Specifications",
      "type": "domain",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Datacataloguemetadatamanagement",
        "component": "National planning data schemas"
      },
      "views": {
        "container": {
          "label": "National planning data schema compliance",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "MHCLG data schemas for the Planning Data Platform and statutory returns",
          "content": [
            "Encodes the data schemas mandated by MHCLG for submission to the Planning Data Platform (formerly planning.data.gov.uk) and for the PS1/PS2 planning performance statistical returns",
            "Without correct schema compliance, data submissions are rejected by the national platform and statutory return submissions fail validation, risking non-compliance and loss of performance data",
            "The Planning Data Platform schemas define the mandatory fields, data types, and vocabularies for datasets such as conservation areas, listed buildings, article 4 directions, and development plan documents",
            "PS1/PS2 returns are submitted annually to MHCLG and measure LPA performance on speed, quality, and volume of decisions — non-submission can affect Planning Guarantee obligations"
          ]
        },
        "functions": {
          "summary": "Schema definitions, data validation, and return submission formatting",
          "items": [
            "<strong>Schema definitions</strong> &mdash; holds the current MHCLG-mandated field specifications, data types, and controlled vocabularies for each required dataset and return type",
            "<strong>Data validation</strong> &mdash; validates LPA data against the schema before submission, identifying missing mandatory fields, incorrect data types, and vocabulary mismatches",
            "<strong>Return formatting</strong> &mdash; transforms internal CMS data into the required submission format (CSV, GeoJSON, JSON-LD) for each platform and return type",
            "<strong>Schema version management</strong> &mdash; tracks schema versions and communicates breaking changes to data owners, since MHCLG updates schemas periodically through the ODP governance process"
          ]
        },
        "landscape": {
          "summary": "Schemas published by MHCLG via Planning Data Platform; compliance tooling varies",
          "content": [
            "The Open Digital Planning (ODP) programme publishes and governs the schemas on behalf of MHCLG, with LPA and supplier engagement through technical working groups",
            "CMS suppliers vary in their level of built-in schema compliance support — some provide validated export modules, others require manual data extraction and transformation by the LPA",
            "The Planning Data Platform provides a data manager tool for LPAs to upload, validate, and publish their datasets, partially automating schema compliance checking"
          ]
        },
        "reusability": {
          "summary": "Schema compliance pattern is reusable; planning schemas are domain-specific",
          "content": [
            "The pattern of maintaining schema definitions, validating data against them, and formatting exports for national data platforms applies across multiple local government data obligations (housing returns, electoral data, street works)",
            "The specific Planning Data Platform schemas and PS1/PS2 return formats are unique to the planning and development domain",
            "A generalised data schema compliance capability (schema registry, validation engine, export formatter) could reduce the cost of managing multiple statutory data obligations across service areas"
          ],
          "confidence": "medium"
        },
        "information": {
          "summary": "Maintains national planning data specifications; produces validation schemas",
          "items": [
            "Reads: Open Digital Planning data standards, MHCLG planning data models, and Open Geospatial specifications",
            "Produces: JSON Schema and validation rules for application submissions, decisions, and spatial layers",
            "Flows to: Open data publishing pipelines and inter-system API exchange interfaces"
          ]
        },
        "constraints": {
          "summary": "Schema version migration and backward compatibility across legacy local authority systems",
          "items": [
            "Statutory driver: Government Digital Service (GDS) Open Standards Principles and LURA 2023 data standardization mandates",
            "Pain point: Rapidly evolving national data schemas require frequent mapping updates against entrenched legacy database schemas"
          ]
        }
      },
      "stages": [
        5
      ],
      "reuseScope": "domain",
      "elementKind": "Reference data",
      "reuseCategory": "Domain-specific",
      "genericAbility": "Standardized JSON Schema definitions specifying field structures, enumerations, and GeoJSON formats for national data publication.",
      "dmContext": "Defines the MHCLG / Open Digital Planning (ODP) data specifications for planning applications, planning decisions, tree preservation orders, and listed building consents.",
      "domainObjects": [
        "Application",
        "Decision",
        "Site"
      ],
      "occurrences": [
        {
          "stage": 5,
          "branch": null,
          "title": "National open data schema validation",
          "context": "Validates daily open data export payloads against national planning application, decision, and spatial schema standards.",
          "referenceData": [],
          "creates": [
            "Open data extract"
          ],
          "reads": [
            "Application",
            "Decision notice",
            "Site"
          ]
        },
        {
          "stage": null,
          "branch": "amendments",
          "title": "Amendment open data schema mapping",
          "context": "Maps non-material and minor material amendment variations into national Open Digital Planning data specifications.",
          "referenceData": [],
          "creates": [
            "Open data extract"
          ],
          "reads": [
            "Application",
            "Decision notice"
          ]
        }
      ],
      "domainSpecificity": {
        "rationale": "Governed by national planning data specifications created by central government (MHCLG) specifically for planning authorities in England.",
        "statutoryDriver": "Levelling-up and Regeneration Act 2023 s84 (information standards for planning)",
        "rulesAndConfig": "National entity schemas: planning applications, conservation areas, listed buildings, tree preservation orders, developer agreements."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision",
          "Constraint"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "LPA planning casework database & spatial constraint tables",
            "standard": "Internal relational database",
            "basis": "TCPA 1990 s69"
          },
          {
            "direction": "produces",
            "record": "Conformant Planning Data Platform JSON / GeoJSON feed",
            "standard": "MHCLG Planning Data Platform national specification",
            "basis": "LURA 2023 s84"
          }
        ]
      },
      "currentLandscape": {
        "summary": "National Planning Data Platform validator service; custom extraction scripts developed by councils or software vendors (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Proprietary back-office relational databases do not natively conform to open planning data schemas, requiring ongoing custom transformation scripts."
      ],
      "domainConfigFor": "Planning open data pipeline & schema transformation",
      "genericTitle": "Open Data Schema Specifications",
      "genericRealisation": "JSON schema / data contract repository",
      "genericConfiguration": "MHCLG planning data platform data schemas & field validations",
      "dataContract": {
        "consumes": [
          "Determined casework record",
          "Decision notice record",
          "Site boundary polygon"
        ],
        "produces": [
          "National planning data schema specification",
          "Open data attribute definition"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "referenceData",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Specifies national open data JSON schema standards mandated by central government under the Levelling-up and Regeneration Act 2023."
      },
      "governedBy": "Levelling-up and Regeneration Act 2023 Section 84 and Open Standards for Government Data",
      "parameterises": [
        "pubrec_handover_fn",
        "pubrec_data",
        "pubrec_register",
        "pubrec_reporting"
      ],
      "dataEntities": {
        "creates": [
          "Open data extract"
        ],
        "reads": [
          "Application",
          "Decision notice",
          "Site"
        ]
      },
      "visibility": "Public national open data standard",
      "commonality": "Shared [DM/PP]",
      "differenceId": "D-10",
      "specificityGapId": "G-09",
      "specificityGapNote": "National open data schema specifications for planning applications, decisions, and developer contributions.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-06-05",
        "CP-17"
      ],
      "lgamNodes": [
        {
          "id": "INT-02",
          "name": "Data integration and pipelines (ETL/ELT)",
          "layer": "Integration"
        },
        {
          "id": "DAT-05",
          "name": "Data storage and warehousing",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "STD-ODP-SPEC"
      ],
      "exchangeIds": [
        "EX-07",
        "EX-10"
      ]
    },
    {
      "id": "identity_access",
      "label": "Identity Provider (Citizen & Staff)",
      "type": "reusable",
      "containers": [],
      "lgam": {
        "layer": "Security",
        "domain": "SEC_IdentityandaccessmanagementIAM",
        "component": "Enterprise identity provider"
      },
      "views": {
        "container": {
          "label": "Corporate identity and access management",
          "showTags": true,
          "visible": false
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Authenticates users and validates permissions; produces verified identity assertions and claims",
          "items": [
            "Reads: Corporate Active Directory / Microsoft Entra ID credentials and external applicant identity credentials (GOV.UK One Login)",
            "Produces: Role-based access authorizations (RBAC) granting fine-grained permissions (case officer, team leader, public, admin)",
            "Exchanges with: Internal case management, submission portals, and document management security filters"
          ]
        },
        "constraints": {
          "summary": "Cyber Essentials Plus compliance, GovAssure audit standards, and session timeout controls",
          "items": [
            "Statutory driver: National Cyber Security Centre (NCSC) guidance and Minimum Cyber Security Standard for local government",
            "Pain point: Coordinating single sign-on across hybrid cloud back-office systems and third-party legacy client applications"
          ]
        }
      },
      "stages": [
        2,
        4,
        5,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Technology component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Centralized directory and identity federation platform managing single sign-on (SSO), multi-factor authentication (MFA), and role-based permissions.",
      "dmContext": "Authenticates case officers, senior team leaders, legal officers, and committee clerks, enforcing statutory delegation authority limits.",
      "domainObjects": [
        "Application",
        "Decision"
      ],
      "reuseAssessment": {
        "verdict": "Established common corporate infrastructure: Microsoft Entra ID / Okta / Keycloak used council-wide.",
        "confidence": "High confidence",
        "rulesAndConfig": "Corporate SSO provides user authentication; planning-specific configuration defines roles: Technical Support, Case Officer, Team Leader, Head of Planning.",
        "constraints": "Citizen identity for applicants requires low-friction authentication without complex corporate SSO requirements."
      },
      "materialInformation": {
        "domainObjects": [
          "Applicant",
          "Application"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "User credentials & directory authorization attributes",
            "standard": "OpenID Connect / SAML 2.0",
            "basis": "Local Government Act 1972"
          },
          {
            "direction": "produces",
            "record": "Authenticated user session & role claims",
            "standard": "Corporate IAM security assertion",
            "basis": "LPA Scheme of Delegation"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Corporate Microsoft Entra ID (Azure AD) for council staff; GOV.UK One Login emerging for citizen access (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Separate logins for legacy planning systems, GIS desktops, and public portals frustrate officers and hinder unified activity auditing."
      ],
      "realises": [
        "Single sign-on & officer role-based access control"
      ],
      "genericTitle": "Identity Provider",
      "genericRealisation": "Enterprise OAuth2/OIDC Identity Provider",
      "genericConfiguration": "RBAC role hierarchies, MFA policies & SSO federation",
      "dataContract": {
        "consumes": [
          "User identity credentials",
          "Directory service groups",
          "Citizen identity verification profile"
        ],
        "produces": [
          "Authenticated session assertion",
          "Role-based access authorization",
          "Officer delegation credential"
        ]
      },
      "spurs": [
        "appeals",
        "committee",
        "enforcement"
      ],
      "entityType": "ltc",
      "supplies": [
        "role_based_access",
        "single_sign_on"
      ],
      "architecturalRole": "Enterprise Security & Federation Tier",
      "operatingProfile": "High-availability authentication broker with real-time directory synchronisation",
      "boundary": "Cross-cutting identity perimeter governing citizen access (GOV.UK One Login) and officer permissions (corporate directory)",
      "platformEnvironment": "Federated Identity & Access Management (IAM / IdP) Platform",
      "dataRetentionClass": "User session logs: 90 days; security audit trail: 1 year; user account archive: 7 years",
      "visibility": "Cross-cutting identity perimeter (Public & Internal)",
      "reuse": {
        "category": "Common",
        "reason": "Enterprise federated identity provider governing citizen logins and officer directory access."
      },
      "supports": [],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-11",
      "specificityGapNote": "Specificity gap G-11: Distinguishes citizen/applicant self-service identity (CAP-05) from internal staff identity and access management (SEC-02).",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CAP-05",
          "name": "Identity",
          "layer": "Capabilities"
        },
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "api_gateway",
      "label": "API Gateway & B2B Integration Broker",
      "type": "reusable",
      "containers": [
        "PORTAL",
        "CMS",
        "CONSULT",
        "PUBREC"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "INT_APImanagementandgateways",
        "component": "Enterprise API gateway"
      },
      "views": {
        "container": {
          "label": "API Gateway & B2B Integration Broker",
          "showTags": true
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Routes and inspects API traffic; produces audit logs and rate-limiting controls",
          "items": [
            "Reads: Inbound REST/JSON and XML payloads from national submission portals, GIS servers, and payment gateways",
            "Modifies: Payload headers by validating API keys, verifying HMAC signatures, and enforcing rate limits",
            "Flows to: Internal microservices, case management endpoints, and public data APIs"
          ]
        },
        "constraints": {
          "summary": "Zero Trust architecture, payload sanitization, and API availability SLAs",
          "items": [
            "Statutory driver: UK Government API Technical and Data Standards",
            "Pain point: Legacy back-office proprietary SOAP interfaces require complex translation middleware to connect with modern RESTful submission portals"
          ]
        }
      },
      "stages": [
        2,
        5
      ],
      "reuseScope": "implementation",
      "elementKind": "Technology component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Secure enterprise API gateway managing standardized API endpoints with rate limiting, payload validation, and mutual TLS authentication.",
      "dmContext": "Ingests planning application data packages from national submission portals (Planning Portal, PlanX) and publishes feeds to the MHCLG Open Data Platform.",
      "domainObjects": [
        "Application",
        "Decision"
      ],
      "reuseAssessment": {
        "verdict": "Established common integration infrastructure: API Gateway (AWS API Gateway / Azure API Management / Kong) serves all council integrations.",
        "confidence": "High confidence",
        "rulesAndConfig": "Provides standardized rate limiting, mutual TLS, and webhook callbacks for inbound planning submission feeds.",
        "constraints": "Legacy back-office suites require specialized vendor connectors rather than exposing modern REST APIs directly."
      },
      "materialInformation": {
        "domainObjects": [
          "Application"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Inbound external API submission request payload",
            "standard": "National Planning Application Requirement / 1App",
            "basis": "DMPO 2015 Art. 7"
          },
          {
            "direction": "produces",
            "record": "Authenticated & validated internal submission event",
            "standard": "Internal integration event message",
            "basis": "Local Government Act 1972"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Corporate cloud API management (Azure API Management / AWS API Gateway) or vendor proprietary connectors (legacy casework vendor Planning Connector) (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Proprietary connector licensing fees charged by legacy back-office vendors impede councils from integrating innovative submission front-ends."
      ],
      "realises": [
        "Machine-to-machine payload ingestion",
        "Open data API distribution"
      ],
      "genericTitle": "API Gateway",
      "genericRealisation": "Reverse proxy API gateway with rate limiting & TLS",
      "genericConfiguration": "API routes, mutual TLS certificates & JSON payload schema validators",
      "dataContract": {
        "consumes": [
          "Inbound web service payload",
          "Partner portal submission transaction",
          "External client API request"
        ],
        "produces": [
          "Validated service request payload",
          "Authenticated gateway transaction",
          "Ingress traffic audit record"
        ]
      },
      "spurs": [
        "amendments"
      ],
      "entityType": "ltc",
      "supplies": [
        "rate_limited_api_ingestion"
      ],
      "architecturalRole": "Perimeter Ingestion & Routing Tier",
      "operatingProfile": "Low-latency reverse proxy with burst-tolerant rate limiting and payload validation",
      "boundary": "DMZ boundary separating untrusted public web channels and external submission partners from internal microservices",
      "platformEnvironment": "Enterprise API Management & Gateway Infrastructure",
      "visibility": "Secure perimeter DMZ",
      "partOf": [
        "integration_platform"
      ],
      "reuse": {
        "category": "Common",
        "reason": "Reverse proxy gateway handling authentication, rate limiting, and traffic routing between public web channels and internal services."
      },
      "supports": [
        "inbound_messaging",
        "portal_intake",
        "pubrec_handover_bridge"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Enterprise API gateway routing and rate-limiting inbound submission packages and external consultee integrations.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "INT-01",
          "name": "API management and gateways",
          "layer": "Integration"
        },
        {
          "id": "CI-02",
          "name": "API gateways",
          "layer": "Council Interfaces"
        }
      ],
      "constraintIds": [
        "STD-1APP",
        "STD-ODP-SPEC",
        "STD-HMLR-LLC",
        "CON-PORTAL-LOCKIN"
      ],
      "exchangeIds": [
        "EX-01",
        "EX-08",
        "EX-11"
      ],
      "title": "API Gateway & B2B Integration Broker"
    },
    {
      "id": "public_engagement",
      "label": "Public Consultation & Representation Portal",
      "type": "reusable",
      "containers": [
        "CONSULT"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Messaging",
        "component": "Public consultation & engagement portal"
      },
      "views": {
        "container": {
          "label": "Public Consultation & Representation Portal",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Engages citizens on planning proposals; produces structured community feedback",
          "items": [
            "Reads: Application proposals, design statements, visual models, and consultation boundaries",
            "Creates: Structured public responses, geospatial feedback pins, and survey question answers",
            "Flows to: Case management public consultation ledger and officer assessment digest"
          ]
        },
        "constraints": {
          "summary": "Digital inclusion, WCAG 2.2 accessibility, and comment moderation requirements",
          "items": [
            "Statutory driver: Equality Act 2010 and public sector equality duties in citizen consultation",
            "Pain point: Reconciling informal interactive public feedback with the formal statutory consultation requirements of the DMPO"
          ]
        }
      },
      "stages": [
        3
      ],
      "reuseScope": "implementation",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Citizen-facing web application enabling the public to inspect proposals, explore interactive spatial boundaries, and submit formal representations.",
      "dmContext": "Publishes live planning application details, site plans, and consultation deadlines for public inspection, capturing neighbour comments and objections.",
      "domainObjects": [
        "Application",
        "Site",
        "Consultation"
      ],
      "occurrences": [
        {
          "stage": 3,
          "branch": null,
          "title": "Interactive citizen consultation portal",
          "context": "Presents interactive map and application summary to local residents with guided feedback workflows during 21-day window.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Application",
            "Site",
            "Proposal",
            "Document"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee livestream and citizen engagement",
          "context": "Provides public access to committee meeting details, officer presentation slides, and citizen speaking slots.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Application",
            "Representation"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Public consultation portal pattern is reusable across local planning, licensing, traffic regulation orders, and budget consultations.",
        "confidence": "High confidence",
        "rulesAndConfig": "Front-end presents interactive geospatial context, proposal drawings, and structured sentiment/objection forms.",
        "constraints": "Must balance public transparency with strict data protection, preventing unredacted publication of defamatory content."
      },
      "materialInformation": {
        "domainObjects": [
          "Consultation",
          "Application",
          "Evidence"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Published planning application documentation & site polygon",
            "standard": "Public planning register file",
            "basis": "DMPO 2015 Art. 15"
          },
          {
            "direction": "produces",
            "record": "Structured citizen consultation response & sentiment classification",
            "standard": "Citizen consultation response record",
            "basis": "DMPO 2015 Art. 15"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Specialist civic engagement platforms (Commonplace, Bang the Table) or built-in legacy Public Access portals (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Legacy portals do not support structured feedback, forcing officers to manually read and categorize hundreds of free-text letters."
      ],
      "realises": [
        "Public representation & comment handling",
        "Multi-channel notification dispatch"
      ],
      "genericTitle": "Representation Capture",
      "genericRealisation": "Citizen engagement web portal",
      "genericConfiguration": "Public engagement timelines, mapping feedback tools & accessibility options",
      "dataContract": {
        "consumes": [
          "Application case record",
          "Site boundary polygon",
          "Development proposal description"
        ],
        "produces": [
          "Public consultation engagement comment",
          "Citizen representation"
        ]
      },
      "spurs": [
        "committee"
      ],
      "entityType": "lac",
      "groupArea": "Consultation",
      "reuse": {
        "category": "Pattern",
        "reason": "Public consultation portal interface with interactive maps and commenting is a reusable pattern across regulatory regimes."
      },
      "deployedOnto": [
        "form_builder",
        "search_indexing"
      ],
      "usesPlatformServices": [
        "map_rendering",
        "pii_redaction_service",
        "search_indexing"
      ],
      "dataEntities": {
        "creates": [
          "Representation"
        ],
        "reads": [
          "Application",
          "Site",
          "Proposal",
          "Document",
          "Representation"
        ]
      },
      "statutoryClock": "Synchronised with active 21-day statutory consultation window",
      "visibility": "Public (Citizen engagement portal)",
      "enables": [
        "stage_3_consultation"
      ],
      "parameterisedBy": [],
      "servesFunctions": [
        "consult_public"
      ],
      "servedByLtcs": [
        "form_builder",
        "search_indexing"
      ],
      "commonality": "Shared [DM/PP]",
      "differenceId": null,
      "specificityGapId": "G-06",
      "specificityGapNote": "Specificity gap G-06: Online citizen feedback portal capturing representation text, sentiment, and objection/support categorisation.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P08",
        "DM-04-04",
        "CP-07"
      ],
      "lgamNodes": [
        {
          "id": "CAP-04",
          "name": "Forms",
          "layer": "Capabilities"
        },
        {
          "id": "CA-02",
          "name": "Communications and PR",
          "layer": "Corporate Areas"
        }
      ],
      "servedBy": [
        {
          "id": "form_builder",
          "label": "Schema-Driven Form & Validation Engine"
        },
        {
          "id": "search_indexing",
          "label": "Full-Text & Spatial Search Index"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-CONSULT-21D",
        "RULE-CONSULTEE-MATRIX"
      ],
      "exchangeIds": [
        "EX-03"
      ],
      "title": "Public Consultation & Representation Portal"
    },
    {
      "id": "inbound_messaging",
      "label": "Inbound Content Moderation",
      "type": "reusable",
      "containers": [],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Messaging",
        "component": "Automated message ingestion"
      },
      "views": {
        "container": {
          "label": "Inbound Message Ingestion",
          "showTags": true,
          "visible": false
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Queues and decodes incoming transmissions; produces structured case updates",
          "items": [
            "Reads: Asynchronous submission webhooks, statutory consultee email responses, and portal delivery notifications",
            "Modifies: Inbound payload queues with schema validation and attachment extraction",
            "Flows to: Planning case management file queues and officer communication inboxes"
          ]
        },
        "constraints": {
          "summary": "Message idempotency, attachment malware scanning, and queue resilience during submission surges",
          "items": [
            "Statutory driver: Statutory application receipt timestamping mandates under DMPO Article 7",
            "Pain point: Peak submission volumes near deadline hours risk message queue dropouts or delayed attachment virus processing"
          ]
        }
      },
      "stages": [
        3
      ],
      "reuseScope": "implementation",
      "elementKind": "Application component",
      "reuseCategory": "Candidate reusable · Implementation hypothesis",
      "genericAbility": "Ingests inbound web comments, detects spam/profanity, normalizes text representations, and attaches records to case dockets.",
      "dmContext": "Filters and routes citizen comments on planning cases, ensuring offensive or defamatory remarks are quarantined prior to public register display.",
      "domainObjects": [
        "Consultation"
      ],
      "occurrences": [
        {
          "stage": 3,
          "branch": null,
          "title": "Public comment moderation and redaction",
          "context": "Automates screening of public consultation submissions for defamatory language, sensitive personal data, and malicious links before publishing.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Representation"
          ]
        },
        {
          "stage": null,
          "branch": "committee",
          "title": "Committee speaker statement moderation",
          "context": "Screens written representations and speeches submitted for planning committee consideration against defamation rules.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Representation"
          ]
        },
        {
          "stage": null,
          "branch": "appeals",
          "title": "Third-party appeal letter screening",
          "context": "Filters incoming public letters on planning appeals prior to transmission to the Planning Inspectorate.",
          "referenceData": [],
          "creates": [
            "Representation"
          ],
          "reads": [
            "Representation"
          ]
        }
      ],
      "reuseAssessment": {
        "verdict": "Automated inbound document triage and indexing pattern is reusable across all high-volume council email queues.",
        "confidence": "High confidence",
        "rulesAndConfig": "Regex extraction of planning references (e.g. 24/01234/FUL), attachment virus scanning, and automated PII scrubbing.",
        "constraints": "Requires high OCR accuracy on scanned PDF attachments received from third-party consultees."
      },
      "materialInformation": {
        "domainObjects": [
          "Consultation",
          "Evidence",
          "Application"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Inbound email messages, web form submissions, and PDF attachments",
            "standard": "Internet email / RFC 5322",
            "basis": "DMPO 2015 Art. 15"
          },
          {
            "direction": "produces",
            "record": "Indexed & sanitized case correspondence entries",
            "standard": "Sanitized case document file",
            "basis": "UK GDPR"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Automated inbox processors or manual drag-and-drop into case management systems by administrative support teams (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Administrative teams spend multiple hours each day manually downloading email attachments, renaming files, and uploading them into case files."
      ],
      "realisedBy": [
        "Public Consultation Hub (CONSULT)",
        "Case Management System (CMS)"
      ],
      "genericTitle": "Inbound Content Moderation",
      "genericRealisation": "Content moderation & anti-spam gateway",
      "genericConfiguration": "PII scrubbing heuristics, profanity filters & CAPTCHA anti-bot rules",
      "dataContract": {
        "consumes": [
          "Inbound citizen representation",
          "External email/web payload"
        ],
        "produces": [
          "Moderated public representation",
          "Redacted consultation submission"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "lac",
      "groupArea": "Consultation",
      "reuse": {
        "category": "Implementation hypothesis",
        "reason": "Automated content moderation, text sanitisation, and anti-abuse filtering can be implemented as a shared component across public engagement channels."
      },
      "deployedOnto": [
        "api_gateway"
      ],
      "usesPlatformServices": [
        "malware_scanning",
        "rate_limited_api_ingestion"
      ],
      "dataEntities": {
        "creates": [
          "Representation"
        ],
        "reads": [
          "Representation"
        ]
      },
      "statutoryClock": "Real-time automated content moderation and quarantine triage",
      "visibility": "Internal moderation / Public intake",
      "enables": [
        "stage_3_consultation"
      ],
      "parameterisedBy": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Ingests inbound consultee and citizen emails, parses case references, and attaches messages directly to the case file.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P08",
        "DM-04-04"
      ],
      "lgamNodes": [
        {
          "id": "CAP-07",
          "name": "Messaging",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-03",
          "name": "Email",
          "layer": "Capabilities"
        }
      ],
      "servedBy": [
        {
          "id": "api_gateway",
          "label": "API Gateway"
        },
        {
          "id": "messaging_gateway",
          "label": "Messaging Gateway"
        }
      ],
      "servedByLtcs": [
        "api_gateway"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "bi_reporting",
      "label": "OLAP & Analytical Reporting Engine",
      "type": "reusable",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Businessintelligenceandanalytics",
        "component": "Data warehouse & analytics suite"
      },
      "views": {
        "container": {
          "label": "OLAP & Analytical Reporting Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Extracts operational telemetry; produces management dashboards and performance models",
          "items": [
            "Reads: Historical case durations, officer caseloads, committee overturn rates, and appeal outcomes",
            "Produces: Real-time operational dashboards (speed of determination, application pipeline volume, fee income)",
            "Flows to: Planning leadership strategic reviews, committee briefings, and annual monitoring reports (AMR)"
          ]
        },
        "constraints": {
          "summary": "Data consistency between live transactional systems and analytical data warehouses",
          "items": [
            "Statutory driver: Local Government Transparency Code 2015 performance publication requirements",
            "Pain point: Inconsistent milestone date entry in legacy systems corrupts longitudinal cycle-time analysis and predictive workload models"
          ]
        }
      },
      "stages": [
        4,
        5,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Technology component",
      "reuseCategory": "Candidate reusable · Established common",
      "genericAbility": "Enterprise analytical data warehouse and dashboard reporting suite calculating operational KPIs and statutory statistical returns.",
      "dmContext": "Compiles quarterly MHCLG PS1 (district planning) and PS2 (county matters) statistical returns measuring 8/13-week determination performance against national speed and quality targets.",
      "domainObjects": [
        "Application",
        "Decision"
      ],
      "reuseAssessment": {
        "verdict": "Established common corporate infrastructure: Microsoft Power BI / Tableau / Looker deployed council-wide.",
        "confidence": "High confidence",
        "rulesAndConfig": "Corporate analytics tool connected to planning database replicas; planning data models calculate determination clock SLAs.",
        "constraints": "Relies on clean underlying date timestamps in the casework database."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Decision"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Casework audit trails, determination dates, and fee records",
            "standard": "Internal operational database replica",
            "basis": "Local Government Act 1972"
          },
          {
            "direction": "produces",
            "record": "Executive performance dashboards & statutory statistical returns",
            "standard": "Corporate BI metrics & MHCLG returns",
            "basis": "TCPA 1990 s76A"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Corporate Microsoft Power BI or Tableau querying SQL data warehouses or cloud data lakes (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Inconsistent recording of Extension of Time agreements in legacy systems distorts statutory speed metrics reported to committee."
      ],
      "realises": [
        "Statutory performance analytics (PS1/PS2)"
      ],
      "genericTitle": "Analytical Data Warehouse",
      "genericRealisation": "Enterprise analytical data warehouse & BI dashboard",
      "genericConfiguration": "Statutory return metrics, officer workload calculation models",
      "dataContract": {
        "consumes": [
          "Historical casework determination record",
          "Statutory clock milestone log",
          "Officer workload metric"
        ],
        "produces": [
          "Statutory quarterly return (PS1/PS2)",
          "Executive casework dashboard metric",
          "Authority monitoring report"
        ]
      },
      "spurs": [
        "committee",
        "appeals"
      ],
      "entityType": "ltc",
      "supplies": [
        "analytical_query"
      ],
      "architecturalRole": "Analytical & Decision Support Tier",
      "operatingProfile": "Scheduled batch extraction with read-optimised analytical query execution",
      "boundary": "Secondary analytical datastore decoupled from transactional casework processing",
      "platformEnvironment": "Cloud Data Warehouse & Business Intelligence Platform",
      "dataRetentionClass": "Historical statistical returns retained permanently for trend analysis",
      "visibility": "Internal management & statutory returns",
      "reuse": {
        "category": "Common",
        "reason": "Enterprise cloud data warehouse and analytical querying tier decoupled from transactional back-office systems."
      },
      "supports": [
        "pubrec_reporting",
        "pubrec_reporting_eng"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Enterprise data warehouse aggregating historic planning determinations, validation velocity, and officer caseload metrics.",
      "lifecycleStage": "S10 Record and report",
      "dmProcessIds": [
        "CP-18"
      ],
      "lgamNodes": [
        {
          "id": "DAT-01",
          "name": "Business intelligence and analytics",
          "layer": "Data and Information"
        },
        {
          "id": "DAT-05",
          "name": "Data storage and warehousing",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "CON-PUBLIC-REGISTER",
        "STD-ODP-SPEC",
        "LEG-GDPR-2018"
      ],
      "exchangeIds": [
        "EX-12"
      ],
      "title": "OLAP & Analytical Reporting Engine"
    },
    {
      "id": "search_public_access",
      "label": "Search Indexer",
      "type": "reusable",
      "containers": [],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Enterprisesearchanddataindexing",
        "component": "Spatial map search & search index"
      },
      "views": {
        "container": {
          "label": "Public spatial search & catalogue index",
          "showTags": true,
          "visible": false
        },
        "process": {
          "visible": false
        }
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
        },
        "information": {
          "summary": "Indexes planning records; produces full-text and map-based search results for citizens",
          "items": [
            "Reads: Statutory planning register, decision notices, approved drawings, and GIS constraint boundaries",
            "Produces: Faceted search query results (by address, keyword, ward, determination date range)",
            "Flows to: Citizen self-service portal and conveyancing search engines"
          ]
        },
        "constraints": {
          "summary": "High traffic load spikes during controversial applications and bot scraping prevention",
          "items": [
            "Statutory driver: DMPO 2015 Article 40 register availability requirements",
            "Pain point: Aggressive automated scraping by property data aggregators causes server outages, disrupting genuine citizen access"
          ]
        }
      },
      "stages": [
        1,
        3,
        5,
        6
      ],
      "reuseScope": "implementation",
      "elementKind": "Technology component",
      "reuseCategory": "Candidate reusable · Implementation hypothesis",
      "genericAbility": "Fast full-text and geospatial search engine indexing relational case entities and metadata for low-latency citizen querying.",
      "dmContext": "Powers map-based address, postcode, and planning history searches across historical and active development proposals.",
      "domainObjects": [
        "Site",
        "Application"
      ],
      "reuseAssessment": {
        "verdict": "Search engine index (search indexer / PostgreSQL full-text search) is a shared implementation for all council registers.",
        "confidence": "High confidence",
        "rulesAndConfig": "Combines spatial bounding-box filtering with full-text search across planning proposals, addresses (UPRN), and officer reports.",
        "constraints": "Requires continuous real-time re-indexing to ensure newly registered and determined cases appear immediately."
      },
      "materialInformation": {
        "domainObjects": [
          "Application",
          "Site",
          "Decision"
        ],
        "records": [
          {
            "direction": "uses",
            "record": "Planning register entries, decision notices, and geospatial polygons",
            "standard": "Statutory planning register",
            "basis": "TCPA 1990 s69"
          },
          {
            "direction": "produces",
            "record": "Public search results index & spatial bounding queries",
            "standard": "High-speed JSON search index",
            "basis": "TCPA 1990 s69"
          }
        ]
      },
      "currentLandscape": {
        "summary": "Legacy relational database queries in Public Access; modern implementations use search indexer or search indexer (named products illustrative only).",
        "confidence": "High confidence"
      },
      "painPoints": [
        "Conveyancers and members of the public struggle with sluggish search response times and inability to search within PDF document contents."
      ],
      "realises": [
        "Spatial planning history search"
      ],
      "genericTitle": "Search Indexer",
      "genericRealisation": "search indexer geospatial indexer",
      "genericConfiguration": "Full-text indexing schemas, spatial radius search parameters",
      "dataContract": {
        "consumes": [
          "Planning public register record",
          "Spatial boundary polygon",
          "Decision notice document index"
        ],
        "produces": [
          "Public search result set",
          "Property casework timeline",
          "Faceted register query response"
        ]
      },
      "spurs": [
        "appeals",
        "enforcement"
      ],
      "entityType": "ltc",
      "supplies": [
        "search_indexing"
      ],
      "architecturalRole": "Public Information Retrieval Tier",
      "operatingProfile": "Near-real-time index updates with sub-second full-text and faceted query responses",
      "boundary": "External-facing read replica serving citizen search queries without taxing primary transactional databases",
      "platformEnvironment": "Distributed Search Engine & Public Discovery Cluster",
      "visibility": "Public discovery and inspection",
      "reuse": {
        "category": "Implementation hypothesis",
        "reason": "Distributed search cluster serving high-volume public keyword and geographic queries without taxing transactional databases."
      },
      "supports": [
        "pubrec_con29_compiler",
        "pubrec_public_search",
        "pubrec_register",
        "pubrec_register_portal"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "High-throughput enterprise search engine indexing text in application forms, officer reports, and decision notices for public and internal retrieval.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "CP-14"
      ],
      "lgamNodes": [
        {
          "id": "DAT-07",
          "name": "Enterprise search and data indexing",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "CON-PUBLIC-REGISTER"
      ],
      "exchangeIds": [
        "EX-07"
      ]
    },
    {
      "id": "spatial_database",
      "label": "Spatial Database Engine",
      "genericTitle": "Spatial Database Engine",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Geospatialdata",
        "component": "Spatial database engine"
      },
      "views": {
        "container": {
          "label": "Spatial Database",
          "showTags": true,
          "visible": false
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Relational database engine with spatial data types, coordinate reference systems, and geometric indexing.",
      "dmContext": "Stores application site boundary polygons, spatial constraints, and local land charge geometries.",
      "supplies": [
        "address_lookup_service",
        "spatial_query"
      ],
      "detail": {
        "purpose": {
          "summary": "Logical technology component providing persistent spatial data storage and spatial query execution.",
          "content": [
            "Provides transactional storage for complex vector geometries including red-line site perimeters, blue-line ownership extents, and spatial constraint layers."
          ]
        },
        "functions": {
          "summary": "Geospatial indexing and relational spatial data management.",
          "items": [
            "Spatial indexing for rapid bounding box and polygon containment queries.",
            "Coordinate transformation between National Grid and WGS84 standards."
          ]
        }
      },
      "architecturalRole": "Geospatial Storage & Geometric Analysis Layer",
      "operatingProfile": "ACID-compliant spatial transactions with indexed topological relation calculations",
      "boundary": "Core transactional and spatial reference data repository for land parcel polygons and planning constraints",
      "platformEnvironment": "Enterprise Relational Database Management System with Spatial Extensions (GIS DBMS)",
      "dataContract": {
        "consumes": [
          "Spatial boundary polygon",
          "Cadastral land parcel geometry",
          "Statutory constraint layer data"
        ],
        "produces": [
          "Topological spatial index",
          "Intersected constraint polygon",
          "Authoritative spatial dataset"
        ]
      },
      "visibility": "Internal corporate infrastructure",
      "partOf": [
        "gis"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Relational DBMS with spatial extensions managing cadastral parcels, constraints polygons, and topological relationships."
      },
      "supports": [
        "cms_bng_manager",
        "portal_spatial",
        "pubrec_spatial"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Spatial relational database storing red-line application site polygons, conservation boundaries, and tree preservation orders.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        },
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-PCPA-2004",
        "LEG-ENV-2021",
        "LEG-LLCA-1975",
        "TIME-ENF-10Y",
        "TIME-PLAN-30M",
        "STD-UPRN-BS7666",
        "STD-BNG-METRIC",
        "STD-CON29",
        "RULE-LOCAL-PLAN",
        "CON-OFFLINE-FIELD"
      ],
      "exchangeIds": [
        "EX-04"
      ]
    },
    {
      "id": "map_server",
      "label": "Web Map Tile & Feature Server",
      "genericTitle": "Map Server",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [
        "GIS"
      ],
      "lgam": {
        "layer": "Corporate Areas",
        "domain": "FG_GIS",
        "component": "Web map & tile streaming server"
      },
      "views": {
        "container": {
          "label": "Web Map Tile & Feature Server",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Web map server generating vector tiles, raster tiles, and cached map layers from spatial data.",
      "dmContext": "Renders interactive base mapping and constraint overlays for applicants, consultees, and case officers.",
      "supplies": [
        "map_rendering"
      ],
      "detail": {
        "purpose": {
          "summary": "Logical technology component rendering interactive map representations from spatial databases.",
          "content": [
            "Serves cached and dynamic map tiles for embedding in submission portals, back-office GIS viewers, and public engagement hubs."
          ]
        },
        "functions": {
          "summary": "Vector and raster tile generation and web map streaming.",
          "items": [
            "Streams Ordnance Survey MasterMap vector tiles.",
            "Overlays dynamic constraint layers and application boundary polygons."
          ]
        }
      },
      "architecturalRole": "Cartographic Visualisation & Tile Streaming Layer",
      "operatingProfile": "Dynamic tile rendering and pre-cached web map vector/raster tile distribution",
      "boundary": "Presentation and GIS integration boundary streaming cartographic layers to public and officer client interfaces",
      "platformEnvironment": "Open Geospatial Web Map Server (WMS/WFS/WMTS Engine)",
      "dataContract": {
        "consumes": [
          "Spatial layer geometry",
          "Symbology styling rule",
          "Cartographic base map specification"
        ],
        "produces": [
          "Rendered map tile cache",
          "Interactive vector tile stream",
          "Web cartographic overlay"
        ]
      },
      "visibility": "Public and internal map rendering infrastructure",
      "partOf": [
        "gis"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Cartographic tile server streaming dynamic WMS/WFS/WMTS layers to citizen and officer client interfaces."
      },
      "supports": [
        "portal_spatial"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "OGC-compliant map tile and feature server rendering planning constraints, policies map layers, and interactive proposal maps.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "STD-UPRN-BS7666"
      ],
      "exchangeIds": [
        "EX-04"
      ],
      "title": "Web Map Tile & Feature Server"
    },
    {
      "id": "rules_engine_ltc",
      "label": "Business Rules Engine",
      "genericTitle": "Business Rules Engine",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [
        "PORTAL",
        "CMS"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Business rules execution engine"
      },
      "views": {
        "container": {
          "label": "Business Rules Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Declarative business rules evaluation engine executing structured decision tables and formulas.",
      "dmContext": "Evaluates statutory fee formulas, validation checklists, and policy assessment rules without code changes.",
      "supplies": [],
      "detail": {
        "purpose": {
          "summary": "Logical technology component executing declarative domain rules and calculation schedules.",
          "content": [
            "Enables rapid updates to statutory schedules, fee tables, and validation matrices without modifying core application code."
          ]
        },
        "functions": {
          "summary": "Decision table execution and arithmetic formula evaluation.",
          "items": [
            "Executes tiered fee calculation formulas.",
            "Evaluates multi-variable eligibility rules."
          ]
        }
      },
      "architecturalRole": "Declarative Business Logic Execution Engine",
      "operatingProfile": "Stateless in-memory rule evaluation responding synchronously to casework calculation queries",
      "boundary": "Decoupled decision tier separating statutory fee algorithms and policy checklists from application code",
      "platformEnvironment": "Business Rules Management System (BRMS) / Declarative Rule Execution Runtime",
      "dataContract": {
        "consumes": [
          "Development parameter record",
          "Statutory fee regulation matrix",
          "Casework assessment variable"
        ],
        "produces": [
          "Calculated fee assessment",
          "Policy applicability evaluation",
          "Rule execution audit trace"
        ]
      },
      "visibility": "Internal execution engine",
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Declarative business rules engine executing complex decision tables and calculations in memory."
      },
      "supports": [
        "cms_assess",
        "cms_bng_manager",
        "cms_condition_formulator",
        "cms_dev_obligations",
        "cms_infrastructure_levy",
        "cms_policy_engine",
        "portal_fees"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Declarative business rules engine executing RETE pattern matching for planning fee formulas, delegation matrices, and policy criteria.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        },
        {
          "id": "FT-AI-04",
          "name": "Intelligent automation",
          "layer": "Foundational Technology"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-PCPA-2004",
        "LEG-FEES-2012",
        "LEG-ENV-2021",
        "STD-BNG-METRIC",
        "RULE-FEE-2012",
        "RULE-CONSULTEE-MATRIX",
        "RULE-LOCAL-PLAN",
        "RULE-CIL-S106",
        "RULE-BNG-10PCT",
        "RULE-MODEL-CONDITIONS",
        "RULE-ENF-EXPEDIENCY"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Business Rules Engine"
    },
    {
      "id": "validation_rules_engine",
      "label": "Validation Rules Engine",
      "genericTitle": "Validation Rules Engine",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Schema & validation rules engine"
      },
      "views": {
        "container": {
          "label": "Validation Rules Engine",
          "showTags": true,
          "visible": false
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Automated checklist and payload validation processor executing multi-tier validation rules.",
      "dmContext": "Evaluates submitted planning application payloads against national statutory requirements and local lists.",
      "supplies": [],
      "detail": {
        "purpose": {
          "summary": "Logical technology component for pre-flight checklist validation.",
          "content": [
            "Performs deterministic validation passes across document manifests, spatial geometries, and mandatory form fields."
          ]
        },
        "functions": {
          "summary": "Automated payload and checklist verification.",
          "items": [
            "Verifies presence of mandatory application particulars.",
            "Generates structured discrepancy notices upon validation failure."
          ]
        }
      },
      "architecturalRole": "Pre-Flight Submission Verification Engine",
      "operatingProfile": "Synchronous deterministic evaluation of document, field, and fee completeness",
      "boundary": "Intake quality firewall validating incoming application payloads against national and local validation criteria",
      "platformEnvironment": "Schema Validation & Policy Verification Engine",
      "dataContract": {
        "consumes": [
          "Application submission payload",
          "Validation checklist schema",
          "Mandatory document schedule"
        ],
        "produces": [
          "Completeness appraisal checklist",
          "Validation defect notice",
          "Verification pass certificate"
        ]
      },
      "visibility": "Internal validation engine",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "reuse": {
        "category": "Pattern",
        "reason": "Pre-flight data verification engine evaluating incoming submission payloads against structured checklist rules."
      },
      "supports": [
        "rules_check",
        "rules_engine"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Rules execution service evaluating proposal dimensions and use classes against statutory validation checklist triggers.",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "CP-04"
      ],
      "lgamNodes": [
        {
          "id": "FT-AI-04",
          "name": "Intelligent automation",
          "layer": "Foundational Technology"
        },
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP",
        "RULE-VAL-LIST"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "workflow_orchestrator",
      "label": "Workflow & State Engine",
      "genericTitle": "Workflow Orchestrator",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "BPMN workflow orchestration engine"
      },
      "views": {
        "container": {
          "label": "Workflow & State Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "BPMN state-machine and workflow orchestration engine managing asynchronous task lifecycles.",
      "dmContext": "Orchestrates casework routing, statutory clock deadlines, consultation windows, and determination governance.",
      "supplies": [
        "statutory_clock_service"
      ],
      "detail": {
        "purpose": {
          "summary": "Logical technology component for process state machines and event-driven casework orchestration.",
          "content": [
            "Controls task state transitions, SLA clock timers, deadline alerts, and conditional routing across casework stages."
          ]
        },
        "functions": {
          "summary": "State machine tracking and SLA deadline management.",
          "items": [
            "Enforces statutory determination time periods.",
            "Tracks procedural pauses during invalidation and consultation loops."
          ]
        }
      },
      "architecturalRole": "Casework State Machine & Process Orchestration Layer",
      "operatingProfile": "Durable event-driven state transitions with persistent timer and escalation monitoring",
      "boundary": "Central operational spine managing task transitions, SLA deadlines, and officer handoffs across statutory stages",
      "platformEnvironment": "Business Process Management (BPMN) & Workflow Orchestration Platform",
      "dataContract": {
        "consumes": [
          "Casework state transition event",
          "Statutory SLA clock milestone",
          "Officer task completion signal"
        ],
        "produces": [
          "Casework task assignment",
          "Escalation trigger notification",
          "Process lifecycle audit log"
        ]
      },
      "visibility": "Internal casework engine",
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Durable casework state machine and process orchestration platform managing cross-functional tasks and milestones."
      },
      "supports": [
        "cms_alloc",
        "cms_appeals",
        "cms_appeals_manager",
        "cms_assess",
        "cms_committee_reporting",
        "cms_conditions",
        "cms_delegation_router",
        "cms_determ",
        "cms_dev_obligations",
        "cms_eia_manager",
        "cms_reg",
        "cms_workflow",
        "consult_referral_engine",
        "consult_statutory",
        "enforce_action",
        "enforce_investigate",
        "enforce_ledger_register",
        "valid_docketing",
        "valid_invalid_mgmt"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-05",
      "specificityGapNote": "State machine orchestrating casework transitions, task assignment queues, and SLA deadline escalations.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015",
        "TIME-DMPO-8-13-16W"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Workflow & State Engine"
    },
    {
      "id": "form_builder",
      "label": "Schema-Driven Form & Validation Engine",
      "genericTitle": "Schema-Driven Form Builder",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [
        "PORTAL",
        "CONSULT"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Forms",
        "component": "Declarative schema form builder"
      },
      "views": {
        "container": {
          "label": "Schema-Driven Form & Validation Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Dynamic form rendering and clientside validation framework driven by declarative JSON schemas.",
      "dmContext": "Renders dynamic multi-step application forms and public representation input forms.",
      "supplies": [],
      "detail": {
        "purpose": {
          "summary": "Logical technology component generating web forms from schema specifications.",
          "content": [
            "Enables conditional question branching, dynamic repeatable fieldsets, and schema-based field validation in web portals."
          ]
        },
        "functions": {
          "summary": "Dynamic question branching and schema enforcement.",
          "items": [
            "Renders conditional form fields based on prior answers.",
            "Validates input formats against JSON schema specifications."
          ]
        }
      },
      "architecturalRole": "Declarative Schema-Driven UI Generation Tier",
      "operatingProfile": "Responsive client-side rendering with server-validated conditional logic and accessibility compliance",
      "boundary": "Channel delivery layer rendering citizen-facing submission and consultation journeys from centralized schema specifications",
      "platformEnvironment": "Low-Code Web Form Generation & Digital Portal Runtime",
      "dataContract": {
        "consumes": [
          "Dynamic form schema definition",
          "User form response input",
          "Field validation constraint"
        ],
        "produces": [
          "Validated submission package",
          "Form interaction state",
          "Draft application payload"
        ]
      },
      "visibility": "Public form rendering & internal schema administration",
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Low-code schema-driven form generation platform creating responsive, accessible digital service journeys."
      },
      "supports": [
        "consult_public",
        "portal_forms",
        "portal_intake",
        "public_engagement"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Configurable digital form rendering engine presenting structured schemas and enforcing field-level validation.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CAP-04",
          "name": "Forms",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "STD-1APP"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Schema-Driven Form & Validation Engine"
    },
    {
      "id": "payment_gateway",
      "label": "Payment Gateway & Ledger Connector",
      "genericTitle": "Payment Integration Gateway",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [
        "PORTAL",
        "CMS"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Payments",
        "component": "Payment rail integration gateway"
      },
      "views": {
        "container": {
          "label": "Payment Gateway & Ledger Connector",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Online payment processor and transaction gateway with PCI-DSS compliance.",
      "dmContext": "Processes electronic fee payments and handles financial reconciliation records for planning applications.",
      "supplies": [
        "card_payment_authorisation"
      ],
      "detail": {
        "purpose": {
          "summary": "Logical technology component connecting services to electronic payment rails.",
          "content": [
            "Provides secure hosted checkout, payment card data handling, transaction logging, and ledger reconciliation."
          ]
        },
        "functions": {
          "summary": "Electronic payment processing and authorisation.",
          "items": [
            "Processes credit/debit card authorisations.",
            "Emits digitally verified payment completion notifications."
          ]
        }
      },
      "architecturalRole": "Financial Settlement & Payment Rail Integration Tier",
      "operatingProfile": "PCI-DSS Level 1 hosted checkout with asynchronous webhook settlement reconciliation",
      "boundary": "Regulated financial boundary isolating sensitive card processing from local authority casework databases",
      "platformEnvironment": "Secure Electronic Payment Gateway & Banking Integration Service",
      "dataContract": {
        "consumes": [
          "Fee assessment calculation",
          "Payment charge request",
          "Cardholder transaction session"
        ],
        "produces": [
          "Proof of payment",
          "Financial settlement record",
          "Reconciliation audit ledger"
        ]
      },
      "visibility": "External secure payment provider integration",
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "PCI-DSS Level 1 payment broker isolating credit/debit card processing from internal line-of-business systems."
      },
      "supports": [
        "cms_infrastructure_levy",
        "cms_payment"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "PCI-DSS compliant payment integration connector communicating with corporate merchant acquirers.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "CP-03"
      ],
      "lgamNodes": [
        {
          "id": "CAP-06",
          "name": "Payments",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-FEES-2012"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Payment Gateway & Ledger Connector"
    },
    {
      "id": "messaging_gateway",
      "label": "Multi-Channel Notification & Messaging Gateway",
      "genericTitle": "Messaging Gateway",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [
        "CMS",
        "CONSULT"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Messaging",
        "component": "Multi-channel messaging gateway"
      },
      "views": {
        "container": {
          "label": "Multi-Channel Notification & Messaging Gateway",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Transactional messaging and notification delivery gateway supporting email, SMS, and postal dispatch.",
      "dmContext": "Dispatches transactional emails, text messages, and postal mail queues to applicants, neighbours, and consultees.",
      "supplies": [
        "message_delivery"
      ],
      "detail": {
        "purpose": {
          "summary": "Logical technology component managing multi-channel message dispatch.",
          "content": [
            "Abstracts delivery across transactional email providers, SMS networks, and print-and-post hybrid mail providers."
          ]
        },
        "functions": {
          "summary": "Multi-channel message queuing and dispatch.",
          "items": [
            "Renders message templates with dynamic merge tags.",
            "Logs delivery receipts and tracks bounce notifications."
          ]
        }
      },
      "architecturalRole": "Multi-Channel Communications Dispatch Layer",
      "operatingProfile": "Asynchronous queued message dispatch with delivery receipt tracking and retry management",
      "boundary": "Egress notification boundary routing statutory notices and citizen communications across email, SMS, and postal print APIs",
      "platformEnvironment": "Enterprise Communications Gateway (e.g. GOV.UK Notify / Multi-channel Dispatch Engine)",
      "dataContract": {
        "consumes": [
          "Notification message dispatch instruction",
          "Recipient routing profile",
          "Statutory notice template"
        ],
        "produces": [
          "Proof of notice delivery",
          "Notice dispatch audit log",
          "Delivery failure exception report"
        ]
      },
      "visibility": "External secure messaging delivery integration",
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Enterprise notification gateway routing transactional messages across email, SMS, and physical print APIs."
      },
      "supports": [
        "consult_referral_engine",
        "consult_statutory",
        "notify_dispatch",
        "valid_invalid_mgmt"
      ],
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Enterprise messaging connector dispatching transactional emails, SMS notifications, and physical print streams.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CAP-07",
          "name": "Messaging",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-03",
          "name": "Email",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-CONSULT-21D"
      ],
      "exchangeIds": [
        "EX-02"
      ],
      "title": "Multi-Channel Notification & Messaging Gateway"
    },
    {
      "id": "data_pipeline",
      "label": "Data Integration Pipeline",
      "genericTitle": "Data Integration Pipeline",
      "type": "reusable",
      "elementKind": "Technology component",
      "entityType": "ltc",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "INT_DataintegrationandpipelinesETLELT",
        "component": "Batch & ETL data pipeline engine"
      },
      "views": {
        "container": {
          "label": "Data Integration Pipeline",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Extract, transform, and load (ETL) pipeline engine for batch and event-stream data processing.",
      "dmContext": "Transforms back-office planning casework records into national open data schemas and public feeds.",
      "supplies": [
        "analytical_query",
        "open_data_syndication_service"
      ],
      "detail": {
        "purpose": {
          "summary": "Logical technology component executing automated schema transformation and batch publication.",
          "content": [
            "Extracts data from transactional operational databases, validates structure against target schemas, and publishes standardized feeds."
          ]
        },
        "functions": {
          "summary": "Schema mapping and data transformation.",
          "items": [
            "Converts internal casework schemas to national Open Digital Planning JSON.",
            "Publishes daily open data extracts."
          ]
        }
      },
      "architecturalRole": "Data Transformation & Open Data Publication Pipeline",
      "operatingProfile": "Automated scheduled ETL batch jobs and event-triggered schema transformations",
      "boundary": "Integration and egress boundary transforming internal casework database records into standardized national open datasets",
      "platformEnvironment": "Data Pipeline & ETL / Event Streaming Platform",
      "dataContract": {
        "consumes": [
          "Operational casework database extract",
          "National planning data schema",
          "Spatial boundary dataset"
        ],
        "produces": [
          "Planning open data feed",
          "Standardised CSV/GeoJSON export",
          "Data validation error log"
        ]
      },
      "visibility": "Internal automated ETL & public publication pipeline",
      "partOf": [
        "integration_platform"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Automated data transformation pipeline orchestrating scheduled extracts and open data publication."
      },
      "supports": [
        "cms_appeals",
        "cms_appeals_manager",
        "pubrec_con29_compiler",
        "pubrec_data",
        "pubrec_handover_bridge"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Batch and streaming data pipeline extracting back-office records, transforming schemas, and loading external platforms.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "CP-17"
      ],
      "lgamNodes": [
        {
          "id": "INT-02",
          "name": "Data integration and pipelines (ETL/ELT)",
          "layer": "Integration"
        }
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "STD-ODP-SPEC"
      ],
      "exchangeIds": [
        "EX-10"
      ],
      "title": "Data Integration Pipeline"
    },
    {
      "id": "spatial_query",
      "label": "Spatial Query Service",
      "genericTitle": "Spatial Query Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "GIS"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Geospatialdata",
        "component": "Spatial query & boundary intersection service"
      },
      "views": {
        "container": {
          "label": "Spatial Query Service",
          "showTags": true
        }
      },
      "genericAbility": "Executes spatial intersections, buffer queries, and geometry transformations.",
      "dmContext": "Enables automated site boundary constraint checks and geospatial buffering against statutory constraint layers.",
      "detail": {
        "purpose": {
          "summary": "Platform service providing spatial calculation and layer intersection.",
          "content": [
            "Calculates geometric intersections between proposed site boundaries and statutory policy constraints."
          ]
        },
        "functions": {
          "summary": "Polygon intersection and point-in-polygon queries.",
          "items": [
            "Evaluates spatial overlap with conservation areas and flood zones.",
            "Generates buffer envelopes around sensitive ecological assets."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Spatial boundary polygon",
          "Statutory constraint vector layer"
        ],
        "produces": [
          "Spatial intersection result set",
          "Geographic buffer polygon",
          "Topological overlap report"
        ]
      },
      "visibility": "Platform service (Shared GIS tier)",
      "suppliedBy": [
        "geoprocessing_engine",
        "gis",
        "spatial_database"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service calculating polygon containment, distance buffers, and multi-layer constraint intersections."
      },
      "usedBy": [
        "cms_eia_screening",
        "portal_preapp_fn",
        "enforce_investigate",
        "portal_spatial",
        "pubrec_spatial"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Corporate GIS microservice executing point-in-polygon queries against designated statutory constraints.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "STD-UPRN-BS7666",
        "RULE-CONSULTEE-MATRIX"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "map_rendering",
      "label": "Map Rendering Service",
      "genericTitle": "Map Rendering Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "GIS"
      ],
      "lgam": {
        "layer": "Corporate Areas",
        "domain": "FG_GIS",
        "component": "Map rendering & tile streaming service"
      },
      "views": {
        "container": {
          "label": "Map Rendering Service",
          "showTags": true
        }
      },
      "genericAbility": "Generates vector map tiles, base map layers, and interactive geospatial overlays.",
      "dmContext": "Renders interactive base map canvases for red-line boundary capture and public representation maps.",
      "detail": {
        "purpose": {
          "summary": "Platform service streaming interactive map layers to clients.",
          "content": [
            "Delivers high-performance base map and layer visualisations to web browsers and mobile devices."
          ]
        },
        "functions": {
          "summary": "Web map streaming and layer compositing.",
          "items": [
            "Renders Ordnance Survey MasterMap base tiles.",
            "Overlays active planning application polygons on interactive maps."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Cartographic style specification",
          "Spatial layer geometry"
        ],
        "produces": [
          "Rendered map tile cache",
          "Interactive vector tile stream",
          "Static map snapshot"
        ]
      },
      "visibility": "Platform service (Shared GIS tier)",
      "suppliedBy": [
        "gis",
        "map_server"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service delivering vector and raster cartographic basemaps and interactive overlays."
      },
      "usedBy": [
        "consult_public",
        "portal_spatial",
        "public_engagement",
        "pubrec_register",
        "pubrec_spatial"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Dynamic cartographic raster and vector tile service rendering base Ordnance Survey maps.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "single_sign_on",
      "label": "Identity & Access Management (IAM / OIDC) Provider",
      "genericTitle": "Single Sign-On Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "ltc",
      "containers": [
        "CMS",
        "PORTAL"
      ],
      "lgam": {
        "layer": "Security",
        "domain": "SEC_IdentityandaccessmanagementIAM",
        "component": "Single sign-on authentication service"
      },
      "views": {
        "container": {
          "label": "Identity & Access Management (IAM / OIDC) Provider",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Federated identity authentication and session-based identity verification.",
      "dmContext": "Authenticates case officers, statutory consultees, and registered portal applicants across services.",
      "detail": {
        "purpose": {
          "summary": "Platform service providing unified authentication credentials across systems.",
          "content": [
            "Issues and validates secure federated identity assertions for authenticated council staff and public users."
          ]
        },
        "functions": {
          "summary": "Authentication assertion exchange and session validation.",
          "items": [
            "Validates OAuth2/OIDC identity assertions and claims.",
            "Enforces multi-factor authentication for administrative casework."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "User authentication credentials",
          "Federated identity provider metadata"
        ],
        "produces": [
          "Verified identity assertion",
          "User session security context",
          "Identity claim attribute set"
        ]
      },
      "visibility": "Platform service (Shared IAM tier)",
      "suppliedBy": [
        "identity_access"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Federated SSO service supporting GOV.UK One Login for applicants and SAML/OIDC for internal officers."
      },
      "usedBy": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-11",
      "specificityGapNote": "Enterprise Single Sign-On (SSO) service federating SAML/OIDC identity for council officers and committee members.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Identity & Access Management (IAM / OIDC) Provider"
    },
    {
      "id": "role_based_access",
      "label": "Role-Based Access Control",
      "genericTitle": "Role-Based Access Control",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Security",
        "domain": "SEC_IdentityandaccessmanagementIAM",
        "component": "Role-based access control service"
      },
      "views": {
        "container": {
          "label": "Role-Based Access Service",
          "showTags": true
        }
      },
      "genericAbility": "Enforces granular authorisation claims, role scopes, and resource permissions.",
      "dmContext": "Restricts access to confidential enforcement files and enforces sign-off authority under schemes of delegation.",
      "detail": {
        "purpose": {
          "summary": "Platform service enforcing permission rules on system operations.",
          "content": [
            "Ensures users can perform only actions permitted by their organisational roles and constitutional delegations."
          ]
        },
        "functions": {
          "summary": "Authorisation claim evaluation and privilege verification.",
          "items": [
            "Restricts access to confidential breach investigation dossiers.",
            "Enforces senior signatory role requirements for issuing decision notices."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Verified identity assertion",
          "Role permission mapping matrix"
        ],
        "produces": [
          "Authorised casework access scope",
          "Officer delegation entitlement",
          "Access authorisation decision"
        ]
      },
      "visibility": "Platform service (Shared IAM tier)",
      "suppliedBy": [
        "audit_ledger",
        "identity_access"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Granular entitlement service enforcing officer delegation thresholds and sensitive file segregation."
      },
      "usedBy": [
        "cms_alloc",
        "cms_assess",
        "cms_committee_fn",
        "cms_determ",
        "cms_reg",
        "cms_workflow",
        "enforce_investigate"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-11",
      "specificityGapNote": "Role-Based Access Control (RBAC) service enforcing officer delegation grades and confidential sensitive-file restrictions.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "doc_storage_indexing",
      "label": "Document & Object Storage Engine",
      "genericTitle": "Document Storage and Indexing Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "ltc",
      "containers": [
        "CMS",
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Documentandrecordsmanagement",
        "component": "Document storage & metadata indexing service"
      },
      "views": {
        "container": {
          "label": "Document & Object Storage Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Stores, versions, indexes, and retrieves binary files and associated technical metadata.",
      "dmContext": "Preserves architectural drawings, decision notices, and environmental statements with statutory retention metadata.",
      "detail": {
        "purpose": {
          "summary": "Platform service providing durable, searchable object storage.",
          "content": [
            "Manages object storage for PDF, CAD, and image attachments with immutable versioning and audit trails."
          ]
        },
        "functions": {
          "summary": "Binary asset persistence, metadata indexing, and URL generation.",
          "items": [
            "Stores statutory planning drawings and reports.",
            "Extracts document metadata and generates pre-signed download URLs."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Casework evidentiary file",
          "Document metadata record"
        ],
        "produces": [
          "Indexed content archive record",
          "Document retrieval handle",
          "Document version history"
        ]
      },
      "visibility": "Platform service (Shared content tier)",
      "suppliedBy": [
        "doc_converter_ocr",
        "doc_mgmt"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service providing secure object persistence, antivirus verification, and metadata indexation."
      },
      "usedBy": [
        "postdec_amendments_fn",
        "cms_appeals",
        "cms_assess",
        "cms_eia_screening",
        "cms_committee_fn",
        "cms_conditions",
        "valid_ack_invalid_fn",
        "portal_preapp_fn",
        "consult_public",
        "consult_statutory",
        "enforce_action",
        "enforce_investigate",
        "portal_forms",
        "rules_check",
        "rules_engine"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Content-addressed binary object store indexing submitted drawings, photos, and legal documents.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "DAT-06",
          "name": "Document and records management",
          "layer": "Data and Information"
        },
        {
          "id": "DAT-07",
          "name": "Enterprise search and data indexing",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "CON-PUBLIC-REGISTER",
        "STD-ODP-SPEC",
        "LEG-GDPR-2018"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Document & Object Storage Engine"
    },
    {
      "id": "malware_scanning",
      "label": "Malware Scanning Service",
      "genericTitle": "Malware Scanning Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "PORTAL",
        "CONSULT"
      ],
      "lgam": {
        "layer": "Security",
        "domain": "SEC_Applicationanddatasecurity",
        "component": "Antivirus & malware scanning service"
      },
      "views": {
        "container": {
          "label": "Malware Scanning Service",
          "showTags": true
        }
      },
      "genericAbility": "Scans uploaded binary files for malicious code, viruses, and payload vulnerabilities.",
      "dmContext": "Guards council and public infrastructure against corrupted or malicious uploads from applicants and consultees.",
      "detail": {
        "purpose": {
          "summary": "Platform service screening inbound attachments for security threats.",
          "content": [
            "Scans files in memory or quarantine storage before they are committed to permanent repositories."
          ]
        },
        "functions": {
          "summary": "Real-time virus and malware signature scanning.",
          "items": [
            "Quarantines infected or suspicious file uploads.",
            "Validates file magic numbers against declared MIME types."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Inbound binary attachment",
          "Submission file stream"
        ],
        "produces": [
          "Malware clearance certificate",
          "Antivirus quarantine report",
          "File sanitisation log"
        ]
      },
      "visibility": "Platform service (Shared security tier)",
      "suppliedBy": [
        "doc_mgmt"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service screening uploaded files for malicious code and embedded threats prior to persistent storage."
      },
      "usedBy": [
        "inbound_messaging",
        "portal_forms",
        "portal_intake"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Perimeter anti-malware pipeline scanning uploaded application attachments before storage.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "SEC-01",
          "name": "Application and data security",
          "layer": "Security"
        },
        {
          "id": "SEC-07",
          "name": "Vulnerability and threat management",
          "layer": "Security"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "rate_limited_api_ingestion",
      "label": "Rate-Limited API Ingestion Service",
      "genericTitle": "Rate-Limited API Ingestion Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "PORTAL",
        "PUBREC"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "INT_APImanagementandgateways",
        "component": "Rate-limited API ingestion service"
      },
      "views": {
        "container": {
          "label": "API Ingestion Service",
          "showTags": true
        }
      },
      "genericAbility": "Enforces API throttling, mutual TLS termination, schema validation, and traffic rate limiting.",
      "dmContext": "Safely ingests high-volume planning application packages and public API requests from national submission portals.",
      "detail": {
        "purpose": {
          "summary": "Platform service protecting internal services from traffic overload.",
          "content": [
            "Applies traffic throttling rate limits, TLS termination, and inbound request schema validation."
          ]
        },
        "functions": {
          "summary": "Reverse proxy routing and API quota enforcement.",
          "items": [
            "Terminates mTLS connections from national submission platforms.",
            "Enforces per-client rate limits on public register search endpoints."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Inbound application submission payload",
          "External API transaction request"
        ],
        "produces": [
          "Ingested submission transaction",
          "Rate-limit compliance response",
          "API traffic metric"
        ]
      },
      "visibility": "Platform service (Shared perimeter tier)",
      "suppliedBy": [
        "api_gateway",
        "event_broker",
        "integration_platform"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service throttling inbound API submissions to prevent system overload while logging structured receipts."
      },
      "usedBy": [
        "inbound_messaging",
        "portal_fees",
        "portal_intake",
        "pubrec_data"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Protective gateway throttling and authenticating machine-to-machine application filings from third-party submission portals.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "INT-01",
          "name": "API management and gateways",
          "layer": "Integration"
        },
        {
          "id": "SEC-01",
          "name": "Application and data security",
          "layer": "Security"
        }
      ],
      "constraintIds": [
        "CON-PORTAL-LOCKIN"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "search_indexing",
      "label": "Full-Text & Spatial Search Index",
      "genericTitle": "Search Indexing Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "ltc",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Enterprisesearchanddataindexing",
        "component": "Full-text & faceted search indexing service"
      },
      "views": {
        "container": {
          "label": "Full-Text & Spatial Search Index",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "genericAbility": "Maintains inverted full-text and geospatial search indices for high-throughput querying.",
      "dmContext": "Powers rapid text and location-based discovery across historical planning registers and spatial applications.",
      "detail": {
        "purpose": {
          "summary": "Platform service enabling fast search across text and spatial attributes.",
          "content": [
            "Maintains distributed inverted indices over application descriptions, addresses, and geographic footprints."
          ]
        },
        "functions": {
          "summary": "Inverted index creation and spatial search execution.",
          "items": [
            "Indexes planning decision notices and officer reports.",
            "Executes radial distance and address fuzzy-search queries."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Planning public register record",
          "Casework metadata index document"
        ],
        "produces": [
          "Searchable register index entry",
          "Faceted search result set",
          "Full-text search query response"
        ]
      },
      "visibility": "Platform service (Shared search tier)",
      "suppliedBy": [
        "search_public_access"
      ],
      "reuseCategory": "Candidate reusable · Implementation hypothesis",
      "reuse": {
        "category": "Implementation hypothesis",
        "reason": "Platform service indexing case metadata, addresses, and full-text documents for fast public search."
      },
      "usedBy": [
        "public_engagement",
        "pubrec_register"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Real-time inverted search indexer processing application metadata, descriptions, and addresses.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "DAT-07",
          "name": "Enterprise search and data indexing",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "CON-PUBLIC-REGISTER",
        "STD-ODP-SPEC",
        "LEG-GDPR-2018"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Full-Text & Spatial Search Index"
    },
    {
      "id": "message_delivery",
      "label": "Message Delivery Service",
      "genericTitle": "Message Delivery Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "CMS",
        "CONSULT"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Messaging",
        "component": "Multi-channel message delivery service"
      },
      "views": {
        "container": {
          "label": "Message Delivery Service",
          "showTags": true
        }
      },
      "genericAbility": "Reliable multi-channel transmission of transactional email, SMS, and postal mail.",
      "dmContext": "Delivers statutory neighbour notices, acknowledgement emails, and formal decision notifications.",
      "detail": {
        "purpose": {
          "summary": "Platform service managing reliable outbound message dispatch across channels.",
          "content": [
            "Queues and dispatches outbound messages, monitors deliverability, and handles bounce notifications."
          ]
        },
        "functions": {
          "summary": "Transactional message routing and delivery tracking.",
          "items": [
            "Dispatches email notifications to applicants and statutory consultees.",
            "Routes postal letters to hybrid mail print queues."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Notice dispatch instruction",
          "Recipient contact routing profile"
        ],
        "produces": [
          "Proof of notice delivery",
          "Notice dispatch audit log",
          "Multi-channel delivery status report"
        ]
      },
      "visibility": "Platform service (Shared communications tier)",
      "suppliedBy": [
        "messaging_gateway"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service abstracting message dispatch across GOV.UK Notify, email SMTP, SMS gateways, and print vendors."
      },
      "usedBy": [
        "valid_ack_invalid_fn",
        "cms_workflow",
        "consult_statutory",
        "enforce_action",
        "notify_dispatch"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Transactional delivery service managing SMTP relay, SMS gateway dispatch, and postal print spooling.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CAP-03",
          "name": "Email",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-07",
          "name": "Messaging",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "TIME-CONSULT-21D"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "card_payment_authorisation",
      "label": "Card Payment Authorisation Service",
      "genericTitle": "Card Payment Authorisation Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "PORTAL",
        "CMS"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Payments",
        "component": "Card payment authorisation & settlement service"
      },
      "views": {
        "container": {
          "label": "Payment Authorisation Service",
          "showTags": true
        }
      },
      "genericAbility": "Authorises online debit and credit card transactions with PCI-DSS compliance.",
      "dmContext": "Secures online planning application fee settlement and discharge fee transactions.",
      "detail": {
        "purpose": {
          "summary": "Platform service handling real-time payment network authorisations.",
          "content": [
            "Interfaces with acquiring banks and card networks to authorise payments without exposing sensitive cardholder data."
          ]
        },
        "functions": {
          "summary": "Card payment authorisation and settlement.",
          "items": [
            "Generates PCI-compliant payment session authorisations.",
            "Reconciles settlement batches against council bank accounts."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Payment charge instruction",
          "Cardholder checkout session"
        ],
        "produces": [
          "Proof of payment",
          "Settlement reconciliation record",
          "Card payment authorisation receipt"
        ]
      },
      "visibility": "Platform service (Shared financial tier)",
      "suppliedBy": [
        "payment_gateway"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service processing credit/debit card authorisations, refunds, and financial ledger settlement reconciliation."
      },
      "usedBy": [
        "cms_payment",
        "portal_fees"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Merchant authorisation pipeline communicating with credit/debit card settlement networks.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "CP-03"
      ],
      "lgamNodes": [
        {
          "id": "CAP-06",
          "name": "Payments",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-FEES-2012"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "analytical_query",
      "label": "Analytical Query Service",
      "genericTitle": "Analytical Query Service",
      "type": "reusable",
      "elementKind": "Platform service",
      "entityType": "platformService",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Businessintelligenceandanalytics",
        "component": "Analytical aggregation & OLAP query service"
      },
      "views": {
        "container": {
          "label": "Analytical Query Service",
          "showTags": true
        }
      },
      "genericAbility": "Executes aggregated statistical queries and analytical report extraction across longitudinal data.",
      "dmContext": "Aggregates determination timeliness and generates quarterly statutory PS1/PS2 returns.",
      "detail": {
        "purpose": {
          "summary": "Platform service computing aggregate performance metrics over historical casework.",
          "content": [
            "Runs analytical OLAP queries across millions of historical planning case timestamps and decision records."
          ]
        },
        "functions": {
          "summary": "Longitudinal data aggregation and statistical reporting.",
          "items": [
            "Computes percentage of decisions made within statutory timescales.",
            "Generates quarterly statutory returns for central government."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Casework event history log",
          "Statutory clock milestone record"
        ],
        "produces": [
          "Statutory performance metric (PS1/PS2)",
          "Casework analytics aggregation",
          "Departmental performance dashboard dataset"
        ]
      },
      "visibility": "Platform service (Shared reporting tier)",
      "suppliedBy": [
        "bi_reporting",
        "data_pipeline"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Platform service executing read-only analytical aggregations across historic and operational casework records."
      },
      "usedBy": [
        "cms_obligations_fn",
        "pubrec_data",
        "pubrec_reporting"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "OLAP query service executing complex aggregations for statutory government returns and departmental KPI dashboards.",
      "lifecycleStage": "S10 Record and report",
      "dmProcessIds": [
        "CP-18"
      ],
      "lgamNodes": [
        {
          "id": "DAT-01",
          "name": "Business intelligence and analytics",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "CON-PUBLIC-REGISTER",
        "STD-ODP-SPEC",
        "LEG-GDPR-2018"
      ],
      "exchangeIds": [
        "EX-12"
      ]
    },
    {
      "id": "cms_appeals",
      "label": "Planning Appeals & PINS Dossier",
      "genericTitle": "Planning Appeals Dossier",
      "type": "lac",
      "entityType": "lac",
      "elementKind": "Technology capability",
      "containers": [],
      "enables": [
        "spur_appeals"
      ],
      "stages": [
        5,
        6
      ],
      "spurs": [
        "appeals"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "FG_Planninganddevelopment",
        "component": "Appeals & PINS dossier management"
      },
      "deployedOnto": [
        "data_pipeline",
        "workflow_orchestrator"
      ],
      "usesPlatformServices": [
        "doc_storage_indexing",
        "open_data_syndication_service",
        "statutory_clock_service"
      ],
      "parameterisedBy": [
        "cms_policy_rules"
      ],
      "reuseCategory": "Domain-specific",
      "reuse": {
        "category": "Domain-specific",
        "reason": "Planning Inspectorate (PINS) Section 78 appeal procedures, questionnaires, and hearing dossiers."
      },
      "genericAbility": "Assembles statutory appeal dossiers, generates PINS questionnaires, and tracks Inspectorate determination timetables.",
      "dmContext": "Coordinates Council defense against s.78 planning appeals (written reps, hearings, public inquiries), compiling rule 6 exhibits and witness proofs.",
      "dataContract": {
        "consumes": [
          "PINS appeal notification",
          "Original planning case file"
        ],
        "produces": [
          "LPA appeal questionnaire bundle",
          "Council appeal statement of case"
        ]
      },
      "occurrences": [
        {
          "stage": 6,
          "branch": "appeals",
          "title": "Planning appeal dossier compilation",
          "context": "Compiles evidence bundle and submits statutory questionnaire to PINS within statutory deadline.",
          "referenceData": [
            "cms_policy_rules"
          ],
          "creates": [
            "LPA appeal questionnaire bundle"
          ],
          "reads": [
            "PINS appeal notification"
          ]
        }
      ],
      "statutoryClock": "Strict PINS procedural deadlines (typically 1 to 5 weeks for questionnaire and statements)",
      "visibility": "Appeals officers and Planning Inspectorate",
      "commonality": "Specific",
      "differenceId": "D-14",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-14: Planning appeals and PINS dossier compilation engine managing appellate submissions.",
      "lifecycleStage": "S09 Review and appeal",
      "dmProcessIds": [
        "DM-P17",
        "DM-09-01",
        "CP-15"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "INT-04",
          "name": "File transfer management",
          "layer": "Integration"
        }
      ],
      "servedBy": [
        {
          "id": "data_pipeline",
          "label": "Data Integration Pipeline"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow Orchestrator"
        }
      ],
      "servedByLtcs": [
        "data_pipeline",
        "workflow_orchestrator"
      ],
      "constraintIds": [
        "LEG-TCPA-1990"
      ],
      "exchangeIds": [
        "EX-11"
      ],
      "views": {
        "container": {
          "visible": false
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "event_broker",
      "label": "Event Broker and Streaming Bus",
      "genericTitle": "Event Broker and Streaming Bus",
      "type": "ltc",
      "entityType": "ltc",
      "elementKind": "Logical component",
      "containers": [
        "CMS",
        "INT_PLATFORM"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "INT_Eventdrivenandstreamingintegration",
        "component": "Enterprise event broker"
      },
      "technicalProfile": {
        "architecturalRole": "Asynchronous Event Distribution Tier",
        "operatingProfile": "High-throughput publish-subscribe message broker with persistent topic logs and consumer group tracking",
        "boundary": "Decouples casework state machines from auxiliary downstream consumers (notifications, audit, syndication)",
        "platformEnvironment": "Distributed Event Streaming Platform / Message Broker"
      },
      "supplies": [
        "open_data_syndication_service",
        "rate_limited_api_ingestion"
      ],
      "partOf": [
        "integration_platform"
      ],
      "supports": [],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Event-driven integration broker is an established enterprise technology class shared across all municipal digital services."
      },
      "dataContract": {
        "consumes": [
          "Casework lifecycle transition event",
          "Public representation submission event"
        ],
        "produces": [
          "Durable topic event record",
          "Consumer group delivery receipt"
        ]
      },
      "visibility": "Internal infrastructure",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Event-driven streaming backbone distributing application lifecycle events across council subdomains.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "INT-03",
          "name": "Event-driven and streaming integration",
          "layer": "Integration"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "doc_converter_ocr",
      "label": "OCR, NLP & Document Redaction Engine",
      "genericTitle": "Document Conversion and OCR Engine",
      "type": "ltc",
      "entityType": "ltc",
      "elementKind": "Logical component",
      "containers": [
        "CMS",
        "DOC_STORE"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Documentandrecordsmanagement",
        "component": "Document conversion and OCR engine"
      },
      "technicalProfile": {
        "architecturalRole": "Document Transformation & Text Extraction Layer",
        "operatingProfile": "Asynchronous batch rendering pipeline converting CAD/TIFF/DOCX to PDF/A with optical character recognition",
        "boundary": "Media normalization boundary standardizing disparate applicant files into long-term preservation formats",
        "platformEnvironment": "Enterprise Document Conversion & Text Recognition Runtime"
      },
      "supplies": [
        "doc_storage_indexing",
        "pii_redaction_service"
      ],
      "supports": [
        "consult_moderation"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "PDF conversion, PDF/A archiving, and OCR processing is a common technology class used across council record-keeping systems."
      },
      "dataContract": {
        "consumes": [
          "Raw applicant plan upload",
          "Scanned historical drawing"
        ],
        "produces": [
          "Standardised PDF-A archival document",
          "Extracted full-text transcript"
        ]
      },
      "visibility": "Internal infrastructure",
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "High-throughput document conversion, raster OCR, and accessible PDF/A generation service.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "FT-AI-03",
          "name": "Generative AI",
          "layer": "Foundational Technology"
        },
        {
          "id": "DAT-06",
          "name": "Document and records management",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "OCR, NLP & Document Redaction Engine",
      "views": {
        "container": {
          "label": "OCR, NLP & Document Redaction Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "geoprocessing_engine",
      "label": "Spatial Database & Geoprocessing Engine",
      "genericTitle": "Geoprocessing and Spatial Analysis Engine",
      "type": "ltc",
      "entityType": "ltc",
      "elementKind": "Logical component",
      "containers": [
        "GIS"
      ],
      "lgam": {
        "layer": "Corporate Areas",
        "domain": "FG_GIS",
        "component": "Geoprocessing & spatial analysis engine"
      },
      "technicalProfile": {
        "architecturalRole": "Topological Analysis & Geometric Calculation Tier",
        "operatingProfile": "Compute-intensive vector geometry processing, polygon buffering, and multi-layer intersection calculation",
        "boundary": "Spatial compute core executing spatial constraints algorithms on site boundaries and constraint datasets",
        "platformEnvironment": "GIS Geoprocessing Runtime & Spatial Analytics Server"
      },
      "supplies": [
        "spatial_query"
      ],
      "partOf": [
        "gis"
      ],
      "supports": [],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Spatial analysis and buffering algorithms are common corporate GIS capabilities shared across planning, highways, and environmental services."
      },
      "dataContract": {
        "consumes": [
          "Development site polygon",
          "Statutory designation layers"
        ],
        "produces": [
          "Calculated constraint buffer polygon",
          "Topological intersection report"
        ]
      },
      "visibility": "Internal infrastructure",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Spatial topology engine calculating geometric buffers, spatial intersections, and polygon centroid derivations.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "STD-UPRN-BS7666",
        "CON-OFFLINE-FIELD"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Spatial Database & Geoprocessing Engine",
      "views": {
        "container": {
          "label": "Spatial Database & Geoprocessing Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "job_scheduler",
      "label": "Job & Clock Scheduler",
      "genericTitle": "Scheduled Task and Clock Runner",
      "type": "ltc",
      "entityType": "ltc",
      "elementKind": "Logical component",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Enterprise job scheduler"
      },
      "technicalProfile": {
        "architecturalRole": "Temporal Orchestration & Clock Management Engine",
        "operatingProfile": "High-precision distributed cron runner evaluating statutory deadlines, expiry countdowns, and batch triggers",
        "boundary": "Temporal boundary managing scheduled state transitions independent of active user sessions",
        "platformEnvironment": "Distributed Job Scheduler & Workflow Timer Engine"
      },
      "supplies": [
        "statutory_clock_service"
      ],
      "supports": [
        "cms_workflow"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Automated schedule execution, SLA tracking timers, and recurring batch triggers are standard enterprise runtime capabilities."
      },
      "dataContract": {
        "consumes": [
          "Statutory deadline timer definition",
          "Scheduled job trigger schedule"
        ],
        "produces": [
          "Clock expiry trigger notification",
          "Scheduled batch execution log"
        ]
      },
      "visibility": "Internal infrastructure",
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Scheduled cron and task runner triggering daily statutory clock evaluations and deadline alerts.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        },
        {
          "id": "FT-IH-01",
          "name": "Compute, storage, and network services",
          "layer": "Foundational Technology"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Job & Clock Scheduler",
      "views": {
        "container": {
          "label": "Job & Clock Scheduler",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "audit_ledger",
      "label": "Cryptographic Audit & Compliance Log",
      "genericTitle": "Immutable Audit and Compliance Ledger",
      "type": "ltc",
      "entityType": "ltc",
      "elementKind": "Logical component",
      "containers": [
        "CMS",
        "SECURITY"
      ],
      "lgam": {
        "layer": "Security",
        "domain": "SEC_Applicationanddatasecurity",
        "component": "Immutable audit ledger"
      },
      "technicalProfile": {
        "architecturalRole": "Non-Repudiation & Evidentiary Logging Tier",
        "operatingProfile": "Write-once append-only tamper-evident event store with verifiable non-repudiation",
        "boundary": "Forensic security boundary providing court-admissible audit trails for statutory decisions and member actions",
        "platformEnvironment": "Immutable Audit Log Store / Compliance Ledger"
      },
      "supplies": [
        "role_based_access"
      ],
      "supports": [],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Tamper-evident audit logging is an established security architecture capability required across statutory and financial domains."
      },
      "dataContract": {
        "consumes": [
          "Statutory decision action",
          "Officer authorization event"
        ],
        "produces": [
          "Immutable audit entry record",
          "Tamper-evident verification hash"
        ]
      },
      "visibility": "Security administration",
      "partOf": [],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Tamper-evident statutory audit trail logging every officer determination, document upload, and governance sign-off.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "SEC-01",
          "name": "Application and data security",
          "layer": "Security"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Cryptographic Audit & Compliance Log",
      "views": {
        "container": {
          "label": "Cryptographic Audit & Compliance Log",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "address_lookup_service",
      "label": "UPRN and Address Lookup Service",
      "genericTitle": "UPRN and Address Lookup Service",
      "type": "platformService",
      "entityType": "platformService",
      "elementKind": "Platform service",
      "containers": [
        "GIS",
        "DATA"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Geospatialdata",
        "component": "UPRN & gazetteer address service"
      },
      "supplies": [],
      "suppliedBy": [
        "gis",
        "spatial_database"
      ],
      "usedBy": [
        "pubrec_handover_fn",
        "portal_preapp_fn",
        "cms_reg",
        "portal_intake",
        "portal_spatial",
        "pubrec_spatial"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Standard national address matching against the Local Land and Property Gazetteer (LLPG) and Ordnance Survey AddressBase."
      },
      "dataContract": {
        "consumes": [
          "Raw applicant address string",
          "Geographic point coordinate"
        ],
        "produces": [
          "Standardised UPRN record",
          "Official gazetteer address record"
        ]
      },
      "visibility": "Enterprise technical service",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Authoritative national address lookup service resolving property descriptions to standard UPRN / USRN identifiers.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "STD-UPRN-BS7666"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "pii_redaction_service",
      "label": "Automated PII Redaction Service",
      "genericTitle": "Automated PII Redaction Service",
      "type": "platformService",
      "entityType": "platformService",
      "elementKind": "Platform service",
      "containers": [
        "DOC_STORE",
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "DAT_Documentandrecordsmanagement",
        "component": "Automated PII redaction service"
      },
      "supplies": [],
      "suppliedBy": [
        "doc_converter_ocr",
        "doc_mgmt"
      ],
      "usedBy": [
        "cms_committee_fn",
        "consult_public",
        "public_engagement",
        "pubrec_register"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "GDPR compliance redaction of personal signatures, phone numbers, and email addresses prior to public publishing."
      },
      "dataContract": {
        "consumes": [
          "Unredacted public consultation representation",
          "Applicant application form"
        ],
        "produces": [
          "Redacted public register document",
          "PII redaction verification log"
        ]
      },
      "visibility": "Enterprise technical service",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-06",
      "specificityGapNote": "Automated computer vision and NLP service detecting and redacting signatures, telephone numbers, and email addresses.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P08",
        "DM-04-04"
      ],
      "lgamNodes": [
        {
          "id": "SEC-01",
          "name": "Application and data security",
          "layer": "Security"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "FT-AI-03",
          "name": "Generative AI",
          "layer": "Foundational Technology"
        }
      ],
      "constraintIds": [
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT"
      ],
      "exchangeIds": [
        "EX-03"
      ]
    },
    {
      "id": "statutory_clock_service",
      "label": "Statutory Clock and SLA Escalation Service",
      "genericTitle": "Statutory Clock and SLA Escalation Service",
      "type": "platformService",
      "entityType": "platformService",
      "elementKind": "Platform service",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Cap_Workflow",
        "component": "Statutory clock & SLA service"
      },
      "supplies": [],
      "suppliedBy": [
        "job_scheduler",
        "workflow_orchestrator"
      ],
      "usedBy": [
        "postdec_amendments_fn",
        "cms_appeals",
        "cms_conditions",
        "valid_ack_invalid_fn",
        "portal_preapp_fn",
        "cms_reg",
        "cms_obligations_fn",
        "cms_workflow",
        "consult_statutory"
      ],
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "reuse": {
        "category": "Pattern",
        "reason": "Statutory countdown clock tracking with procedural pauses, extension of time agreements, and escalation alerts."
      },
      "dataContract": {
        "consumes": [
          "Validated application date",
          "Statutory clock pause order",
          "Agreed extension of time record"
        ],
        "produces": [
          "Statutory target determination date",
          "SLA escalation warning trigger"
        ]
      },
      "visibility": "Enterprise technical service",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-05",
      "specificityGapNote": "Day-accurate statutory calendar engine enforcing 8/13/16-week determination targets, bank holidays, and clock pause triggers.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00",
        "CP-09"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "TIME-DMPO-8-13-16W",
        "TIME-GUARANTEE-26W",
        "TIME-DOC-8W-S96A-28D",
        "TIME-ENF-10Y"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "open_data_syndication_service",
      "label": "National Open Data Syndication Service",
      "genericTitle": "National Open Data Syndication Service",
      "type": "platformService",
      "entityType": "platformService",
      "elementKind": "Platform service",
      "containers": [
        "PUBREC",
        "INTEGRATION"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "INT_DataintegrationandpipelinesETLELT",
        "component": "National open data syndication service"
      },
      "supplies": [],
      "suppliedBy": [
        "data_pipeline",
        "event_broker",
        "integration_platform"
      ],
      "usedBy": [
        "cms_appeals",
        "pubrec_handover_fn",
        "pubrec_data",
        "pubrec_register"
      ],
      "reuseCategory": "Candidate reusable · Implementation hypothesis",
      "reuse": {
        "category": "Implementation hypothesis",
        "reason": "Automated syndication of planning data to MHCLG Planning Data platform under Levelling-up and Regeneration Act 2023."
      },
      "dataContract": {
        "consumes": [
          "Authoritative decision notice record",
          "Public register planning entry"
        ],
        "produces": [
          "National planning data specification payload",
          "Open data API syndication feed"
        ]
      },
      "visibility": "Enterprise technical service",
      "commonality": "Shared [DM/PP]",
      "differenceId": "D-10",
      "specificityGapId": "G-09",
      "specificityGapNote": "Automated syndication microservice formatting local planning register data to national MHCLG open data standards.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-06-05",
        "CP-17"
      ],
      "lgamNodes": [
        {
          "id": "INT-02",
          "name": "Data integration and pipelines (ETL/ELT)",
          "layer": "Integration"
        }
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "STD-ODP-SPEC"
      ],
      "exchangeIds": [
        "EX-10"
      ]
    },
    {
      "id": "integration_platform",
      "label": "Enterprise Integration and API Platform Archetype",
      "genericTitle": "Enterprise Integration and API Platform Archetype",
      "type": "platform",
      "entityType": "platform",
      "elementKind": "Platform",
      "containers": [
        "INT_PLATFORM"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "INT_APImanagementandgateways",
        "component": "Enterprise integration platform"
      },
      "technicalProfile": {
        "architecturalRole": "Enterprise Integration & Connectivity Runtime",
        "operatingProfile": "Composite middleware archetype unifying reverse proxy ingress, publish-subscribe event routing, and batch ETL pipelines",
        "boundary": "Cross-cutting council communication spine mediating internal and external digital exchanges",
        "platformEnvironment": "Enterprise Integration Platform as a Service (iPaaS) / Unified Integration Suite"
      },
      "combines": [
        "api_gateway",
        "data_pipeline",
        "event_broker"
      ],
      "supplies": [
        "open_data_syndication_service",
        "rate_limited_api_ingestion"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "reuse": {
        "category": "Common",
        "reason": "Unified enterprise integration platform combines API gateway, message broker, and batch data pipeline into a cohesive architectural archetype."
      },
      "dataContract": {
        "consumes": [
          "External inbound API payload",
          "Cross-system synchronization event"
        ],
        "produces": [
          "Mediated internal service request",
          "Syndicated open data extract"
        ]
      },
      "visibility": "Enterprise platform archetype",
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Enterprise integration platform composite combining API gateway, message broker, and ETL pipelines.",
      "lifecycleStage": "S00 Run the service",
      "dmProcessIds": [
        "CP-00"
      ],
      "lgamNodes": [
        {
          "id": "INT-01",
          "name": "API management and gateways",
          "layer": "Integration"
        },
        {
          "id": "INT-02",
          "name": "Data integration and pipelines (ETL/ELT)",
          "layer": "Integration"
        }
      ],
      "constraintIds": [
        "LEG-LLCA-1975",
        "STD-HMLR-LLC"
      ],
      "exchangeIds": [
        "EX-08"
      ]
    },
    {
      "id": "portal_boundary_screen",
      "label": "Screen Site Constraints & Red-Line Boundary",
      "genericTitle": "Spatial Boundary Screening",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PORTAL"
      ],
      "advancesStage": "stage_1_submission",
      "servedByLacs": [
        "portal_spatial"
      ],
      "dmContext": "Interactive map screening validating site red-line boundaries against constraints prior to formal application submission.",
      "detail": {
        "purpose": {
          "summary": "Applicant draws or uploads site boundary; system executes real-time spatial constraint screening",
          "content": [
            "Enables prospective applicants to draw red-line boundaries and verify constraints (conservation areas, flood zones, listed building curtilages) before formal submission."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Site boundary coordinates",
          "National constraint layers"
        ],
        "produces": [
          "Validated red-line polygon",
          "Constraint intersection report"
        ]
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-10",
      "specificityGapNote": "Interactive map screening validating site red-line boundaries against corporate GIS layers and statutory constraint buffers prior to application assembly.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P03",
        "DM-02-01",
        "CP-02"
      ],
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "STD-UPRN-BS7666"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Screen Site Constraints & Red-Line Boundary",
      "views": {
        "container": {
          "label": "Screen Site Constraints & Red-Line Boundary",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Screen constraints & boundary",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "geoprocessing_engine",
        "map_server"
      ],
      "servedByLtcs": [
        "geoprocessing_engine",
        "map_server"
      ]
    },
    {
      "id": "portal_formulate",
      "label": "Assemble Application & Supporting Plans",
      "genericTitle": "Form & Evidence Assembly",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PORTAL"
      ],
      "advancesStage": "stage_1_submission",
      "servedByLacs": [
        "portal_forms",
        "portal_citizen_id"
      ],
      "dmContext": "Applicant completes dynamic questions, provides ownership declarations (Certificates A–D), and uploads mandatory statutory evidence.",
      "detail": {
        "purpose": {
          "summary": "Dynamic questionnaire completion and document evidence uploads",
          "content": [
            "Assembles mandatory statements, plans, and certificates tailored to proposal type and site constraints."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Applicant particulars",
          "Proposal specifications"
        ],
        "produces": [
          "Assembled application package",
          "Ownership certificate declaration"
        ]
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Assembles national 1App data payload, mandatory ownership certificates, and supporting technical documents according to proposal type.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P03",
        "DM-02-01",
        "DM-02-03",
        "CP-02"
      ],
      "lgamNodes": [
        {
          "id": "CAP-04",
          "name": "Forms",
          "layer": "Capabilities"
        },
        {
          "id": "DAT-06",
          "name": "Document and records management",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "STD-1APP",
        "CON-PORTAL-LOCKIN"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Assemble Application & Supporting Plans",
      "views": {
        "container": {
          "label": "Assemble Application & Supporting Plans",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Assemble application",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "form_builder",
        "single_sign_on"
      ],
      "servedByLtcs": [
        "form_builder",
        "single_sign_on"
      ]
    },
    {
      "id": "portal_fee_settle",
      "label": "Calculate & Settle Statutory Fee",
      "genericTitle": "Fee Calculation & Payment Settlement",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PORTAL"
      ],
      "advancesStage": "stage_1_submission",
      "servedByLacs": [
        "portal_fees",
        "cms_payment"
      ],
      "dmContext": "Computes statutory planning fees and reconciles financial transaction receipts prior to gatekeeping handoff.",
      "detail": {
        "purpose": {
          "summary": "Statutory planning fee calculation and online payment reconciliation",
          "content": [
            "Evaluates proposal floor space and site area to determine statutory fee, executes online payment, and generates proof of payment."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Proposal area and floor space",
          "Fee charging schedule"
        ],
        "produces": [
          "Statutory fee assessment",
          "Payment transaction receipt"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": "D-02",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-02: Evaluates complex statutory fee schedules under national fee regulations and settles payment before gatekeeping intake.",
      "lifecycleStage": "S02 Submit and initiate",
      "dmProcessIds": [
        "DM-P04",
        "DM-02-02",
        "CP-03"
      ],
      "lgamNodes": [
        {
          "id": "CAP-06",
          "name": "Payments",
          "layer": "Capabilities"
        },
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-FEES-2012",
        "RULE-FEE-2012"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Calculate & Settle Statutory Fee",
      "views": {
        "container": {
          "label": "Calculate & Settle Statutory Fee",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Calculate & settle fee",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "rules_engine_ltc",
        "payment_gateway"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "payment_gateway"
      ]
    },
    {
      "id": "valid_invalid_mgmt_fn",
      "label": "Invalidation Notification & Remediation",
      "genericTitle": "Invalidation Handling & Remediation",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [],
      "advancesStage": "stage_2_validation",
      "servedByLacs": [
        "valid_invalid_mgmt",
        "cms_workflow"
      ],
      "dmContext": "Issues statutory invalidation notice detailing missing materials, halts statutory clock, and tracks applicant remediation resubmission.",
      "detail": {
        "purpose": {
          "summary": "Invalidation notice issuance and remediation management",
          "content": [
            "Notifies applicant of validation defects, manages 21-day correction window, and re-checks resubmissions."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Validation defect schedule",
          "Applicant remediation documents"
        ],
        "produces": [
          "Invalidation notice",
          "Statutory clock suspension notice"
        ]
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Issues statutory invalidation notice articulating missing particulars with 21-day clock and manages remediation resubmissions.",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "DM-P05",
        "DM-03-04",
        "CP-04"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-03",
          "name": "Email",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "RULE-VAL-LIST"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "views": {
        "container": {
          "visible": false
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "consult_moderation_fn",
      "label": "Redact PII & Publish Representations",
      "genericTitle": "Public Comment Redaction & Moderation",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "CONSULT"
      ],
      "advancesStage": "stage_3_consultation",
      "servedByLacs": [
        "consult_moderation",
        "portal_forms"
      ],
      "dmContext": "Redacts personally identifiable information (PII) and screens defamatory remarks before representations are placed on the statutory register.",
      "detail": {
        "purpose": {
          "summary": "Automated and officer redaction of PII and defamatory material",
          "content": [
            "Applies UK GDPR PII redaction and keyword screening to representations before case file entry."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Public comment submission",
          "PII redaction rules"
        ],
        "produces": [
          "Redacted public representation",
          "Moderation log"
        ]
      },
      "commonality": "Shared [DM/PP]",
      "differenceId": null,
      "specificityGapId": "G-06",
      "specificityGapNote": "Automated entity extraction pipeline stripping signatures, phone numbers, and email addresses from public comments and screening defamation.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P08",
        "DM-04-04"
      ],
      "lgamNodes": [
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "SEC-01",
          "name": "Application and data security",
          "layer": "Security"
        },
        {
          "id": "FT-AI-03",
          "name": "Generative AI",
          "layer": "Foundational Technology"
        }
      ],
      "constraintIds": [
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT"
      ],
      "exchangeIds": [
        "EX-03"
      ],
      "title": "Redact PII & Publish Representations",
      "views": {
        "container": {
          "label": "Redact PII & Publish Representations",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Redact PII & publish",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "doc_converter_ocr",
        "doc_storage_indexing"
      ],
      "servedByLtcs": [
        "doc_converter_ocr",
        "doc_storage_indexing"
      ]
    },
    {
      "id": "cms_eia_screening",
      "label": "Assess Environmental Impact & Biodiversity Net Gain",
      "genericTitle": "Environmental Screening & Scoping",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "CMS"
      ],
      "views": {
        "container": {
          "label": "Assess Environmental Impact & Biodiversity Net Gain",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Assess EIA & BNG",
          "showTags": false,
          "visible": true
        }
      },
      "advancesStage": "stage_4_assessment",
      "servedByLacs": [
        "cms_eia_manager",
        "cms_workflow"
      ],
      "dmContext": "Evaluates major or sensitive applications against EIA Regulations 2017 Schedule 1/2 thresholds and issues formal screening opinions.",
      "detail": {
        "purpose": {
          "summary": "Formal statutory environmental impact screening and scoping",
          "content": [
            "Determines whether development requires formal Environmental Statement within 3-week statutory window."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Environmental assessment particulars",
          "EIA Schedule 1/2 thresholds"
        ],
        "produces": [
          "Formal EIA screening opinion",
          "Environmental scoping directions"
        ]
      },
      "commonality": "Specific",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Evaluates proposals against EIA Regulations Schedule 1 and Schedule 2 thresholds to issue legally binding Screening or Scoping Opinions.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P23",
        "DM-05-02"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-PCPA-2004"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Assess Environmental Impact & Biodiversity Net Gain",
      "deployedOnto": [
        "rules_engine_ltc",
        "geoprocessing_engine"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "geoprocessing_engine"
      ]
    },
    {
      "id": "cms_bng_appraisal",
      "label": "Biodiversity Net Gain Calculation Audit",
      "genericTitle": "Biodiversity Metric & Gain Plan Audit",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [],
      "advancesStage": "stage_4_assessment",
      "servedByLacs": [
        "cms_bng_manager",
        "cms_workflow"
      ],
      "dmContext": "Audits statutory Defra Metric calculations ensuring mandatory 10% biodiversity net gain uplift and approves Biodiversity Gain Plans.",
      "detail": {
        "purpose": {
          "summary": "Statutory biodiversity net gain evaluation and covenant auditing",
          "content": [
            "Verifies 10% ecological uplift metric and monitors on-site/off-site habitat commitments."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Statutory biodiversity metric spreadsheet",
          "Proposed landscaping plan"
        ],
        "produces": [
          "Biodiversity gain audit certificate",
          "Habitat unit monitoring ledger"
        ]
      },
      "commonality": "Specific",
      "differenceId": "D-03",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-03: Audits statutory Defra 10% Biodiversity Net Gain metric calculation sheets, habitat management plans, and national credit registrations.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P23",
        "DM-05-04"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-PCPA-2004",
        "LEG-ENV-2021",
        "STD-BNG-METRIC",
        "RULE-BNG-10PCT"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "views": {
        "container": {
          "visible": false
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "cms_obligations_fn",
      "label": "Negotiate S106 Heads of Terms & CIL Liability",
      "genericTitle": "Developer Obligations & CIL Assessment",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "CMS"
      ],
      "views": {
        "container": {
          "label": "Negotiate S106 Heads of Terms & CIL Liability",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Negotiate S106 & CIL",
          "showTags": false,
          "visible": true
        }
      },
      "advancesStage": "stage_4_assessment",
      "servedByLacs": [
        "cms_dev_obligations",
        "cms_workflow"
      ],
      "dmContext": "Negotiates Section 106 legal deeds (affordable housing, infrastructure) and computes Community Infrastructure Levy liabilities.",
      "detail": {
        "purpose": {
          "summary": "Formulating Section 106 legal covenants and calculating CIL tariffs",
          "content": [
            "Secures infrastructure developer contributions and verifies legal deeds prior to decision release."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Draft Section 106 heads of terms",
          "GIA floor space schedule"
        ],
        "produces": [
          "Signed Section 106 planning deed",
          "CIL liability notice"
        ]
      },
      "commonality": "Shared [DM/PP]",
      "differenceId": "D-03",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-03: Section 106 bilateral planning obligations, affordable housing tenure splits, and Community Infrastructure Levy (CIL) tariff liabilities.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P24",
        "DM-05-04",
        "DM-06-03"
      ],
      "lgamNodes": [
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "constraintIds": [
        "LEG-CIL-2010",
        "RULE-CIL-S106"
      ],
      "exchangeIds": [
        "EX-05"
      ],
      "title": "Negotiate S106 Heads of Terms & CIL Liability",
      "deployedOnto": [
        "rules_engine_ltc",
        "workflow_orchestrator"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "workflow_orchestrator"
      ]
    },
    {
      "id": "cms_committee_fn",
      "label": "Prepare Officer Report & Recommendation",
      "genericTitle": "Committee Reporting & Minute Ingestion",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "CMS"
      ],
      "advancesStage": "stage_5_determination",
      "servedByLacs": [
        "cms_committee_reporting",
        "cms_delegation_router"
      ],
      "dmContext": "Compiles officer committee reports, packages presentation bundles, and ingests formal committee resolutions into the casework file.",
      "detail": {
        "purpose": {
          "summary": "Planning committee agenda preparation and resolution recording",
          "content": [
            "Coordinates with corporate committee services (Modern.gov) and records elected member determination."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Officer recommendation report",
          "Committee speaker registrations"
        ],
        "produces": [
          "Published committee agenda pack",
          "Official committee resolution minute"
        ]
      },
      "views": {
        "container": {
          "label": "Prepare Officer Report & Recommendation",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Prepare officer report",
          "showTags": false,
          "visible": true
        }
      },
      "commonality": "Shared [DM/PP]",
      "differenceId": "D-13",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-13: Compiles officer reports, addendum sheets, and presentation slides for democratic elected member Planning Committee determination.",
      "lifecycleStage": "S05 Decide",
      "dmProcessIds": [
        "DM-P12",
        "DM-06-02",
        "CP-11"
      ],
      "lgamNodes": [
        {
          "id": "BA-03",
          "name": "Democratic services",
          "layer": "Business Areas"
        },
        {
          "id": "CA-03",
          "name": "Corporate governance and risk",
          "layer": "Corporate Areas"
        },
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        }
      ],
      "constraintIds": [
        "LEG-LGA-1972",
        "CON-DELEGATION-S101"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Prepare Officer Report & Recommendation",
      "deployedOnto": [
        "doc_storage_indexing",
        "workflow_orchestrator"
      ],
      "servedByLtcs": [
        "doc_storage_indexing",
        "workflow_orchestrator"
      ]
    },
    {
      "id": "cms_appeals_fn",
      "label": "Manage Planning Appeal & PINS Questionnaire",
      "genericTitle": "Appeals Defense & Dossier Management",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "POSTDEC"
      ],
      "advancesStage": "stage_6_post_decision",
      "servedByLacs": [
        "cms_appeals_manager",
        "lac_statutory_clocks"
      ],
      "dmContext": "Assembles statutory questionnaires, case statements, and evidence dossiers upon receipt of Section 78 appeal to Planning Inspectorate.",
      "detail": {
        "purpose": {
          "summary": "Prepares statutory questionnaires, Rule 6 statements of case, and core documents for PINS appeals",
          "content": [
            "Compiles complete planning history dossier and transmits structured bundle to Planning Inspectorate under TCPA 1990 s78."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Section 78 appeal notification",
          "Historical casework dossier"
        ],
        "produces": [
          "PINS questionnaire response",
          "LPA Rule 6 appeal statement"
        ]
      },
      "commonality": "Variant",
      "differenceId": "D-14",
      "specificityGapId": "INT-07",
      "specificityGapNote": "Difference D-14: Assembles council statement of case, questionnaire, and rule 6 third-party representations for Section 78 planning appeals to PINS.",
      "lifecycleStage": "S09 Appeals and inquiries",
      "dmProcessIds": [
        "DM-09-01",
        "DM-09-02",
        "DM-09-03",
        "DM-P18"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "INT-04",
          "name": "File transfer management",
          "layer": "Integration"
        }
      ],
      "views": {
        "container": {
          "label": "Manage Planning Appeal & PINS Questionnaire",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Manage planning appeal",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "workflow_orchestrator",
        "api_gateway"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "api_gateway"
      ],
      "constraintIds": [
        "TIME-DOC-8W-S96A-28D",
        "RULE-MODEL-CONDITIONS",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-11"
      ],
      "title": "Manage Planning Appeal & PINS Questionnaire"
    },
    {
      "id": "pubrec_land_charges",
      "label": "Register, Vary or Cancel HMLR Local Land Charges",
      "genericTitle": "HMLR Land Charges Sync",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PUBREC"
      ],
      "advancesStage": "stage_6_post_decision",
      "servedByLacs": [
        "pubrec_spatial",
        "doc_mgmt"
      ],
      "dmContext": "Registers planning permissions, conditional obligations, and enforcement notices as Part 3 Local Land Charges (LLC1).",
      "detail": {
        "purpose": {
          "summary": "Binding statutory planning decisions onto local land charges register",
          "content": [
            "Updates Local Land Charges register and syndicates data to HM Land Registry digital service."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Statutory decision notice",
          "Planning obligation deed"
        ],
        "produces": [
          "Part 3 local land charges registration",
          "HMLR digital register sync payload"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": "D-15",
      "specificityGapId": "G-14",
      "specificityGapNote": "Specificity gap G-14 & Difference D-15: Acts as originating authority updating, varying, or cancelling statutory planning charges on the national HMLR Local Land Charges register.",
      "lifecycleStage": "S07 Monitor and inspect",
      "dmProcessIds": [
        "DM-07-04",
        "CP-20"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-LLCA-1975",
        "STD-UPRN-BS7666",
        "STD-HMLR-LLC"
      ],
      "exchangeIds": [
        "EX-08"
      ],
      "title": "Register, Vary or Cancel HMLR Local Land Charges",
      "views": {
        "container": {
          "label": "Register, Vary or Cancel HMLR Local Land Charges",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Register LLC charges",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "geoprocessing_engine",
        "api_gateway"
      ],
      "servedByLtcs": [
        "geoprocessing_engine",
        "api_gateway"
      ]
    },
    {
      "id": "pubrec_open_data_fn",
      "label": "Publish Open Data to Planning Data Platform",
      "genericTitle": "Open Data Transformation & Syndication",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PUBREC"
      ],
      "advancesStage": "stage_6_post_decision",
      "servedByLacs": [
        "pubrec_data"
      ],
      "dmContext": "Transforms closed back-office planning geometries and metadata into national open data schemas for harvesting by Planning Data Platform.",
      "detail": {
        "purpose": {
          "summary": "Syndication to National Planning Data Platform",
          "content": [
            "Publishes machine-readable planning feeds conforming to national data standards."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Internal planning casework records",
          "ODP schema specifications"
        ],
        "produces": [
          "Standardized planning open data feed",
          "National data platform syndication payload"
        ]
      },
      "commonality": "Shared [DM/PP]",
      "differenceId": "D-10",
      "specificityGapId": "G-09",
      "specificityGapNote": "Transforms local planning database records to national data standards and exports feeds to the MHCLG Planning Data Platform.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-06-05",
        "CP-17"
      ],
      "lgamNodes": [
        {
          "id": "INT-02",
          "name": "Data integration and pipelines (ETL/ELT)",
          "layer": "Integration"
        },
        {
          "id": "DAT-05",
          "name": "Data storage and warehousing",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "STD-ODP-SPEC"
      ],
      "exchangeIds": [
        "EX-10"
      ],
      "title": "Publish Open Data to Planning Data Platform",
      "views": {
        "container": {
          "label": "Publish Open Data to Planning Data Platform",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Publish open planning data",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "api_gateway",
        "audit_ledger"
      ],
      "servedByLtcs": [
        "api_gateway",
        "audit_ledger"
      ]
    },
    {
      "id": "pubrec_handover_fn",
      "label": "Hand Over Approvals to Building Control & SNN",
      "genericTitle": "Regulatory Handover & Address Minting",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PUBREC"
      ],
      "advancesStage": "stage_6_post_decision",
      "servedByLacs": [
        "pubrec_handover_bridge"
      ],
      "dmContext": "Bridges approved planning permissions to Building Control teams and the Street Naming & Numbering custodian to mint child UPRNs.",
      "detail": {
        "purpose": {
          "summary": "Handover to Building Control and Street Naming & Numbering",
          "content": [
            "Dispatches approved layout bundles to Building Control and notifies LLPG custodian to assign postal addresses."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Approved building drawings",
          "Site layout parcel plan"
        ],
        "produces": [
          "Building control handover notice",
          "Street naming and numbering referral"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Dispatches automated integration events to Building Control (commencement tracking) and Street Naming & Numbering upon planning permission grant.",
      "lifecycleStage": "S07 Monitor and inspect",
      "dmProcessIds": [
        "DM-P14",
        "DM-06-04"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "INT-03",
          "name": "Event-driven and streaming integration",
          "layer": "Integration"
        }
      ],
      "constraintIds": [
        "STD-HMLR-LLC"
      ],
      "exchangeIds": [
        "EX-08",
        "EX-12"
      ],
      "title": "Hand Over Approvals to Building Control & SNN",
      "views": {
        "container": {
          "label": "Hand Over Approvals to Building Control & SNN",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Handover to BC & SNN",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "api_gateway",
        "workflow_orchestrator"
      ],
      "servedByLtcs": [
        "api_gateway",
        "workflow_orchestrator"
      ]
    },
    {
      "id": "enforce_triage",
      "label": "Receive & Triage Planning Breach Report",
      "genericTitle": "Breach Allegation Triage",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "ENFORCE"
      ],
      "advancesStage": "spur_enforcement",
      "servedByLacs": [
        "portal_forms",
        "enforce_ledger_register"
      ],
      "dmContext": "Ingests confidential breach complaints from the public, checks planning history, and triages suspected planning contraventions.",
      "detail": {
        "purpose": {
          "summary": "Confidential complaint intake and contravention screening",
          "content": [
            "Screens alleged unauthorised operational development or change of use against permitted development rights."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Alleged unauthorised development complaint",
          "Site planning history"
        ],
        "produces": [
          "Triage investigation dossier",
          "Initial expediency assessment"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Screens alleged breach of planning control reports against public interest expediency criteria, harm thresholds, and immunity periods.",
      "lifecycleStage": "S08 Enforce",
      "dmProcessIds": [
        "DM-P20",
        "DM-08-01",
        "CP-13"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "TIME-ENF-10Y",
        "RULE-ENF-EXPEDIENCY"
      ],
      "exchangeIds": [
        "EX-07"
      ],
      "title": "Receive & Triage Planning Breach Report",
      "views": {
        "container": {
          "label": "Receive & Triage Planning Breach Report",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Triage breach report",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "form_builder",
        "workflow_orchestrator"
      ],
      "servedByLtcs": [
        "form_builder",
        "workflow_orchestrator"
      ]
    },
    {
      "id": "valid_docketing",
      "label": "Case Management & Dossier",
      "genericTitle": "Regulatory Case Dossier",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "VALID"
      ],
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "servesFunctions": [
        "cms_reg"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "detail": {
        "purpose": {
          "summary": "Automated statutory reference number minting, UPRN parcel binding, and document classification",
          "content": [
            "Generates official planning reference number, binds UPRN and NLPG gazetteer data, and indexes documents into the case file."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Validated submission package",
          "NLPG gazetteer"
        ],
        "produces": [
          "Statutory reference number",
          "Instantiated casework dossier"
        ]
      },
      "commonality": "Specific",
      "differenceId": "D-04",
      "specificityGapId": "G-05",
      "specificityGapNote": "Specificity gap G-05 & Difference D-04: LGAM collapses case management into generic workflow. Regulatory casework requires a legal case dossier maintaining statutory parent-child relationships for linked sub-cases (Discharge of Conditions, Section 73 variations, and Section 96A non-material amendments).",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "DM-P03",
        "DM-03-03",
        "CP-04"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        },
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        }
      ],
      "constraintIds": [
        "STD-1APP",
        "RULE-VAL-LIST"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Case Management & Dossier",
      "views": {
        "container": {
          "label": "Case Management & Dossier",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "valid_invalid_mgmt",
      "label": "Casework Invalidation & Notice Tracking",
      "genericTitle": "Invalidation Tracking",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [],
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "servesFunctions": [
        "valid_invalid_mgmt_fn"
      ],
      "servedByLtcs": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "deployedOnto": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "detail": {
        "purpose": {
          "summary": "Invalidation notification, defect tracking, and applicant remediation handling",
          "content": [
            "Automates invalidation letter generation with specific missing item reasons, manages 21-day clock, and receives replacement files."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Validation failure reasons",
          "Applicant remediation files"
        ],
        "produces": [
          "Statutory invalidation notice",
          "Remediation verification pass"
        ]
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Tracks invalid casework states, calculates 21-day remediation deadlines, and manages resubmission loops before statutory refusal or file closure.",
      "lifecycleStage": "S03 Validate and register",
      "dmProcessIds": [
        "DM-P05",
        "DM-03-04",
        "CP-04"
      ],
      "lgamNodes": [
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-03",
          "name": "Email",
          "layer": "Capabilities"
        }
      ],
      "servedBy": [
        {
          "id": "messaging_gateway",
          "label": "Messaging Gateway"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow Orchestrator"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "RULE-VAL-LIST",
        "TIME-DMPO-8-13-16W"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "views": {
        "container": {
          "visible": false
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "consult_moderation",
      "label": "Document Redaction & Moderation",
      "genericTitle": "Representation Redaction",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CONSULT"
      ],
      "reuseCategory": "Candidate reusable · Implementation hypothesis",
      "servesFunctions": [
        "consult_moderation_fn"
      ],
      "servedByLtcs": [
        "doc_converter_ocr",
        "doc_storage_indexing"
      ],
      "deployedOnto": [
        "doc_converter_ocr",
        "doc_storage_indexing"
      ],
      "detail": {
        "purpose": {
          "summary": "Automated PII scrubbing and content moderation queue for public comments",
          "content": [
            "Strips signatures, phone numbers, email addresses, and defamatory terms before comments are published to the statutory register."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Raw public representation",
          "PII dictionary"
        ],
        "produces": [
          "Sanitized public comment",
          "Redaction audit record"
        ]
      },
      "commonality": "Shared [DM/PP]",
      "differenceId": null,
      "specificityGapId": "G-06",
      "specificityGapNote": "Specificity gap G-06: LGAM lacks a dedicated public representation management node. Automatically redacts GDPR personal data (signatures, phone, email) and screens for defamatory representations before publication on the register.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P08",
        "DM-04-04"
      ],
      "lgamNodes": [
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "SEC-01",
          "name": "Application and data security",
          "layer": "Security"
        },
        {
          "id": "FT-AI-03",
          "name": "Generative AI",
          "layer": "Foundational Technology"
        }
      ],
      "servedBy": [
        {
          "id": "doc_converter_ocr",
          "label": "OCR, NLP & Document Redaction Engine"
        },
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-CONSULT-21D",
        "RULE-CONSULTEE-MATRIX"
      ],
      "exchangeIds": [
        "EX-02",
        "EX-03"
      ],
      "title": "Document Redaction & Moderation",
      "views": {
        "container": {
          "label": "Document Redaction & Moderation",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "consult_referral_engine",
      "label": "Consultee Referral & Response Management",
      "genericTitle": "Statutory Consultee Referral",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CONSULT"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "consult_statutory"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "messaging_gateway"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "messaging_gateway"
      ],
      "detail": {
        "purpose": {
          "summary": "Schedule 4 referral rule evaluation, consultee dossier packaging, and 21-day clock monitoring",
          "content": [
            "Evaluates spatial and proposal attributes to determine mandatory consultees and manages response deadlines."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Site coordinates",
          "Schedule 4 referral rules"
        ],
        "produces": [
          "Statutory consultee dispatch pack",
          "21-day consultation clock schedule"
        ]
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "DMPO Schedule 4 referral trigger matrix evaluating proposal thresholds and spatial overlaps to dispatch statutory consultee notifications.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P07",
        "DM-04-01",
        "CP-06"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "BA-05",
          "name": "Highways and transport",
          "layer": "Business Areas"
        },
        {
          "id": "BA-08",
          "name": "Licensing and regulation",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        },
        {
          "id": "messaging_gateway",
          "label": "Multi-Channel Notification & Messaging Gateway"
        }
      ],
      "constraintIds": [
        "TIME-CONSULT-21D",
        "RULE-CONSULTEE-MATRIX"
      ],
      "exchangeIds": [
        "EX-02"
      ],
      "title": "Consultee Referral & Response Management",
      "views": {
        "container": {
          "label": "Consultee Referral & Response Management",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "cms_policy_engine",
      "label": "Planning Policy & Material Balance Appraisal",
      "genericTitle": "Statutory Policy & Material Balance Calculator",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CMS"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_assess"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "geoprocessing_engine"
      ],
      "deployedOnto": [
        "rules_engine_ltc",
        "geoprocessing_engine"
      ],
      "detail": {
        "purpose": {
          "summary": "Structured assessment of proposals against Local Plan policies and material considerations",
          "content": [
            "Guides case officer policy evaluation and compiles structured officer recommendation reports."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Local plan policies",
          "Proposal characteristics"
        ],
        "produces": [
          "Policy compliance matrix",
          "Material consideration balance report"
        ]
      },
      "commonality": "Specific",
      "differenceId": "D-10",
      "specificityGapId": "DM-P10",
      "specificityGapNote": "Specificity gap DM-P10: Evaluates development parameters against statutory Development Plan criteria (fed by PP-P19), spatial policies map boundaries, and material considerations weighting.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P10",
        "DM-05-02",
        "CP-10"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "geoprocessing_engine",
          "label": "Spatial Database & Geoprocessing Engine"
        }
      ],
      "views": {
        "container": {
          "label": "Planning Policy & Material Balance Appraisal",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-PCPA-2004",
        "TIME-PLAN-30M",
        "RULE-LOCAL-PLAN"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Planning Policy & Material Balance Appraisal"
    },
    {
      "id": "cms_condition_formulator",
      "label": "Planning Conditions & Model Clauses Management",
      "genericTitle": "Planning Conditions Schedule",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CMS"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_conditions"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "doc_storage_indexing"
      ],
      "deployedOnto": [
        "rules_engine_ltc",
        "doc_storage_indexing"
      ],
      "detail": {
        "purpose": {
          "summary": "Formulates statutory planning conditions and validates against the NPPF 6 tests",
          "content": [
            "Maintains model condition library, tracks condition triggers, and formats decision notice schedules."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Development impacts",
          "Model condition library"
        ],
        "produces": [
          "Enforceable planning condition schedule",
          "Statutory reasons declaration"
        ]
      },
      "commonality": "Common",
      "differenceId": "D-04",
      "specificityGapId": null,
      "specificityGapNote": "Maintains controlled legal taxonomy of standard model planning conditions and tracks condition discharge statuses across linked child sub-cases.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P12",
        "DM-05-05",
        "CP-11"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "TIME-DOC-8W-S96A-28D",
        "RULE-MODEL-CONDITIONS"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Planning Conditions & Model Clauses Management",
      "views": {
        "container": {
          "label": "Planning Conditions & Model Clauses Management",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "cms_delegation_router",
      "label": "Scheme of Delegation & Decision Sign-Off",
      "genericTitle": "Scheme of Delegation & Sign-Off Authorization",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CMS"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_determ"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "audit_ledger",
        "single_sign_on"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "audit_ledger",
        "single_sign_on"
      ],
      "detail": {
        "purpose": {
          "summary": "Constitutional scheme of delegation evaluation and sign-off routing",
          "content": [
            "Determines whether application is decided under delegated powers or requires Planning Committee determination."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Officer recommendation",
          "Constitutional scheme of delegation"
        ],
        "produces": [
          "Delegated sign-off certificate",
          "Committee referral escalation notice"
        ]
      },
      "commonality": "Variant",
      "differenceId": "D-13",
      "specificityGapId": "G-11",
      "specificityGapNote": "Specificity gap G-11 & Difference D-13: Evaluates constitutional scheme of delegation thresholds, member call-in criteria, and objection volume triggers to route casework between delegated officer sign-off and committee.",
      "lifecycleStage": "S05 Decide",
      "dmProcessIds": [
        "DM-P13",
        "DM-06-01",
        "CP-12"
      ],
      "lgamNodes": [
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        },
        {
          "id": "audit_ledger",
          "label": "Cryptographic Audit & Compliance Log"
        },
        {
          "id": "single_sign_on",
          "label": "Identity & Access Management (IAM / OIDC) Provider"
        }
      ],
      "views": {
        "container": {
          "label": "Scheme of Delegation & Decision Sign-Off",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-LGA-1972",
        "CON-DELEGATION-S101"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Scheme of Delegation & Decision Sign-Off"
    },
    {
      "id": "cms_committee_reporting",
      "label": "Committee Agenda & Report Management",
      "genericTitle": "Democratic Governance & Agenda Projection",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CMS"
      ],
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "servesFunctions": [
        "cms_committee_fn"
      ],
      "servedByLtcs": [
        "doc_storage_indexing",
        "workflow_orchestrator"
      ],
      "deployedOnto": [
        "doc_storage_indexing",
        "workflow_orchestrator"
      ],
      "detail": {
        "purpose": {
          "summary": "Compiles officer committee reports and ingests committee resolutions",
          "content": [
            "Interfaces with corporate committee management (Modern.gov) to publish agenda packs and record member decisions."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Officer report sections",
          "Committee schedule"
        ],
        "produces": [
          "Published agenda pack",
          "Committee decision record"
        ]
      },
      "commonality": "Variant",
      "differenceId": "D-13",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-13: Compiles officer reports, addendum sheets, and presentation packs for democratic planning committee determination.",
      "lifecycleStage": "S05 Decide",
      "dmProcessIds": [
        "DM-P12",
        "DM-06-02",
        "CP-11"
      ],
      "lgamNodes": [
        {
          "id": "BA-03",
          "name": "Corporate governance and risk",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        }
      ],
      "views": {
        "container": {
          "label": "Committee Agenda & Report Management",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-LGA-1972",
        "CON-DELEGATION-S101"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Committee Agenda & Report Management"
    },
    {
      "id": "cms_bng_manager",
      "label": "Biodiversity Net Gain Assessment",
      "genericTitle": "Biodiversity Net Gain Metric",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_bng_appraisal"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "spatial_database"
      ],
      "deployedOnto": [
        "rules_engine_ltc",
        "spatial_database"
      ],
      "detail": {
        "purpose": {
          "summary": "Defra metric audit, 10% uplift calculation, and 30-year habitat covenant tracking",
          "content": [
            "Verifies baseline habitat units vs proposed landscaping and monitors statutory biodiversity gain plans under Environment Act 2021."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Baseline habitat metric",
          "Post-development metric"
        ],
        "produces": [
          "10% Net gain compliance certificate",
          "30-year habitat tracking record"
        ]
      },
      "commonality": "Specific",
      "differenceId": "D-03",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-03: Evaluates statutory Defra 10% Biodiversity Net Gain metric calculation sheets and validates off-site habitat bank registrations.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P23",
        "DM-05-04"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "spatial_database",
          "label": "Spatial Database Engine"
        }
      ],
      "views": {
        "container": {
          "visible": false
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-ENV-2021",
        "STD-BNG-METRIC",
        "RULE-BNG-10PCT"
      ],
      "exchangeIds": [
        "EX-06"
      ]
    },
    {
      "id": "cms_eia_manager",
      "label": "Environmental & Biodiversity (EIA / BNG) Appraisal",
      "genericTitle": "Environmental Assessment & Biodiversity Metric Calculator",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CMS"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_eia_screening"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "geoprocessing_engine"
      ],
      "deployedOnto": [
        "rules_engine_ltc",
        "geoprocessing_engine"
      ],
      "detail": {
        "purpose": {
          "summary": "Schedule 1/2 screening threshold evaluation and Environmental Statement tracking",
          "content": [
            "Manages formal EIA screening and scoping opinions within statutory 3-week deadlines."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Proposal area and sensitive area flags",
          "Schedule 1/2 criteria"
        ],
        "produces": [
          "Statutory screening direction",
          "Scoping opinion declaration"
        ]
      },
      "commonality": "Shared",
      "differenceId": "D-08",
      "specificityGapId": null,
      "specificityGapNote": "Manages Environmental Impact Assessment screening opinions, scoping directions, and environmental statement compliance verification.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P23",
        "DM-05-02"
      ],
      "lgamNodes": [
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "geoprocessing_engine",
          "label": "Spatial Database & Geoprocessing Engine"
        }
      ],
      "sharedSubdomains": [
        "DM",
        "PP"
      ],
      "views": {
        "container": {
          "label": "Environmental & Biodiversity (EIA / BNG) Appraisal",
          "visible": true,
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Environmental & Biodiversity (EIA / BNG) Appraisal"
    },
    {
      "id": "cms_dev_obligations",
      "label": "Developer Contributions & Obligations Management (S106 / CIL)",
      "genericTitle": "Developer Contributions & Infrastructure Levy Ledger",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "CMS"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_obligations_fn"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "workflow_orchestrator"
      ],
      "deployedOnto": [
        "rules_engine_ltc",
        "workflow_orchestrator"
      ],
      "detail": {
        "purpose": {
          "summary": "Bilateral Section 106 deed tracking, trigger monitoring, and indexation calculation",
          "content": [
            "Tracks legal covenants (affordable housing, highway works, financial contributions) and drawdown expenditure."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Negotiated S106 covenants",
          "Indexation formulas"
        ],
        "produces": [
          "Executed legal agreement deed",
          "Obligation trigger schedule"
        ]
      },
      "commonality": "Shared",
      "differenceId": "D-03",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-03: Manages bilateral Section 106 legal deeds, restrictive covenants, and financial contributions shared across Development Management, Planning Policy infrastructure schedules, and Corporate Finance.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P24",
        "DM-05-04",
        "DM-06-03"
      ],
      "lgamNodes": [
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        }
      ],
      "sharedSubdomains": [
        "DM",
        "PP"
      ],
      "views": {
        "container": {
          "label": "Developer Contributions & Obligations Management (S106 / CIL)",
          "visible": true,
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-CIL-2010",
        "RULE-CIL-S106"
      ],
      "exchangeIds": [
        "EX-05"
      ],
      "title": "Developer Contributions & Obligations Management (S106 / CIL)"
    },
    {
      "id": "cms_infrastructure_levy",
      "label": "Community Infrastructure Levy (CIL) & Tariffs",
      "genericTitle": "Infrastructure Tariff Calculation",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_obligations_fn"
      ],
      "servedByLtcs": [
        "rules_engine_ltc",
        "payment_gateway"
      ],
      "deployedOnto": [
        "rules_engine_ltc",
        "payment_gateway"
      ],
      "detail": {
        "purpose": {
          "summary": "CIL tariff calculation, relief/exemption auditing, and statutory notice issuance",
          "content": [
            "Calculates CIL liability from gross internal area floorspace and generates statutory liability and demand notices."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "GIA floorspace schedule",
          "Published CIL charging schedule"
        ],
        "produces": [
          "Statutory liability notice",
          "Statutory demand notice"
        ]
      },
      "commonality": "Shared [DM/PP]",
      "differenceId": "D-03",
      "specificityGapId": null,
      "specificityGapNote": "Difference D-03: Formula-based CIL tariff charging schedules, indexation calculations, and demand notice tracking shared between DM, Planning Policy, and Corporate Finance.",
      "lifecycleStage": "S04 Assess and consult",
      "dmProcessIds": [
        "DM-P24",
        "DM-05-04"
      ],
      "lgamNodes": [
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "payment_gateway",
          "label": "Payment Integration Gateway"
        }
      ],
      "views": {
        "container": {
          "visible": false
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-CIL-2010",
        "RULE-CIL-S106"
      ],
      "exchangeIds": [
        "EX-05"
      ]
    },
    {
      "id": "cms_appeals_manager",
      "label": "Appeals Dossier & PINS Coordination",
      "genericTitle": "Appellate Case File & Gateway Projection",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "POSTDEC"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "cms_appeals_fn"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "api_gateway"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "api_gateway"
      ],
      "detail": {
        "purpose": {
          "summary": "Automates dossier compilation and bi-directional message exchange with PINS Appeal Casework Portal",
          "content": [
            "Bundles application forms, drawings, officer report, committee minutes, and decision notice for transmission to PINS."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Appealed decision notice",
          "Case dossier documents"
        ],
        "produces": [
          "Completed PINS appeal questionnaire",
          "LPA appeal evidence bundle"
        ]
      },
      "commonality": "Variant",
      "differenceId": "D-14",
      "specificityGapId": "INT-07",
      "specificityGapNote": "Difference D-14: Coordinates Section 78 planning appeals with the Planning Inspectorate (PINS), preparing questionnaires, statements of case, and inquiry proofs.",
      "lifecycleStage": "S09 Review and appeal",
      "dmProcessIds": [
        "DM-P17",
        "DM-P18",
        "DM-P19",
        "DM-09-01",
        "CP-15"
      ],
      "lgamNodes": [
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        },
        {
          "id": "INT-04",
          "name": "File transfer management",
          "layer": "Integration"
        }
      ],
      "servedBy": [
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        },
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        }
      ],
      "views": {
        "container": {
          "label": "Appeals Dossier & PINS Coordination",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "constraintIds": [
        "TIME-DOC-8W-S96A-28D",
        "RULE-MODEL-CONDITIONS",
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-11"
      ],
      "title": "Appeals Dossier & PINS Coordination"
    },
    {
      "id": "pubrec_register_portal",
      "label": "Public Planning Register Projection",
      "genericTitle": "Public Register Projection Engine",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "PUBREC"
      ],
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "servesFunctions": [
        "pubrec_register"
      ],
      "servedByLtcs": [
        "search_indexing",
        "doc_storage_indexing"
      ],
      "deployedOnto": [
        "search_indexing",
        "doc_storage_indexing"
      ],
      "detail": {
        "purpose": {
          "summary": "Citizen-facing statutory planning register under DMPO 2015 Article 40",
          "content": [
            "Publishes decisions, plans, officer reports, and consultee representations for public inspection."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Statutory decision notice",
          "Redacted representations"
        ],
        "produces": [
          "Public register display entry",
          "Inspection record"
        ]
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-08",
      "specificityGapNote": "Specificity gap G-08: LGAM has no dedicated public register node. Surfaces statutory applications, decisions, and documents for public inspection without granting direct access to internal case file databases.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-P14",
        "DM-04-03",
        "DM-06-05",
        "CP-14"
      ],
      "lgamNodes": [
        {
          "id": "CI-06",
          "name": "Council Interfaces",
          "layer": "Interfaces"
        }
      ],
      "servedBy": [
        {
          "id": "search_indexing",
          "label": "Full-Text & Spatial Search Index"
        },
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        }
      ],
      "views": {
        "container": {
          "label": "Public Planning Register Projection",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Publish register",
          "showTags": false,
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT",
        "CON-PUBLIC-REGISTER"
      ],
      "exchangeIds": [
        "EX-07"
      ],
      "title": "Public Planning Register Projection"
    },
    {
      "id": "pubrec_public_search",
      "label": "Public Search & Spatial Map Index",
      "genericTitle": "Public Planning Search",
      "type": "reusable",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "PUBREC"
      ],
      "reuseCategory": "Candidate reusable · Implementation hypothesis",
      "servesFunctions": [
        "pubrec_register"
      ],
      "servedByLtcs": [
        "search_indexing",
        "map_server"
      ],
      "deployedOnto": [
        "search_indexing",
        "map_server"
      ],
      "detail": {
        "purpose": {
          "summary": "Spatial bounding-box, radius, and full-text search indexing isolated from back office",
          "content": [
            "Enables high-performance map and text searching across historical planning records."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Public search query",
          "Spatial search boundaries"
        ],
        "produces": [
          "Search result list",
          "Spatial cluster map layer"
        ]
      },
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Public spatial and keyword search interface enabling citizens to find planning applications by address, ward, or reference number.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-11-01",
        "CP-14"
      ],
      "lgamNodes": [
        {
          "id": "CI-06",
          "name": "Websites",
          "layer": "Council Interfaces"
        },
        {
          "id": "DAT-07",
          "name": "Enterprise search and data indexing",
          "layer": "Data and Information"
        }
      ],
      "servedBy": [
        {
          "id": "search_indexing",
          "label": "Full-Text & Spatial Search Index"
        },
        {
          "id": "map_server",
          "label": "Web Map Tile & Feature Server"
        }
      ],
      "constraintIds": [
        "CON-PUBLIC-REGISTER"
      ],
      "exchangeIds": [
        "EX-07",
        "EX-10"
      ],
      "title": "Public Search & Spatial Map Index",
      "views": {
        "container": {
          "label": "Public Search & Spatial Map Index",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "pubrec_reporting_eng",
      "label": "Statutory Performance & Returns Analytics (PS1/PS2)",
      "genericTitle": "Casework Performance Analytics",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "PUBREC"
      ],
      "reuseCategory": "Candidate reusable · Established common",
      "servesFunctions": [
        "pubrec_reporting"
      ],
      "servedByLtcs": [
        "bi_reporting",
        "job_scheduler"
      ],
      "deployedOnto": [
        "bi_reporting",
        "job_scheduler"
      ],
      "detail": {
        "purpose": {
          "summary": "Aggregates PS1/PS2 returns and tracks determination timeliness against national benchmarks",
          "content": [
            "Computes speed of determination and quality metrics for quarterly MHCLG statistical returns."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Casework determination timestamps",
          "National PS1/PS2 criteria"
        ],
        "produces": [
          "Quarterly statutory return tables",
          "Caseload timeliness metrics"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": "D-10",
      "specificityGapId": null,
      "specificityGapNote": "Analytics engine aggregating quarterly determination speeds, major/minor percentages, and fee income for PS1/PS2 returns.",
      "lifecycleStage": "S10 Record and report",
      "dmProcessIds": [
        "DM-10-01",
        "CP-18"
      ],
      "lgamNodes": [
        {
          "id": "DAT-01",
          "name": "Business intelligence and analytics",
          "layer": "Data and Information"
        },
        {
          "id": "CA-01",
          "name": "Business planning and performance",
          "layer": "Corporate Areas"
        }
      ],
      "servedBy": [
        {
          "id": "bi_reporting",
          "label": "OLAP & Analytical Reporting Engine"
        },
        {
          "id": "job_scheduler",
          "label": "Job & Clock Scheduler"
        }
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "CON-PUBLIC-REGISTER",
        "STD-ODP-SPEC",
        "LEG-GDPR-2018"
      ],
      "exchangeIds": [
        "EX-12"
      ],
      "title": "Statutory Performance & Returns Analytics (PS1/PS2)",
      "views": {
        "container": {
          "label": "Statutory Performance & Returns Analytics (PS1/PS2)",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "pubrec_handover_bridge",
      "label": "Cross-Service Regulatory Handover",
      "genericTitle": "Regulatory Handover",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "PUBREC"
      ],
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "servesFunctions": [
        "pubrec_handover_fn"
      ],
      "servedByLtcs": [
        "api_gateway",
        "workflow_orchestrator"
      ],
      "deployedOnto": [
        "api_gateway",
        "workflow_orchestrator"
      ],
      "detail": {
        "purpose": {
          "summary": "Automated handover of approved plans to Building Control and Address Custodians",
          "content": [
            "Transmits approved drawings to Building Control and prompts Street Naming & Numbering to mint official UPRNs."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Approved layout plans",
          "Pre-commencement condition discharge"
        ],
        "produces": [
          "Building control notification",
          "SNN child UPRN allocation request"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Event bridge dispatching structured planning permission payloads and approved drawings to downstream Building Control systems.",
      "lifecycleStage": "S07 Monitor and inspect",
      "dmProcessIds": [
        "DM-P14",
        "DM-06-04"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "INT-03",
          "name": "Event-driven and streaming integration",
          "layer": "Integration"
        }
      ],
      "servedBy": [
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        }
      ],
      "constraintIds": [
        "STD-HMLR-LLC"
      ],
      "exchangeIds": [
        "EX-08",
        "EX-12"
      ],
      "title": "Cross-Service Regulatory Handover",
      "views": {
        "container": {
          "label": "Cross-Service Regulatory Handover",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "enforce_ledger_register",
      "label": "Enforcement Case & Notice Management",
      "genericTitle": "Planning Contravention Register",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "ENFORCE"
      ],
      "reuseCategory": "Domain-specific",
      "servesFunctions": [
        "enforce_triage",
        "enforce_investigate",
        "enforce_action"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "detail": {
        "purpose": {
          "summary": "Statutory Section 188 notice register, investigation evidence dossier, and compliance tracker",
          "content": [
            "Maintains formal public register of enforcement notices, stop notices, and logs breach investigation casework."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Breach investigation findings",
          "Statutory notice templates"
        ],
        "produces": [
          "Section 188 statutory notice register",
          "Enforcement notice record"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Statutory planning contravention register recording formal enforcement notices, stop notices, breach of condition notices, and prosecution actions.",
      "lifecycleStage": "S08 Enforce",
      "dmProcessIds": [
        "DM-P20",
        "DM-P22",
        "DM-08-01",
        "DM-08-04",
        "CP-13"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "CA-08",
          "name": "Legal and compliance",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-05",
          "name": "Data storage and warehousing",
          "layer": "Data and Information"
        }
      ],
      "servedBy": [
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        },
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        }
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "TIME-ENF-10Y",
        "RULE-ENF-EXPEDIENCY"
      ],
      "exchangeIds": [
        "EX-07"
      ],
      "title": "Enforcement Case & Notice Management",
      "views": {
        "container": {
          "label": "Enforcement Case & Notice Management",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      }
    },
    {
      "id": "portal_preapp_fn",
      "label": "Provide Pre-Application Advice",
      "genericTitle": "Pre-Application Advice & Booking",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PORTAL"
      ],
      "advancesStage": "stage_0_preapp",
      "servedByLacs": [
        "portal_forms",
        "portal_spatial"
      ],
      "dmContext": "Captures preliminary proposals, collects discretionary pre-application fees, books officer surgery sessions, and executes initial constraint screening prior to formal application submission.",
      "detail": {
        "purpose": {
          "summary": "Pre-application advice intake, appointment booking, and preliminary spatial review",
          "content": [
            "Enables prospective applicants and agents to seek preliminary planning advice, pay local discretionary fee scales, schedule case officer consultations, and screen designations prior to Day 0 submission."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Preliminary development brief",
          "Site boundary polygon / UPRN"
        ],
        "produces": [
          "Pre-app enquiry docket",
          "Officer appointment record",
          "Written pre-application advice note"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": null,
      "specificityGapId": null,
      "specificityGapNote": "Captures preliminary non-statutory development enquiries, books officer advice surgeries, and screens site constraints prior to formal application submission.",
      "lifecycleStage": "S01 Engage and advise",
      "dmProcessIds": [
        "DM-P01",
        "DM-P02",
        "DM-01-01",
        "DM-01-02",
        "DM-01-03",
        "CP-01"
      ],
      "lgamNodes": [
        {
          "id": "CAP-02",
          "name": "Booking",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-04",
          "name": "Forms",
          "layer": "Capabilities"
        },
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        }
      ],
      "constraintIds": [
        "LEG-LGA-1972"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Provide Pre-Application Advice",
      "views": {
        "container": {
          "label": "Provide Pre-Application Advice",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Provide pre-app advice",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "form_builder",
        "geoprocessing_engine"
      ],
      "servedByLtcs": [
        "form_builder",
        "geoprocessing_engine"
      ]
    },
    {
      "id": "pubrec_con29_fn",
      "label": "Compile CON29 Property & Land Search Replies",
      "genericTitle": "CON29 Local Land Search Compilation",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "PUBREC"
      ],
      "advancesStage": "stage_6_post_decision",
      "servedByLacs": [
        "pubrec_con29_compiler",
        "pubrec_public_search"
      ],
      "dmContext": "Compiles official CON29 property search certificates for solicitors and conveyancers, aggregating planning history, building regulation completions, and highway schemes.",
      "detail": {
        "purpose": {
          "summary": "Compilation of official CON29 property search disclosures",
          "content": [
            "Aggregates official responses to CON29 Part 1 and Part 2 enquiries from Planning, Building Control, and Highways back-office registers for property conveyancers."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "CON29 search requisition",
          "Property UPRN"
        ],
        "produces": [
          "Official CON29 search response certificate"
        ]
      },
      "commonality": "Shared [DM/BC]",
      "differenceId": "D-15",
      "specificityGapId": "G-14",
      "specificityGapNote": "Difference D-15 & Gap G-14: Compiles official responses to CON29 conveyancing enquiries from Planning, Building Control, and Highways back-office registers.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-11-02"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        },
        {
          "id": "BA-05",
          "name": "Highways and transport",
          "layer": "Business Areas"
        },
        {
          "id": "INT-07",
          "name": "Partner (B2B) integration",
          "layer": "Integration"
        }
      ],
      "constraintIds": [
        "LEG-LLCA-1975",
        "STD-UPRN-BS7666",
        "STD-CON29"
      ],
      "exchangeIds": [
        "EX-09"
      ],
      "title": "Compile CON29 Property & Land Search Replies",
      "views": {
        "container": {
          "label": "Compile CON29 Property & Land Search Replies",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Compile CON29 replies",
          "showTags": false,
          "visible": true
        }
      },
      "deployedOnto": [
        "search_indexing",
        "api_gateway"
      ],
      "servedByLtcs": [
        "search_indexing",
        "api_gateway"
      ]
    },
    {
      "id": "pubrec_con29_compiler",
      "label": "Federated CON29 Property Search Compilation",
      "genericTitle": "Federated CON29 Query Compiler",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "PUBREC"
      ],
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "servesFunctions": [
        "pubrec_con29_fn"
      ],
      "servedByLtcs": [
        "search_indexing",
        "api_gateway"
      ],
      "deployedOnto": [
        "search_indexing",
        "api_gateway"
      ],
      "enables": [
        "stage_6_post_decision"
      ],
      "dmContext": "Federated query compilation engine aggregating historical planning permissions, pending notices, building regulation completions, and highway road schemes for conveyancers.",
      "detail": {
        "purpose": {
          "summary": "Cross-subdomain property enquiry data compiler",
          "content": [
            "Executes automated federated search queries across planning databases, building control registers, and highway records to answer standard CON29 conveyancing enquiries."
          ]
        }
      },
      "dataContract": {
        "consumes": [
          "Search requisition",
          "UPRN identifier"
        ],
        "produces": [
          "Compiled CON29 enquiry dataset"
        ]
      },
      "commonality": "Shared",
      "differenceId": null,
      "specificityGapId": "G-14",
      "specificityGapNote": "Difference D-15 & Gap G-14: Federated query compiler aggregating property history, road proposals, and building regulation records for CON29 conveyancing searches.",
      "lifecycleStage": "S06 Notify and publish",
      "dmProcessIds": [
        "DM-11-02"
      ],
      "lgamNodes": [
        {
          "id": "G-14",
          "name": "Local Land Charges & CON29",
          "layer": "Business Areas"
        }
      ],
      "servedBy": [
        {
          "id": "search_indexing",
          "label": "Full-Text & Spatial Search Index"
        },
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        }
      ],
      "sharedSubdomains": [
        "DM",
        "BC",
        "PP"
      ],
      "views": {
        "container": {
          "label": "Federated CON29 Property Search Compilation",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Compile search",
          "showTags": false,
          "visible": false
        }
      },
      "constraintIds": [
        "LEG-LLCA-1975",
        "STD-CON29"
      ],
      "exchangeIds": [
        "EX-09"
      ],
      "title": "Federated CON29 Property Search Compilation"
    },
    {
      "id": "postdec_cond_discharge_fn",
      "label": "Assess & Discharge Planning Conditions (DoC)",
      "genericTitle": "Condition Discharge & Technical Sign-Off",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "POSTDEC"
      ],
      "advancesStage": "stage_6_post_decision",
      "lifecycleStage": "S07 Monitor and inspect",
      "commonality": "Specific",
      "differenceId": "D-04",
      "dmProcessIds": [
        "DM-07-01",
        "DM-P15"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "views": {
        "container": {
          "label": "Assess & Discharge Planning Conditions (DoC)",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Discharge conditions (DoC)",
          "showTags": false,
          "visible": true
        }
      },
      "detail": {
        "purpose": {
          "summary": "Formally assesses and discharges pre-commencement and pre-occupation planning conditions",
          "content": [
            "Reviews technical submissions, materials, contaminated land remediation, and drainage details to formally discharge conditions pursuant to TCPA 1990 s70/72."
          ]
        }
      },
      "servedByLacs": [
        "postdec_subcase_mgr",
        "lac_statutory_clocks"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "constraintIds": [
        "TIME-DOC-8W-S96A-28D",
        "RULE-MODEL-CONDITIONS"
      ],
      "exchangeIds": [
        "EX-05",
        "EX-06"
      ],
      "title": "Assess & Discharge Planning Conditions (DoC)"
    },
    {
      "id": "postdec_amendments_fn",
      "label": "Process Post-Consent Amendments (s96A / s73)",
      "genericTitle": "Approved Scheme Variation & Amendment",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "POSTDEC"
      ],
      "advancesStage": "stage_6_post_decision",
      "lifecycleStage": "S07 Monitor and inspect",
      "commonality": "Specific",
      "differenceId": "D-04",
      "dmProcessIds": [
        "DM-07-02",
        "DM-P16"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "views": {
        "container": {
          "label": "Process Post-Consent Amendments (s96A / s73)",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Process amendments (s96A/s73)",
          "showTags": false,
          "visible": true
        }
      },
      "detail": {
        "purpose": {
          "summary": "Assesses and determines non-material (s96A) and minor material (s73) variations as linked child sub-cases",
          "content": [
            "Permits amendments to approved plans and condition wording without requiring a full de novo planning application."
          ]
        }
      },
      "servedByLacs": [
        "postdec_subcase_mgr",
        "lac_statutory_clocks"
      ],
      "deployedOnto": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "constraintIds": [
        "TIME-DOC-8W-S96A-28D"
      ],
      "exchangeIds": [
        "EX-05",
        "EX-06"
      ],
      "title": "Process Post-Consent Amendments (s96A / s73)"
    },
    {
      "id": "postdec_monitoring_fn",
      "label": "Monitor S106 Obligations & CIL Collection",
      "genericTitle": "Obligations & Conditions Compliance Audit",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "POSTDEC"
      ],
      "advancesStage": "stage_6_post_decision",
      "lifecycleStage": "S07 Monitor and inspect",
      "commonality": "Shared",
      "differenceId": "D-03",
      "sharedSubdomains": [
        "DM",
        "PP"
      ],
      "dmProcessIds": [
        "DM-07-03",
        "DM-P17"
      ],
      "lgamNodes": [
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "views": {
        "container": {
          "label": "Monitor S106 Obligations & CIL Collection",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Monitor S106 & CIL",
          "showTags": false,
          "visible": true
        }
      },
      "detail": {
        "purpose": {
          "summary": "Tracks physical development commencement and triggers developer obligation payment milestones",
          "content": [
            "Monitors compliance with Section 106 covenants, triggers CIL demand notices upon commencement, and audits completion of affordable housing or BNG delivery."
          ]
        }
      },
      "servedByLacs": [
        "postdec_obligations_monitor",
        "lac_statutory_clocks"
      ],
      "deployedOnto": [
        "job_scheduler",
        "rules_engine_ltc"
      ],
      "servedByLtcs": [
        "job_scheduler",
        "rules_engine_ltc"
      ],
      "constraintIds": [
        "LEG-CIL-2010"
      ],
      "exchangeIds": [
        "EX-05",
        "EX-06"
      ],
      "title": "Monitor S106 Obligations & CIL Collection"
    },
    {
      "id": "postdec_subcase_mgr",
      "label": "Linked Sub-Case & Amendment Management",
      "genericTitle": "Linked Child Casework Engine",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "POSTDEC"
      ],
      "commonality": "Specific",
      "differenceId": "D-04",
      "dmProcessIds": [
        "DM-07-01",
        "DM-07-02"
      ],
      "lgamNodes": [
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "views": {
        "container": {
          "label": "Linked Sub-Case & Amendment Management",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Maintains cryptographic and relational child linkages between parent permissions and post-consent variations",
          "content": [
            "Manages hierarchy of original permissions, s96A non-material changes, s73 minor variations, and condition discharge submissions."
          ]
        }
      },
      "deployedOnto": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "servedByLtcs": [
        "workflow_orchestrator",
        "doc_storage_indexing"
      ],
      "constraintIds": [
        "TIME-DOC-8W-S96A-28D"
      ],
      "exchangeIds": [
        "EX-05",
        "EX-06"
      ],
      "title": "Linked Sub-Case & Amendment Management",
      "servedBy": [
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        },
        {
          "id": "doc_storage_indexing",
          "label": "Document & Object Storage Engine"
        }
      ]
    },
    {
      "id": "postdec_obligations_monitor",
      "label": "Obligations & Tariff Compliance Tracking",
      "genericTitle": "Developer Obligations & Covenants Ledger",
      "type": "domain",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "POSTDEC"
      ],
      "commonality": "Shared",
      "differenceId": "D-03",
      "sharedSubdomains": [
        "DM",
        "PP"
      ],
      "dmProcessIds": [
        "DM-07-03"
      ],
      "lgamNodes": [
        {
          "id": "CA-06",
          "name": "Financial",
          "layer": "Corporate Areas"
        },
        {
          "id": "BA-09",
          "name": "Planning and development",
          "layer": "Business Areas"
        }
      ],
      "views": {
        "container": {
          "label": "Obligations & Tariff Compliance Tracking",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Tracks covenants, index-linked developer payment triggers, and infrastructure fund allocations",
          "content": [
            "Audits trigger events (commencement, slab-level, occupation), issues financial demands, and coordinates with Corporate Finance."
          ]
        }
      },
      "deployedOnto": [
        "job_scheduler",
        "rules_engine_ltc",
        "workflow_orchestrator"
      ],
      "servedByLtcs": [
        "job_scheduler",
        "rules_engine_ltc",
        "workflow_orchestrator"
      ],
      "constraintIds": [
        "LEG-CIL-2010"
      ],
      "exchangeIds": [
        "EX-05",
        "EX-06"
      ],
      "title": "Obligations & Tariff Compliance Tracking",
      "servedBy": [
        {
          "id": "job_scheduler",
          "label": "Job & Clock Scheduler"
        },
        {
          "id": "rules_engine_ltc",
          "label": "Business Rules Engine"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        }
      ]
    },
    {
      "id": "lac_statutory_clocks",
      "label": "Statutory Clock & SLA Management",
      "genericTitle": "Casework SLA & Statutory Countdown Timer",
      "type": "reusable",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "VALID",
        "CMS",
        "POSTDEC"
      ],
      "commonality": "Variant",
      "differenceId": "D-05",
      "specificityGapId": "G-05",
      "lgamNodes": [
        {
          "id": "G-05",
          "name": "Statutory Casework Management",
          "layer": "Business Areas"
        },
        {
          "id": "CAP-09",
          "name": "Cap_Workflow",
          "layer": "Capabilities"
        }
      ],
      "views": {
        "container": {
          "label": "Statutory Clock & SLA Management",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Calculates statutory 8/13/16-week deadlines, pauses, and formal Extension of Time (EoT) agreements",
          "content": [
            "Monitors countdown timers against statutory limits to prevent non-determination appeals under TCPA 1990 s78."
          ]
        }
      },
      "deployedOnto": [
        "job_scheduler",
        "workflow_orchestrator"
      ],
      "servedByLtcs": [
        "job_scheduler",
        "workflow_orchestrator"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-DMPO-8-13-16W",
        "TIME-GUARANTEE-26W"
      ],
      "exchangeIds": [
        "EX-06"
      ],
      "title": "Statutory Clock & SLA Management",
      "servedBy": [
        {
          "id": "job_scheduler",
          "label": "Job & Clock Scheduler"
        },
        {
          "id": "workflow_orchestrator",
          "label": "Workflow & State Engine"
        }
      ]
    },
    {
      "id": "portal_citizen_id",
      "label": "Citizen Identity & Authentication",
      "genericTitle": "Public & Agent Identity Verification",
      "type": "reusable",
      "entityType": "lac",
      "elementKind": "Application component",
      "containers": [
        "PORTAL"
      ],
      "commonality": "Common",
      "differenceId": null,
      "specificityGapId": "G-11",
      "lgamNodes": [
        {
          "id": "CAP-05",
          "name": "Cap_Identity",
          "layer": "Capabilities"
        },
        {
          "id": "SEC-02",
          "name": "Identity and access management (IAM)",
          "layer": "Security"
        }
      ],
      "views": {
        "container": {
          "label": "Citizen Identity & Authentication",
          "showTags": true,
          "visible": true
        },
        "process": {
          "visible": false
        }
      },
      "detail": {
        "purpose": {
          "summary": "Authenticates citizen applicants and registered planning agents via One Login / corporate identity",
          "content": [
            "Provides secure session management, GOV.UK One Login integration, and role delegation for agents submitting on behalf of clients."
          ]
        }
      },
      "deployedOnto": [
        "single_sign_on",
        "api_gateway"
      ],
      "servedByLtcs": [
        "single_sign_on",
        "api_gateway"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP"
      ],
      "exchangeIds": [
        "EX-01"
      ],
      "title": "Citizen Identity & Authentication",
      "servedBy": [
        {
          "id": "single_sign_on",
          "label": "Identity & Access Management (IAM / OIDC) Provider"
        },
        {
          "id": "api_gateway",
          "label": "API Gateway & B2B Integration Broker"
        }
      ]
    },
    {
      "id": "valid_constraints_history_fn",
      "label": "Check Site Constraints & Planning History",
      "title": "Check Site Constraints & Planning History",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "VALID"
      ],
      "genericTitle": "Spatial Constraints and Planning History Verification",
      "dmProcessIds": [
        "DM-03-02"
      ],
      "stages": [
        2
      ],
      "reuseScope": "pattern",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Queries spatial gazetteer and historic planning databases to flag site constraints and previous planning history.",
      "dmContext": "Intersects proposed site boundary with statutory constraint layers (conservation area, listed buildings, TPOs, flood zones, SSSI) and compiles history of previous planning decisions.",
      "domainObjects": [
        "Site",
        "Application",
        "Constraint"
      ],
      "views": {
        "container": {
          "label": "Check Site Constraints & Planning History",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Check constraints & history",
          "showTags": false,
          "visible": true
        }
      },
      "detail": {
        "purpose": {
          "summary": "Verifies spatial planning constraints and site planning history against corporate GIS and planning registers",
          "content": [
            "Intersects red-line boundary against corporate GIS layers and queries historic casework to identify overlapping constraints, article 4 directions, and relevant planning conditions."
          ]
        }
      },
      "deployedOnto": [
        "geoprocessing_engine",
        "map_server"
      ],
      "servedByLtcs": [
        "geoprocessing_engine",
        "map_server"
      ],
      "servedByLacs": [
        "portal_spatial",
        "valid_docketing"
      ],
      "commonality": "Shared",
      "lifecycleStage": "S03 Validate and register",
      "lgamNodes": [
        {
          "id": "CA-07",
          "name": "Geographical",
          "layer": "Corporate Areas"
        },
        {
          "id": "DAT-08",
          "name": "Geospatial data",
          "layer": "Data and Information"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-01"
      ]
    },
    {
      "id": "valid_ack_invalid_fn",
      "label": "Issue Acknowledgement or Invalidation Notice",
      "title": "Issue Acknowledgement or Invalidation Notice",
      "type": "function",
      "entityType": "function",
      "elementKind": "Business function",
      "containers": [
        "VALID"
      ],
      "genericTitle": "Statutory Notice Issuance & Invalidation Management",
      "dmProcessIds": [
        "DM-03-04"
      ],
      "stages": [
        2
      ],
      "reuseScope": "pattern",
      "reuseCategory": "Candidate reusable · Pattern hypothesis",
      "genericAbility": "Issues formal statutory registration acknowledgement with target determination date, or dispatches invalidation notice specifying missing particulars.",
      "dmContext": "Calculates statutory determination clock (8/13/16 weeks), generates registration notice with unique reference, or freezes statutory clock and dispatches invalidation letter with 21-day rectification deadline.",
      "domainObjects": [
        "Application",
        "Applicant",
        "Notification"
      ],
      "views": {
        "container": {
          "label": "Issue Acknowledgement or Invalidation Notice",
          "showTags": true,
          "visible": true
        },
        "process": {
          "label": "Issue validation notice",
          "showTags": false,
          "visible": true
        }
      },
      "detail": {
        "purpose": {
          "summary": "Issues formal statutory registration acknowledgement or invalidation notice with missing item checklist",
          "content": [
            "Calculates statutory determination clock (8/13/16 weeks), generates registration notice with unique reference, or freezes statutory clock and dispatches invalidation letter with 21-day rectification deadline."
          ]
        }
      },
      "deployedOnto": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "servedByLtcs": [
        "messaging_gateway",
        "workflow_orchestrator"
      ],
      "servedByLacs": [
        "notify_dispatch",
        "valid_docketing"
      ],
      "commonality": "Common",
      "lifecycleStage": "S03 Validate and register",
      "lgamNodes": [
        {
          "id": "CAP-03",
          "name": "Email",
          "layer": "Capabilities"
        },
        {
          "id": "CAP-09",
          "name": "Workflow",
          "layer": "Capabilities"
        }
      ],
      "constraintIds": [
        "LEG-DMPO-2015"
      ],
      "exchangeIds": [
        "EX-01"
      ]
    }
  ],
  "containers": [
    {
      "id": "PORTAL",
      "label": "Submission & Intake",
      "role": "core",
      "componentIds": [
        "portal_preapp_fn",
        "portal_boundary_screen",
        "portal_formulate",
        "portal_fee_settle",
        "portal_intake",
        "portal_spatial",
        "portal_forms",
        "portal_fees",
        "cms_payment",
        "portal_citizen_id"
      ]
    },
    {
      "id": "VALID",
      "label": "Validation & Registration",
      "role": "core",
      "componentIds": [
        "rules_check",
        "valid_constraints_history_fn",
        "cms_reg",
        "valid_ack_invalid_fn",
        "valid_docketing",
        "rules_engine",
        "portal_spatial",
        "notify_dispatch",
        "lac_statutory_clocks"
      ]
    },
    {
      "id": "CONSULT",
      "label": "Consultation & Publicity",
      "role": "branch",
      "componentIds": [
        "consult_statutory",
        "consult_public",
        "consult_moderation_fn",
        "public_engagement",
        "consult_moderation",
        "consult_referral_engine",
        "notify_dispatch",
        "portal_forms"
      ]
    },
    {
      "id": "CMS",
      "label": "Assessment & Determination",
      "role": "core",
      "componentIds": [
        "cms_assess",
        "cms_eia_screening",
        "cms_obligations_fn",
        "cms_conditions",
        "cms_committee_fn",
        "cms_determ",
        "cms_policy_engine",
        "cms_eia_manager",
        "cms_dev_obligations",
        "cms_condition_formulator",
        "cms_delegation_router",
        "cms_committee_reporting",
        "cms_workflow",
        "lac_statutory_clocks",
        "notify_dispatch"
      ]
    },
    {
      "id": "POSTDEC",
      "label": "Post-Decision, Monitoring & Appeals",
      "role": "core",
      "componentIds": [
        "postdec_cond_discharge_fn",
        "postdec_amendments_fn",
        "postdec_monitoring_fn",
        "cms_appeals_fn",
        "postdec_subcase_mgr",
        "postdec_obligations_monitor",
        "cms_appeals_manager",
        "lac_statutory_clocks"
      ]
    },
    {
      "id": "PUBREC",
      "label": "Publication & Records",
      "role": "core",
      "componentIds": [
        "pubrec_register",
        "pubrec_land_charges",
        "pubrec_con29_fn",
        "pubrec_open_data_fn",
        "pubrec_reporting",
        "pubrec_handover_fn",
        "pubrec_register_portal",
        "pubrec_public_search",
        "pubrec_spatial",
        "pubrec_con29_compiler",
        "pubrec_data",
        "pubrec_reporting_eng",
        "pubrec_handover_bridge",
        "doc_mgmt"
      ]
    },
    {
      "id": "ENFORCE",
      "label": "Enforcement & Compliance",
      "role": "branch",
      "componentIds": [
        "enforce_triage",
        "enforce_investigate",
        "enforce_action",
        "enforce_ledger_register",
        "portal_forms",
        "cms_workflow",
        "notify_dispatch"
      ]
    },
    {
      "id": "INGRESS_REF",
      "label": "Ingress and Reference",
      "role": "perimeter",
      "position": "west",
      "componentIds": [
        "applicant",
        "natportal"
      ]
    },
    {
      "id": "CONSULT_REF",
      "label": "Consult and Reference",
      "role": "perimeter",
      "position": "north",
      "componentIds": [
        "public",
        "consultees",
        "mapping",
        "titlereg",
        "ext_pp_bc"
      ]
    },
    {
      "id": "EGRESS_REF",
      "label": "Egress and Reference",
      "role": "perimeter",
      "position": "east",
      "componentIds": [
        "applicant",
        "public",
        "opendata",
        "ext_pins"
      ]
    }
  ],
  "relationships": [
    {
      "source": "applicant",
      "containers": {
        "INGRESS_REF": [
          {
            "to": "portal_preapp_fn",
            "type": "primary",
            "label": "Pre-application enquiry & screening",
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
          "type": "external",
          "label": "Import application payload"
        }
      ]
    },
    {
      "source": "portal_preapp_fn",
      "edges": [
        {
          "to": "portal_boundary_screen",
          "type": "primary",
          "label": "Proceed to formal application",
          "processOrder": 2
        },
        {
          "to": "portal_spatial",
          "type": "uses"
        },
        {
          "to": "portal_forms",
          "type": "uses"
        }
      ]
    },
    {
      "source": "portal_boundary_screen",
      "edges": [
        {
          "to": "portal_formulate",
          "type": "primary",
          "label": "Constraint checklist verified",
          "processOrder": 3
        },
        {
          "to": "portal_spatial",
          "type": "uses"
        }
      ]
    },
    {
      "source": "portal_formulate",
      "edges": [
        {
          "to": "portal_fee_settle",
          "type": "primary",
          "label": "Submit particulars for fee calculation",
          "processOrder": 4
        },
        {
          "to": "portal_forms",
          "type": "uses"
        },
        {
          "to": "portal_citizen_id",
          "type": "uses"
        }
      ]
    },
    {
      "source": "portal_fee_settle",
      "edges": [
        {
          "to": "portal_intake",
          "type": "primary",
          "label": "Payment confirmed & signed",
          "processOrder": 5
        },
        {
          "to": "portal_fees",
          "type": "uses"
        },
        {
          "to": "cms_payment",
          "type": "uses"
        }
      ]
    },
    {
      "source": "portal_intake",
      "edges": [
        {
          "to": "rules_check",
          "type": "primary",
          "label": "Handoff to validation",
          "processOrder": 6
        },
        {
          "to": "portal_forms",
          "type": "uses"
        },
        {
          "to": "portal_citizen_id",
          "type": "uses"
        }
      ]
    },
    {
      "source": "rules_check",
      "edges": [
        {
          "to": "valid_constraints_history_fn",
          "type": "primary",
          "label": "Check site constraints & planning history",
          "processOrder": 7
        },
        {
          "to": "rules_engine",
          "type": "uses"
        },
        {
          "to": "valid_docketing",
          "type": "uses"
        }
      ]
    },
    {
      "source": "valid_constraints_history_fn",
      "edges": [
        {
          "to": "cms_reg",
          "type": "primary",
          "label": "Constraints & history verified; proceed to registration",
          "processOrder": 8
        },
        {
          "to": "portal_spatial",
          "type": "uses"
        },
        {
          "to": "valid_docketing",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_reg",
      "edges": [
        {
          "to": "valid_ack_invalid_fn",
          "type": "primary",
          "label": "Application registered & officer allocated",
          "processOrder": 9
        },
        {
          "to": "valid_docketing",
          "type": "uses"
        },
        {
          "to": "lac_statutory_clocks",
          "type": "uses"
        }
      ]
    },
    {
      "source": "valid_ack_invalid_fn",
      "edges": [
        {
          "to": "consult_statutory",
          "type": "primary",
          "label": "Statutory consultation",
          "processOrder": 10
        },
        {
          "to": "consult_public",
          "type": "primary",
          "label": "Public notification",
          "processOrder": 10
        },
        {
          "to": "cms_assess",
          "type": "primary",
          "label": "Initiate planning appraisal",
          "processOrder": 10
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        },
        {
          "to": "valid_docketing",
          "type": "uses"
        }
      ]
    },
    {
      "source": "consult_statutory",
      "edges": [
        {
          "to": "consult_public",
          "type": "primary",
          "label": "Consultee referrals dispatched; notify public",
          "processOrder": 11
        },
        {
          "to": "consultees",
          "type": "external",
          "label": "Schedule 4 referral [21-day clock]"
        },
        {
          "to": "consult_referral_engine",
          "type": "uses"
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        }
      ]
    },
    {
      "source": "consultees",
      "edges": [
        {
          "to": "consult_statutory",
          "type": "external",
          "label": "Submit consultee response"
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
            "label": "Submit representations"
          }
        ]
      }
    },
    {
      "source": "consult_public",
      "edges": [
        {
          "to": "consult_moderation_fn",
          "type": "primary",
          "label": "Ingest comments for redaction",
          "processOrder": 12
        },
        {
          "to": "public_engagement",
          "type": "uses"
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        }
      ]
    },
    {
      "source": "consult_moderation_fn",
      "edges": [
        {
          "to": "cms_assess",
          "type": "primary",
          "label": "Moderated representations feeding assessment",
          "processOrder": 13
        },
        {
          "to": "consult_moderation",
          "type": "uses"
        },
        {
          "to": "portal_forms",
          "type": "uses"
        }
      ]
    },
    {
      "source": "ext_pp_bc",
      "edges": [
        {
          "to": "cms_assess",
          "type": "external",
          "label": "Adopted Local Plan policies & spatial designations [PP-P19]"
        }
      ]
    },
    {
      "source": "cms_assess",
      "edges": [
        {
          "to": "cms_eia_screening",
          "type": "primary",
          "label": "Policy balance & spatial review",
          "processOrder": 14
        },
        {
          "to": "titlereg",
          "type": "external",
          "label": "Title verification"
        },
        {
          "to": "cms_policy_engine",
          "type": "uses"
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_eia_screening",
      "edges": [
        {
          "to": "cms_obligations_fn",
          "type": "primary",
          "label": "Environmental sign-off",
          "processOrder": 15
        },
        {
          "to": "cms_eia_manager",
          "type": "uses"
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_obligations_fn",
      "edges": [
        {
          "to": "cms_conditions",
          "type": "primary",
          "label": "Obligations & tariff heads agreed",
          "processOrder": 16
        },
        {
          "to": "cms_dev_obligations",
          "type": "uses"
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_conditions",
      "edges": [
        {
          "to": "cms_committee_fn",
          "type": "primary",
          "label": "Draft conditions formulated",
          "processOrder": 17
        },
        {
          "to": "cms_condition_formulator",
          "type": "uses"
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_committee_fn",
      "edges": [
        {
          "to": "cms_determ",
          "type": "primary",
          "label": "Officer report & recommendation",
          "processOrder": 18
        },
        {
          "to": "cms_committee_reporting",
          "type": "uses"
        },
        {
          "to": "cms_delegation_router",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_determ",
      "edges": [
        {
          "to": "postdec_cond_discharge_fn",
          "type": "primary",
          "label": "Post-consent condition discharge & minor amendments",
          "processOrder": 19
        },
        {
          "to": "pubrec_register",
          "type": "primary",
          "label": "Record determination",
          "processOrder": 19
        },
        {
          "to": "EGRESS_REF_applicant",
          "type": "primary",
          "label": "Issue statutory decision notice",
          "processOrder": 19
        },
        {
          "to": "cms_delegation_router",
          "type": "uses"
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        },
        {
          "to": "lac_statutory_clocks",
          "type": "uses"
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        }
      ]
    },
    {
      "source": "postdec_cond_discharge_fn",
      "edges": [
        {
          "to": "postdec_amendments_fn",
          "type": "primary",
          "label": "Discharge confirmed; sub-case variations",
          "processOrder": 20
        },
        {
          "to": "postdec_subcase_mgr",
          "type": "uses"
        },
        {
          "to": "lac_statutory_clocks",
          "type": "uses"
        }
      ]
    },
    {
      "source": "postdec_amendments_fn",
      "edges": [
        {
          "to": "postdec_monitoring_fn",
          "type": "primary",
          "label": "Approved details trigger compliance monitoring",
          "processOrder": 21
        },
        {
          "to": "pubrec_register",
          "type": "primary",
          "label": "Register s96A/s73 decisions"
        },
        {
          "to": "postdec_subcase_mgr",
          "type": "uses"
        },
        {
          "to": "lac_statutory_clocks",
          "type": "uses"
        }
      ]
    },
    {
      "source": "postdec_monitoring_fn",
      "edges": [
        {
          "to": "cms_appeals_fn",
          "type": "primary",
          "label": "Appeals against condition refusal / non-determination",
          "processOrder": 22
        },
        {
          "to": "enforce_triage",
          "type": "trigger",
          "label": "Breach of condition or s106 non-compliance"
        },
        {
          "to": "postdec_obligations_monitor",
          "type": "uses"
        },
        {
          "to": "lac_statutory_clocks",
          "type": "uses"
        }
      ]
    },
    {
      "source": "cms_appeals_fn",
      "edges": [
        {
          "to": "ext_pins",
          "type": "external",
          "label": "Appeal dossier [INT-07]"
        },
        {
          "to": "cms_appeals_manager",
          "type": "uses"
        },
        {
          "to": "lac_statutory_clocks",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_register",
      "edges": [
        {
          "to": "pubrec_land_charges",
          "type": "primary",
          "label": "Sync charges to national register",
          "processOrder": 23
        },
        {
          "to": "EGRESS_REF_public",
          "type": "external",
          "label": "Public register access"
        },
        {
          "to": "pubrec_register_portal",
          "type": "uses"
        },
        {
          "to": "pubrec_public_search",
          "type": "uses"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_land_charges",
      "edges": [
        {
          "to": "pubrec_con29_fn",
          "type": "primary",
          "label": "Provide LLC record for search compilation",
          "processOrder": 24
        },
        {
          "to": "titlereg",
          "type": "external",
          "label": "HMLR LLC register API sync [INT-07]"
        },
        {
          "to": "mapping",
          "type": "external",
          "label": "Spatial layer sync"
        },
        {
          "to": "pubrec_spatial",
          "type": "uses"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_con29_fn",
      "edges": [
        {
          "to": "pubrec_open_data_fn",
          "type": "primary",
          "label": "Completed search records dispatched",
          "processOrder": 25
        },
        {
          "to": "ext_pp_bc",
          "type": "external",
          "label": "Federated CON29 queries to BC/PP/Highways"
        },
        {
          "to": "pubrec_con29_compiler",
          "type": "uses"
        },
        {
          "to": "pubrec_public_search",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_open_data_fn",
      "edges": [
        {
          "to": "pubrec_reporting",
          "type": "primary",
          "label": "Validated open data records syndicated",
          "processOrder": 26
        },
        {
          "to": "opendata",
          "type": "external",
          "label": "Planning data export [INT-02]"
        },
        {
          "to": "pubrec_data",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_reporting",
      "edges": [
        {
          "to": "pubrec_handover_fn",
          "type": "primary",
          "label": "Record metrics and trigger downstream handover",
          "processOrder": 27
        },
        {
          "to": "pubrec_reporting_eng",
          "type": "uses"
        },
        {
          "to": "doc_mgmt",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_handover_fn",
      "edges": [
        {
          "to": "ext_pp_bc",
          "type": "external",
          "label": "Building Control commencement & completion handover [BC-P01/P13]"
        },
        {
          "to": "pubrec_handover_bridge",
          "type": "uses"
        }
      ]
    },
    {
      "source": "enforce_triage",
      "edges": [
        {
          "to": "enforce_investigate",
          "type": "primary",
          "label": "Expediency confirmed for investigation",
          "processOrder": 28
        },
        {
          "to": "portal_forms",
          "type": "uses"
        },
        {
          "to": "enforce_ledger_register",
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
          "label": "Breach substantiated & formal action expedient",
          "processOrder": 29
        },
        {
          "to": "enforce_ledger_register",
          "type": "uses"
        },
        {
          "to": "cms_workflow",
          "type": "uses"
        }
      ]
    },
    {
      "source": "enforce_action",
      "edges": [
        {
          "to": "pubrec_land_charges",
          "type": "data",
          "label": "Register enforcement notice as land charge"
        },
        {
          "to": "enforce_ledger_register",
          "type": "uses"
        },
        {
          "to": "notify_dispatch",
          "type": "uses"
        }
      ]
    }
  ],
  "erdDiagram": "erDiagram\n    DEVELOPMENT ||--o{ CONSULTATION : \"receives\"\n    DEVELOPMENT ||--o{ APPLICATION : \"subject of\"\n    DEVELOPMENT ||--o{ CONSIDERATION : \"raises\"\n    SITE ||--o{ DEVELOPMENT : \"location of\"\n    SITE ||--o{ CONSTRAINT : \"has\"\n\n    APPLICANT ||--o{ APPLICATION : \"makes\"\n    APPLICATION ||--o{ EVIDENCE : \"supported by\"\n    APPLICATION ||--|| DECISION : \"results in\"\n    APPLICATION ||--o{ CONDITIONS : \"has\"\n    DECISION ||..o{ CONDITIONS : \"attaches\"\n\n    CONSTRAINT ||--o{ CONSIDERATION : \"determines\"\n    CONSTRAINT ||..o{ POLICY : \"linked to\"\n    CONSTRAINT ||..o{ CONDITIONS : \"informs\"\n    CONSIDERATION }o..o{ POLICY : \"guided by\"",
  "valueStreamStages": [
    {
      "id": "stage_0_preapp",
      "order": 0,
      "kind": "core",
      "name": "Pre-Application Advice & Feasibility",
      "summary": "Non-statutory and discretionary engagement assessing proposal feasibility against development plan policies prior to formal application submission.",
      "statutoryClock": "Non-statutory / Local authority SLA target (typically 20 working days)",
      "statutoryBasis": "Town and Country Planning Act 1990 s.61Z (as inserted by Housing and Planning Act 2016); Local Government Act 2003 s.93 discretionary charging",
      "triggers": "Prospective applicant requests informal planning guidance, pre-application advice, or EIA screening/scoping",
      "delivers": "Authoritative pre-application planning advice notice, validation checklist guidance, and fee estimate",
      "enabledBy": [
        "portal_preapp_fn",
        "portal_spatial"
      ]
    },
    {
      "id": "stage_1_submission",
      "order": 1,
      "kind": "core",
      "name": "Submission & Gatekeeping Intake",
      "summary": "Citizen and agent intake capturing structured application forms, digital ownership certificates, GIS site boundaries, and fees via direct or national portal channels.",
      "statutoryClock": "Initial receipt timestamping (Day 0); no statutory clock running until valid",
      "statutoryBasis": "Town and Country Planning (Development Management Procedure) (England) Order 2015 (DMPO 2015) Art. 7; Planning Fees Regulations 2012 (SI 2012/2920)",
      "triggers": "Applicant submits digital application package with fee payment",
      "delivers": "Validated submission package, payment confirmation, and intake receipt reference",
      "enabledBy": [
        "cms_payment",
        "portal_fees",
        "portal_forms",
        "portal_intake",
        "portal_spatial"
      ]
    },
    {
      "id": "stage_2_validation",
      "order": 2,
      "kind": "core",
      "name": "Validation & Statutory Registration",
      "summary": "Pre-flight completeness verification against national and local validation requirements, address matching, gazetteer linkage, and case file creation.",
      "statutoryClock": "Validation review target 3–5 working days; statutory 8/13/16-week determination clock starts on Day 1 upon confirmation of validity",
      "statutoryBasis": "DMPO 2015 Art. 11, 14 & 34; Town and Country Planning Act 1990 s.62",
      "triggers": "New application payload received from intake",
      "delivers": "Statutory validation notice, official planning case reference (e.g. 24/01234/FUL), and statutory clock initiation",
      "enabledBy": [
        "valid_ack_invalid_fn",
        "cms_reg",
        "cms_workflow",
        "rules_check",
        "rules_engine"
      ]
    },
    {
      "id": "stage_3_consultation",
      "order": 3,
      "kind": "core",
      "name": "Consultation & Publicity",
      "summary": "Statutory public notification, neighbour notification letters, site notice publishing, press notice advertising, and Schedule 4 statutory consultee consultation.",
      "statutoryClock": "21-day statutory public and consultee consultation window (DMPO 2015 Art. 15, 16, 33)",
      "statutoryBasis": "DMPO 2015 Art. 15 (publicity), Art. 16 (statutory consultees), Art. 33 (representations)",
      "triggers": "Application validated and formally registered",
      "delivers": "Consultee response records, public representations register, and consolidated consultation digest",
      "enabledBy": [
        "cms_workflow",
        "consult_public",
        "consult_statutory",
        "inbound_messaging",
        "notify_dispatch",
        "public_engagement",
        "pubrec_register"
      ]
    },
    {
      "id": "stage_4_assessment",
      "order": 4,
      "kind": "core",
      "name": "Assessment & Recommendation",
      "summary": "Substantive planning evaluation by case officer, site inspection, Local Plan policy appraisal, BNG and environmental impact assessment, and officer report recommendation.",
      "statutoryClock": "Ongoing within statutory 8/13/16-week envelope; targets recommendation by Week 6/10",
      "statutoryBasis": "Town and Country Planning Act 1990 s.70(2); Planning and Compulsory Purchase Act 2004 s.38(6); National Planning Policy Framework (NPPF); Environment Act 2021 (BNG)",
      "triggers": "Consultation window closes and officer allocation confirmed",
      "delivers": "Officer delegated report or committee recommendation with draft conditions and legal obligations",
      "enabledBy": [
        "cms_alloc",
        "cms_assess",
        "cms_eia_screening",
        "cms_workflow"
      ]
    },
    {
      "id": "stage_5_determination",
      "order": 5,
      "kind": "core",
      "name": "Determination & Notice Issue",
      "summary": "Final decision execution via delegated officer authorization or planning committee resolution, decision notice drafting, and legal instrument sealing.",
      "statutoryClock": "Target determination within statutory deadline: 8 weeks (minor), 13 weeks (major), 16 weeks (EIA) under DMPO Art. 34, unless extension agreed",
      "statutoryBasis": "DMPO 2015 Art. 35 (written notice of decision); Town and Country Planning Act 1990 s.71; Local Government Act 1972 s.101",
      "triggers": "Officer recommendation approved or committee resolution passed",
      "delivers": "Official Planning Decision Notice (Grant with conditions, Refusal with reasons, or Split decision)",
      "enabledBy": [
        "cms_committee_fn",
        "cms_determ",
        "cms_obligations_fn",
        "cms_workflow",
        "notify_dispatch"
      ]
    },
    {
      "id": "stage_6_post_decision",
      "order": 6,
      "kind": "core",
      "name": "Post-Decision & Register Inscription",
      "summary": "Statutory register inscription, Local Land Charges (LLC1) registration, national open data publication, building control handover, and returns reporting.",
      "statutoryClock": "Statutory register updated within statutory deadlines; quarterly PS1/PS2 returns",
      "statutoryBasis": "Town and Country Planning Act 1990 s.69; Local Land Charges Act 1975; Levelling-up and Regeneration Act 2023 open data provisions",
      "triggers": "Decision notice formally issued",
      "delivers": "Statutory Planning Register entry, Local Land Charges registry update, national open data JSON payload, and Building Control handover record",
      "enabledBy": [
        "cms_conditions",
        "pubrec_handover_fn",
        "pubrec_data",
        "pubrec_register",
        "pubrec_reporting",
        "pubrec_spatial"
      ]
    },
    {
      "id": "spur_invalid_remediation",
      "order": null,
      "kind": "spur",
      "name": "Invalidation Remediation Gate",
      "summary": "Statutory gate handling applications failing validation checklists: issuing Invalidation Notices, pausing the statutory determination clock, tracking applicant remediation responses, and handling refund/disposal upon expiry.",
      "statutoryClock": "Determination clock paused; 21 or 28-day remediation window for applicant to submit missing materials",
      "statutoryBasis": "DMPO 2015 Art. 11 (validation disputes) & Art. 12",
      "triggers": "Validation check identifies missing mandatory plans, fee deficit, or invalid certificates",
      "delivers": "Invalidation notice, remedial submission receipts, or file closure/refund order",
      "enabledBy": [
        "valid_ack_invalid_fn",
        "cms_reg",
        "notify_dispatch"
      ]
    },
    {
      "id": "spur_committee",
      "order": null,
      "kind": "spur",
      "name": "Planning Committee Governance",
      "summary": "Democratic governance gate routing sensitive, major, or member-called-in applications to Planning Committee for public debate, officer presentation, and member determination.",
      "statutoryClock": "Aligned with scheduled committee cycle dates (typically monthly) with 5-day agenda publication statutory lead",
      "statutoryBasis": "Local Government Act 1972 s.100A-K (access to information) & s.101 (arrangements for discharge of functions)",
      "triggers": "Scheme exceeds officer delegation threshold or member call-in requested within statutory window",
      "delivers": "Published committee agenda, public speaker registrations, and recorded committee minute/resolution",
      "enabledBy": [
        "cms_committee_fn",
        "cms_determ"
      ]
    },
    {
      "id": "spur_appeals",
      "order": null,
      "kind": "spur",
      "name": "Planning Appeals (PINS) Redetermination",
      "summary": "Independent redetermination process by the Planning Inspectorate (PINS) following refusal, non-determination (clock expiry), or unacceptable conditions.",
      "statutoryClock": "6 months from decision date (12 weeks for householder); PINS timetable for statements, hearing, or inquiry",
      "statutoryBasis": "Town and Country Planning Act 1990 s.78 (right of appeal) & s.79 (determination of appeals)",
      "triggers": "Applicant lodges appeal with PINS under s.78",
      "delivers": "LPA Questionnaire and appeal statement bundle, Rule 6 party statements, and Inspector Appeal Decision letter",
      "enabledBy": [
        "cms_appeals"
      ]
    },
    {
      "id": "spur_conditions",
      "order": null,
      "kind": "spur",
      "name": "Condition Discharge & S106/CIL Compliance",
      "summary": "Post-consent compliance workflow managing Discharge of Conditions (DoC) applications, phasing trigger monitoring, Section 106 obligation covenants, and CIL demand notices.",
      "statutoryClock": "8-week statutory clock for Discharge of Conditions applications (DMPO 2015 Art. 27); deemed discharge triggers",
      "statutoryBasis": "Town and Country Planning Act 1990 s.106; DMPO 2015 Art. 27; Community Infrastructure Levy Regulations 2010 (SI 2010/948)",
      "triggers": "Applicant submits formal Discharge of Conditions (DoC) application or reaches development commencement trigger",
      "delivers": "Condition discharge confirmation notice, Section 106 compliance certificate, or CIL demand notice",
      "enabledBy": [
        "cms_conditions",
        "cms_payment",
        "cms_obligations_fn"
      ]
    },
    {
      "id": "spur_enforcement",
      "order": null,
      "kind": "spur",
      "name": "Enforcement & Breach Investigation",
      "summary": "Reactive and proactive investigation of alleged breaches of planning control, lawful development certificate verification, Planning Contravention Notices (PCN), and formal Enforcement Notices.",
      "statutoryClock": "Strict statutory immunity periods: 4 years (operational development / dwelling conversion) or 10 years (change of use / breach of condition) under s.171B (subject to LURA 2023 10-year transition)",
      "statutoryBasis": "Town and Country Planning Act 1990 Part VII (ss.171A–196D); Planning and Compensation Act 1991; Levelling-up and Regeneration Act 2023 s.115",
      "triggers": "Public complaint, officer report, or condition monitoring identifying potential unauthorised development",
      "delivers": "Breach investigation report, Planning Contravention Notice (PCN), Enforcement Notice, Stop Notice, or Certificate of Lawfulness",
      "enabledBy": [
        "enforce_action",
        "enforce_investigate"
      ]
    },
    {
      "id": "spur_amendments",
      "order": null,
      "kind": "spur",
      "name": "Section 73 / 96A Amendments",
      "summary": "Post-consent modification handling: Non-Material Amendments under Section 96A and Minor Material Amendments (variation of condition) under Section 73.",
      "statutoryClock": "28 days for s.96A non-material amendments; 8 or 13 weeks for s.73 minor material variations",
      "statutoryBasis": "Town and Country Planning Act 1990 s.73 (determination of applications to develop land without compliance with conditions previously attached) & s.96A (power to make non-material changes to planning permission)",
      "triggers": "Applicant applies for minor design changes or variation of approved plans condition",
      "delivers": "Section 96A non-material amendment notice or Section 73 new planning permission notice",
      "enabledBy": [
        "postdec_amendments_fn"
      ]
    }
  ],
  "constraints": [
    {
      "id": "LEG-TCPA-1990",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Town and Country Planning Act 1990 (as amended)",
      "shortLabel": "TCPA 1990",
      "spElement": "SP5",
      "authorityOrSource": "Primary Legislation (UK Parliament)",
      "differenceId": null,
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/ukpga/1990/8/contents",
      "description": "The foundational primary statute governing development management in England and Wales. Establishes the requirement for planning permission, Section 70 determination powers and considerations, Section 106 planning obligations, Part VII enforcement regimes, and Section 78 rights of appeal.",
      "keyProvisions": [
        { "ref": "Section 57", "text": "Requirement for planning permission for development" },
        { "ref": "Section 69", "text": "Duty to keep permanent public register of applications and decisions" },
        { "ref": "Section 70(2)", "text": "Determination in accordance with development plan and material considerations" },
        { "ref": "Section 78", "text": "Right of appeal to the Secretary of State (PINS) on refusal or non-determination" },
        { "ref": "Section 106", "text": "Bilateral planning obligations and deeds running with the land" },
        { "ref": "Part VII (ss.171A–196D)", "text": "Enforcement time limits, contravention notices, enforcement notices, and prosecution" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "TIME-GUARANTEE-26W",
          "label": "Statutory planning guarantee fee refund framework"
        },
        {
          "type": "mandates",
          "targetId": "TIME-ENF-10Y",
          "label": "Statutory enforcement time limits and immunity horizons"
        },
        {
          "type": "mandates",
          "targetId": "RULE-LOCAL-PLAN",
          "label": "Primacy of development plan in s.70(2) determinations"
        },
        {
          "type": "mandates",
          "targetId": "RULE-CIL-S106",
          "label": "Section 106 planning obligations mechanism"
        },
        {
          "type": "mandates",
          "targetId": "RULE-MODEL-CONDITIONS",
          "label": "Imposition of planning conditions under s.70 & s.72"
        },
        {
          "type": "mandates",
          "targetId": "RULE-ENF-EXPEDIENCY",
          "label": "Enforcement expediency test under s.172"
        },
        {
          "type": "mandates",
          "targetId": "CON-PUBLIC-REGISTER",
          "label": "Duty to maintain statutory planning register under s.69"
        },
        {
          "type": "mandates",
          "targetId": "LEG-DMPO-2015",
          "label": "Enabling statutory instrument powers for procedural orders"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_determ",
          "cms_conditions",
          "cms_obligations_fn",
          "enforce_investigate",
          "enforce_action",
          "cms_appeals",
          "pubrec_register"
        ],
        "componentIds": [
          "rules_engine_ltc",
          "workflow_orchestrator",
          "cms_condition_formulator",
          "cms_delegation_router"
        ],
        "exchangeIds": [
          "EX-05",
          "EX-06",
          "EX-07",
          "EX-11"
        ]
      }
    },
    {
      "id": "LEG-PCPA-2004",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Planning and Compulsory Purchase Act 2004 (s.38(6))",
      "shortLabel": "PCPA 2004",
      "spElement": "SP5",
      "authorityOrSource": "Primary Legislation (UK Parliament)",
      "differenceId": null,
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/ukpga/2004/5/section/38",
      "description": "Establishes the statutory primacy of the development plan: Section 38(6) directs that determinations must be made in accordance with the adopted development plan unless material considerations indicate otherwise. Also establishes the Local Development Framework regime and statutory 5-year review timetables.",
      "keyProvisions": [
        { "ref": "Section 38(6)", "text": "Plan-led presumption: determination must be made in accordance with the development plan unless material considerations indicate otherwise" },
        { "ref": "Part 2", "text": "Local Development Documents, Policies Map, and statutory plan review cycle" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "RULE-LOCAL-PLAN",
          "label": "Section 38(6) statutory presumption in favour of adopted Local Plan"
        },
        {
          "type": "mandates",
          "targetId": "TIME-PLAN-30M",
          "label": "Statutory local plan preparation and review horizons"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_assess",
          "cms_eia_screening",
          "cms_bng_appraisal"
        ],
        "componentIds": [
          "cms_policy_engine",
          "rules_engine_ltc",
          "spatial_database"
        ],
        "exchangeIds": [
          "EX-04",
          "EX-06"
        ]
      }
    },
    {
      "id": "LEG-DMPO-2015",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Town and Country Planning (Development Management Procedure) Order 2015 (SI 2015/595)",
      "shortLabel": "DMPO 2015",
      "spElement": "SP5",
      "authorityOrSource": "Statutory Instrument (UK Government / MHCLG)",
      "differenceId": null,
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/uksi/2015/595/contents/made",
      "description": "The core secondary procedural legislation for development management in England. Prescribes national requirements for application validation (Art. 11), statutory consultee referrals (Sched. 4), publicity and neighbour notification (Arts. 15-16), determination clocks (Art. 34), condition discharge (Art. 27), and public registers (Art. 40).",
      "keyProvisions": [
        { "ref": "Articles 7 & 11", "text": "Standard application requirements, ownership certificates, and national/local validation lists" },
        { "ref": "Articles 15 & 16", "text": "Statutory publicity (site notices, press notices, neighbour notifications) and 21-day representations window" },
        { "ref": "Article 22 & Schedule 4", "text": "Mandatory consultation with statutory consultees and 21-day response duty" },
        { "ref": "Article 27", "text": "Applications for approval of details reserved by condition (8-week clock)" },
        { "ref": "Article 34", "text": "Statutory determination periods (8 weeks minor, 13 weeks major, 16 weeks EIA)" },
        { "ref": "Article 40", "text": "Contents and maintenance of the statutory planning register" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "TIME-DMPO-8-13-16W",
          "label": "Article 34 statutory determination clocks (8/13/16 weeks)"
        },
        {
          "type": "mandates",
          "targetId": "TIME-CONSULT-21D",
          "label": "Articles 15 & 16 minimum 21-day consultation periods"
        },
        {
          "type": "mandates",
          "targetId": "TIME-DOC-8W-S96A-28D",
          "label": "Condition discharge (8 weeks) and s96A non-material amendments (28 days)"
        },
        {
          "type": "mandates",
          "targetId": "RULE-VAL-LIST",
          "label": "Article 11 mandatory national validation requirements and local list"
        },
        {
          "type": "mandates",
          "targetId": "RULE-CONSULTEE-MATRIX",
          "label": "Schedule 4 statutory consultee consultation triggers"
        },
        {
          "type": "mandates",
          "targetId": "STD-1APP",
          "label": "Mandatory standard national application form data"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "portal_intake",
          "rules_check",
          "cms_reg",
          "cms_alloc",
          "consult_public",
          "consult_statutory",
          "cms_determ",
          "cms_conditions",
          "valid_invalid_mgmt_fn",
          "valid_constraints_history_fn",
          "valid_ack_invalid_fn"
        ],
        "componentIds": [
          "portal_fees",
          "portal_spatial",
          "rules_engine",
          "validation_rules_engine",
          "workflow_orchestrator",
          "messaging_gateway",
          "lac_statutory_clocks"
        ],
        "exchangeIds": [
          "EX-01",
          "EX-02",
          "EX-03",
          "EX-06",
          "EX-07"
        ]
      }
    },
    {
      "id": "LEG-FEES-2012",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Town and Country Planning (Fees for Applications, Deemed Applications, Requests and Site Visits) (England) Regulations 2012 (SI 2012/2920 as amended)",
      "shortLabel": "Fees Regs 2012",
      "spElement": "SP5",
      "authorityOrSource": "Statutory Instrument (UK Government / MHCLG)",
      "differenceId": "D-02",
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/uksi/2012/2920/contents/made",
      "description": "National statutory schedule prescribing application fees by category (residential, commercial, agriculture, operations), calculation unit formulas, statutory exemptions (disability adaptations, revised applications within 12 months), and the Regulation 9A Planning Guarantee 26-week refund horizon.",
      "keyProvisions": [
        { "ref": "Regulation 3 & Schedule 1", "text": "Nationally fixed statutory fee categories and calculation schedules" },
        { "ref": "Regulation 9A", "text": "Planning Guarantee: mandatory fee refund after 26 weeks without written extension of time" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "RULE-FEE-2012",
          "label": "Statutory fee calculation schedules, category multipliers, and exemption rules"
        },
        {
          "type": "mandates",
          "targetId": "TIME-GUARANTEE-26W",
          "label": "Regulation 9A Planning Guarantee fee refund trigger at 26 weeks"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-02",
          "label": "Drives national statutory vs local discretionary fee schedule variations"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "portal_fees",
          "portal_fee_settle",
          "rules_check"
        ],
        "componentIds": [
          "portal_fee_rules",
          "payment_gateway",
          "card_payment_authorisation",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-01"
        ]
      }
    },
    {
      "id": "LEG-CIL-2010",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Community Infrastructure Levy Regulations 2010 (SI 2010/948 as amended)",
      "shortLabel": "CIL Regs 2010",
      "spElement": "SP5",
      "authorityOrSource": "Statutory Instrument (UK Government / MHCLG)",
      "differenceId": "D-03",
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/uksi/2010/948/contents/made",
      "description": "Statutory regulations governing CIL charging schedule adoption, indexation against the BCIS All-in Tender Price Index, relief and exemption determinations, statutory Liability and Demand Notices, and Regulation 122 tests for Section 106 planning obligations.",
      "keyProvisions": [
        { "ref": "Part 2 & 6", "text": "Charging schedules, chargeable area calculation, and BCIS indexation" },
        { "ref": "Regulation 122", "text": "Three statutory tests limiting use of Section 106 planning obligations" },
        { "ref": "Regulation 121A", "text": "Mandatory annual Infrastructure Funding Statement (IFS) publication" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "RULE-CIL-S106",
          "label": "CIL liability formulas, BCIS all-in tender indexation, and Reg 122 s106 tests"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-03",
          "label": "Drives local charging schedule indexation and tariff variation"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_obligations_fn",
          "cms_obligations_fn",
          "postdec_monitoring_fn"
        ],
        "componentIds": [
          "cms_dev_obligations",
          "cms_dev_obligations",
          "cms_infrastructure_levy",
          "postdec_obligations_monitor"
        ],
        "exchangeIds": [
          "EX-05"
        ]
      }
    },
    {
      "id": "LEG-ENV-2021",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Environment Act 2021 (Schedule 7A — Biodiversity Net Gain)",
      "shortLabel": "Environment Act 2021",
      "spElement": "SP5",
      "authorityOrSource": "Primary Legislation (UK Parliament / DEFRA)",
      "differenceId": "D-03",
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/ukpga/2021/30/schedule/7A/enacted",
      "description": "Mandates that all planning permissions in England (subject to minor exemptions) must deliver a minimum 10% Biodiversity Net Gain (BNG) calculated via the statutory DEFRA Metric, secured for at least 30 years through pre-commencement Biodiversity Gain Plans, conservation covenants, or Section 106 agreements.",
      "keyProvisions": [
        { "ref": "Schedule 7A", "text": "Mandatory 10% Biodiversity Net Gain condition on every applicable planning permission" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "STD-BNG-METRIC",
          "label": "Mandates DEFRA Statutory Biodiversity Metric calculation methodology"
        },
        {
          "type": "mandates",
          "targetId": "RULE-BNG-10PCT",
          "label": "Mandatory 10% statutory net gain condition on major & minor casework"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-03",
          "label": "Drives ecological tariff and habitat bank variations across planning authorities"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_bng_appraisal",
          "cms_assess",
          "cms_conditions"
        ],
        "componentIds": [
          "cms_bng_manager",
          "spatial_database",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-01",
          "EX-05",
          "EX-06"
        ]
      }
    },
    {
      "id": "LEG-LURA-2023",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Levelling-up and Regeneration Act 2023 (Part 3 Planning Data & Part 4 Enforcement)",
      "shortLabel": "LURA 2023",
      "spElement": "SP5",
      "authorityOrSource": "Primary Legislation (UK Parliament / MHCLG)",
      "differenceId": null,
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/ukpga/2023/55/contents/enacted",
      "description": "Transformational planning legislation establishing statutory powers for the Secretary of State to mandate open digital planning data standards (s.84-90), abolishing the 4-year rule to establish a single 10-year enforcement immunity horizon (s.115), and creating a 30-month statutory local plan timetable.",
      "keyProvisions": [
        { "ref": "Part 3 (ss.81–91)", "text": "Mandatory conformance with approved national planning data standards and open publication" },
        { "ref": "Section 115", "text": "Standardisation of enforcement immunity period to 10 years across all breaches in England" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "STD-ODP-SPEC",
          "label": "Mandatory national planning data platform open data standards (s.84-90)"
        },
        {
          "type": "mandates",
          "targetId": "TIME-ENF-10Y",
          "label": "Abolition of 4-year rule; universal 10-year enforcement immunity horizon (s.115)"
        },
        {
          "type": "mandates",
          "targetId": "TIME-PLAN-30M",
          "label": "30-month statutory Local Plan preparation timetable"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_open_data_fn",
          "enforce_investigate",
          "enforce_action",
          "enforce_triage"
        ],
        "componentIds": [
          "data_pipeline",
          "pubrec_data",
          "pubrec_data_schemas",
          "open_data_syndication_service",
          "enforce_ledger_register"
        ],
        "exchangeIds": [
          "EX-10"
        ]
      }
    },
    {
      "id": "LEG-LLCA-1975",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Local Land Charges Act 1975 & Infrastructure Act 2015 (Schedule 5)",
      "shortLabel": "LLCA 1975",
      "spElement": "SP5",
      "authorityOrSource": "Primary Legislation (UK Parliament / HMLR)",
      "differenceId": "D-15",
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/ukpga/1975/76/contents",
      "description": "Statute governing the registration, maintenance, and official searching of local land charges (planning restrictions, Section 106 covenants, listed building status, enforcement notices). Schedule 5 of the Infrastructure Act 2015 enables the phased migration of local registers into HM Land Registry central digital register.",
      "keyProvisions": [
        { "ref": "Section 1 & Schedule 5 IA 2015", "text": "Originating authority duty to register, vary, and cancel conditional planning consents and S106 charges on the HMLR National Register" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "STD-HMLR-LLC",
          "label": "Mandatory digital migration of local land charges register to HM Land Registry"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-15",
          "label": "Drives dual-running vs fully migrated register architectures across LPAs"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_land_charges",
          "pubrec_con29_fn"
        ],
        "componentIds": [
          "pubrec_con29_compiler",
          "integration_platform",
          "spatial_database"
        ],
        "exchangeIds": [
          "EX-08",
          "EX-09"
        ]
      }
    },
    {
      "id": "LEG-LGA-1972",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Local Government Act 1972 (s.101 Delegation) & LGA 2003 (s.93 Pre-App)",
      "shortLabel": "LGA 1972/2003",
      "spElement": "SP5",
      "authorityOrSource": "Primary Legislation (UK Parliament)",
      "differenceId": "D-13",
      "specificityGapId": "G-11",
      "externalUrl": "https://www.legislation.gov.uk/ukpga/1972/70/section/101",
      "description": "Section 101 enables local authorities to delegate decisions to committees, sub-committees, or officers. In planning, schemes of delegation determine which applications officers can approve under delegated powers versus those referred to Planning Committee. LGA 2003 s.93 authorises cost recovery for pre-app guidance.",
      "keyProvisions": [
        { "ref": "Section 101 LGA 1972", "text": "Arrangements for discharge of functions by Planning Committee or delegated officers" },
        { "ref": "Section 93 LGA 2003", "text": "Discretionary power to charge on a cost-recovery basis for pre-application advice" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "CON-DELEGATION-S101",
          "label": "Officer delegation schemes and planning committee referral triggers"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-13",
          "label": "Drives local scheme of delegation variation across LPAs"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_determ",
          "cms_committee_fn",
          "portal_preapp_fn"
        ],
        "componentIds": [
          "cms_delegation_scheme",
          "cms_delegation_router",
          "cms_committee_reporting"
        ],
        "exchangeIds": [
          "EX-06"
        ]
      }
    },
    {
      "id": "LEG-GDPR-2018",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "UK General Data Protection Regulation & Data Protection Act 2018",
      "shortLabel": "UK GDPR / DPA 2018",
      "spElement": "SP5",
      "authorityOrSource": "UK Legislation & Statutory Framework (ICO)",
      "differenceId": null,
      "specificityGapId": "G-06",
      "externalUrl": "https://www.legislation.gov.uk/ukpga/2018/12/contents",
      "description": "Data protection statutory framework requiring data minimisation (Art. 5(1)(c)), lawful processing, and protection of personal data. In planning, requires systematic redaction of personal signatures, private telephone numbers, email addresses, and sensitive representations before publication on statutory public registers.",
      "keyProvisions": [
        { "ref": "Article 6(1)(e) & s.35 DPA 2018", "text": "Lawful public task processing balanced with mandatory data minimisation and PII redaction on public registers" }
      ],
      "constraintRelationships": [
        {
          "type": "imposes",
          "targetId": "CON-GDPR-REDACT",
          "label": "Mandates redaction of personal data, signatures, and contact details before web publishing"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_register",
          "consult_public",
          "consult_moderation_fn"
        ],
        "componentIds": [
          "pii_redaction_service",
          "doc_converter_ocr",
          "doc_mgmt",
          "pubrec_register_portal"
        ],
        "exchangeIds": [
          "EX-03",
          "EX-07"
        ]
      }
    },
    {
      "id": "LEG-EIA-2017",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "Town and Country Planning (Environmental Impact Assessment) Regulations 2017 (SI 2017/571)",
      "shortLabel": "EIA Regs 2017",
      "spElement": "SP5",
      "authorityOrSource": "Statutory Instrument (UK Government / MHCLG)",
      "differenceId": null,
      "specificityGapId": null,
      "externalUrl": "https://www.legislation.gov.uk/uksi/2017/571/contents/made",
      "description": "Mandates formal screening opinions (Schedule 1 and Schedule 2 thresholds), scoping opinions, Environmental Statement publicity, and extended 16-week statutory determination periods for developments likely to have significant environmental effects.",
      "keyProvisions": [
        { "ref": "Part 2 (Regs. 5–8)", "text": "Screening opinions to determine whether Schedule 2 development requires Environmental Impact Assessment" },
        { "ref": "Regulation 15", "text": "Scoping opinions specifying the environmental information required in an Environmental Statement" },
        { "ref": "Regulations 18–25", "text": "Environmental Statement submission, statutory consultation bodies, and extended public notice requirements" },
        { "ref": "Regulation 26 & Art. 34 DMPO", "text": "Reasoned conclusion duty and 16-week statutory determination clock for EIA development" }
      ],
      "constraintRelationships": [
        {
          "type": "mandates",
          "targetId": "TIME-DMPO-8-13-16W",
          "label": "Triggers extended 16-week statutory determination clock for EIA applications"
        },
        {
          "type": "mandates",
          "targetId": "TIME-CONSULT-21D",
          "label": "Mandates statutory consultation with environmental consultation bodies"
        },
        {
          "type": "prescribes",
          "targetId": "RULE-CONSULTEE-MATRIX",
          "label": "Triggers statutory EIA consultation body referrals (EA, Natural England, Historic England)"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_eia_screening",
          "cms_assess",
          "consult_statutory",
          "cms_determ"
        ],
        "componentIds": [
          "cms_eia_manager",
          "lac_statutory_clocks",
          "consult_referral_engine",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-02",
          "EX-06"
        ]
      }
    },
    {
      "id": "LEG-NPPF",
      "entityType": "constraint",
      "constraintKind": "legislation",
      "title": "National Planning Policy Framework (NPPF)",
      "shortLabel": "NPPF",
      "spElement": "SP5",
      "authorityOrSource": "National Planning Policy (MHCLG / GOV.UK)",
      "differenceId": "D-01",
      "specificityGapId": null,
      "externalUrl": "https://www.gov.uk/guidance/national-planning-policy-framework",
      "description": "Government planning policy for England forming a primary material consideration in planning decisions under s.70(2) TCPA 1990 and s.38(6) PCPA 2004. Carries substantial legal weight in officer appraisals, tilted-balance tests, planning condition tests, and PINS appeal determinations.",
      "keyProvisions": [
        { "ref": "Paragraph 11", "text": "Presumption in favour of sustainable development and the tilted balance test where Local Plan policies are out of date" },
        { "ref": "Paragraphs 38–47", "text": "Positive decision-making, pre-application engagement, and proportionate validation expectations" },
        { "ref": "Paragraphs 55–58", "text": "Six statutory tests for planning conditions and Regulation 122 tests for Section 106 planning obligations" },
        { "ref": "Chapters 14 & 15", "text": "Sequential flood risk testing, climate change resilience, and biodiversity / heritage balancing tests" }
      ],
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-PCPA-2004",
          "label": "Operates as primary national material consideration alongside s.38(6) development plan primacy"
        },
        {
          "type": "prescribes",
          "targetId": "RULE-LOCAL-PLAN",
          "label": "Sets national soundness benchmark and tilted-balance rules over Local Plan policies"
        },
        {
          "type": "prescribes",
          "targetId": "RULE-MODEL-CONDITIONS",
          "label": "Paragraph 56 reinforces the six statutory tests for planning conditions"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_assess",
          "cms_determ",
          "cms_conditions",
          "cms_appeals_fn"
        ],
        "componentIds": [
          "cms_policy_engine",
          "cms_policy_rules",
          "cms_condition_formulator",
          "cms_appeals",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-04",
          "EX-06",
          "EX-11"
        ]
      }
    },
    {
      "id": "TIME-DMPO-8-13-16W",
      "entityType": "constraint",
      "constraintKind": "timeRequirement",
      "title": "Statutory Determination Clock (8w Minor / 13w Major / 16w EIA)",
      "shortLabel": "8w/13w/16w Clocks",
      "spElement": "SP5",
      "authorityOrSource": "DMPO 2015 Art. 34",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Statutory determination periods: 8 weeks for non-major development, 13 weeks for major applications, and 16 weeks for Environmental Impact Assessment (EIA) development. Failure to issue decision or agree formal extension of time triggers statutory non-determination appeal rights under Section 78.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-DMPO-2015",
          "label": "Prescribed by Article 34 of DMPO 2015"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-EIA-2017",
          "label": "Extended 16-week determination clock for EIA applications (Reg. 26)"
        },
        {
          "type": "gatedBy",
          "targetId": "RULE-VAL-LIST",
          "label": "Clock start date strictly gated by completion of statutory validation"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_reg",
          "cms_alloc",
          "cms_assess",
          "cms_determ"
        ],
        "componentIds": [
          "workflow_orchestrator",
          "statutory_clock_service",
          "lac_statutory_clocks"
        ],
        "exchangeIds": [
          "EX-06",
          "EX-12"
        ]
      }
    },
    {
      "id": "TIME-CONSULT-21D",
      "entityType": "constraint",
      "constraintKind": "timeRequirement",
      "title": "21-Day Statutory Consultee & Neighbour Consultation Period",
      "shortLabel": "21-Day Consultation",
      "spElement": "SP5",
      "authorityOrSource": "DMPO 2015 Arts. 15, 16 & 33",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Mandatory statutory minimum window of 21 days from notification date during which statutory consultees (e.g. Environment Agency, Historic England, Natural England, Highways) and neighbouring properties must submit representations before a recommendation or decision notice can be executed.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-DMPO-2015",
          "label": "Prescribed by DMPO 2015 Articles 15 & 16"
        },
        {
          "type": "gatedBy",
          "targetId": "RULE-CONSULTEE-MATRIX",
          "label": "Consultation referral triggers gated by Schedule 4 rule matrix"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "consult_statutory",
          "consult_public",
          "consult_statutory"
        ],
        "componentIds": [
          "consult_consultee_rules",
          "consult_referral_engine",
          "messaging_gateway",
          "message_delivery"
        ],
        "exchangeIds": [
          "EX-02",
          "EX-03"
        ]
      }
    },
    {
      "id": "TIME-GUARANTEE-26W",
      "entityType": "constraint",
      "constraintKind": "timeRequirement",
      "title": "26-Week Planning Guarantee Fee Refund Horizon",
      "shortLabel": "26-Week Guarantee",
      "spElement": "SP5",
      "authorityOrSource": "Fees Regs 2012 Reg. 9A & TCPA 1990",
      "differenceId": null,
      "specificityGapId": null,
      "description": "National performance penalty threshold: under Regulation 9A of the 2012 Fees Regulations, if an application remains undetermined after 26 weeks without a formally agreed extension of time (EoT), the planning authority must refund the application fee in full upon applicant request.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-FEES-2012",
          "label": "Prescribed by Regulation 9A of 2012 Fees Regulations"
        },
        {
          "type": "gatedBy",
          "targetId": "TIME-DMPO-8-13-16W",
          "label": "Commences upon expiry of statutory determination clocks"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_determ",
          "cms_alloc"
        ],
        "componentIds": [
          "statutory_clock_service",
          "lac_statutory_clocks",
          "cms_payment"
        ],
        "exchangeIds": [
          "EX-06",
          "EX-12"
        ]
      }
    },
    {
      "id": "TIME-DOC-8W-S96A-28D",
      "entityType": "constraint",
      "constraintKind": "timeRequirement",
      "title": "Post-Decision Clocks (8w Condition Discharge / 28d s96A Amendment)",
      "shortLabel": "8w DOC / 28d s96A",
      "spElement": "SP5",
      "authorityOrSource": "DMPO 2015 Art. 27 & TCPA 1990 s.96A",
      "differenceId": "D-04",
      "specificityGapId": null,
      "description": "Statutory compliance horizons for post-consent modifications: 8 weeks for formal Discharge of Conditions (DoC) with deemed discharge provisions under Article 27, and 28 days for Section 96A non-material amendments.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-DMPO-2015",
          "label": "Prescribed by DMPO 2015 Article 27"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-04",
          "label": "Drives post-decision compliance workflows"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "postdec_cond_discharge_fn",
          "postdec_amendments_fn",
          "cms_conditions"
        ],
        "componentIds": [
          "postdec_subcase_mgr",
          "cms_condition_formulator",
          "statutory_clock_service"
        ],
        "exchangeIds": [
          "EX-06"
        ]
      }
    },
    {
      "id": "TIME-ENF-10Y",
      "entityType": "constraint",
      "constraintKind": "timeRequirement",
      "title": "10-Year Statutory Enforcement Immunity Period",
      "shortLabel": "10-Year Immunity",
      "spElement": "SP5",
      "authorityOrSource": "LURA 2023 s.115 & TCPA 1990 s.171B",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Statutory limitation period barring the issuance of planning enforcement notices once unauthorised operational development or change of use has subsisted for 10 years without action. LURA 2023 harmonised previously separate 4-year and 10-year rules into a universal 10-year threshold.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-LURA-2023",
          "label": "Abolition of 4-year rule in favor of 10-year rule (s.115)"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-TCPA-1990",
          "label": "Primary statutory basis under TCPA 1990 Section 171B"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "enforce_investigate",
          "enforce_action",
          "enforce_triage"
        ],
        "componentIds": [
          "enforce_ledger_register",
          "spatial_database",
          "statutory_clock_service"
        ],
        "exchangeIds": [
          "EX-07"
        ]
      }
    },
    {
      "id": "TIME-PLAN-30M",
      "entityType": "constraint",
      "constraintKind": "timeRequirement",
      "title": "30-Month Statutory Local Plan Preparation Timetable",
      "shortLabel": "30-Month Plan Cycle",
      "spElement": "SP5",
      "authorityOrSource": "LURA 2023 Part 3 & PCPA 2004",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Statutory timetable mandated under LURA 2023 reforms requiring local planning authorities to adopt new-style Local Plans within a strict 30-month window across gateway assessment milestones.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-LURA-2023",
          "label": "Derived from LURA 2023 plan-making timetable"
        },
        {
          "type": "mandates",
          "targetId": "RULE-LOCAL-PLAN",
          "label": "Sets refresh deadline for adopted spatial policies"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_assess",
          "cms_policy_engine"
        ],
        "componentIds": [
          "cms_policy_rules",
          "spatial_database"
        ],
        "exchangeIds": [
          "EX-04"
        ]
      }
    },
    {
      "id": "STD-UPRN-BS7666",
      "entityType": "constraint",
      "constraintKind": "dataStandard",
      "title": "BS 7666 Spatial Address & UPRN/USRN Standard (EPSG:27700)",
      "shortLabel": "BS 7666 / UPRN",
      "spElement": "SP7",
      "authorityOrSource": "British Standards Institution (BSI) / GeoPlace",
      "differenceId": null,
      "specificityGapId": null,
      "description": "The definitive UK spatial addressing standard: specifies Unique Property Reference Numbers (UPRN), Unique Street Reference Numbers (USRN), Local Land & Property Gazetteers (LLPG), and geospatial geometry referencing using the British National Grid (EPSG:27700 / OSGB36).",
      "constraintRelationships": [],
      "governedEntities": {
        "functionIds": [
          "portal_spatial",
          "portal_boundary_screen",
          "pubrec_spatial",
          "pubrec_land_charges",
          "pubrec_con29_fn"
        ],
        "componentIds": [
          "spatial_database",
          "map_server",
          "spatial_query",
          "address_lookup_service",
          "geoprocessing_engine"
        ],
        "exchangeIds": [
          "EX-01",
          "EX-02",
          "EX-04",
          "EX-08",
          "EX-09",
          "EX-10"
        ]
      }
    },
    {
      "id": "STD-1APP",
      "entityType": "constraint",
      "constraintKind": "dataStandard",
      "title": "1App / ODP National Planning Application Schema",
      "shortLabel": "1App Schema",
      "spElement": "SP7",
      "authorityOrSource": "MHCLG / Planning Portal B2B Specification",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Standard electronic application schema defining the statutory planning application data model in England: application types, site address, applicant/agent metadata, proposal description, materials, ownership certificates A-D, and agricultural tenancy declarations.",
      "constraintRelationships": [
        {
          "type": "usesIdentifier",
          "targetId": "STD-UPRN-BS7666",
          "label": "Mandates BS 7666 UPRN spatial identifier for site boundary and location"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-DMPO-2015",
          "label": "Prescribed under DMPO 2015 Article 11 application requirements"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "portal_intake",
          "portal_formulate",
          "rules_check",
          "cms_reg",
          "valid_docketing"
        ],
        "componentIds": [
          "portal_forms",
          "form_builder",
          "rules_engine",
          "validation_rules_engine",
          "api_gateway"
        ],
        "exchangeIds": [
          "EX-01"
        ]
      }
    },
    {
      "id": "STD-ODP-SPEC",
      "entityType": "constraint",
      "constraintKind": "dataStandard",
      "title": "MHCLG Open Digital Planning (ODP) Data Platform Specifications",
      "shortLabel": "ODP Open Data Spec",
      "spElement": "SP7",
      "authorityOrSource": "MHCLG Digital Land Team",
      "differenceId": null,
      "specificityGapId": null,
      "description": "National open data schema specifications developed by MHCLG Digital Land. Defines standardised GeoJSON, CSV, and REST API structures for planning permissions, developer contributions, article 4 directions, conservation areas, listed buildings, and tree preservation orders.",
      "constraintRelationships": [
        {
          "type": "usesIdentifier",
          "targetId": "STD-UPRN-BS7666",
          "label": "Adopts UPRN / USRN national property identifiers"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-LURA-2023",
          "label": "Mandated under LURA 2023 Section 84-90 planning data powers"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_open_data_fn",
          "pubrec_data",
          "pubrec_reporting"
        ],
        "componentIds": [
          "data_pipeline",
          "pubrec_data_schemas",
          "open_data_syndication_service",
          "api_gateway"
        ],
        "exchangeIds": [
          "EX-10"
        ]
      }
    },
    {
      "id": "STD-BNG-METRIC",
      "entityType": "constraint",
      "constraintKind": "dataStandard",
      "title": "DEFRA Statutory Biodiversity Metric Calculation Standard",
      "shortLabel": "DEFRA BNG Metric",
      "spElement": "SP7",
      "authorityOrSource": "DEFRA / Natural England",
      "differenceId": null,
      "specificityGapId": null,
      "description": "The statutory biodiversity accounting tool and data schema. Quantifies ecological baseline and post-intervention biodiversity values across habitat units (area habitats, hedgerows, watercourses) to verify achievement of the mandatory 10% statutory uplift.",
      "constraintRelationships": [
        {
          "type": "usesIdentifier",
          "targetId": "STD-UPRN-BS7666",
          "label": "Georeferences habitat parcels and baseline surveys to OS National Grid"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-ENV-2021",
          "label": "Statutory calculation standard under Environment Act 2021 Schedule 7A"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_bng_appraisal",
          "cms_assess"
        ],
        "componentIds": [
          "cms_bng_manager",
          "spatial_database",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-01",
          "EX-05"
        ]
      }
    },
    {
      "id": "STD-HMLR-LLC",
      "entityType": "constraint",
      "constraintKind": "dataStandard",
      "title": "HMLR National Local Land Charges Digital Registration Standard",
      "shortLabel": "HMLR LLC1 Spec",
      "spElement": "SP7",
      "authorityOrSource": "HM Land Registry",
      "differenceId": "D-15",
      "specificityGapId": null,
      "description": "Technical API payload schema and spatial registration specification (INSPIRE compliant polygon boundaries, UPRN, charge category, statutory provision, authority reference) for transmitting local land charge registrations to HM Land Registry.",
      "constraintRelationships": [
        {
          "type": "usesIdentifier",
          "targetId": "STD-UPRN-BS7666",
          "label": "Requires definitive UPRN and INSPIRE-compliant polygon boundary geometry"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-LLCA-1975",
          "label": "Derived from Infrastructure Act 2015 Schedule 5 migration mandate"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-15",
          "label": "Drives dual-running vs fully migrated register architectures across LPAs"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_land_charges",
          "pubrec_handover_fn"
        ],
        "componentIds": [
          "pubrec_handover_bridge",
          "integration_platform",
          "api_gateway"
        ],
        "exchangeIds": [
          "EX-08"
        ]
      }
    },
    {
      "id": "STD-CON29",
      "entityType": "constraint",
      "constraintKind": "dataStandard",
      "title": "Law Society CON29 & CON29O Enquiries of Local Authority Standard",
      "shortLabel": "Law Society CON29",
      "spElement": "SP7",
      "authorityOrSource": "The Law Society / Local Land Charges Institute",
      "differenceId": "D-15",
      "specificityGapId": null,
      "description": "Authoritative conveyancing enquiry schema: defines standard structured questions and responses for Part 1 (planning permissions, building control certificates, highways adoption, environmental notices) and Part 2 (optional enquiries).",
      "constraintRelationships": [
        {
          "type": "usesIdentifier",
          "targetId": "STD-UPRN-BS7666",
          "label": "Indexes search replies against BS 7666 UPRN gazetteer records"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-15",
          "label": "Drives local authority search fee, system automation, and turnaround variations"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_con29_fn"
        ],
        "componentIds": [
          "pubrec_con29_compiler",
          "doc_mgmt",
          "spatial_database"
        ],
        "exchangeIds": [
          "EX-09"
        ]
      }
    },
    {
      "id": "RULE-FEE-2012",
      "alias": "portal_fee_rules",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "National Statutory Planning Fee Schedule & Exemptions",
      "shortLabel": "Statutory Fee Rules",
      "spElement": "SP11",
      "authorityOrSource": "SI 2012/2920 (as amended 2023)",
      "differenceId": "D-02",
      "specificityGapId": null,
      "description": "Deterministic rule table parameterising fee calculation: classifies application types into statutory fee categories, applies sliding scale unit rates (£/dwelling, £/0.1ha, £/m2 GIA), applies fee caps, and checks statutory exemption conditions.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-FEES-2012",
          "label": "Statutory basis under Fees Regulations 2012"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-02",
          "label": "Drives local discretionary vs statutory fees"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "portal_fees",
          "portal_fee_settle",
          "rules_check"
        ],
        "componentIds": [
          "portal_fee_rules",
          "portal_fees",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-01"
        ]
      }
    },
    {
      "id": "RULE-VAL-LIST",
      "alias": "portal_validation_checklist",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "National Mandatory & Local Validation Requirements List",
      "shortLabel": "Validation Checklist",
      "spElement": "SP11",
      "authorityOrSource": "DMPO 2015 Art. 11 & Local Planning Authority Adopted List",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Structured validation rules matrix combining mandatory national statutory validation criteria (completed 1App form, location plan, ownership certificate, correct fee) with the LPA locally adopted validation checklist (e.g. BNG metric, contamination survey, flood risk assessment).",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-DMPO-2015",
          "label": "National statutory checklist prescribed by DMPO 2015 Art. 11"
        },
        {
          "type": "conformsTo",
          "targetId": "STD-1APP",
          "label": "Validation criteria mapped against 1App schema fields"
        },
        {
          "type": "gates",
          "targetId": "TIME-DMPO-8-13-16W",
          "label": "Statutory determination clock commences on day after application is validated"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "rules_check",
          "cms_reg",
          "valid_invalid_mgmt_fn"
        ],
        "componentIds": [
          "portal_validation_checklist",
          "rules_engine",
          "validation_rules_engine",
          "valid_docketing"
        ],
        "exchangeIds": [
          "EX-01"
        ]
      }
    },
    {
      "id": "RULE-CONSULTEE-MATRIX",
      "alias": "consult_consultee_rules",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "Schedule 4 Statutory Consultee Trigger Matrix",
      "shortLabel": "Consultee Matrix",
      "spElement": "SP11",
      "authorityOrSource": "DMPO 2015 Schedule 4",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Declarative rule schedule executing spatial and criteria-based triggers: automatically identifies mandatory statutory consultees (Environment Agency for Flood Zones 2/3, Historic England for Grade I/II* listed buildings, Natural England for SSSIs, National Highways for trunk roads).",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-DMPO-2015",
          "label": "Prescribed by DMPO 2015 Schedule 4 statutory table"
        },
        {
          "type": "usesIdentifier",
          "targetId": "STD-UPRN-BS7666",
          "label": "Evaluates spatial intersection against GIS constraint layers"
        },
        {
          "type": "gates",
          "targetId": "TIME-CONSULT-21D",
          "label": "Dispatches triggers that initiate the 21-day statutory clock"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "consult_statutory",
          "consult_statutory"
        ],
        "componentIds": [
          "consult_consultee_rules",
          "consult_referral_engine",
          "rules_engine_ltc",
          "spatial_query"
        ],
        "exchangeIds": [
          "EX-02"
        ]
      }
    },
    {
      "id": "RULE-LOCAL-PLAN",
      "alias": "cms_policy_rules",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "Adopted Local Plan Policies, Spatial Designations & Allocations",
      "shortLabel": "Adopted Local Plan",
      "spElement": "SP11",
      "authorityOrSource": "Local Planning Authority Statutory Development Plan",
      "differenceId": "D-01",
      "specificityGapId": null,
      "description": "Adopted development plan policy criteria: spatial constraints (Green Belt, AONB, Conservation Areas, Article 4 directions) and quantitative policy rules (affordable housing thresholds, parking standards, minimum garden sizes, density guidelines).",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-PCPA-2004",
          "label": "Prescribed under PCPA 2004 Section 38(6)"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-NPPF",
          "label": "National soundness benchmark & Paragraph 11 tilted balance override"
        },
        {
          "type": "conformsTo",
          "targetId": "STD-ODP-SPEC",
          "label": "Spatial policy geometries published to ODP national standards"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-01",
          "label": "Drives geographical policy variation between local authorities"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_assess",
          "cms_policy_engine"
        ],
        "componentIds": [
          "cms_policy_rules",
          "cms_policy_engine",
          "rules_engine_ltc",
          "spatial_database"
        ],
        "exchangeIds": [
          "EX-04",
          "EX-06"
        ]
      }
    },
    {
      "id": "RULE-CIL-S106",
      "alias": "cms_dev_obligations",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "CIL Charging Schedule (BCIS Indexation) & S106 Reg. 122 Tests",
      "shortLabel": "CIL Schedule & S106",
      "spElement": "SP11",
      "authorityOrSource": "LPA Charging Schedule & CIL Regs 2010",
      "differenceId": "D-03",
      "specificityGapId": null,
      "description": "Local charging schedule setting gross internal area (GIA) rates per square metre by use category and geographic charging zone, indexed annually against BCIS tender indices; plus Regulation 122 tests for Section 106 obligations.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-CIL-2010",
          "label": "Prescribed under Community Infrastructure Levy Regs 2010"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-03",
          "label": "Drives zone-based residential/commercial £/sqm tariffs"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_obligations_fn",
          "cms_obligations_fn"
        ],
        "componentIds": [
          "cms_dev_obligations",
          "cms_infrastructure_levy",
          "cms_dev_obligations",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-05"
        ]
      }
    },
    {
      "id": "RULE-BNG-10PCT",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "Mandatory 10% Biodiversity Net Gain Statutory Condition & Monitoring Tariff",
      "shortLabel": "10% BNG Rule",
      "spElement": "SP11",
      "authorityOrSource": "Environment Act 2021 Schedule 7A",
      "differenceId": "D-03",
      "specificityGapId": null,
      "description": "Standard condition parameters and calculation threshold requiring verification of at least 10% net gain uplift across habitat units, 30-year maintenance covenants, and monitoring fee tariff formulas.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-ENV-2021",
          "label": "Derived from Environment Act 2021 Schedule 7A"
        },
        {
          "type": "conformsTo",
          "targetId": "STD-BNG-METRIC",
          "label": "Calculation standard conforms to DEFRA Statutory Metric"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-03",
          "label": "Drives local off-site habitat banking arrangements"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_bng_appraisal",
          "cms_assess",
          "cms_conditions"
        ],
        "componentIds": [
          "cms_bng_manager",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-05",
          "EX-06"
        ]
      }
    },
    {
      "id": "RULE-MODEL-CONDITIONS",
      "alias": "cms_condition_templates",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "Circular 11/95 Six Tests & Model Planning Conditions Library",
      "shortLabel": "Model Conditions",
      "spElement": "SP11",
      "authorityOrSource": "MHCLG Planning Practice Guidance / Circular 11/95",
      "differenceId": "D-04",
      "specificityGapId": null,
      "description": "Curated repository of standard planning conditions and reasons for refusal, parameterised against the statutory Six Tests: necessary, relevant to planning, relevant to the development permitted, enforceable, precise, and reasonable in all other respects.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-TCPA-1990",
          "label": "Powers under TCPA 1990 s.70 & s.72"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-04",
          "label": "Standard pre-commencement vs standard occupancy conditions"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_conditions",
          "cms_determ",
          "postdec_cond_discharge_fn"
        ],
        "componentIds": [
          "cms_condition_templates",
          "cms_condition_formulator",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-06"
        ]
      }
    },
    {
      "id": "RULE-ENF-EXPEDIENCY",
      "alias": "enforce_notice_templates",
      "entityType": "constraint",
      "constraintKind": "ruleSchedule",
      "title": "Local Enforcement Plan Harm & Expediency Matrix",
      "shortLabel": "Enforcement Matrix",
      "spElement": "SP11",
      "authorityOrSource": "LPA Local Enforcement Plan / TCPA 1990 Part VII",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Decision matrix directing officer enforcement action: grades alleged breaches of planning control by public amenity harm severity, balances voluntary negotiation versus formal statutory notice service, and verifies prosecution expediency.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-TCPA-1990",
          "label": "Section 172 statutory expediency assessment criteria"
        },
        {
          "type": "gatedBy",
          "targetId": "TIME-ENF-10Y",
          "label": "Precluded if unlawful development exceeds statutory immunity periods"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "enforce_investigate",
          "enforce_action",
          "enforce_triage"
        ],
        "componentIds": [
          "enforce_notice_templates",
          "enforce_ledger_register",
          "rules_engine_ltc"
        ],
        "exchangeIds": [
          "EX-07"
        ]
      }
    },
    {
      "id": "CON-GDPR-REDACT",
      "entityType": "constraint",
      "constraintKind": "operationalConstraint",
      "title": "Mandatory PII & Signature Redaction on Public Planning Register",
      "shortLabel": "GDPR Redaction",
      "spElement": "SP5",
      "authorityOrSource": "Information Commissioner's Office (ICO) & DPA 2018",
      "differenceId": null,
      "specificityGapId": "G-06",
      "description": "Mandatory operational privacy requirement: local planning authorities must detect and redact signatures, personal phone numbers, and private email addresses from application packages and public representations prior to public web publication.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-GDPR-2018",
          "label": "Imposed by UK GDPR Article 5(1)(c) data minimisation"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_register",
          "consult_public",
          "consult_moderation_fn"
        ],
        "componentIds": [
          "pii_redaction_service",
          "doc_converter_ocr",
          "doc_mgmt",
          "pubrec_register_portal"
        ],
        "exchangeIds": [
          "EX-03",
          "EX-07"
        ]
      }
    },
    {
      "id": "CON-DELEGATION-S101",
      "entityType": "constraint",
      "constraintKind": "operationalConstraint",
      "title": "Constitutional Scheme of Delegation & Committee Sign-Off Rules",
      "shortLabel": "Scheme of Delegation",
      "spElement": "SP5",
      "authorityOrSource": "Local Government Act 1972 s.101 & Council Constitution",
      "differenceId": "D-13",
      "specificityGapId": "G-11",
      "description": "Council constitutional governance constraint specifying authority limits: determines whether an officer may issue a decision under delegated powers or whether an application must be escalated to Planning Committee (e.g. member call-in, officer departures, objection threshold).",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-LGA-1972",
          "label": "Section 101 constitutional delegation powers"
        },
        {
          "type": "drivesVariation",
          "targetId": "D-13",
          "label": "Drives member call-in thresholds and committee escalation variation"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "cms_determ",
          "cms_committee_fn"
        ],
        "componentIds": [
          "cms_delegation_scheme",
          "cms_delegation_router",
          "cms_committee_reporting"
        ],
        "exchangeIds": [
          "EX-06"
        ]
      }
    },
    {
      "id": "CON-OFFLINE-FIELD",
      "entityType": "constraint",
      "constraintKind": "operationalConstraint",
      "title": "Offline Mobile Site Visit & Evidential Geotagging Resilience",
      "shortLabel": "Offline Field Visits",
      "spElement": "SP6",
      "authorityOrSource": "Operational Requirement (Field Officer Health, Safety & PACE Evidence)",
      "differenceId": null,
      "specificityGapId": "G-07",
      "description": "Operational non-functional resilience requirement: mobile inspection software used by planning case officers and enforcement investigators must support fully offline site inspections, photo geotagging, and asynchronous conflict-free data reconciliation.",
      "constraintRelationships": [],
      "governedEntities": {
        "functionIds": [
          "enforce_investigate",
          "cms_assess"
        ],
        "componentIds": [
          "geoprocessing_engine",
          "spatial_database",
          "doc_mgmt"
        ],
        "exchangeIds": []
      }
    },
    {
      "id": "CON-PORTAL-LOCKIN",
      "entityType": "constraint",
      "constraintKind": "operationalConstraint",
      "title": "Commercial Submission Portal B2B Schema & Lock-In Constraint",
      "shortLabel": "Submission Portal Lock-In",
      "spElement": "SP6",
      "authorityOrSource": "Commercial B2B Vendor Interfacing Standard (TerraQuest / 1App)",
      "differenceId": null,
      "specificityGapId": "G-09",
      "description": "External architecture constraint imposed by incumbent commercial submission portals: planning authorities are dependent on proprietary connector schemas, transactional fee charges, and delayed B2B batch feeds.",
      "constraintRelationships": [
        {
          "type": "conformsTo",
          "targetId": "STD-1APP",
          "label": "Enforces proprietary 1App XML/JSON packaging requirements"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "portal_intake",
          "portal_formulate"
        ],
        "componentIds": [
          "api_gateway",
          "rate_limited_api_ingestion",
          "api_gateway"
        ],
        "exchangeIds": [
          "EX-01"
        ]
      }
    },
    {
      "id": "CON-PUBLIC-REGISTER",
      "entityType": "constraint",
      "constraintKind": "operationalConstraint",
      "title": "Statutory Planning Register Public Inspection & Transparency Duty",
      "shortLabel": "Public Register Duty",
      "spElement": "SP5",
      "authorityOrSource": "Town and Country Planning Act 1990 s.69 & DMPO 2015 Art. 40",
      "differenceId": null,
      "specificityGapId": null,
      "description": "Mandatory statutory duty for every local planning authority to keep a register of planning applications, decisions, and Section 106 agreements freely accessible for public inspection.",
      "constraintRelationships": [
        {
          "type": "mandatedBy",
          "targetId": "LEG-TCPA-1990",
          "label": "Section 69 statutory planning register mandate"
        },
        {
          "type": "mandatedBy",
          "targetId": "LEG-DMPO-2015",
          "label": "Article 40 specification of register contents"
        }
      ],
      "governedEntities": {
        "functionIds": [
          "pubrec_register",
          "pubrec_reporting"
        ],
        "componentIds": [
          "pubrec_register_portal",
          "pubrec_public_search",
          "search_public_access"
        ],
        "exchangeIds": [
          "EX-07"
        ]
      }
    }
  ],
  "informationExchanges": [
    {
      "id": "EX-01",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Application Submission Package",
      "shortLabel": "Application Submission",
      "description": "Applicant electronic submission package comprising completed 1App form, site location plan, drawings, ownership certificates, and fee payment token.",
      "source": "Applicant / Submission Portal (natportal)",
      "target": "Submission Gatekeeping & Ingestion Receipting (portal_intake)",
      "dataStandardId": "STD-1APP",
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP",
        "STD-UPRN-BS7666",
        "RULE-VAL-LIST",
        "RULE-FEE-2012",
        "CON-PORTAL-LOCKIN"
      ],
      "functionIds": [
        "portal_intake",
        "portal_boundary_screen",
        "portal_formulate",
        "portal_fee_settle",
        "rules_check",
        "valid_constraints_history_fn",
        "cms_reg",
        "valid_ack_invalid_fn"
      ],
      "componentLinks": [
        {
          "componentId": "portal_intake",
          "role": "receives"
        },
        {
          "componentId": "portal_forms",
          "role": "creates"
        },
        {
          "componentId": "rules_engine",
          "role": "validates"
        },
        {
          "componentId": "doc_mgmt",
          "role": "stores"
        },
        {
          "componentId": "api_gateway",
          "role": "transmits"
        }
      ],
      "format": "JSON Schema / PDF Bundle / LandXML"
    },
    {
      "id": "EX-02",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Statutory Consultee Referral & Consultation Response",
      "shortLabel": "Consultee Referral/Reply",
      "description": "Automated notification of relevant application details to statutory bodies (e.g. EA, Natural England, Highways) and return of formal expert consultee advice.",
      "source": "Stakeholder Consultation Dispatcher (cms_consult_dispatch)",
      "target": "Statutory Consultees (consultees)",
      "dataStandardId": "STD-UPRN-BS7666",
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-CONSULT-21D",
        "RULE-CONSULTEE-MATRIX",
        "STD-UPRN-BS7666"
      ],
      "functionIds": [
        "consult_statutory",
        "consult_statutory"
      ],
      "componentLinks": [
        {
          "componentId": "consult_referral_engine",
          "role": "creates"
        },
        {
          "componentId": "messaging_gateway",
          "role": "transmits"
        },
        {
          "componentId": "consult_consultee_rules",
          "role": "validates"
        }
      ],
      "format": "Structured REST Payload / PDF Report"
    },
    {
      "id": "EX-03",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Public Representation & Neighbour Feedback",
      "shortLabel": "Public Representation",
      "description": "Submissions of support, objection, or comment from members of the public and neighbours in response to site notices, press adverts, or neighbour letters.",
      "source": "Public / Interested Parties (public)",
      "target": "Neighbour & Publicity Consultation Intake (consult_public)",
      "dataStandardId": "STD-UPRN-BS7666",
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-CONSULT-21D",
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT"
      ],
      "functionIds": [
        "consult_public",
        "consult_moderation_fn"
      ],
      "componentLinks": [
        {
          "componentId": "public_engagement",
          "role": "receives"
        },
        {
          "componentId": "pii_redaction_service",
          "role": "transforms"
        },
        {
          "componentId": "doc_mgmt",
          "role": "stores"
        }
      ],
      "format": "Web Form Text / Geotagged Upload"
    },
    {
      "id": "EX-04",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Adopted Local Plan Policies & Spatial Constraint Layers",
      "shortLabel": "Local Plan Spatial Layers",
      "description": "Authoritative spatial constraint layers, designation boundaries, and development plan allocations queried to identify policy context and planning history.",
      "source": "Corporate GIS / Plan-Making (mapping)",
      "target": "Spatial Constraint & Corporate GIS Lookup (portal_spatial / cms_gis_lookup)",
      "dataStandardId": "STD-ODP-SPEC",
      "constraintIds": [
        "LEG-PCPA-2004",
        "RULE-LOCAL-PLAN",
        "STD-ODP-SPEC",
        "STD-UPRN-BS7666"
      ],
      "functionIds": [
        "portal_spatial",
        "cms_assess"
      ],
      "componentLinks": [
        {
          "componentId": "spatial_database",
          "role": "stores"
        },
        {
          "componentId": "map_server",
          "role": "transmits"
        },
        {
          "componentId": "portal_spatial",
          "role": "receives"
        }
      ],
      "format": "WFS / GeoJSON / OGC Features API"
    },
    {
      "id": "EX-05",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Section 106 Planning Deed & CIL Liability Notice",
      "shortLabel": "S106 Deed & CIL Notice",
      "description": "Draft and engrossed Section 106 planning agreements, unilateral undertakings, and statutory CIL liability and demand notices setting financial and infrastructure covenants.",
      "source": "S106 Obligations & CIL Assessment (cms_s106_cil)",
      "target": "Applicant / Landowner & Billing Authority",
      "dataStandardId": "STD-BNG-METRIC",
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-CIL-2010",
        "LEG-ENV-2021",
        "RULE-CIL-S106",
        "RULE-BNG-10PCT"
      ],
      "functionIds": [
        "cms_obligations_fn",
        "cms_obligations_fn"
      ],
      "componentLinks": [
        {
          "componentId": "cms_dev_obligations",
          "role": "creates"
        },
        {
          "componentId": "cms_infrastructure_levy",
          "role": "transforms"
        },
        {
          "componentId": "doc_mgmt",
          "role": "stores"
        }
      ],
      "format": "Legal Deed PDF / CIL Form XML"
    },
    {
      "id": "EX-06",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Statutory Decision Notice & Delegated Officer Report",
      "shortLabel": "Decision Notice & Report",
      "description": "The formal legal determination instrument granting or refusing permission, setting out statutory conditions and reasons, accompanied by the published officer report.",
      "source": "Casework Determination & Sign-off (cms_determ)",
      "target": "Applicant / Agent (applicant)",
      "dataStandardId": "STD-1APP",
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015",
        "TIME-DMPO-8-13-16W",
        "CON-DELEGATION-S101",
        "RULE-MODEL-CONDITIONS"
      ],
      "functionIds": [
        "cms_determ",
        "cms_conditions"
      ],
      "componentLinks": [
        {
          "componentId": "cms_condition_formulator",
          "role": "creates"
        },
        {
          "componentId": "workflow_orchestrator",
          "role": "transforms"
        },
        {
          "componentId": "notify_dispatch",
          "role": "transmits"
        }
      ],
      "format": "Statutory Sealed PDF / JSON Notice"
    },
    {
      "id": "EX-07",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Statutory Public Planning Register Casework Record",
      "shortLabel": "Public Register Record",
      "description": "Publicly inspectable register entry comprising application docket, drawings, consultee comments, committee reports, decision notice, and appeal outcomes.",
      "source": "Casework Management System (CMS)",
      "target": "Statutory Public Planning Register (pubrec_register)",
      "dataStandardId": "STD-ODP-SPEC",
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015",
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT",
        "CON-PUBLIC-REGISTER"
      ],
      "functionIds": [
        "pubrec_register",
        "pubrec_reporting"
      ],
      "componentLinks": [
        {
          "componentId": "pubrec_register_portal",
          "role": "transforms"
        },
        {
          "componentId": "search_public_access",
          "role": "stores"
        },
        {
          "componentId": "doc_mgmt",
          "role": "transmits"
        }
      ],
      "format": "Public Portal HTML / Redacted PDF / API"
    },
    {
      "id": "EX-08",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "HMLR LLC1 Statutory Local Land Charge Registration",
      "shortLabel": "HMLR LLC1 Registration",
      "source": "Local Land Charges Module / Integration Broker",
      "target": "HM Land Registry National LLC Register (titlereg)",
      "dataStandardId": "STD-HMLR-LLC",
      "constraintIds": [
        "LEG-LLCA-1975",
        "STD-HMLR-LLC",
        "STD-UPRN-BS7666"
      ],
      "functionIds": [
        "pubrec_land_charges",
        "pubrec_handover_fn"
      ],
      "componentLinks": [
        {
          "componentId": "pubrec_handover_bridge",
          "role": "creates"
        },
        {
          "componentId": "integration_platform",
          "role": "transforms"
        },
        {
          "componentId": "api_gateway",
          "role": "transmits"
        }
      ],
      "format": "HMLR B2B REST GeoJSON Payload"
    },
    {
      "id": "EX-09",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Law Society CON29 Conveyancing Search Reply",
      "shortLabel": "CON29 Search Reply",
      "description": "Official response to standard local authority search enquiries covering planning history, road adoptions, pending enforcement notices, and CIL liability.",
      "source": "Local Land Charges Casework Service",
      "target": "Conveyancing Solicitor / NLIS Hub",
      "dataStandardId": "STD-CON29",
      "constraintIds": [
        "LEG-LLCA-1975",
        "STD-CON29",
        "STD-UPRN-BS7666"
      ],
      "functionIds": [
        "pubrec_con29_fn"
      ],
      "componentLinks": [
        {
          "componentId": "pubrec_con29_compiler",
          "role": "creates"
        },
        {
          "componentId": "doc_mgmt",
          "role": "stores"
        },
        {
          "componentId": "notify_dispatch",
          "role": "transmits"
        }
      ],
      "format": "CON29 Certified PDF / NLIS XML"
    },
    {
      "id": "EX-10",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "MHCLG Planning Data Platform Open Data Feed",
      "shortLabel": "ODP Open Data Feed",
      "description": "Automated syndicated data harvest publishing standardized open data on planning applications, decisions, conservation areas, and developer contributions.",
      "source": "Open Data Publishing Pipeline (opendata_publish)",
      "target": "MHCLG Planning Data Platform (opendata)",
      "dataStandardId": "STD-ODP-SPEC",
      "constraintIds": [
        "LEG-LURA-2023",
        "STD-ODP-SPEC",
        "STD-UPRN-BS7666"
      ],
      "functionIds": [
        "pubrec_open_data_fn"
      ],
      "componentLinks": [
        {
          "componentId": "data_pipeline",
          "role": "transforms"
        },
        {
          "componentId": "open_data_syndication_service",
          "role": "transmits"
        },
        {
          "componentId": "pubrec_data",
          "role": "creates"
        }
      ],
      "format": "Automated CSV / GeoJSON Web Endpoint"
    },
    {
      "id": "EX-11",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "Planning Inspectorate (PINS) s78 Appeal Bundle & Questionnaire",
      "shortLabel": "PINS Appeal Bundle",
      "description": "Statutory questionnaire, officer report, decision notice, plans bundle, and statement of case transmitted to PINS following applicant appeal under Section 78.",
      "source": "Appeals Casework Management (cms_appeals)",
      "target": "Planning Inspectorate (PINS Appeals Portal)",
      "dataStandardId": "STD-1APP",
      "constraintIds": [
        "LEG-TCPA-1990",
        "TIME-DMPO-8-13-16W",
        "STD-1APP"
      ],
      "functionIds": [
        "cms_appeals",
        "cms_appeals_fn"
      ],
      "componentLinks": [
        {
          "componentId": "cms_appeals_manager",
          "role": "creates"
        },
        {
          "componentId": "doc_mgmt",
          "role": "stores"
        },
        {
          "componentId": "api_gateway",
          "role": "transmits"
        }
      ],
      "format": "PINS Digital Portal Bundle / ZIP"
    },
    {
      "id": "EX-12",
      "entityType": "informationExchange",
      "spElement": "SP7",
      "title": "MHCLG PS1/PS2 Quarterly Return & Building Control Handover",
      "shortLabel": "PS1/PS2 Quarterly Return",
      "description": "National quarterly statistical reporting on development management speed and quality of decisions (PS1 district matters, PS2 county/minerals), plus handover pack to BC.",
      "source": "Performance Analytics & Reporting Engine",
      "target": "MHCLG Central Statistical Data Hub & Building Control",
      "dataStandardId": "STD-ODP-SPEC",
      "constraintIds": [
        "LEG-TCPA-1990",
        "TIME-DMPO-8-13-16W",
        "TIME-GUARANTEE-26W"
      ],
      "functionIds": [
        "pubrec_reporting",
        "pubrec_reporting_eng",
        "pubrec_handover_fn"
      ],
      "componentLinks": [
        {
          "componentId": "bi_reporting",
          "role": "creates"
        },
        {
          "componentId": "analytical_query",
          "role": "transforms"
        },
        {
          "componentId": "pubrec_handover_bridge",
          "role": "transmits"
        }
      ],
      "format": "Delta Statistical Return CSV / BCF Handover API"
    }
  ],
  "businessCapabilities": [
    {
      "id": "CAP-DEV-FEASIBILITY",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Pre-Application Feasibility & Guidance",
      "shortLabel": "Pre-App Feasibility",
      "summary": "Delivering preliminary planning advice, validation screening, and feasibility appraisal prior to formal application submission.",
      "functionIds": [
        "portal_preapp_fn",
        "portal_boundary_screen"
      ],
      "constraintIds": [
        "LEG-LGA-1972",
        "STD-UPRN-BS7666"
      ]
    },
    {
      "id": "CAP-APP-INTAKE",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Application Intake & Gatekeeping",
      "shortLabel": "Intake & Gatekeeping",
      "summary": "Multi-channel electronic receipt, security screening, payment authorisation, and initial docket creation for incoming planning applications.",
      "functionIds": [
        "portal_intake",
        "portal_formulate",
        "portal_fee_settle"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "STD-1APP",
        "RULE-FEE-2012",
        "CON-PORTAL-LOCKIN"
      ]
    },
    {
      "id": "CAP-VAL-REG",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Validation & Statutory Registration",
      "shortLabel": "Validation & Registration",
      "summary": "Verifying application packages against mandatory national and local validation criteria, fee verification, invalidation handling, and starting the statutory determination clock.",
      "functionIds": [
        "rules_check",
        "valid_constraints_history_fn",
        "cms_reg",
        "valid_ack_invalid_fn"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-DMPO-8-13-16W",
        "RULE-VAL-LIST",
        "STD-UPRN-BS7666"
      ]
    },
    {
      "id": "CAP-CONSULT-PUBLICITY",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Stakeholder Consultation & Statutory Publicity",
      "shortLabel": "Consultation & Publicity",
      "summary": "Executing statutory neighbour notification, site notice posting, press advertising, consultee referral dispatch, and moderating public representations.",
      "functionIds": [
        "consult_public",
        "consult_statutory",
        "consult_moderation_fn"
      ],
      "constraintIds": [
        "LEG-DMPO-2015",
        "TIME-CONSULT-21D",
        "RULE-CONSULTEE-MATRIX",
        "LEG-GDPR-2018",
        "CON-GDPR-REDACT"
      ]
    },
    {
      "id": "CAP-CASEWORK-ASSESS",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Casework Assessment & Policy Appraisal",
      "shortLabel": "Casework Assessment",
      "summary": "Officer appraisal of development proposals against adopted Local Plan policies, national guidelines, BNG requirements, environmental impact, and site inspection evidence.",
      "functionIds": [
        "cms_assess",
        "cms_eia_screening",
        "cms_bng_appraisal"
      ],
      "constraintIds": [
        "LEG-PCPA-2004",
        "RULE-LOCAL-PLAN",
        "LEG-ENV-2021",
        "STD-BNG-METRIC",
        "CON-OFFLINE-FIELD"
      ]
    },
    {
      "id": "CAP-OBLIGATIONS-CIL",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Infrastructure Levies & Planning Obligations",
      "shortLabel": "CIL & S106 Obligations",
      "summary": "Calculating CIL liabilities, negotiating Section 106 developer contributions, issuing statutory demand notices, and tracking infrastructure trigger payments.",
      "functionIds": [
        "cms_obligations_fn",
        "cms_obligations_fn"
      ],
      "constraintIds": [
        "LEG-CIL-2010",
        "RULE-CIL-S106",
        "LEG-TCPA-1990",
        "RULE-BNG-10PCT"
      ]
    },
    {
      "id": "CAP-DECISION-ISSUE",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Political Governance & Decision Issuance",
      "shortLabel": "Decision & Governance",
      "summary": "Routing casework between delegated officer sign-off and Planning Committee determination, drafting decision notices with standard conditions, and issuing formal instruments.",
      "functionIds": [
        "cms_determ",
        "cms_conditions",
        "cms_committee_fn"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-DMPO-2015",
        "TIME-DMPO-8-13-16W",
        "CON-DELEGATION-S101",
        "RULE-MODEL-CONDITIONS"
      ]
    },
    {
      "id": "CAP-POST-DECISION",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Post-Decision Compliance & Condition Discharge",
      "shortLabel": "Post-Decision Compliance",
      "summary": "Processing discharge of condition applications, non-material Section 96A amendments, Section 73 variations, and monitoring pre-commencement trigger compliance.",
      "functionIds": [
        "postdec_cond_discharge_fn",
        "postdec_amendments_fn",
        "postdec_monitoring_fn"
      ],
      "constraintIds": [
        "TIME-DOC-8W-S96A-28D",
        "RULE-MODEL-CONDITIONS",
        "LEG-DMPO-2015"
      ]
    },
    {
      "id": "CAP-ENFORCEMENT",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Planning Enforcement & Unlawful Development Investigation",
      "shortLabel": "Planning Enforcement",
      "summary": "Investigating suspected unauthorised development, assessing public harm and expediency, issuing Planning Contravention Notices (PCN), and serving Enforcement Notices.",
      "functionIds": [
        "enforce_investigate",
        "enforce_action",
        "enforce_triage"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "LEG-LURA-2023",
        "TIME-ENF-10Y",
        "RULE-ENF-EXPEDIENCY",
        "CON-OFFLINE-FIELD"
      ]
    },
    {
      "id": "CAP-APPEALS",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Planning Appeals Management",
      "shortLabel": "Appeals Management",
      "summary": "Compiling LPA appeal bundles, defending delegated or committee decisions before the Planning Inspectorate (PINS), and managing inquiry/hearing schedules.",
      "functionIds": [
        "cms_appeals_fn",
        "cms_appeals"
      ],
      "constraintIds": [
        "LEG-TCPA-1990",
        "TIME-DMPO-8-13-16W",
        "STD-1APP"
      ]
    },
    {
      "id": "CAP-LAND-CHARGES",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Local Land Charges & Search Disclosure",
      "shortLabel": "Land Charges & Searches",
      "summary": "Maintaining the statutory local land charges register, executing official LLC1 searches, compiling CON29 enquiries of local authority, and syndicating data to HMLR.",
      "functionIds": [
        "pubrec_land_charges",
        "pubrec_con29_fn"
      ],
      "constraintIds": [
        "LEG-LLCA-1975",
        "STD-HMLR-LLC",
        "STD-CON29",
        "STD-UPRN-BS7666"
      ]
    },
    {
      "id": "CAP-OPEN-DATA",
      "entityType": "businessCapability",
      "spElement": "SP2",
      "name": "Statutory Open Data Publication & National Reporting",
      "shortLabel": "Open Data & Reporting",
      "summary": "Publishing statutory planning registers, generating MHCLG open digital planning data feeds, and compiling PS1/PS2 performance analytics returns.",
      "functionIds": [
        "pubrec_register",
        "pubrec_open_data_fn",
        "pubrec_reporting",
        "pubrec_handover_fn"
      ],
      "constraintIds": [
        "LEG-LURA-2023",
        "STD-ODP-SPEC",
        "CON-PUBLIC-REGISTER",
        "TIME-GUARANTEE-26W"
      ]
    }
  ]
};

// Bidirectional linkage & population of constraintIds and exchangeIds onto DM_DATA.components
(function() {
  if (!_root.DM_DATA || !Array.isArray(_root.DM_DATA.components)) return;

  var constraints = _root.DM_DATA.constraints || [];
  var exchanges = _root.DM_DATA.informationExchanges || [];

  // Index constraints by target function / component
  var compToConstraints = {};
  var compToExchanges = {};

  constraints.forEach(function(con) {
    if (con.governedEntities) {
      (con.governedEntities.functionIds || []).forEach(function(fnId) {
        if (!compToConstraints[fnId]) compToConstraints[fnId] = [];
        if (compToConstraints[fnId].indexOf(con.id) === -1) compToConstraints[fnId].push(con.id);
      });
      (con.governedEntities.componentIds || []).forEach(function(cId) {
        if (!compToConstraints[cId]) compToConstraints[cId] = [];
        if (compToConstraints[cId].indexOf(con.id) === -1) compToConstraints[cId].push(con.id);
      });
    }
  });

  exchanges.forEach(function(ex) {
    (ex.functionIds || []).forEach(function(fnId) {
      if (!compToExchanges[fnId]) compToExchanges[fnId] = [];
      if (compToExchanges[fnId].indexOf(ex.id) === -1) compToExchanges[fnId].push(ex.id);
    });
    (ex.componentLinks || []).forEach(function(link) {
      var cId = link.componentId;
      if (!compToExchanges[cId]) compToExchanges[cId] = [];
      if (compToExchanges[cId].indexOf(ex.id) === -1) compToExchanges[cId].push(ex.id);
    });
  });

  // Assign to every component in DM_DATA.components
  _root.DM_DATA.components.forEach(function(comp) {
    var cId = comp.id;
    var directCons = compToConstraints[cId] || [];
    var directExs = compToExchanges[cId] || [];

    // Fallback domain-based defaults if empty
    if (directCons.length === 0) {
      if (cId.startsWith('portal_') || (comp.containers && comp.containers.indexOf('PORTAL') !== -1)) {
        directCons.push('LEG-DMPO-2015', 'STD-1APP');
      } else if (cId.startsWith('valid_') || (comp.containers && comp.containers.indexOf('VALID') !== -1)) {
        directCons.push('LEG-DMPO-2015', 'RULE-VAL-LIST', 'TIME-DMPO-8-13-16W');
      } else if (cId.startsWith('consult_') || (comp.containers && comp.containers.indexOf('CONSULT') !== -1)) {
        directCons.push('LEG-DMPO-2015', 'TIME-CONSULT-21D', 'RULE-CONSULTEE-MATRIX');
      } else if (cId.startsWith('enforce_') || (comp.containers && comp.containers.indexOf('ENFORCE') !== -1)) {
        directCons.push('LEG-TCPA-1990', 'LEG-LURA-2023', 'TIME-ENF-10Y', 'RULE-ENF-EXPEDIENCY');
      } else if (cId.startsWith('pubrec_') || (comp.containers && comp.containers.indexOf('PUBREC') !== -1)) {
        directCons.push('LEG-TCPA-1990', 'CON-PUBLIC-REGISTER', 'STD-ODP-SPEC', 'LEG-GDPR-2018');
      } else if (cId.startsWith('postdec_') || (comp.containers && comp.containers.indexOf('POSTDEC') !== -1)) {
        directCons.push('TIME-DOC-8W-S96A-28D', 'RULE-MODEL-CONDITIONS', 'LEG-DMPO-2015');
      } else {
        directCons.push('LEG-TCPA-1990', 'LEG-DMPO-2015');
      }
    }

    if (directExs.length === 0) {
      if (cId.startsWith('portal_')) directExs.push('EX-01');
      else if (cId.startsWith('valid_')) directExs.push('EX-01');
      else if (cId.startsWith('consult_')) directExs.push('EX-02', 'EX-03');
      else if (cId.startsWith('enforce_')) directExs.push('EX-07');
      else if (cId.startsWith('pubrec_')) directExs.push('EX-07', 'EX-10');
      else if (cId.startsWith('postdec_')) directExs.push('EX-05', 'EX-06');
      else directExs.push('EX-06');
    }

    comp.constraintIds = Array.from(new Set(directCons));
    comp.exchangeIds = Array.from(new Set(directExs));

    // Map referenceData aliases
    if (comp.entityType === 'referenceData' || comp.type === 'referenceData') {
      var matchingRule = constraints.find(function(cn) { return cn.alias === comp.id || cn.id === comp.id; });
      if (matchingRule) {
        comp.canonicalRuleId = matchingRule.id;
        if (comp.constraintIds.indexOf(matchingRule.id) === -1) comp.constraintIds.unshift(matchingRule.id);
      }
    }
  });
})();
