window.DM_DATA = {
  "meta": {
    "id": "dm",
    "system": "Planning and Development",
    "subarea": "Development Management"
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
      "label": "National Submission Portal",
      "type": "external",
      "containers": [
        "INGRESS_REF"
      ]
    },
    {
      "id": "mapping",
      "label": "Base Mapping Service",
      "type": "external",
      "containers": [
        "CONSULT_REF"
      ]
    },
    {
      "id": "opendata",
      "label": "National Data Platform",
      "type": "external",
      "containers": [
        "EGRESS_REF"
      ]
    },
    {
      "id": "titlereg",
      "label": "Title / Ownership Registry",
      "type": "external",
      "containers": [
        "CONSULT_REF"
      ]
    }
  ],
  "components": [
    {
      "id": "portal_intake",
      "label": "Application Intake",
      "type": "process",
      "containers": [
        "PORTAL"
      ],
      "detail": {
        "purpose": {
          "summary": "Citizen-facing intake for planning applications",
          "content": [
            "Captures application forms, supporting documents, ownership certificates, and fees as structured data (JSON) rather than PDF uploads &mdash; preserving field-level data for downstream automation",
            "Without a modern portal, applicants fill out PDF forms that lose metadata when emailed to the back-office, requiring Technical Support Officers to manually re-enter every data field",
            "Queries spatial constraint datasets (conservation areas, flood zones, TPOs) in real-time during submission, guiding applicants through conditional questions relevant to their specific site",
            "The application data schema follows the ODP Planning Application data standard, enabling interoperability between portals and back-office systems"
          ]
        },
        "functions": {
          "summary": "Application submission, fees, and spatial queries",
          "items": [
            "<strong>Application intake</strong> &mdash; ingests the application form as a structured data object rather than a PDF, preserving field-level data so validation and case management can process it without manual re-entry",
            "<strong>Fee calculation</strong> &mdash; applies the statutory fee schedule (Town and Country Planning Fees Regulations 2012) to compute the correct fee based on application type, floor area, and number of dwellings",
            "<strong>Constraint lookup</strong> &mdash; queries the council&rsquo;s GIS layers at submission time to identify planning constraints affecting the site (e.g. listed building curtilage, Article 4 direction), triggering additional form questions dynamically",
            "<strong>Applicant communication</strong> &mdash; sends acknowledgement, validation status, and progress updates, typically via <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">GOV.UK Notify</a> integration"
          ]
        },
        "landscape": {
          "summary": "Planning Portal dominant; PlanX emerging as open alternative",
          "content": [
            "<strong>Planning Portal</strong> (DLUHC) &mdash; national submission platform used by the majority of English LPAs. Generates application data in a proprietary XML format. Does not perform real-time spatial constraint queries at point of submission.",
            "<strong>PlanX</strong> (ODP) &mdash; open-source, data-driven portal using a flowchart-based conditional form engine that adapts questions based on site and proposal. Currently supports householder, LDC, and prior approval application types, with major applications in development.",
            "Some authorities accept direct submissions via their own web forms, particularly for pre-application enquiries and minor amendments"
          ]
        },
        "reusability": {
          "summary": "Portal is DM-specific; submission pattern is reusable",
          "content": [
            "The portal itself is purpose-built for planning, with form logic tied to the DMPO validation checklist and planning-specific application types",
            "The underlying pattern &mdash; a dynamic conditional form that queries spatial data in real-time to adapt its questions &mdash; could apply to building control applications, licensing applications, and any spatially-dependent council service",
            "Reuse would require replacing the planning question set and validation rules with those of the target service, while retaining the form engine and spatial integration infrastructure",
            "PlanX&rsquo;s open-source codebase (MIT licence) lowers the barrier to adaptation by other services"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Application Intake",
          "showTags": true
        },
        "process": {
          "label": "Submit application",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "portal_fees",
      "label": "Fee Calculation",
      "type": "process",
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
        }
      },
      "views": {
        "container": {
          "label": "Fee Calculation",
          "showTags": true
        },
        "process": {
          "label": "Calculate fee",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Payments"
      }
    },
    {
      "id": "portal_spatial",
      "label": "Constraint Lookup",
      "type": "process",
      "containers": [
        "PORTAL"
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
        }
      },
      "views": {
        "container": {
          "label": "Constraint Lookup",
          "showTags": true
        },
        "process": {
          "label": "Check constraints",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Data and Information",
        "domain": "Geospatial data"
      }
    },
    {
      "id": "rules_check",
      "label": "Completeness Check",
      "type": "process",
      "containers": [
        "PORTAL"
      ],
      "detail": {
        "purpose": {
          "summary": "Automated completeness checking at the point of intake",
          "content": [
            "Checks submitted data against both the national and local authority validation checklists before the application enters the back-office workflow",
            "Catches missing documents, incorrect fee calculations, and incomplete ownership certificates &mdash; errors that currently trigger weeks of back-and-forth emails between officers and applicants",
            "Operates as a decoupled service between the submission portal and the case management system, following the architectural principle of separation via a Rules Engine API",
            "Under legacy systems, this function is performed entirely manually by Technical Support Officers &mdash; contributing to the approximately 50% invalidation rate and an estimated &pound;500M annual waste nationally"
          ]
        },
        "functions": {
          "summary": "Validates fees, documents, and checklist compliance",
          "items": [
            "<strong>National list verification</strong> &mdash; checks the application against the national information requirements set out in DMPO 2015, Article 7 (e.g. completed form, correct fee, site plan with north arrow and scale bar)",
            "<strong>Local list verification</strong> &mdash; checks against the authority&rsquo;s own local validation checklist, which specifies additional requirements by application type (e.g. heritage statement for listed buildings, flood risk assessment for Flood Zone 2/3 sites)",
            "<strong>Fee verification</strong> &mdash; recalculates the statutory fee from the application parameters and confirms it matches the amount paid",
            "<strong>Document completeness</strong> &mdash; verifies all required supporting documents are present and correctly formatted (e.g. plans at required scale, design and access statement where mandatory)"
          ]
        },
        "landscape": {
          "summary": "Entirely manual under legacy systems; BOPS automates it",
          "content": [
            "Under legacy architectures, Technical Support Officers manually open each uploaded PDF, check its contents against a printed checklist, and email the applicant if anything is missing &mdash; a process that can take several days per application",
            "<strong>BOPS</strong> encodes both the national and local validation checklists as executable rules, checking structured data fields programmatically and returning a pass/fail result with specific error messages in seconds",
            "The ODP architectural pattern positions the rules engine as a standalone API service, decoupled from both the submission portal and the back-office &mdash; enabling any compliant front-end to use the same validation logic",
            "RIPA benefits case projects savings of &pound;66,500&ndash;&pound;171,500 per authority per year from automated validation alone"
          ]
        },
        "reusability": {
          "summary": "Rules engine pattern reusable across regulatory services",
          "content": [
            "The architectural pattern &mdash; encoding business rules as executable code that validates structured data against a checklist &mdash; is directly transferable to other regulatory submission workflows",
            "<strong>Building control</strong> could use an equivalent engine to check initial notice completeness and compliance plan requirements",
            "<strong>Licensing</strong> (premises, taxi, HMO) could validate application completeness against licence-type-specific checklists",
            "Reuse requires the target service to express its validation rules in a structured, machine-readable format &mdash; the engine itself is domain-agnostic but the rule sets are not"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Completeness Check",
          "showTags": true
        },
        "process": {
          "label": "Validate application",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "rules_engine",
      "label": "Rules Engine",
      "type": "reusable",
      "containers": [
        "PORTAL"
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
        }
      },
      "views": {
        "container": {
          "label": "Rules Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Forms"
      }
    },
    {
      "id": "cms_reg",
      "label": "Registration",
      "type": "process",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Back-office system for the full application lifecycle",
          "content": [
            "The central system where officers spend most of their working day &mdash; every planning application passes through it from registration to decision notice",
            "Orchestrates the statutory workflow: ingesting validated applications, assigning cases to officers, tracking consultation deadlines, recording assessments against policy, and generating formal decision notices with conditions",
            "Under legacy architectures, this system is the primary bottleneck &mdash; it stores applications as documents rather than structured data, preventing automated querying, aggregation, or reporting without manual extraction",
            "Modern alternatives (BOPS) store applications as structured data in PostgreSQL/PostGIS, exposing open APIs that enable automation throughout the lifecycle"
          ]
        },
        "functions": {
          "summary": "Covers every stage from registration to enforcement",
          "items": [
            "<strong>Registration</strong> &mdash; creates the case record, assigns a unique reference number, and starts the statutory clock (8/13/16 weeks depending on application type per DMPO 2015)",
            "<strong>Validation</strong> &mdash; confirms the application meets the national and local validation checklist requirements before it enters the assessment workflow",
            "<strong>Consultation management</strong> &mdash; dispatches statutory consultee notifications, tracks response deadlines, and flags overdue responses for officer attention",
            "<strong>Assessment</strong> &mdash; supports officers in evaluating the application against local plan policies and the NPPF, recording material considerations and site visit notes",
            "<strong>Determination</strong> &mdash; records the formal decision (approve/refuse/withdraw), routes between delegated and committee pathways, and generates the decision notice with attached conditions",
            "<strong>Post-decision</strong> &mdash; tracks appeals, condition discharge applications, and enforcement cases for unauthorised development",
            "<strong>Statutory reporting</strong> &mdash; generates PS1/PS2 returns for MHCLG performance monitoring and feeds the Planning Data Platform"
          ]
        },
        "landscape": {
          "summary": "Highly consolidated market; BOPS is the open-source challenger",
          "content": [
            "<strong>Idox Uniform</strong> &mdash; dominant market share across English LPAs. Proprietary Oracle-based database; limited API surface. Migration costs frequently exceed &pound;1M, creating significant lock-in.",
            "<strong>NEC/Northgate M3</strong> &mdash; common in larger metropolitan authorities. Similar proprietary architecture to Uniform with closed database structures.",
            "<strong>Agile Planning</strong> &mdash; cloud-native SaaS alternative, gaining traction with authorities seeking to avoid on-premise infrastructure management",
            "<strong>Arcus</strong> &mdash; newer entrant positioning as a modern alternative to legacy vendors",
            "<strong>BOPS</strong> (ODP) &mdash; open-source, Ruby on Rails application backed by PostgreSQL/PostGIS. API-first design enables component substitution. Initially scoped to householder and LDC types; expanding to major applications. Piloted at Barnet, Camden, Lambeth, Medway."
          ]
        },
        "reusability": {
          "summary": "Domain-specific system; workflow patterns could be shared",
          "content": [
            "The case management system is domain-specific because it encodes planning&rsquo;s unique statutory workflow &mdash; DMPO determination timescales, committee referral thresholds, delegation schemes, and Section 106 agreement tracking",
            "Building control and licensing share a similar receive&ndash;assess&ndash;determine pattern, so the underlying <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">Workflow</a> engine and case tracking infrastructure could potentially be shared &mdash; each service would configure its own process steps and timescales",
            "The constraint is data model depth: planning cases carry application-type-specific fields (e.g. dwelling count, floor area, EIA screening) that do not map to other regulatory domains"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Registration",
          "showTags": true
        },
        "process": {
          "label": "Register application",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "cms_alloc",
      "label": "Officer Allocation",
      "type": "process",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Routes cases to officers based on rules and workload",
          "content": [
            "Once a validated application is registered, it must be assigned to a case officer promptly &mdash; the statutory clock is already running and any delay reduces the time available for assessment",
            "Allocation rules typically consider: application type (householder vs major), geographic area (ward or parish), officer specialism (heritage, major projects, enforcement), and current caseload balance",
            "In smaller authorities this is often a manual decision by the team leader; larger authorities use configurable rule-based allocation within the case management system",
            "Poor allocation creates bottlenecks: specialist officers become overloaded while generalists handle applications outside their expertise, increasing the risk of determination deadline breaches"
          ]
        },
        "functions": {
          "summary": "Allocation, workload visibility, and specialist routing",
          "items": [
            "<strong>Case allocation</strong> &mdash; assigns an incoming application to a named case officer who takes responsibility for the assessment from site visit through to recommendation",
            "<strong>Workload balancing</strong> &mdash; provides team leaders with visibility of each officer&rsquo;s active caseload, applications approaching deadline, and capacity, enabling informed allocation decisions",
            "<strong>Specialist routing</strong> &mdash; directs applications requiring specific expertise (major developments, heritage/listed buildings, EIA screening, tree works) to officers with the relevant qualifications and experience",
            "<strong>Reallocation</strong> &mdash; handles officer absence, leaving, or overload by reassigning cases while maintaining continuity of the case record and applicant communications"
          ]
        },
        "landscape": {
          "summary": "CMS module; ranges from fully manual to semi-automated",
          "content": [
            "In legacy systems (Idox Uniform, NEC M3), allocation is typically a CMS module with configurable rules, but many authorities override the automation and allocate manually via spreadsheet or team meeting",
            "BOPS supports rule-based auto-allocation for simpler application types (householder, LDC) where the routing decision is straightforward, reserving manual allocation for complex or major applications",
            "No standalone allocation products exist in the planning market &mdash; this function is always embedded within the case management system"
          ]
        },
        "reusability": {
          "summary": "Work-routing pattern reusable; allocation rules are domain-specific",
          "content": [
            "The underlying pattern &mdash; route incoming work items to officers based on configurable rules, workload, and specialism &mdash; applies to any case management service: building control, licensing, environmental health, and social care all allocate cases to officers",
            "The specific routing dimensions are domain-specific: planning routes by application type, ward/parish, and heritage specialism; building control routes by building type and structural complexity; licensing routes by licence category",
            "If the council uses a shared <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">Workflow</a> engine, the allocation function could be a configurable module within it rather than a separately implemented component in each service&rsquo;s back-office"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Officer Allocation",
          "showTags": true
        },
        "process": {
          "label": "Allocate to officer",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Workflow"
      }
    },
    {
      "id": "cms_assess",
      "label": "Policy Assessment",
      "type": "process",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Contextual policy guidance during officer assessment",
          "content": [
            "Planning assessment requires officers to evaluate each application against a complex matrix of national policy (NPPF), local plan policies, supplementary planning documents, and material considerations &mdash; a task that places heavy cognitive load on inexperienced staff",
            "This component presents officers with the specific policies relevant to the application based on its type, location, and constraints &mdash; rather than requiring them to manually cross-reference external policy documents",
            "Supports the officer report drafting process by structuring the assessment around the relevant policy headings (design, heritage, amenity, highways, ecology, flood risk) with prompts for each consideration",
            "Without this contextual guidance, Graduate Planning Officers rely heavily on institutional memory and senior officer mentoring, creating a knowledge transfer bottleneck in authorities with high staff turnover"
          ]
        },
        "functions": {
          "summary": "Policy matching, material considerations, and report drafting",
          "items": [
            "<strong>Policy checklist</strong> &mdash; presents the officer with the specific local plan policies and NPPF paragraphs relevant to the application based on its type and spatial context (e.g. heritage policies only appear for sites within or adjacent to conservation areas)",
            "<strong>Constraint surfacing</strong> &mdash; pulls constraint data from the GIS layer and displays it alongside the assessment workflow, ensuring officers do not overlook designations that affect the application",
            "<strong>Material consideration tracking</strong> &mdash; records third-party representations, consultation responses, and site visit observations as structured material considerations that must be addressed in the officer report",
            "<strong>Officer report drafting</strong> &mdash; provides a structured template aligned to the policy headings, pre-populated with relevant constraints, consultation summaries, and site data to reduce drafting time"
          ]
        },
        "landscape": {
          "summary": "Legacy systems offer no policy context; ODP integrates it into the workflow",
          "content": [
            "Legacy back-office systems (Idox, NEC) provide a free-text field for the officer report but no contextual policy guidance &mdash; officers must simultaneously navigate the back-office, the local plan PDF, the NPPF, and any supplementary planning documents",
            "ODP/BOPS aims to embed contextual policy prompts within the assessment workflow that adapt dynamically based on the application&rsquo;s characteristics: a householder extension in a conservation area surfaces different policies than a major residential scheme in a flood zone",
            "This is one of the least mature components in the ODP stack &mdash; automated policy matching depends on structured policy data that most local plans do not yet provide, making this an area of active development rather than proven practice"
          ]
        },
        "reusability": {
          "summary": "Entirely planning-specific; decision-support pattern is transferable",
          "content": [
            "The policy content, assessment criteria, and the weight given to material considerations are entirely unique to planning &mdash; no other regulatory service uses the same decision framework",
            "The general architectural pattern (contextual decision support that presents relevant rules based on case characteristics) could apply to building control (presenting relevant Approved Documents based on building type), licensing (presenting relevant conditions based on licence category), and environmental health (presenting relevant regulations based on complaint type)",
            "The constraint is data availability: contextual assessment support requires the underlying policies and regulations to be expressed as structured, machine-readable data, which is not yet the case for most local plans"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Policy Assessment",
          "showTags": true
        },
        "process": {
          "label": "Assess against policy",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "cms_determ",
      "label": "Determination",
      "type": "process",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Records the formal decision and issues the decision notice",
          "content": [
            "The determination is the legally binding output of the planning process &mdash; the decision notice is the document that grants or refuses permission, and any errors in it can result in legal challenge or void permissions",
            "Manages the dual-pathway routing between delegated decisions (approximately 95% of applications, decided by officers under the council&rsquo;s scheme of delegation) and committee referrals (typically major, controversial, or policy-departing applications)",
            "For approvals, generates the decision notice with attached planning conditions &mdash; these are legally enforceable requirements that control how the development is carried out (e.g. materials, hours of construction, landscaping)",
            "Stops the statutory clock and updates the planning register, feeding performance monitoring data (PS1/PS2 returns) to MHCLG"
          ]
        },
        "functions": {
          "summary": "Decisions, conditions, committee routing, and appeals",
          "items": [
            "<strong>Decision recording</strong> &mdash; captures the formal outcome (grant, refuse, withdrawn, non-determination) with the date, decision route (delegated or committee), and the officer or committee that made the decision",
            "<strong>Condition drafting</strong> &mdash; selects and tailors conditions from the authority&rsquo;s condition library (pre-commencement, during construction, and ongoing compliance conditions), ensuring they meet the six tests for planning conditions set out in the NPPF",
            "<strong>Committee routing</strong> &mdash; prepares the committee report, manages the committee schedule and agenda, records the vote, and handles any deferral or call-in",
            "<strong>Decision notice generation</strong> &mdash; produces the formal notice in the prescribed format with the decision, reasons, conditions, informatives, and approved plans list",
            "<strong>Appeal preparation</strong> &mdash; compiles the appeal statement of case, gathers the relevant documents (officer report, consultation responses, committee minutes), and manages the appeal timeline with the Planning Inspectorate"
          ]
        },
        "landscape": {
          "summary": "Built into all CMS platforms; committee module varies",
          "content": [
            "Decision recording and notice generation are core functions of every planning CMS &mdash; they cannot be omitted or deferred because the decision notice is the legally binding output of the entire process",
            "The decision notice format is prescribed by Article 35 of DMPO 2015, requiring specific information including the decision, reasons, conditions, and a statement of community engagement",
            "Committee management varies: some authorities use the planning CMS&rsquo;s built-in committee module; others use a separate corporate committee management system (e.g. Modern.gov) and manually bridge the two, creating data synchronisation challenges",
            "BOPS generates decision notices as structured data documents rather than formatted PDFs, enabling automated publication to the Digital Planning Register and Planning Data Platform"
          ]
        },
        "reusability": {
          "summary": "DM-specific notices; decision-recording pattern is common",
          "content": [
            "Decision notice templates, condition libraries, and the dual-pathway routing (delegated vs committee) are unique to planning &mdash; building control and licensing use different notice formats, different condition types, and different delegation rules",
            "The underlying pattern (record a formal decision, attach conditions, generate a notice, update a register) is common across regulatory services and could share infrastructure if the template and routing logic is configurable per service",
            "Committee management is potentially shareable &mdash; licensing committees, planning committees, and other regulatory committees share similar agenda preparation, scheduling, and minute-taking requirements. Some authorities already use a single corporate committee platform across all committees."
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Determination",
          "showTags": true
        },
        "process": {
          "label": "Determine application",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "cms_payment",
      "label": "Payment Processing",
      "type": "reusable",
      "containers": [
        "CMS",
        "PORTAL"
      ],
      "detail": {
        "purpose": {
          "summary": "Computes and collects statutory planning fees",
          "content": [
            "Planning application fees are set nationally by the Town and Country Planning (Fees) Regulations 2012 and calculated from application parameters: type, floor area, number of dwellings, and site area. Incorrect fee calculation is a common cause of invalid applications under legacy systems.",
            "This component automates the fee calculation from structured application data and triggers payment collection, typically via <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">GOV.UK Pay</a> or the council&rsquo;s existing corporate payment gateway",
            "Handles edge cases that frequently trip manual calculation: fee exemptions for listed building consent and tree works, reduced fees for alternative applications (Section 70A), and refunds when applications are withdrawn before validation",
            "Correct fee payment is a validation prerequisite &mdash; an application cannot be registered until the fee is verified, making this a gateway step in the workflow"
          ]
        },
        "functions": {
          "summary": "Calculation, collection, exemptions, and refunds",
          "items": [
            "<strong>Fee calculation</strong> &mdash; applies the fee schedule from the Fees Regulations, handling the different calculation bases for each application type (e.g. per dwelling for new housing, per 75 sq m for commercial floor space, flat rate for householder)",
            "<strong>Payment collection</strong> &mdash; integrates with <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">GOV.UK Pay</a> or the corporate payment gateway to process card payments online, issuing a payment reference that links to the application record",
            "<strong>Exemption handling</strong> &mdash; identifies fee-exempt application types (listed building consent, tree works, some reserved matters) and processes applications without requiring payment",
            "<strong>Refund processing</strong> &mdash; handles refunds for withdrawn applications and fee recalculations where the original amount was incorrect"
          ]
        },
        "landscape": {
          "summary": "GOV.UK Pay, corporate gateway, or CMS-integrated",
          "content": [
            "<strong><a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">GOV.UK Pay</a></strong> &mdash; the government&rsquo;s shared payment platform, used by ODP/BOPS and an increasing number of authorities. Provides PCI-DSS compliance, Stripe backend, and standard API integration. No per-transaction fee for government organisations.",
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
            "Councils that already use GOV.UK Pay for other services can add planning fee collection with minimal infrastructure work &mdash; only the fee calculation API endpoint and the CMS integration need to be planning-specific"
          ],
          "confidence": "high"
        }
      },
      "views": {
        "container": {
          "label": "Payment Processing",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Payments"
      }
    },
    {
      "id": "cms_workflow",
      "label": "Workflow Engine",
      "type": "reusable",
      "containers": [
        "CMS"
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
            "In legacy systems (Idox, NEC), the workflow is typically hard-coded into the application &mdash; changing the process steps, timescales, or routing logic requires vendor development work, which is expensive and slow",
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
        }
      },
      "views": {
        "container": {
          "label": "Workflow Engine",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Workflow"
      }
    },
    {
      "id": "gis",
      "label": "Spatial Services",
      "type": "reusable",
      "containers": [
        "CMS",
        "PORTAL",
        "PUBREC"
      ],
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
        }
      },
      "views": {
        "container": {
          "label": "Spatial Services",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Data and Information",
        "domain": "Geospatial data"
      }
    },
    {
      "id": "cms_conditions",
      "label": "Condition Management",
      "type": "process",
      "containers": [
        "CMS"
      ],
      "detail": {
        "purpose": {
          "summary": "Tracks planning conditions attached to permissions",
          "content": [
            "Manages pre-commencement and ongoing conditions attached to planning permissions",
            "Processes condition discharge applications",
            "Monitors compliance with conditions"
          ]
        },
        "functions": {
          "summary": "Condition tracking, discharge applications, compliance",
          "items": [
            "Pre-commencement condition tracking",
            "Condition discharge application processing",
            "Ongoing condition compliance monitoring",
            "Condition breach flagging to enforcement"
          ]
        },
        "landscape": {
          "summary": "Module within case management system",
          "content": [
            "Typically a module within the DM case management system",
            "Condition discharge applications follow a simplified version of the main application workflow",
            "S106 obligation monitoring is related but often handled separately"
          ]
        },
        "reusability": {
          "summary": "Condition tracking pattern exists in building control",
          "content": [
            "Building control has similar condition/completion tracking",
            "The statutory conditions differ but the track-and-discharge pattern is similar"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Condition Management",
          "showTags": true
        },
        "process": {
          "label": "Track conditions",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "pubrec_reporting",
      "label": "Reporting and Statistics",
      "type": "process",
      "containers": [
        "PUBREC"
      ],
      "detail": {
        "purpose": {
          "summary": "Generates statutory returns and performance data",
          "content": [
            "Produces PS1/PS2 statutory returns for MHCLG",
            "Generates performance monitoring data (speed of determination, designation thresholds)",
            "Supports management reporting and workload analysis"
          ]
        },
        "functions": {
          "summary": "Statutory returns, performance monitoring, management reporting",
          "items": [
            "PS1/PS2 quarterly and annual returns",
            "Speed of determination calculations",
            "Designation threshold monitoring",
            "Caseload and workload reporting"
          ]
        },
        "landscape": {
          "summary": "Built into case management; often supplemented by external BI",
          "content": [
            "Core case management systems include basic reporting modules",
            "Many councils supplement with external business intelligence tools",
            "MHCLG collects returns via an online portal"
          ]
        },
        "reusability": {
          "summary": "Reporting infrastructure is generic; metrics are planning-specific",
          "content": [
            "Reporting and dashboard infrastructure is a corporate capability",
            "The specific KPIs, statutory return formats, and designation thresholds are planning-specific"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Reporting and Statistics",
          "showTags": true
        },
        "process": {
          "label": "Generate reports",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Data and Information",
        "domain": "Business intelligence and analytics"
      }
    },
    {
      "id": "consult_public",
      "label": "Public Comments",
      "type": "process",
      "containers": [
        "CONSULT"
      ],
      "detail": {
        "purpose": {
          "summary": "Manages public and statutory consultation on applications",
          "content": [
            "Orchestrates the two parallel consultation tracks required by DMPO 2015: public notification (neighbours and parish councils) and statutory consultee engagement (EA, Historic England, Natural England, Highways)",
            "Failure to properly consult is a procedural defect that can invalidate a planning decision on legal challenge &mdash; making accurate consultee identification and deadline tracking a statutory requirement, not an operational preference",
            "Provides the &ldquo;public access&rdquo; interface where citizens can view application documents, track status, and submit representations during the consultation period",
            "Notification dispatch typically uses <a class=\"govuk-link\" href=\"../../../../index.html#capabilities\">GOV.UK Notify</a> for email and SMS, with physical letters generated for neighbour notifications where no email address is available"
          ]
        },
        "functions": {
          "summary": "Notification, comment collection, and deadline tracking",
          "items": [
            "<strong>Neighbour notification</strong> &mdash; generates letters or emails to properties identified by the GIS buffer query, with the minimum 21-day response window required by DMPO 2015",
            "<strong>Public comment management</strong> &mdash; accepts representations via the public access website, timestamps each submission, and routes comments to the assigned case officer for consideration as material representations",
            "<strong>Statutory consultee tracking</strong> &mdash; dispatches consultations to required bodies based on application type and location, monitors the 21-day response window, and flags overdue responses",
            "<strong>Consultation period management</strong> &mdash; ensures the statutory minimum period has elapsed before determination can proceed, preventing premature decisions that would be vulnerable to legal challenge"
          ]
        },
        "landscape": {
          "summary": "Back-office module today; API-based exchange emerging",
          "content": [
            "Most legacy back-office systems include a &ldquo;public access&rdquo; module &mdash; a web-facing search interface that publishes application documents and accepts public comments. These are often slow, difficult to navigate, and do not provide structured data for downstream processing.",
            "Statutory consultations with bodies like the Environment Agency are increasingly moving from emailed ZIP files to structured API-based exchange, enabling automated routing and response ingestion",
            "The ODP architectural pattern recommends automated egress via an <a class=\"govuk-link\" href=\"../../../../index.html#integration\">Event Broker</a> &mdash; when an application is registered, consultation requests are dispatched automatically based on spatial triggers, rather than requiring manual identification of relevant consultees"
          ]
        },
        "reusability": {
          "summary": "Notification infrastructure reusable; consultation rules are not",
          "content": [
            "The notification dispatch infrastructure (GOV.UK Notify integration, letter generation, email templates) is directly reusable across planning policy consultations, building control, and licensing",
            "What is DM-specific is the consultation logic: which statutory bodies to consult depends on application type and spatial characteristics (e.g. EA for Flood Zone 2/3, Historic England for Grade I/II* listed building settings), and these rules do not transfer to other services",
            "Planning policy consultation (on draft local plans under Regulation 18/19) has different requirements: longer consultation periods, wider public notification, and representation handling rather than comment collection",
            "A shared consultation platform could serve both DM and policy if it separates the dispatch infrastructure from the service-specific routing rules"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Public Comments",
          "showTags": true
        },
        "process": {
          "label": "Collect public comments",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "consult_statutory",
      "label": "Consultee Management",
      "type": "process",
      "containers": [
        "CONSULT"
      ],
      "detail": {
        "purpose": {
          "summary": "Formal exchange with statutory bodies on planning applications",
          "content": [
            "DMPO 2015 (Schedule 4) mandates consultation with specific statutory bodies depending on the application&rsquo;s type, location, and characteristics &mdash; for example, Environment Agency for flood risk zones, Historic England for Grade I/II* listed buildings, Natural England for SSSIs and protected species",
            "This component determines which consultees must be consulted (based on spatial constraint data), dispatches the consultation request with the relevant application data, tracks the 21-day response window, and ingests the formal response",
            "Where statutory consultees have published standing advice (generic guidance that applies to common scenario types), the system can apply this automatically without dispatching a formal consultation &mdash; reducing both the consultee&rsquo;s workload and the LPA&rsquo;s determination timeline",
            "Failure to consult a required statutory body is a procedural defect that can invalidate the planning decision on judicial review, making accurate consultee identification critical"
          ]
        },
        "functions": {
          "summary": "Identification, dispatch, tracking, and standing advice",
          "items": [
            "<strong>Consultee identification</strong> &mdash; uses spatial constraint data and application type to determine which of the 20+ potential statutory consultees must be notified for each application (e.g. Coal Authority for former mining areas, HSE for hazardous substance zones)",
            "<strong>Request dispatch</strong> &mdash; sends the consultation request with the application summary, relevant drawings, and the specific constraint that triggered the consultation. Increasingly via API rather than email or letter.",
            "<strong>Response tracking</strong> &mdash; monitors whether each consultee has responded within the 21-day period, flags overdue responses for officer chase-up, and records the response content (object, no objection, conditions recommended)",
            "<strong>Deadline management</strong> &mdash; the officer cannot determine the application until the consultation period has closed; this component ensures the workflow does not permit premature determination",
            "<strong>Standing advice</strong> &mdash; where a statutory consultee has published generic guidance for common scenarios, the system applies it automatically instead of dispatching a full consultation, reducing the end-to-end determination timeline"
          ]
        },
        "landscape": {
          "summary": "Transitioning from email attachments to structured API exchange",
          "content": [
            "Legacy consultation exchange typically involves officers emailing zipped PDF bundles to statutory consultees, who then manually extract, review, and respond by email &mdash; a process that is slow, error-prone, and untrackable",
            "The ODP architectural pattern recommends automated dispatch via an <a class=\"govuk-link\" href=\"../../../../index.html#integration\">Event Broker</a>: when an application is registered and the spatial analysis identifies required consultees, consultation requests are dispatched automatically as structured data messages",
            "Some statutory consultees (notably Natural England and Historic England) are developing their own API endpoints for receiving consultation requests in structured format, enabling bi-directional machine-to-machine exchange",
            "The Environment Agency&rsquo;s flood risk standing advice is already available as a structured dataset, enabling automated application without formal consultation for standard scenarios"
          ]
        },
        "reusability": {
          "summary": "Dispatch infrastructure reusable; consultee rules are per-service",
          "content": [
            "The consultation dispatch infrastructure (API-based request/response exchange, deadline tracking, standing advice application) is reusable across multiple regulatory functions that consult the same or overlapping statutory bodies",
            "Building control consults some of the same bodies (e.g. Fire Authority, HSE) but with different triggers and different data requirements. Planning policy consults the same bodies during local plan preparation but at strategic scale rather than per-application.",
            "The consultee identification rules (which bodies to consult for which application/constraint combinations) are entirely DM-specific and defined in DMPO Schedule 4",
            "A shared consultation hub could serve DM, building control, and licensing if it separates the per-service routing rules from the common dispatch, tracking, and response ingestion infrastructure"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Consultee Management",
          "showTags": true
        },
        "process": {
          "label": "Consult statutory bodies",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "enforce_investigate",
      "label": "Breach Investigation",
      "type": "process",
      "containers": [
        "ENFORCE"
      ],
      "detail": {
        "purpose": {
          "summary": "Investigates reports of unauthorised development",
          "content": [
            "Receives breach reports from public, councillors, and officers",
            "Site visits and evidence gathering",
            "Determines whether a breach has occurred and whether enforcement action is expedient"
          ]
        },
        "functions": {
          "summary": "Investigation, evidence, expediency assessment",
          "items": [
            "Breach report intake and triage",
            "Site inspection scheduling",
            "Evidence documentation and photography",
            "Expediency assessment against enforcement policy"
          ]
        },
        "landscape": {
          "summary": "Usually a module within the planning case management system",
          "content": [
            "Typically integrated with the DM case management system",
            "Some councils use separate enforcement case tracking",
            "Often understaffed relative to caseload"
          ]
        },
        "reusability": {
          "summary": "Domain-specific to planning enforcement",
          "content": [
            "Enforcement investigation patterns exist in other regulatory services (building control, environmental health, licensing)",
            "The underlying case management pattern is similar but the statutory framework differs significantly"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Breach Investigation",
          "showTags": true
        },
        "process": {
          "label": "Investigate breach",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "enforce_action",
      "label": "Enforcement Action",
      "type": "process",
      "containers": [
        "ENFORCE"
      ],
      "detail": {
        "purpose": {
          "summary": "Manages formal enforcement notices and appeals",
          "content": [
            "Issues enforcement notices, stop notices, breach of condition notices",
            "Manages appeals to the Planning Inspectorate",
            "Tracks compliance and escalation to prosecution"
          ]
        },
        "functions": {
          "summary": "Notice serving, appeals, prosecution",
          "items": [
            "Enforcement notice drafting and service",
            "Stop notice and temporary stop notice management",
            "Breach of condition notice management",
            "Appeal tracking with Planning Inspectorate",
            "Prosecution case preparation"
          ]
        },
        "landscape": {
          "summary": "Integrated with case management; legal team involvement",
          "content": [
            "Notice generation typically within the case management system",
            "Legal review and prosecution involves the council's legal team",
            "Appeals managed through the Planning Inspectorate's portal"
          ]
        },
        "reusability": {
          "summary": "Statutory notice pattern exists across regulatory services",
          "content": [
            "The pattern of investigate, serve notice, appeal, comply/prosecute exists in building control, environmental health, and licensing",
            "Statutory notice templates and timescales are planning-specific"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Enforcement Action",
          "showTags": true
        },
        "process": {
          "label": "Take enforcement action",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      }
    },
    {
      "id": "pubrec_register",
      "label": "Planning Register",
      "type": "process",
      "containers": [
        "PUBREC"
      ],
      "detail": {
        "purpose": {
          "summary": "Legally required public record of all applications and decisions",
          "content": [
            "Every LPA is required under Section 69 of TCPA 1990 to maintain a register containing prescribed information about every planning application received, its current status, and the decision (if determined)",
            "The register is the authoritative source of truth for property searches (conveyancing), enforcement investigations, and historical planning decisions &mdash; it serves solicitors, developers, neighbours, and other councils as well as the general public",
            "Under legacy systems the register is often a poorly searchable web interface generated from the back-office database, with limited filtering, no spatial search, and no API access for downstream consumers",
            "The ODP Digital Planning Register aims to provide a modern, searchable, API-accessible register that publishes structured decision data to planning.data.gov.uk"
          ]
        },
        "functions": {
          "summary": "Public search, status tracking, and decision publication",
          "items": [
            "<strong>Register maintenance</strong> &mdash; automatically creates a register entry when an application is validated, updates it at each lifecycle stage, and records the final decision with conditions",
            "<strong>Public search</strong> &mdash; enables citizens, solicitors, and developers to search by address, application reference, postcode, or map location to find current and historical applications",
            "<strong>Status tracking</strong> &mdash; shows the current stage of each live application (awaiting validation, under consultation, pending determination) so applicants and interested parties can follow progress",
            "<strong>Decision publication</strong> &mdash; publishes decision notices, approved plans, officer reports, and condition details. Feeds the Planning Data Platform via structured data export for national aggregation."
          ]
        },
        "landscape": {
          "summary": "Legacy web interface from back-office; Digital Planning Register in development",
          "content": [
            "Legacy registers are typically the &ldquo;public access&rdquo; module of the back-office system (e.g. Idox&rsquo;s Public Access, NEC&rsquo;s Public Access for Planning) &mdash; these render back-office data as a web search interface but offer limited usability and no API access",
            "The ODP community is developing the <strong>Digital Planning Register</strong> as a standalone application that consumes structured decision data from BOPS and publishes it as a modern, accessible, searchable web interface with API endpoints",
            "When applications are submitted and processed as structured data throughout the lifecycle, the register can be automatically populated without manual data entry &mdash; closing the loop between submission, determination, and publication"
          ]
        },
        "reusability": {
          "summary": "Register pattern reusable; data schema is planning-specific",
          "content": [
            "The public register pattern (receive application, track lifecycle, publish decision) is directly applicable to building control, which maintains its own statutory register of building control applications and completion certificates",
            "The register&rsquo;s data schema is planning-specific: application types (householder, full, outline, reserved matters, LDC), decision categories, condition types, and the relationships between linked applications",
            "A shared register infrastructure could serve both planning and building control if it separates the presentation layer and data schema from the underlying search, indexing, and API publishing capabilities",
            "Licensing also maintains public registers (premises licences, taxi licences) but with very different data structures and statutory requirements"
          ],
          "confidence": "medium"
        }
      },
      "views": {
        "container": {
          "label": "Planning Register",
          "showTags": true
        },
        "process": {
          "label": "Update register",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Data and Information",
        "domain": "Document and records management"
      }
    },
    {
      "id": "pubrec_data",
      "label": "Data Publication",
      "type": "process",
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
        }
      },
      "views": {
        "container": {
          "label": "Data Publication",
          "showTags": true
        },
        "process": {
          "label": "Publish data",
          "showTags": false
        }
      },
      "lgam": {
        "layer": "Data and Information",
        "domain": "Data governance and quality"
      }
    },
    {
      "id": "pubrec_spatial",
      "label": "Spatial Data Updates",
      "type": "reusable",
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
        }
      },
      "views": {
        "container": {
          "label": "Spatial Data Updates",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Data and Information",
        "domain": "Geospatial data"
      }
    },
    {
      "id": "portal_forms",
      "label": "Forms",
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
        }
      },
      "views": {
        "container": {
          "label": "Forms",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Forms"
      }
    },
    {
      "id": "notify_dispatch",
      "label": "Notification Dispatch",
      "type": "reusable",
      "containers": [
        "CMS",
        "CONSULT",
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
            }
          }
        }
      },
      "views": {
        "container": {
          "label": "Notification Dispatch",
          "showTags": true
        },
        "process": {
          "visible": false
        }
      },
      "lgam": {
        "layer": "Capabilities",
        "domain": "Notifications"
      }
    },
    {
      "id": "doc_mgmt",
      "label": "Document Management",
      "type": "reusable",
      "containers": [
        "CMS",
        "ENFORCE",
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "Document and records management"
      },
      "views": {
        "container": {
          "label": "Document Management",
          "showTags": true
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
            }
          }
        }
      }
    },
    {
      "id": "portal_fee_rules",
      "label": "Planning fee schedule",
      "type": "domain",
      "containers": [
        "PORTAL"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Planning fee schedule",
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
        }
      }
    },
    {
      "id": "portal_validation_checklist",
      "label": "Planning validation checklist",
      "type": "domain",
      "containers": [
        "PORTAL"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Planning validation checklist",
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
        }
      }
    },
    {
      "id": "consult_consultee_rules",
      "label": "Statutory consultee rules",
      "type": "domain",
      "containers": [
        "CONSULT"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Statutory consultee rules",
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
        }
      }
    },
    {
      "id": "portal_constraint_rules",
      "label": "Planning constraint rules",
      "type": "domain",
      "containers": [
        "PORTAL"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Planning constraint rules",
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
        }
      }
    },
    {
      "id": "cms_policy_rules",
      "label": "Local plan policies",
      "type": "domain",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Local plan policies",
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
        }
      }
    },
    {
      "id": "cms_delegation_scheme",
      "label": "Delegation scheme",
      "type": "domain",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Delegation scheme",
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
        }
      }
    },
    {
      "id": "cms_condition_templates",
      "label": "Condition templates",
      "type": "domain",
      "containers": [
        "CMS"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Condition templates",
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
        }
      }
    },
    {
      "id": "enforce_notice_templates",
      "label": "Enforcement notice templates",
      "type": "domain",
      "containers": [
        "ENFORCE"
      ],
      "lgam": {
        "layer": "Business Areas",
        "domain": "Planning and development"
      },
      "views": {
        "container": {
          "label": "Enforcement notice templates",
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
        }
      }
    },
    {
      "id": "pubrec_data_schemas",
      "label": "Planning data schemas",
      "type": "domain",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "Data governance and quality"
      },
      "views": {
        "container": {
          "label": "Planning data schemas",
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
        }
      }
    },
    {
      "id": "identity_access",
      "label": "Identity and access",
      "type": "reusable",
      "containers": [
        "PORTAL",
        "CMS",
        "ENFORCE"
      ],
      "lgam": {
        "layer": "Security",
        "domain": "Identity and access management"
      },
      "views": {
        "container": {
          "label": "Identity and access",
          "showTags": true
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
        }
      }
    },
    {
      "id": "api_gateway",
      "label": "API gateway",
      "type": "reusable",
      "containers": [
        "PORTAL",
        "CMS",
        "CONSULT",
        "PUBREC"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "API management"
      },
      "views": {
        "container": {
          "label": "API gateway",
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
        }
      }
    },
    {
      "id": "public_engagement",
      "label": "Public engagement platform",
      "type": "reusable",
      "containers": [
        "CONSULT"
      ],
      "lgam": {
        "layer": "Capabilities",
        "domain": "Forms"
      },
      "views": {
        "container": {
          "label": "Public engagement platform",
          "showTags": true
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
        }
      }
    },
    {
      "id": "inbound_messaging",
      "label": "Inbound message handling",
      "type": "reusable",
      "containers": [
        "CONSULT"
      ],
      "lgam": {
        "layer": "Integration",
        "domain": "Asynchronous messaging"
      },
      "views": {
        "container": {
          "label": "Inbound message handling",
          "showTags": true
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
        }
      }
    },
    {
      "id": "bi_reporting",
      "label": "BI and reporting platform",
      "type": "reusable",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "Business intelligence and analytics"
      },
      "views": {
        "container": {
          "label": "BI and reporting platform",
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
        }
      }
    },
    {
      "id": "search_public_access",
      "label": "Search and public access",
      "type": "reusable",
      "containers": [
        "PUBREC"
      ],
      "lgam": {
        "layer": "Data and Information",
        "domain": "Enterprise search and data indexing"
      },
      "views": {
        "container": {
          "label": "Search and public access",
          "showTags": true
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
        }
      }
    }
  ],
  "containers": [
    {
      "id": "PORTAL",
      "label": "Submission Portal",
      "role": "core",
      "componentIds": [
        "portal_intake",
        "portal_spatial",
        "portal_fees",
        "portal_forms",
        "rules_check",
        "rules_engine",
        "portal_fee_rules",
        "portal_validation_checklist",
        "portal_constraint_rules",
        "identity_access",
        "api_gateway",
        "cms_payment",
        "gis"
      ]
    },
    {
      "id": "CMS",
      "label": "Case Management",
      "role": "core",
      "componentIds": [
        "cms_reg",
        "cms_alloc",
        "cms_assess",
        "cms_determ",
        "cms_payment",
        "notify_dispatch",
        "cms_workflow",
        "gis",
        "doc_mgmt",
        "cms_conditions",
        "identity_access",
        "api_gateway",
        "cms_policy_rules",
        "cms_delegation_scheme",
        "cms_condition_templates"
      ]
    },
    {
      "id": "CONSULT",
      "label": "Consultation",
      "role": "branch",
      "componentIds": [
        "consult_public",
        "consult_statutory",
        "notify_dispatch",
        "consult_consultee_rules",
        "public_engagement",
        "inbound_messaging",
        "api_gateway",
        "portal_forms"
      ]
    },
    {
      "id": "ENFORCE",
      "label": "Enforcement",
      "role": "branch",
      "componentIds": [
        "enforce_investigate",
        "enforce_action",
        "notify_dispatch",
        "doc_mgmt",
        "identity_access",
        "portal_forms",
        "enforce_notice_templates"
      ]
    },
    {
      "id": "PUBREC",
      "label": "Publication and Records",
      "role": "core",
      "componentIds": [
        "pubrec_register",
        "doc_mgmt",
        "pubrec_data",
        "pubrec_spatial",
        "api_gateway",
        "search_public_access",
        "gis",
        "pubrec_data_schemas",
        "pubrec_reporting",
        "bi_reporting"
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
        "titlereg"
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
        "opendata"
      ]
    }
  ],
  "relationships": [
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
          "type": "external",
          "label": "Consultation responses"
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
          "to": "consultees",
          "type": "external",
          "label": "Consultation request [21-day notice]"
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
          "to": "CONSULT_REF_public",
          "type": "external",
          "label": "Neighbour letters & site notices"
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
          "label": "Record determination",
          "processOrder": 10
        },
        {
          "to": "EGRESS_REF_applicant",
          "type": "primary",
          "label": "Issue statutory decision notice",
          "processOrder": 11
        },
        {
          "to": "pubrec_data",
          "type": "primary",
          "label": "Publish decision data",
          "processOrder": 12
        },
        {
          "to": "cms_conditions",
          "type": "primary",
          "label": "Track conditions",
          "processOrder": 13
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
          "to": "EGRESS_REF_public",
          "type": "external",
          "label": "Public register access"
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
          "type": "external",
          "label": "Planning data export"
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
          "label": "Breach flagged",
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
          "to": "cms_condition_templates",
          "type": "uses"
        }
      ]
    },
    {
      "source": "pubrec_reporting",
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
  ]
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = window.DM_DATA;
}
