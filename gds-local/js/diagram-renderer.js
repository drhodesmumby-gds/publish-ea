/**
 * LGAM Diagram Renderer
 *
 * Generates Mermaid diagram syntax and HTML detail panels from a JSON
 * data model. Supports multiple view modes (container, process) and
 * interactive expand/collapse of container subgraphs via re-rendering.
 *
 * Usage:
 *   var data = JSON.parse(document.getElementById('dm-data').textContent);
 *   var renderer = new DiagramRenderer({
 *     container: document.getElementById('diagram-target'),
 *     data: data,
 *     containers: data.containers.map(function(c) { return c.id; }),
 *     defaultView: 'collapsed',
 *     onNodeClick: function(nodeId) { showDetail(nodeId); }
 *   });
 *   document.getElementById('detail-target').innerHTML = renderer.generatePanels(data);
 *   renderer.init();
 */
(function(window) {
  'use strict';

  function DiagramRenderer(opts) {
    this.container = opts.container || (opts.containerId ? document.getElementById(opts.containerId) : null);
    this.data = opts.data || null;
    this.containers = opts.containers || [];
    this.defaultView = opts.defaultView || 'collapsed';
    this.viewMode = opts.viewMode || 'container';
    this.onNodeClick = opts.onNodeClick || null;
    this.state = {};
    this.showLtcLayer = false;
    this.renderCount = 0;
    this.savedTransform = null;
    this.panzoomInstance = null;

    var self = this;
    this.containers.forEach(function(id) {
      var idStr = (typeof id === 'string') ? id : (id && id.id ? id.id : '');
      var isPerimeter = (self.data && Array.isArray(self.data.containers))
        ? self.data.containers.some(function(c) { return c && c.id === idStr && c.role === 'perimeter'; })
        : (idStr.indexOf('_REF') !== -1);
      if (!isPerimeter && idStr) {
        self.state[idStr] = self.defaultView;
      }
    });
  }

  // ── Initialisation & Scoped GOV.UK Inspector Styles ─────────────

  var INSPECTOR_STYLE_ID = 'lgam-inspector-styles';

  DiagramRenderer.prototype.ensureInspectorStyles = function() {
    if (typeof document === 'undefined' || !document || !document.head) return;
    if (document.getElementById(INSPECTOR_STYLE_ID)) return;

    var styleEl = document.createElement('style');
    styleEl.id = INSPECTOR_STYLE_ID;
    styleEl.textContent = [
      '.dm-panel .dm-insp-badges .govuk-tag, .dm-panel .dm-insp-badges .tab6-kind-pill { margin-bottom: 0; border-radius: 0; font-size: 14px; line-height: 1.25; font-weight: 700; text-transform: none; letter-spacing: 0; padding: 3px 8px; max-width: none; }',
      '.dm-panel .dm-insp-caption { display: block; font-size: 14px; line-height: 1.35; color: #505a5f; margin: 0 0 2px; }',
      '.dm-panel .dm-insp-summary-list { margin: 0 0 12px; }',
      '.dm-panel .dm-insp-summary-list .govuk-summary-list__key { width: 38%; padding: 6px 12px 6px 0; font-size: 14px; }',
      '.dm-panel .dm-insp-summary-list .govuk-summary-list__value { padding: 6px 0; font-size: 14px; }',
      '.dm-panel .dm-insp-summary-list .govuk-tag { margin-bottom: 0; font-size: 14px; line-height: 1.25; text-transform: none; letter-spacing: 0; max-width: none; }',
      '.dm-panel .tab6-kind-pill, .dm-panel .tab6-kind-popover, .dm-panel .insp-generic-def, .dm-panel .insp-key-provisions, .dm-panel .insp-occurrence-card, .dm-panel .insp-pain-box, .dm-panel .contract-row, .dm-panel .lgam-entity-card, .dm-panel .govuk-button { border-radius: 0 !important; }',
      '.dm-panel .insp-ext-link { margin: 0 0 12px; font-size: 14px; font-weight: 700; }',
      '.dm-panel .insp-key-provisions { background: #ffffff; border: 1px solid #b1b4b6; border-left: 4px solid #4c2c92; padding: 10px 12px; margin-bottom: 14px; }',
      '.dm-panel .insp-key-provisions__title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #505a5f; margin: 0 0 8px; }',
      '.dm-panel .insp-provisions-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }',
      '.dm-panel .insp-provision-item { display: grid; grid-template-columns: 10.5rem minmax(0, 1fr); align-items: center; gap: 4px 10px; font-size: 13px; line-height: 1.4; color: #0b0c0c; }',
      '.dm-panel .insp-provision-ref { display: inline-flex !important; align-items: center; justify-content: center; width: 100%; box-sizing: border-box; text-align: center; margin-bottom: 0 !important; border-radius: 0 !important; font-size: 11px !important; line-height: 1.25 !important; text-transform: none !important; letter-spacing: 0 !important; white-space: normal; max-width: none !important; font-weight: 700 !important; padding: 3px 6px !important; }',
      '@media (max-width: 520px) { .dm-panel .insp-provision-item { grid-template-columns: 1fr; } .dm-panel .insp-provision-ref { width: auto; justify-self: start; } }',
      '.dm-panel .tab6-kind-pill--has-popover { position: relative; cursor: help; }',
      '.dm-panel .tab6-kind-popover { visibility: hidden; opacity: 0; position: absolute; top: calc(100% + 6px); left: 0; width: min(300px, 80vw); background: #ffffff; border: 2px solid #0b0c0c; border-top: 4px solid #1d70b8; padding: 10px 12px; z-index: 1000; text-transform: none; letter-spacing: normal; font-weight: 400; line-height: 1.4; color: #0b0c0c; pointer-events: none; text-align: left; }',
      '.dm-panel .tab6-kind-pill--has-popover:hover .tab6-kind-popover, .dm-panel .tab6-kind-pill--has-popover:focus .tab6-kind-popover, .dm-panel .tab6-kind-pill--has-popover:focus-visible .tab6-kind-popover { visibility: visible; opacity: 1; }',
      '.dm-panel .tab6-kind-popover__title { display: block; font-size: 13px; font-weight: 700; color: #0b0c0c; margin-bottom: 2px; }',
      '.dm-panel .tab6-kind-popover__meta { display: block; font-size: 11px; font-weight: 700; color: #505a5f; text-transform: uppercase; padding-bottom: 6px; margin-bottom: 6px; border-bottom: 1px solid #b1b4b6; }',
      '.dm-panel .tab6-kind-popover__label { display: block; font-size: 11px; font-weight: 700; color: #0b0c0c; margin-top: 6px; }',
      '.dm-panel .tab6-kind-popover__body { display: block; font-size: 12px; color: #383f43; margin-top: 2px; }'
    ].join('\n');
    document.head.appendChild(styleEl);
  };

  DiagramRenderer.prototype.init = function() {
    this.ensureInspectorStyles();
    if (!this.data) {
      this.container.innerHTML = '<p class="govuk-body">No architecture data provided.</p>';
      return;
    }
    this.render();
  };

  // ── Mermaid generation ──────────────────────────────────────────

  DiagramRenderer.prototype.generateMermaid = function(data, viewMode, containerState) {
    var lines = [];
    var self = this;

    // Build config from elkConfig overrides (if set via dev controls)
    var elkConf = this.elkConfig || {};
    lines.push('---');
    lines.push('config:');
    if (this.layoutEngine) {
      lines.push('  layout: ' + this.layoutEngine);
    }
    lines.push('  flowchart:');
    lines.push('    curve: ' + (this.flowchartCurve || 'stepBefore'));
    lines.push('    wrappingWidth: 160');
    if (Object.keys(elkConf).length > 0) {
      lines.push('  elk:');
      for (var k in elkConf) {
        if (elkConf.hasOwnProperty(k)) lines.push('    ' + k + ': ' + elkConf[k]);
      }
    }
    lines.push('---');
    var direction = this.flowDirection || 'LR';
    lines.push('flowchart ' + direction);

    // Partition containers into perimeter and system containers
    var perimeterContainers = (data.containers || []).filter(function(c) { return c.role === 'perimeter'; });
    var systemContainers = (data.containers || []).filter(function(c) { return c.role !== 'perimeter'; });

    function renderPerimeterContainer(c) {
      lines.push('  subgraph ' + c.id + '["' + c.label + '"]');
      // Actors in this perimeter container
      var cActors = (data.actors || []).filter(function(a) {
        return Array.isArray(a.containers) && a.containers.indexOf(c.id) !== -1;
      });
      if (cActors.length > 0) {
        lines.push('    subgraph ' + c.id + '_ACTORS["Actors"]');
        cActors.forEach(function(a) {
          var nodeId = (Array.isArray(a.containers) && a.containers.length > 1) ? c.id + '_' + a.id : a.id;
          var label = (a.containerOverrides && a.containerOverrides[c.id] && a.containerOverrides[c.id].label) || a.label;
          lines.push('      ' + nodeId + '(["' + label + '"])');
        });
        lines.push('    end');
      }
      // External systems in this perimeter container
      var cExt = (data.external || []).filter(function(e) {
        return Array.isArray(e.containers) && e.containers.indexOf(c.id) !== -1;
      });
      if (cExt.length > 0) {
        lines.push('    subgraph ' + c.id + '_EXT["External Systems"]');
        cExt.forEach(function(e) {
          var nodeId = (Array.isArray(e.containers) && e.containers.length > 1) ? c.id + '_' + e.id : e.id;
          var label = (e.containerOverrides && e.containerOverrides[c.id] && e.containerOverrides[c.id].label) || e.label;
          lines.push('      ' + nodeId + '["' + self.sanitizeJargon(label) + '"]');
        });
        lines.push('    end');
      }
      lines.push('  end');
      lines.push('');
    }

    // Render perimeter containers outside SYSTEM boundary
    perimeterContainers.forEach(renderPerimeterContainer);

    // Fallback for unassigned free-floating actors (backward compatibility)
    var perimeterIds = new Set(perimeterContainers.map(function(c) { return c.id; }));
    var unassignedActors = (data.actors || []).filter(function(a) {
      return !Array.isArray(a.containers) || a.containers.length === 0 || !a.containers.some(function(cid) { return perimeterIds.has(cid); });
    });
    if (unassignedActors.length > 0) {
      unassignedActors.forEach(function(a) {
        lines.push('  ' + a.id + '(["' + a.label + '"])');
      });
      lines.push('');
    }

    // Fallback for unassigned external systems (backward compatibility)
    var unassignedExt = (data.external || []).filter(function(e) {
      return !Array.isArray(e.containers) || e.containers.length === 0 || !e.containers.some(function(cid) { return perimeterIds.has(cid); });
    });
    if (unassignedExt.length > 0) {
      lines.push('  subgraph EXT["External Systems"]');
      unassignedExt.forEach(function(e) {
        lines.push('    ' + e.id + '["' + self.sanitizeJargon(e.label) + '"]');
      });
      lines.push('  end');
      lines.push('');
    }

    // System boundary
    lines.push('  subgraph SYSTEM["' + data.meta.system + ' System"]');
    lines.push('');

    // Containers with components — subcontainer model groups by type
    var showLtcSubgraphs = Boolean(
      this.showLtcLayer ||
      (typeof window !== 'undefined' && window.__showLtcSubgraphs) ||
      (typeof globalThis !== 'undefined' && globalThis.__showLtcSubgraphs)
    );
    function sanitizeMermaidLabel(txt) {
      return String(txt || '').replace(/"/g, "'").replace(/\[/g, '#91;').replace(/\]/g, '#93;');
    }
    var renderedSubcontainers = [];
    var emittedLacSubgraphs = [];
    var emittedLacSubgraphIds = new Set();
    var emittedLeafCompNodes = [];
    var emittedLtcNodes = [];
    systemContainers.forEach(function(container) {
      var isCollapsed = containerState && containerState[container.id] === 'collapsed';
      lines.push('    subgraph ' + container.id + '["' + container.label + '"]');
      if (isCollapsed) {
        lines.push('    end');
        lines.push('');
        return;
      }

      var compIds = container.componentIds || [];

      // Group visible application components & stages by metamodel reusability
      var groups = { process: [], reusable: [], domain: [] };
      compIds.forEach(function(compId) {
        var comp = self.findComponent(data, compId);
        if (!comp) return;

        // Keep non-application components (LTC, Platform, ReferenceData) off C4 container diagram unless on-canvas drilldown active
        var eType = comp.entityType || comp.type;
        if (eType === 'ltc' || eType === 'platform' || eType === 'platformService' || eType === 'referenceData') {
          return;
        }

        var viewConf = (comp.views && comp.views[viewMode]) || {};
        if (viewConf.visible === false) return;

        var isFunction = (eType === 'function' || comp.type === 'function' || comp.elementKind === 'Business function' || eType === 'valueStreamStage' || eType === 'process' || comp.type === 'process');
        var rc = comp.reuseCategory || (comp.reuse && comp.reuse.category) || '';
        var isDomain = !isFunction && (/Domain-specific/i.test(rc) || comp.reuseScope === 'domain' || comp.type === 'domain' || comp.commonality === 'Specific' || comp.commonality === 'Variant');
        var bucketKey = isFunction ? 'process' : (isDomain ? 'domain' : 'reusable');
        groups[bucketKey].push({ comp: comp, compId: compId, bucketKey: bucketKey });
      });

      // On-Canvas LTC Subgraph Containers:
      // When showLtcLayer is ON, LACs with child LTCs are emitted as native Mermaid subgraphs
      // enclosing their realising LTC leaf nodes, eliminating "deployed onto" edge clutter.
      var subcontainers = [
        { key: 'process', suffix: 'PROC', label: 'Functions' },
        { key: 'reusable', suffix: 'REUSE', label: 'Common & Shared Capabilities' },
        { key: 'domain', suffix: 'DOMAIN', label: 'Specific & Variant Capabilities' }
      ];

      subcontainers.forEach(function(sub) {
        var items = groups[sub.key];
        if (items.length === 0) return;
        var subId = container.id + '_' + sub.suffix;
        renderedSubcontainers.push(subId);
        lines.push('      subgraph ' + subId + '["' + sub.label + '"]');
        items.forEach(function(item) {
          var comp = item.comp;
          var viewConf = (comp.views && comp.views[viewMode]) || {};
          var displayLabel = sanitizeMermaidLabel(viewConf.label || comp.label);
          var commInfo = self.getCommonalityInfo(comp);
          var showTags = viewConf.showTags !== undefined ? viewConf.showTags : true;
          if (showTags && commInfo.badge) {
            displayLabel = displayLabel + ' #91;' + sanitizeMermaidLabel(commInfo.badge) + '#93;';
          }
          var nodeId = item.overrideNodeId || (comp.containers && comp.containers.length > 1 ? container.id + '_' + comp.id : comp.id);

          if (sub.key !== 'process' && showLtcSubgraphs) {
            var ltcChildren = self.getLtcChildrenForLac(data, comp);
            if (ltcChildren.length > 0) {
              lines.push('        subgraph ' + nodeId + '["' + displayLabel + '"]');
              ltcChildren.forEach(function(ltc) {
                var ltcNodeId = nodeId + '__' + ltc.id;
                var ltcText = sanitizeMermaidLabel(ltc.label || ltc.title || ltc.id) + ' #91;LTC#93;';
                lines.push('          ' + ltcNodeId + '["' + ltcText + '"]');
                emittedLtcNodes.push({ id: ltcNodeId, ltcId: ltc.id, containerId: container.id });
              });
              lines.push('        end');
              emittedLacSubgraphs.push({ nodeId: nodeId, compId: comp.id, tier: commInfo.tier });
              emittedLacSubgraphIds.add(nodeId);
              return;
            }
          }

          var shape;
          if (commInfo.tier === 'ltc') {
            shape = '[["' + displayLabel + '"]]';
          } else if (commInfo.tier === 'common' || commInfo.tier === 'shared') {
            shape = '("' + displayLabel + '")';
          } else if (commInfo.tier === 'variant' || commInfo.tier === 'specific') {
            shape = '(["' + displayLabel + '"])';
          } else {
            shape = '["' + displayLabel + '"]';
          }
          lines.push('        ' + nodeId + shape);
          emittedLeafCompNodes.push({ nodeId: nodeId, tier: commInfo.tier, containerId: container.id });
        });
        lines.push('      end');
      });

      lines.push('    end');
      lines.push('');
    });

    lines.push('  end');
    lines.push('');

    // Relationships (resolve prefixed IDs, skip hidden endpoints)
    var allEntities = [].concat(data.components || [], data.actors || [], data.external || []);
    var effectiveRelationships = (typeof window !== 'undefined' && window.MatrixLayout && typeof window.MatrixLayout.expandArchetypeRelationships === 'function')
      ? window.MatrixLayout.expandArchetypeRelationships(data.relationships || [], allEntities)
      : self.expandArchetypeRelationships(data.relationships || [], allEntities);

    var emittedEdgeLines = [];
    var seenEdgeKeys = new Set();
    var collapsedContainerEdges = new Map();
    var containerIdsSet = new Set((data.containers || []).map(function(c) { return c.id; }));

    function addCandidateEdge(fId, tId, r) {
      if (!fId || !tId || fId === tId) return;
      var isBothCollapsed = containerState &&
        containerIdsSet.has(fId) && containerIdsSet.has(tId) &&
        containerState[fId] === 'collapsed' && containerState[tId] === 'collapsed';

      if (isBothCollapsed) {
        var pairKey = fId + '->' + tId;
        var existing = collapsedContainerEdges.get(pairKey);
        // Primary edge always dominates over data or external edge
        if (!existing || (r.type === 'primary' && existing.rel.type !== 'primary')) {
          collapsedContainerEdges.set(pairKey, { fId: fId, tId: tId, rel: r });
        }
      } else {
        var edgeKey = fId + '->' + tId + ':' + (r.type || 'primary');
        if (seenEdgeKeys.has(edgeKey)) return;
        seenEdgeKeys.add(edgeKey);
        var line = self.renderRelationship(r, viewMode, fId, tId);
        if (line && emittedEdgeLines.indexOf(line) === -1) {
          emittedEdgeLines.push(line);
          lines.push('  ' + line);
        }
      }
    }

    effectiveRelationships.forEach(function(rel) {
      // Skip relationships where either end is hidden in this view
      var fromComp = self.findComponent(data, rel.from);
      var toComp = self.findComponent(data, rel.to);

      // Keep non-application components (LTC, Platform, ReferenceData) off C4 container diagram relationships
      if (fromComp) {
        var fType = fromComp.entityType || fromComp.type;
        if (fType === 'ltc' || fType === 'platform' || fType === 'platformService' || fType === 'referenceData') return;
      }
      if (toComp) {
        var tType = toComp.entityType || toComp.type;
        if (tType === 'ltc' || tType === 'platform' || tType === 'platformService' || tType === 'referenceData') return;
      }
      if (fromComp) {
        var fv = (fromComp.views && fromComp.views[viewMode]) || {};
        if (fv.visible === false) return;
      }
      if (toComp) {
        var tv = (toComp.views && toComp.views[viewMode]) || {};
        if (tv.visible === false) return;
      }

      // If either end is an internal component of a collapsed container, skip it
      if (containerState) {
        var uIdxFrom = rel.from.indexOf('_');
        if (uIdxFrom > 0) {
          var pCid = (rel.from.indexOf('CONSULT_REF') === 0 || rel.from.indexOf('INGRESS_REF') === 0 || rel.from.indexOf('EGRESS_REF') === 0)
            ? null
            : rel.from.substring(0, uIdxFrom);
          if (pCid && containerState[pCid] === 'collapsed') return;
        }
        var uIdxTo = rel.to.indexOf('_');
        if (uIdxTo > 0) {
          var pCidTo = (rel.to.indexOf('CONSULT_REF') === 0 || rel.to.indexOf('INGRESS_REF') === 0 || rel.to.indexOf('EGRESS_REF') === 0)
            ? null
            : rel.to.substring(0, uIdxTo);
          if (pCidTo && containerState[pCidTo] === 'collapsed') return;
        }
      }

      // "Uses" edges: resolve within shared container, only render when expanded
      if (rel.type === 'uses') {
        if (!fromComp || !toComp) return;
        var sharedContainer = rel.containerId || null;
        if (!sharedContainer) {
          for (var ci = 0; ci < data.containers.length; ci++) {
            var cObj = data.containers[ci];
            var cIds = cObj.componentIds || [];
            var hasFrom = cIds.indexOf(rel.from) !== -1 || cIds.indexOf(fromComp.id) !== -1 || rel.from.indexOf(cObj.id + '_') === 0 || (fromComp.containers && fromComp.containers.indexOf(cObj.id) !== -1);
            var hasTo = cIds.indexOf(rel.to) !== -1 || cIds.indexOf(toComp.id) !== -1 || rel.to.indexOf(cObj.id + '_') === 0 || (toComp.containers && toComp.containers.indexOf(cObj.id) !== -1);
            if (hasFrom && hasTo) {
              sharedContainer = cObj.id;
              break;
            }
          }
        }
        if (!sharedContainer || containerState[sharedContainer] !== 'expanded') return;
        var uFromId = (fromComp.containers.length > 1 && rel.from.indexOf(sharedContainer + '_') !== 0)
          ? sharedContainer + '_' + fromComp.id
          : rel.from;
        var uToId = (toComp.containers.length > 1 && rel.to.indexOf(sharedContainer + '_') !== 0)
          ? sharedContainer + '_' + toComp.id
          : rel.to;
        var uLine = self.renderRelationship(rel, viewMode, uFromId, uToId);
        if (uLine && emittedEdgeLines.indexOf(uLine) === -1) {
          emittedEdgeLines.push(uLine);
          lines.push('  ' + uLine);
        }
      } else {
        if (fromComp && fromComp.containers.length > 1) {
          var expandedFromContainers = fromComp.containers.filter(function(cid) {
            return containerState[cid] === 'expanded';
          });
          if (expandedFromContainers.length === 0 && fromComp.containers.length > 0) {
            expandedFromContainers = [fromComp.containers[0]];
          }
          expandedFromContainers.forEach(function(cid) {
            var fId = (containerState && containerState[cid] === 'collapsed') ? cid : (cid + '_' + rel.from);
            var tId = self.resolveMermaidNodeId(data, rel.to, viewMode, containerState);
            addCandidateEdge(fId, tId, rel);
          });
        } else {
          var fromId = self.resolveMermaidNodeId(data, rel.from, viewMode, containerState);
          var toId = self.resolveMermaidNodeId(data, rel.to, viewMode, containerState);
          addCandidateEdge(fromId, toId, rel);
        }
      }
    });

    // Emit aggregated inter-collapsed-container relationships
    collapsedContainerEdges.forEach(function(item) {
      var line = self.renderRelationship(item.rel, viewMode, item.fId, item.tId);
      if (line && emittedEdgeLines.indexOf(line) === -1) {
        emittedEdgeLines.push(line);
        lines.push('  ' + line);
      }
    });
    lines.push('');

    // Container collapsed/expanded state (only system containers)
    for (var cid in containerState) {
      if (containerState.hasOwnProperty(cid)) {
        var isPerim = (data.containers && Array.isArray(data.containers))
          ? data.containers.some(function(c) { return c && c.id === cid && c.role === 'perimeter'; })
          : (cid.indexOf('_REF') !== -1);
        if (!isPerim) {
          lines.push('  ' + cid + '@{ view: ' + containerState[cid] + ' }');
        }
      }
    }
    lines.push('');

    // Click callbacks (prefixed IDs for multi-container, skip hidden & subgraph clusters)
    systemContainers.forEach(function(container) {
      if (containerState && containerState[container.id] === 'collapsed') {
        lines.push('  click ' + container.id + ' call showDetail()');
        return;
      }
      emittedLeafCompNodes.forEach(function(entry) {
        if (entry.containerId === container.id) {
          lines.push('  click ' + entry.nodeId + ' call showDetail()');
        }
      });
    });
    emittedLtcNodes.forEach(function(ltcEntry) {
      lines.push('  click ' + ltcEntry.id + ' call showDetail()');
    });
    perimeterContainers.forEach(function(c) {
      var cActors = (data.actors || []).filter(function(a) {
        return Array.isArray(a.containers) && a.containers.indexOf(c.id) !== -1;
      });
      cActors.forEach(function(a) {
        var nodeId = (Array.isArray(a.containers) && a.containers.length > 1) ? c.id + '_' + a.id : a.id;
        lines.push('  click ' + nodeId + ' call showDetail()');
      });
      var cExt = (data.external || []).filter(function(e) {
        return Array.isArray(e.containers) && e.containers.indexOf(c.id) !== -1;
      });
      cExt.forEach(function(e) {
        var nodeId = (Array.isArray(e.containers) && e.containers.length > 1) ? c.id + '_' + e.id : e.id;
        lines.push('  click ' + nodeId + ' call showDetail()');
      });
    });
    if (unassignedActors && unassignedActors.length > 0) {
      unassignedActors.forEach(function(a) {
        lines.push('  click ' + a.id + ' call showDetail()');
      });
    }
    if (unassignedExt && unassignedExt.length > 0) {
      unassignedExt.forEach(function(e) {
        lines.push('  click ' + e.id + ' call showDetail()');
      });
    }
    lines.push('');

    // ClassDefs — 4-Tier Commonality Taxonomy + Functions + LTCs
    lines.push('  classDef person fill:#fef7e5,stroke:#f47738,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef function fill:#ffffff,stroke:#0b0c0c,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef cap_common fill:#e6f4ea,stroke:#00703c,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef cap_shared fill:#e8f1f8,stroke:#1d70b8,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef cap_variant fill:#f3e8ff,stroke:#7c3aed,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef cap_specific fill:#fef7e5,stroke:#f47738,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef ltc_node fill:#ffffff,stroke:#334155,stroke-width:1.5px,stroke-dasharray:4 2,color:#0f172a');
    lines.push('  classDef external fill:#f3f2f1,stroke:#505a5f,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef reusable fill:#e6f4ea,stroke:#00703c,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef domain fill:#fef7e5,stroke:#f47738,stroke-width:2px,color:#0b0c0c');
    lines.push('');

    // Class assignments (prefixed IDs for multi-container, skip hidden)
    var personIds = [];
    perimeterContainers.forEach(function(c) {
      var cActors = (data.actors || []).filter(function(a) {
        return Array.isArray(a.containers) && a.containers.indexOf(c.id) !== -1;
      });
      cActors.forEach(function(a) {
        var nodeId = (Array.isArray(a.containers) && a.containers.length > 1) ? c.id + '_' + a.id : a.id;
        if (personIds.indexOf(nodeId) === -1) personIds.push(nodeId);
      });
    });
    unassignedActors.forEach(function(a) {
      if (personIds.indexOf(a.id) === -1) personIds.push(a.id);
    });

    var externalIds = [];
    perimeterContainers.forEach(function(c) {
      var cExt = (data.external || []).filter(function(e) {
        return Array.isArray(e.containers) && e.containers.indexOf(c.id) !== -1;
      });
      cExt.forEach(function(e) {
        var nodeId = (Array.isArray(e.containers) && e.containers.length > 1) ? c.id + '_' + e.id : e.id;
        if (externalIds.indexOf(nodeId) === -1) externalIds.push(nodeId);
      });
    });
    unassignedExt.forEach(function(e) {
      if (externalIds.indexOf(e.id) === -1) externalIds.push(e.id);
    });

    var processIds = [];
    var capCommonIds = [];
    var capSharedIds = [];
    var capVariantIds = [];
    var capSpecificIds = [];
    var ltcNodeIds = [];

    emittedLeafCompNodes.forEach(function(entry) {
      if (entry.tier === 'function') processIds.push(entry.nodeId);
      else if (entry.tier === 'common') capCommonIds.push(entry.nodeId);
      else if (entry.tier === 'shared') capSharedIds.push(entry.nodeId);
      else if (entry.tier === 'variant') capVariantIds.push(entry.nodeId);
      else if (entry.tier === 'specific') capSpecificIds.push(entry.nodeId);
      else if (entry.tier === 'ltc') ltcNodeIds.push(entry.nodeId);
    });
    emittedLtcNodes.forEach(function(ltcEntry) {
      ltcNodeIds.push(ltcEntry.id);
    });

    if (personIds.length) lines.push('  class ' + personIds.join(',') + ' person');
    if (processIds.length) lines.push('  class ' + processIds.join(',') + ' function');
    if (capCommonIds.length) lines.push('  class ' + capCommonIds.join(',') + ' cap_common');
    if (capSharedIds.length) lines.push('  class ' + capSharedIds.join(',') + ' cap_shared');
    if (capVariantIds.length) lines.push('  class ' + capVariantIds.join(',') + ' cap_variant');
    if (capSpecificIds.length) lines.push('  class ' + capSpecificIds.join(',') + ' cap_specific');
    if (ltcNodeIds.length) lines.push('  class ' + ltcNodeIds.join(',') + ' ltc_node');
    if (externalIds.length) lines.push('  class ' + externalIds.join(',') + ' external');
    lines.push('');

    // Subgraph styling - system boundary heavier than containers
    lines.push('  style SYSTEM fill:none,stroke:#0b0c0c,stroke-width:3px,stroke-dasharray:0');
    if (unassignedExt && unassignedExt.length > 0) {
      lines.push('  style EXT fill:#f8f8f8,stroke:#b1b4b6,stroke-width:1px,stroke-dasharray:5');
    }
    data.containers.forEach(function(container) {
      lines.push('  style ' + container.id + ' fill:#fafafa,stroke:#b1b4b6,stroke-width:1px');
    });

    // Subcontainer styling — lighter than containers
    renderedSubcontainers.forEach(function(subId) {
      lines.push('  style ' + subId + ' fill:none,stroke:#d4d4d4,stroke-width:1px,stroke-dasharray:3');
    });

    // LAC compound subgraph cluster styling (4-tier commonality palette)
    var LAC_TIER_CLUSTER_STYLES = {
      common: 'fill:#e6f4ea,stroke:#00703c,stroke-width:2px,rx:8,ry:8,color:#0b0c0c',
      shared: 'fill:#e8f1f8,stroke:#1d70b8,stroke-width:2px,rx:8,ry:8,color:#0b0c0c',
      variant: 'fill:#f3e8ff,stroke:#7c3aed,stroke-width:2px,rx:8,ry:8,color:#0b0c0c',
      specific: 'fill:#fef7e5,stroke:#f47738,stroke-width:2px,rx:8,ry:8,color:#0b0c0c'
    };
    emittedLacSubgraphs.forEach(function(lacSub) {
      var lacStyle = LAC_TIER_CLUSTER_STYLES[lacSub.tier] || LAC_TIER_CLUSTER_STYLES.common;
      lines.push('  style ' + lacSub.nodeId + ' ' + lacStyle);
    });

    console.log(lines.join('\n'));
    return lines.join('\n');
  };

  DiagramRenderer.prototype.renderRelationship = function(rel, viewMode, fromId, toId) {
    var style, label;
    fromId = fromId || rel.from;
    toId = toId || rel.to;

    var isPrimary = (rel.type === 'primary' || rel.type === 'process');
    if (viewMode === 'process') {
      if (isPrimary && rel.processOrder) {
        style = 'solid';
        label = rel.processOrder + '. ' + (rel.label || '');
      } else if (isPrimary) {
        style = 'solid';
        label = rel.label || '';
      } else if (rel.type === 'data') {
        style = 'dashed';
        label = rel.label || '';
      } else if (rel.type === 'external') {
        style = 'dashed';
        label = rel.label || '';
      } else if (rel.type === 'uses') {
        style = 'dashed';
        label = '';
      } else {
        return null;
      }
    } else {
      style = isPrimary ? 'solid' : 'dashed';
      label = rel.label || '';
    }

    var arrow = (rel.type === 'uses') ? '-.-' : ((style === 'solid') ? '-->' : '-.->');
    if (label) {
      label = this.sanitizeJargon(label);
      return fromId + ' ' + arrow + '|"' + label + '"| ' + toId;
    }
    return fromId + ' ' + arrow + ' ' + toId;
  };

  // ── Entity Classification & Relationship Helpers (TOGAF-aligned) ──

  var ENTITY_TYPE_LABELS = {
    function: 'Business function',
    businessFunction: 'Business function',
    lac: 'Application component',
    ltc: 'Technology component',
    platform: 'Platform (Candidate composite archetype)',
    platformService: 'Platform service',
    referenceData: 'Domain configuration & rules',
    valueStreamStage: 'Value stream stage',
    process: 'Value stream stage'
  };

  DiagramRenderer.prototype.getCompEntityType = function(comp) {
    if (!comp) return 'lac';
    if (comp.entityType === 'function' || comp.type === 'function' || comp.elementKind === 'Business function') {
      return 'function';
    }
    if (comp.entityType === 'process' || comp.elementKind === 'Process step' || comp.elementKind === 'Process step (diagram)') {
      return 'valueStreamStage';
    }
    if (comp.entityType) return comp.entityType;
    if (comp.elementKind === 'Technology capability') return 'lac';
    if (comp.elementKind === 'Logical component') return 'ltc';
    if (comp.elementKind === 'Domain configuration') return 'referenceData';
    return 'lac';
  };

  DiagramRenderer.prototype.getEntityTypeLabel = function(eType) {
    return ENTITY_TYPE_LABELS[eType] || eType || 'Application component';
  };

  DiagramRenderer.prototype.getKindPillClass = function(eType) {
    switch (eType) {
      case 'function':
      case 'businessFunction': return 'tab6-kind-pill--function';
      case 'lac': return 'tab6-kind-pill--lac';
      case 'ltc': return 'tab6-kind-pill--ltc';
      case 'platform': return 'tab6-kind-pill--platform';
      case 'platformService': return 'tab6-kind-pill--service';
      case 'referenceData': return 'tab6-kind-pill--data';
      case 'valueStreamStage':
      case 'process': return 'tab6-kind-pill--stage';
      default: return 'tab6-kind-pill--lac';
    }
  };

  DiagramRenderer.prototype.formatEntityTitle = function(data, id) {
    var c = this.findComponent(data, id);
    if (c) return c.label || c.genericTitle || c.id;
    var clean = String(id).replace(/^(ltc_|lac_|ps_|plat_|ref_)/, '').replace(/_/g, ' ');
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  };

  // Substantive LGAM layer resolver: Retires Public Channels and Council Interfaces
  DiagramRenderer.prototype.resolveSubstantiveLgam = function(comp) {
    if (!comp) {
      return {
        layer: 'Capabilities',
        domain: 'Workflow',
        component: 'Casework service',
        cssClass: 'capabilities',
        shortLayer: 'Capabilities',
        activeKey: 'capabilities'
      };
    }

    var cid = comp.id || '';
    var baseId = cid.replace(/^[A-Z]+_/, '');

    // Canonical overrides by component ID
    var OVERRIDES = {
      // Payments
      'portal_fees': { layer: 'Capabilities', domain: 'Payments', comp: 'Dynamic Fee Calculation', css: 'capabilities' },
      'cms_payment': { layer: 'Capabilities', domain: 'Payments', comp: 'Payment Transaction and Reconciliation', css: 'capabilities' },
      'payment_gateway': { layer: 'Capabilities', domain: 'Payments', comp: 'Payment Integration Gateway', css: 'capabilities' },
      'card_payment_authorisation': { layer: 'Capabilities', domain: 'Payments', comp: 'Card Payment Authorisation Service', css: 'capabilities' },
      'portal_fee_rules': { layer: 'Capabilities', domain: 'Payments', comp: 'Fee Schedule and Calculation Rules', css: 'capabilities' },

      // Forms
      'portal_forms': { layer: 'Capabilities', domain: 'Forms', comp: 'Dynamic Form and Data Capture', css: 'capabilities' },
      'form_builder': { layer: 'Capabilities', domain: 'Forms', comp: 'Schema-Driven Form Builder', css: 'capabilities' },

      // Workflow
      'cms_alloc': { layer: 'Capabilities', domain: 'Workflow', comp: 'Workforce Allocation', css: 'capabilities' },
      'cms_workflow': { layer: 'Capabilities', domain: 'Workflow', comp: 'Workflow and Statutory Clock Tracking', css: 'capabilities' },
      'workflow_orchestrator': { layer: 'Capabilities', domain: 'Workflow', comp: 'Workflow Orchestrator', css: 'capabilities' },
      'rules_engine_ltc': { layer: 'Capabilities', domain: 'Workflow', comp: 'Business Rules Engine', css: 'capabilities' },
      'validation_rules_engine': { layer: 'Capabilities', domain: 'Workflow', comp: 'Validation Rules Engine', css: 'capabilities' },
      'job_scheduler': { layer: 'Capabilities', domain: 'Workflow', comp: 'Scheduled Task and Clock Runner', css: 'capabilities' },
      'statutory_clock_service': { layer: 'Capabilities', domain: 'Workflow', comp: 'Statutory Clock and SLA Escalation Service', css: 'capabilities' },

      // Messaging
      'notify_dispatch': { layer: 'Capabilities', domain: 'Messaging', comp: 'Multi-Channel Notification Dispatch', css: 'capabilities' },
      'messaging_gateway': { layer: 'Capabilities', domain: 'Messaging', comp: 'Messaging Gateway', css: 'capabilities' },
      'message_delivery': { layer: 'Capabilities', domain: 'Messaging', comp: 'Message Delivery Service', css: 'capabilities' },
      'inbound_messaging': { layer: 'Capabilities', domain: 'Messaging', comp: 'Inbound Content Moderation', css: 'capabilities' },
      'consult_public': { layer: 'Capabilities', domain: 'Messaging', comp: 'Citizen Consultation Intake', css: 'capabilities' },
      'consult_statutory': { layer: 'Capabilities', domain: 'Messaging', comp: 'Stakeholder Referral Management', css: 'capabilities' },
      'public_engagement': { layer: 'Capabilities', domain: 'Messaging', comp: 'Citizen Engagement Portal', css: 'capabilities' },

      // Corporate Areas - GIS
      'gis': { layer: 'Corporate Areas', domain: 'Geographical (GIS)', comp: 'Geospatial Platform Archetype', css: 'corporate-areas' },
      'map_server': { layer: 'Corporate Areas', domain: 'Geographical (GIS)', comp: 'Map Server', css: 'corporate-areas' },
      'geoprocessing_engine': { layer: 'Corporate Areas', domain: 'Geographical (GIS)', comp: 'Geoprocessing and Spatial Analysis Engine', css: 'corporate-areas' },
      'map_rendering': { layer: 'Corporate Areas', domain: 'Geographical (GIS)', comp: 'Map Rendering Service', css: 'corporate-areas' },
      'portal_spatial': { layer: 'Corporate Areas', domain: 'Geographical (GIS)', comp: 'Spatial Geometry Capture', css: 'corporate-areas' },
      'pubrec_spatial': { layer: 'Corporate Areas', domain: 'Geographical (GIS)', comp: 'Spatial Land Charges Register', css: 'corporate-areas' },

      // Integration
      'api_gateway': { layer: 'Integration', domain: 'API management and gateways', comp: 'API Gateway', css: 'integration' },
      'rate_limited_api_ingestion': { layer: 'Integration', domain: 'API management and gateways', comp: 'Rate-Limited API Ingestion Service', css: 'integration' },
      'data_pipeline': { layer: 'Integration', domain: 'Data integration and pipelines (ETL/ELT)', comp: 'Data Integration Pipeline', css: 'integration' },
      'pubrec_data': { layer: 'Integration', domain: 'Data integration and pipelines (ETL/ELT)', comp: 'Open Data Pipeline', css: 'integration' },
      'open_data_syndication_service': { layer: 'Integration', domain: 'Data integration and pipelines (ETL/ELT)', comp: 'National Open Data Syndication Service', css: 'integration' },
      'event_broker': { layer: 'Integration', domain: 'Event-driven integration', comp: 'Event Broker and Streaming Bus', css: 'integration' },
      'integration_platform': { layer: 'Integration', domain: 'API management and gateways', comp: 'Enterprise Integration and API Platform Archetype', css: 'integration' },

      // Security
      'identity_access': { layer: 'Security', domain: 'Identity and access management (IAM)', comp: 'Identity Provider', css: 'security' },
      'single_sign_on': { layer: 'Security', domain: 'Identity and access management (IAM)', comp: 'Single Sign-On Service', css: 'security' },
      'role_based_access': { layer: 'Security', domain: 'Identity and access management (IAM)', comp: 'Role-Based Access Control', css: 'security' },
      'malware_scanning': { layer: 'Security', domain: 'Application and data security', comp: 'Malware Scanning Service', css: 'security' },
      'audit_ledger': { layer: 'Security', domain: 'Application and data security', comp: 'Immutable Audit and Compliance Ledger', css: 'security' },

      // Data and Information
      'spatial_database': { layer: 'Data and Information', domain: 'Geospatial data', comp: 'Spatial Database Engine', css: 'data' },
      'spatial_query': { layer: 'Data and Information', domain: 'Geospatial data', comp: 'Spatial Query Service', css: 'data' },
      'address_lookup_service': { layer: 'Data and Information', domain: 'Geospatial data', comp: 'UPRN and Address Lookup Service', css: 'data' },
      'portal_constraint_rules': { layer: 'Data and Information', domain: 'Geospatial data', comp: 'Spatial Constraint Buffer Rules', css: 'data' },
      'doc_mgmt': { layer: 'Data and Information', domain: 'Document and records management', comp: 'Document Repository Engine', css: 'data' },
      'doc_converter_ocr': { layer: 'Data and Information', domain: 'Document and records management', comp: 'Document Conversion and OCR Engine', css: 'data' },
      'doc_storage_indexing': { layer: 'Data and Information', domain: 'Document and records management', comp: 'Document Storage and Indexing Service', css: 'data' },
      'pii_redaction_service': { layer: 'Data and Information', domain: 'Document and records management', comp: 'Automated PII Redaction Service', css: 'data' },
      'bi_reporting': { layer: 'Data and Information', domain: 'Business intelligence and analytics', comp: 'Analytical Data Warehouse', css: 'data' },
      'pubrec_reporting': { layer: 'Data and Information', domain: 'Business intelligence and analytics', comp: 'Statutory Performance Analytics', css: 'data' },
      'analytical_query': { layer: 'Data and Information', domain: 'Business intelligence and analytics', comp: 'Analytical Query Service', css: 'data' },
      'search_public_access': { layer: 'Data and Information', domain: 'Enterprise search and data indexing', comp: 'Search Indexer', css: 'data' },
      'search_indexing': { layer: 'Data and Information', domain: 'Enterprise search and data indexing', comp: 'Search Indexing Service', css: 'data' },
      'pubrec_data_schemas': { layer: 'Data and Information', domain: 'Data governance and metadata', comp: 'Open Data Schema Specifications', css: 'data' },

      // Business Areas - Planning and Development
      'portal_intake': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Application Submission and Gatekeeping', css: 'business-areas' },
      'rules_check': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Triage Checklist Verification', css: 'business-areas' },
      'rules_engine': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Completeness Validation', css: 'business-areas' },
      'cms_reg': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Registration and Case Triage', css: 'business-areas' },
      'cms_assess': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Criteria-Based Policy Appraisal', css: 'business-areas' },
      'cms_determ': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Governance and Escalation Routing', css: 'business-areas' },
      'cms_conditions': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Obligation and Compliance Tracking', css: 'business-areas' },
      'enforce_investigate': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Regulatory Breach Investigation', css: 'business-areas' },
      'enforce_action': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Statutory Notice and Compliance', css: 'business-areas' },
      'pubrec_register': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Public Register and Search', css: 'business-areas' },
      'cms_preapp': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Pre-Application Advice and Appraisal', css: 'business-areas' },
      'cms_invalid_mgmt': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Invalidation Notice and Remediation Management', css: 'business-areas' },
      'cms_bng_eia': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Biodiversity Net Gain and Environmental Appraisal', css: 'business-areas' },
      'cms_s106_cil': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Section 106 and Infrastructure Levy Ledger', css: 'business-areas' },
      'cms_committee': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Planning Committee Governance and Decision Management', css: 'business-areas' },
      'cms_appeals': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Planning Appeals and PINS Dossier Manager', css: 'business-areas' },
      'cms_amendments': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Section 73 and Section 96A Amendment Engine', css: 'business-areas' },
      'cms_handover': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Building Control and Address Handover', css: 'business-areas' },
      'portal_validation_checklist': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Intake Validation Checklist', css: 'business-areas' },
      'consult_consultee_rules': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Consultee Referral Trigger Matrix', css: 'business-areas' },
      'cms_policy_rules': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Policy Criteria and Appraisal Rules', css: 'business-areas' },
      'cms_delegation_scheme': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Delegation and Escalation Rules', css: 'business-areas' },
      'cms_condition_templates': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Standard Condition Library', css: 'business-areas' },
      'enforce_notice_templates': { layer: 'Business Areas', domain: 'Planning and development', comp: 'Statutory Notice Template Library', css: 'business-areas' }
    };

    var match = OVERRIDES[cid] || OVERRIDES[baseId];
    if (match) {
      var actKey = (match.layer === 'Capabilities') ? 'capabilities' :
                   (match.layer === 'Business Areas') ? 'business' :
                   (match.layer === 'Corporate Areas') ? 'corporate' :
                   (match.layer === 'Integration') ? 'integration' :
                   (match.layer === 'Security') ? 'security' :
                   (match.layer === 'Data and Information') ? 'data' : 'foundational';
      var shortL = (match.layer === 'Business Areas') ? 'Business' :
                   (match.layer === 'Corporate Areas') ? 'Corporate' :
                   (match.layer === 'Data and Information') ? 'Data' :
                   (match.layer === 'Foundational Technology') ? 'Technology' : match.layer;
      return {
        layer: match.layer,
        domain: match.domain,
        component: match.comp || comp.label,
        cssClass: match.css,
        shortLayer: shortL,
        activeKey: actKey
      };
    }

    // Dynamic resolution if not in explicit override map
    var layer = (comp.lgam && comp.lgam.layer) || 'Capabilities';
    // Retire Public Channels and Council Interfaces
    if (layer === 'Public Channels' || layer === 'Council Interfaces') {
      layer = 'Business Areas';
    }

    var domain = (comp.lgam && comp.lgam.domain) || 'Planning and development';
    var DOMAIN_CLEAN_MAP = {
      'Cap_Payments': 'Payments',
      'Cap_Forms': 'Forms',
      'Cap_Workflow': 'Workflow',
      'Cap_Messaging': 'Messaging',
      'Cap_Email': 'Email',
      'Cap_Identity': 'Identity',
      'Cap_Booking': 'Booking',
      'Cap_Telephony': 'Telephony',
      'Cap_AgenticAI': 'Agentic AI',
      'FG_Planninganddevelopment': 'Planning and development',
      'FG_GIS': 'Geographical (GIS)',
      'INT_APImanagementandgateways': 'API management and gateways',
      'INT_DataintegrationandpipelinesETLELT': 'Data integration and pipelines (ETL/ELT)',
      'INT_Eventdrivenandstreamingintegration': 'Event-driven integration',
      'SEC_IdentityandaccessmanagementIAM': 'Identity and access management (IAM)',
      'SEC_Applicationanddatasecurity': 'Application and data security',
      'DAT_Geospatialdata': 'Geospatial data',
      'DAT_Documentandrecordsmanagement': 'Document and records management',
      'DAT_Businessintelligenceandanalytics': 'Business intelligence and analytics',
      'DAT_Enterprisesearchanddataindexing': 'Enterprise search and data indexing',
      'DAT_Datacataloguemetadatamanagement': 'Data governance and metadata'
    };
    domain = DOMAIN_CLEAN_MAP[domain] || domain.replace(/^[A-Z]{2,3}_/, '').replace(/([a-z])([A-Z])/g, '$1 $2');

    var cssMap = {
      'Capabilities': 'capabilities',
      'Business Areas': 'business-areas',
      'Corporate Areas': 'corporate-areas',
      'Integration': 'integration',
      'Security': 'security',
      'Data and Information': 'data',
      'Foundational Technology': 'foundational-technology'
    };
    var shortMap = {
      'Capabilities': 'Capabilities',
      'Business Areas': 'Business',
      'Corporate Areas': 'Corporate',
      'Integration': 'Integration',
      'Security': 'Security',
      'Data and Information': 'Data',
      'Foundational Technology': 'Technology'
    };
    var activeMap = {
      'Capabilities': 'capabilities',
      'Business Areas': 'business',
      'Corporate Areas': 'corporate',
      'Integration': 'integration',
      'Security': 'security',
      'Data and Information': 'data',
      'Foundational Technology': 'foundational'
    };

    var compLabel = (comp.lgam && (comp.lgam.component || comp.lgam.capability)) || comp.label;

    return {
      layer: layer,
      domain: domain,
      component: compLabel,
      cssClass: cssMap[layer] || 'capabilities',
      shortLayer: shortMap[layer] || layer,
      activeKey: activeMap[layer] || 'capabilities'
    };
  };

  // Candidate Reuse Category resolver: 4 strict categories
  DiagramRenderer.prototype.getCandidateReuse = function(comp) {
    if (!comp) {
      return {
        category: 'Candidate reusable · Pattern hypothesis',
        badgeClass: 'tab6-scope-badge--pattern',
        reason: 'Standardized architectural pattern recurring across regulatory casework services.'
      };
    }

    var reuseObj = (comp.reuse && typeof comp.reuse === 'object') ? comp.reuse : null;
    var rawCat = reuseObj ? reuseObj.category : comp.reuseCategory;

    var category = 'Candidate reusable · Pattern hypothesis';
    var badgeClass = 'tab6-scope-badge--pattern';
    var defaultReason = 'Standardized architectural pattern recurring across regulatory casework services, frequently configured with domain-specific schemas per line of business.';

    if (rawCat === 'Domain-specific' || Boolean(comp.domainSpecificity)) {
      category = 'Domain-specific';
      badgeClass = 'tab6-scope-badge--domain';
      defaultReason = 'Inherently specific to English planning casework requirements and statutory town and country planning procedures under TCPA 1990.';
    } else if (rawCat === 'Common' || rawCat === 'Candidate reusable · Established common' || rawCat === 'Established common') {
      category = 'Candidate reusable · Established common';
      badgeClass = 'tab6-scope-badge--common';
      defaultReason = 'Established industry precedent for shared cross-service deployment across local government departments and corporate enterprise platforms.';
    } else if (rawCat === 'Implementation hypothesis' || rawCat === 'Candidate reusable · Implementation hypothesis') {
      category = 'Candidate reusable · Implementation hypothesis';
      badgeClass = 'tab6-scope-badge--impl';
      defaultReason = 'Technical opportunity for runtime consolidation across open data publishing, analytical warehouse ingestion, and corporate data pipelines.';
    } else {
      category = 'Candidate reusable · Pattern hypothesis';
      badgeClass = 'tab6-scope-badge--pattern';
      defaultReason = 'Standardized architectural pattern recurring across regulatory casework services, frequently configured with domain-specific schemas per line of business.';
    }

    var reason = (reuseObj && reuseObj.reason) ||
                 (comp.reuseAssessment && comp.reuseAssessment.verdict) ||
                 (comp.domainSpecificity && comp.domainSpecificity.rationale) ||
                 defaultReason;

    return {
      category: category,
      badgeClass: badgeClass,
      reason: reason
    };
  };

  // Value Stream Stages & Spurs Authoritative Taxonomy
  var INSP_VALUE_STREAM_STAGES = {
    0: {
      number: 0,
      name: 'Stage 0: Pre-Application Advice and Feasibility',
      shortName: 'Pre-App Advice',
      purpose: 'Preliminary viability assessment, constraint scoping, and planning advice prior to formal statutory submission.',
      trigger: 'Citizen or developer pre-application inquiry regarding development feasibility and constraints.',
      clock: 'Non-statutory clock; local planning authority advisory SLA (typically 15–20 working days).',
      stakeholders: 'Applicant, Planning Agent, Duty Planning Officer, Specialist Advisors (Heritage/Highways).',
      valueDelivered: 'Written preliminary advice report, planning policy appraisal, and validation checklist requirements.'
    },
    1: {
      number: 1,
      name: 'Stage 1: Submission and Gatekeeping Intake',
      shortName: 'Submission and Intake',
      purpose: 'Digital receipt, payload assembly, spatial boundary ingestion, and statutory fee collection.',
      trigger: 'Receipt of digital planning application payload and statutory fee from citizen or agent portal.',
      clock: 'Statutory determination clock pending; initial gatekeeping triage within 2–3 working days of receipt.',
      stakeholders: 'Applicant, Planning Agent, Intake Gatekeeping Officer, Payment Authority.',
      valueDelivered: 'Acknowledged submission package with provisional reference and proof of statutory fee settlement.'
    },
    2: {
      number: 2,
      name: 'Stage 2: Validation and Statutory Registration',
      shortName: 'Validation and Registration',
      purpose: 'Statutory verification against national and local validation checklists and formal casework registration.',
      trigger: 'Intake package handed over to technical validation team for completeness check against national & local lists.',
      clock: 'Statutory determination clock commences upon date of valid receipt (8 weeks minor, 13 weeks major, 16 weeks EIA).',
      stakeholders: 'Validation Officer, Planning Support Team, Applicant / Agent (if invalid).',
      valueDelivered: 'Formally registered planning application entered into statutory planning register with assigned case officer.'
    },
    3: {
      number: 3,
      name: 'Stage 3: Consultation and Publicity',
      shortName: 'Consultation and Publicity',
      purpose: 'Public notification, statutory consultee referrals, and public representation collection.',
      trigger: 'Formal application registration and generation of consultee notification lists and neighbour letters.',
      clock: 'Mandatory 21-calendar-day public consultation countdown under Articles 15 & 16 DMPO 2015.',
      stakeholders: 'Neighbouring Occupiers, Statutory Consultees (Historic England, Environment Agency, Highways), General Public.',
      valueDelivered: 'Consultation representation dossier and statutory consultee technical assessments.'
    },
    4: {
      number: 4,
      name: 'Stage 4: Assessment and Recommendation',
      shortName: 'Assessment and Recommendation',
      purpose: 'Site inspection, planning policy appraisal, constraint analysis, and officer report preparation.',
      trigger: 'Closure of 21-day consultation period and completion of officer site inspection.',
      clock: 'Interim casework milestone within the overarching statutory 8/13/16-week determination period.',
      stakeholders: 'Allocated Case Officer, Team Leader, Specialist Consultees (Design, Ecology, Trees).',
      valueDelivered: 'Authoritative Officer Report containing planning balance evaluation, suggested conditions, and formal recommendation.'
    },
    5: {
      number: 5,
      name: 'Stage 5: Determination and Notice Issue',
      shortName: 'Determination and Notice',
      purpose: 'Delegated sign-off or committee resolution, decision notice execution, and formal dispatch.',
      trigger: 'Officer report sign-off under delegated powers or resolution by Planning Committee.',
      clock: 'Statutory determination clock stops upon formal decision notice dispatch (within statutory deadline or agreed extension).',
      stakeholders: 'Director of Planning / Planning Committee, Case Officer, Applicant / Agent.',
      valueDelivered: 'Statutory Decision Notice (grant with conditions or refusal with reasons) triggering 6-week Judicial Review window.'
    },
    6: {
      number: 6,
      name: 'Stage 6: Post-Decision and Register Inscription',
      shortName: 'Post-Decision and Inscription',
      purpose: 'Permanent statutory register archive, open data publishing, and Local Land Charges inscription.',
      trigger: 'Issue of formal decision notice and initiation of statutory archiving and condition discharge obligations.',
      clock: '6-month appeal window (12 weeks for householder); permanent statutory register archive under TCPA 1990 s.69.',
      stakeholders: 'Local Land Charges Registrar, Open Data Reusers, MHCLG National Platform, Developer.',
      valueDelivered: 'Permanent statutory public register record, open data feed publication, and Local Land Charges register inscription.'
    }
  };

  var INSP_VALUE_STREAM_SPURS = {
    'invalidation': {
      spur: 'invalidation',
      name: 'Spur: Invalidation Remediation',
      purpose: 'Deficiency notification, applicant remediation upload, and re-checking loop before formal registration.',
      trigger: 'Submission fails statutory checklist (missing red-line boundary, missing fee, inaccurate drawings).',
      clock: 'Statutory clock does not start; 28-day remediation window issued to agent.',
      stakeholders: 'Validation Officer, Applicant / Agent.',
      valueDelivered: 'Corrected document package or application formal withdrawal.'
    },
    'committee': {
      spur: 'committee',
      name: 'Spur: Planning Committee Governance',
      purpose: 'Democratic committee member review, public speaking, and member determination for major or contentious schemes.',
      trigger: 'Scheme exceeds delegated authority thresholds (major departures, officer conflicts, member call-in).',
      clock: 'May necessitate formal Planning Guarantee extension agreement beyond statutory weeks.',
      stakeholders: 'Elected Members (Councillors), Committee Clerk, Public Speakers, Case Officer.',
      valueDelivered: 'Democratic committee resolution approving or refusing permission.'
    },
    'appeals': {
      spur: 'appeals',
      name: 'Spur: PINS Appeals Escalation',
      purpose: 'Appeals case file compilation, LPA questionnaire dispatch, and statement of case preparation for Planning Inspectorate.',
      trigger: 'Refusal of permission, non-determination within statutory clock, or unacceptable conditions.',
      clock: 'Appellant must lodge appeal with Planning Inspectorate within 6 months (12 weeks for householder).',
      stakeholders: 'Planning Inspectorate (PINS), Council Appeals Officer, Appellant, Rule 6 Parties.',
      valueDelivered: 'Binding appeal decision by Secretary of State or appointed Inspector.'
    },
    's106': {
      spur: 's106',
      name: 'Spur: Section 106 and CIL Obligations',
      purpose: 'Developer contribution negotiation, Section 106 deed drafting, and Community Infrastructure Levy calculation.',
      trigger: 'Resolution to grant subject to execution of bilateral planning agreement under Section 106 TCPA 1990.',
      clock: 'Negotiation timeline managed under Planning Performance Agreement (PPA).',
      stakeholders: 'Council Legal Team, Applicant Legal Team, Affordable Housing Officer, Infrastructure Officers.',
      valueDelivered: 'Executed Section 106 legal agreement and CIL Liability Notice.'
    },
    'enforcement': {
      spur: 'enforcement',
      name: 'Spur: Enforcement Investigation',
      purpose: 'Alleged breach intake, site inspection, and planning contravention notice (PCN) issuance.',
      trigger: 'Report of suspected unauthorised development or breach of planning conditions.',
      clock: '4-year (operational development) and 10-year (use change) immunity countdown under TCPA 1990 s.171B.',
      stakeholders: 'Enforcement Officer, Site Owner, Complainant.',
      valueDelivered: 'Site inspection report, Planning Contravention Notice (PCN), or closure report.'
    },
    'enforcement_action': {
      spur: 'enforcement_action',
      name: 'Spur: Enforcement Notice and Prosecution',
      purpose: 'Serving formal Enforcement Notices, Stop Notices, and prosecuting non-compliance in Magistrates Court.',
      trigger: 'Expedient to take formal action against unrectified planning breach.',
      clock: '28-day notice period before taking effect; appeal right to PINS before effective date.',
      stakeholders: 'Head of Planning, Council Solicitor, Recipient of Notice, Magistrates Court.',
      valueDelivered: 'Served Enforcement Notice entered onto Enforcement Register; prosecution or direct action.'
    },
    'amendments': {
      spur: 'amendments',
      name: 'Spur: Casework Post-Decision Amendments',
      purpose: 'Processing non-material alterations under s.96A or minor material amendments under s.73 TCPA 1990.',
      trigger: 'Application for non-material (s.96A) or minor material (s.73) amendment to approved scheme.',
      clock: '28-day statutory determination clock for s.96A applications.',
      stakeholders: 'Case Officer, Applicant / Agent.',
      valueDelivered: 'Amendment decision notice amending original approval.'
    }
  };

  DiagramRenderer.prototype.getValueStreamStageInfo = function(comp, data) {
    if (data && Array.isArray(data.valueStreamStages) && comp && comp.advancesStage) {
      for (var vi = 0; vi < data.valueStreamStages.length; vi++) {
        var vs = data.valueStreamStages[vi];
        if (vs && vs.id === comp.advancesStage) {
          return {
            number: typeof vs.order === 'number' ? vs.order : undefined,
            spur: vs.kind === 'spur' ? vs.id : undefined,
            name: (typeof vs.order === 'number' ? 'Stage ' + vs.order + ': ' : (vs.kind === 'spur' ? 'Spur: ' : '')) + vs.name,
            shortName: vs.name,
            purpose: vs.summary,
            trigger: vs.triggers,
            clock: vs.statutoryClock,
            stakeholders: vs.statutoryBasis || 'Applicant / Agent, Case Officer, Consultees',
            valueDelivered: vs.delivers
          };
        }
      }
    }
    var cid = (comp && comp.id) ? comp.id : '';
    if (cid === 'portal_intake') return INSP_VALUE_STREAM_STAGES[1];
    if (cid === 'rules_check') return INSP_VALUE_STREAM_STAGES[2];
    if (cid === 'cms_reg') return INSP_VALUE_STREAM_STAGES[2];
    if (cid === 'cms_preapp') return INSP_VALUE_STREAM_STAGES[0];
    if (cid === 'cms_invalid_mgmt') return INSP_VALUE_STREAM_SPURS.invalidation;
    if (cid === 'cms_committee') return INSP_VALUE_STREAM_SPURS.committee;
    if (cid === 'cms_appeals') return INSP_VALUE_STREAM_SPURS.appeals;
    if (cid === 'cms_s106_cil') return INSP_VALUE_STREAM_SPURS.s106;
    if (cid === 'enforce_investigate') return INSP_VALUE_STREAM_SPURS.enforcement;
    if (cid === 'enforce_action') return INSP_VALUE_STREAM_SPURS.enforcement_action;
    if (cid === 'cms_amendments') return INSP_VALUE_STREAM_SPURS.amendments;

    if (comp && Array.isArray(comp.stages) && comp.stages.length > 0 && INSP_VALUE_STREAM_STAGES[comp.stages[0]]) {
      return INSP_VALUE_STREAM_STAGES[comp.stages[0]];
    }
    var stg = comp && comp.stage;
    if (stg !== undefined && INSP_VALUE_STREAM_STAGES[stg]) return INSP_VALUE_STREAM_STAGES[stg];

    return INSP_VALUE_STREAM_STAGES[1];
  };

  DiagramRenderer.prototype.getEnabledStagesForLac = function(comp, data) {
    if (!comp) return [];
    if (data && Array.isArray(data.valueStreamStages) && Array.isArray(comp.enables) && comp.enables.length > 0) {
      var resolved = [];
      comp.enables.forEach(function(eid) {
        for (var vi = 0; vi < data.valueStreamStages.length; vi++) {
          var vs = data.valueStreamStages[vi];
          if (vs && vs.id === eid) {
            resolved.push({
              number: typeof vs.order === 'number' ? vs.order : undefined,
              spur: vs.kind === 'spur' ? vs.id : undefined,
              name: (typeof vs.order === 'number' ? 'Stage ' + vs.order + ': ' : (vs.kind === 'spur' ? 'Spur: ' : '')) + vs.name
            });
            break;
          }
        }
      });
      if (resolved.length > 0) return resolved;
    }
    var cid = comp.id || '';
    var baseId = cid.replace(/^[A-Z]+_/, '');

    var MAP = {
      'portal_intake': [ INSP_VALUE_STREAM_STAGES[1] ],
      'portal_fees': [ INSP_VALUE_STREAM_STAGES[1] ],
      'portal_spatial': [ INSP_VALUE_STREAM_STAGES[1], INSP_VALUE_STREAM_STAGES[2] ],
      'portal_forms': [ INSP_VALUE_STREAM_STAGES[1] ],
      'rules_check': [ INSP_VALUE_STREAM_STAGES[2] ],
      'rules_engine': [ INSP_VALUE_STREAM_STAGES[2], INSP_VALUE_STREAM_SPURS.invalidation ],
      'cms_reg': [ INSP_VALUE_STREAM_STAGES[2], INSP_VALUE_STREAM_SPURS.invalidation ],
      'cms_alloc': [ INSP_VALUE_STREAM_STAGES[2], INSP_VALUE_STREAM_STAGES[4] ],
      'cms_assess': [ INSP_VALUE_STREAM_STAGES[4] ],
      'cms_determ': [ INSP_VALUE_STREAM_STAGES[5], INSP_VALUE_STREAM_SPURS.committee ],
      'cms_payment': [ INSP_VALUE_STREAM_STAGES[1] ],
      'cms_workflow': [ INSP_VALUE_STREAM_STAGES[1], INSP_VALUE_STREAM_STAGES[2], INSP_VALUE_STREAM_STAGES[3], INSP_VALUE_STREAM_STAGES[4], INSP_VALUE_STREAM_STAGES[5], INSP_VALUE_STREAM_STAGES[6] ],
      'cms_conditions': [ INSP_VALUE_STREAM_STAGES[5], INSP_VALUE_STREAM_STAGES[6], INSP_VALUE_STREAM_SPURS.s106 ],
      'pubrec_reporting': [ INSP_VALUE_STREAM_STAGES[6] ],
      'consult_public': [ INSP_VALUE_STREAM_STAGES[3] ],
      'consult_statutory': [ INSP_VALUE_STREAM_STAGES[3] ],
      'public_engagement': [ INSP_VALUE_STREAM_STAGES[3] ],
      'inbound_messaging': [ INSP_VALUE_STREAM_STAGES[3] ],
      'notify_dispatch': [ INSP_VALUE_STREAM_STAGES[3], INSP_VALUE_STREAM_STAGES[5] ],
      'pubrec_register': [ INSP_VALUE_STREAM_STAGES[6], INSP_VALUE_STREAM_STAGES[3] ],
      'pubrec_data': [ INSP_VALUE_STREAM_STAGES[6] ],
      'pubrec_spatial': [ INSP_VALUE_STREAM_STAGES[6] ],
      'cms_preapp': [ INSP_VALUE_STREAM_STAGES[0] ],
      'cms_invalid_mgmt': [ INSP_VALUE_STREAM_SPURS.invalidation ],
      'cms_bng_eia': [ INSP_VALUE_STREAM_STAGES[4] ],
      'cms_s106_cil': [ INSP_VALUE_STREAM_SPURS.s106 ],
      'cms_committee': [ INSP_VALUE_STREAM_SPURS.committee ],
      'cms_appeals': [ INSP_VALUE_STREAM_SPURS.appeals ],
      'cms_amendments': [ INSP_VALUE_STREAM_SPURS.amendments ],
      'cms_handover': [ INSP_VALUE_STREAM_STAGES[6] ],
      'enforce_investigate': [ INSP_VALUE_STREAM_SPURS.enforcement ],
      'enforce_action': [ INSP_VALUE_STREAM_SPURS.enforcement_action ]
    };

    if (MAP[cid]) return MAP[cid];
    if (MAP[baseId]) return MAP[baseId];

    if (Array.isArray(comp.stages) && comp.stages.length > 0) {
      return comp.stages.map(function(s) {
        return INSP_VALUE_STREAM_STAGES[s] || { number: s, name: 'Stage ' + s };
      });
    }

    return [ INSP_VALUE_STREAM_STAGES[1] ];
  };

  DiagramRenderer.prototype.getLacsForStage = function(data, stageNumOrSpur) {
    if (!data || !Array.isArray(data.components)) return [];
    var self = this;
    var result = [];
    data.components.forEach(function(c) {
      if (self.getCompEntityType(c) === 'lac') {
        var stages = self.getEnabledStagesForLac(c);
        var match = stages.some(function(stg) {
          return stg.number === stageNumOrSpur || stg.spur === stageNumOrSpur;
        });
        if (match) result.push(c);
      }
    });
    return result;
  };

  DiagramRenderer.prototype.getStagesForReferenceData = function(comp) {
    var cid = (comp && comp.id) ? comp.id : '';
    if (cid === 'portal_fee_rules') return [ 'Stage 1: Submission and Gatekeeping Intake' ];
    if (cid === 'portal_validation_checklist') return [ 'Stage 2: Validation and Statutory Registration', 'Spur: Invalidation Remediation' ];
    if (cid === 'consult_consultee_rules') return [ 'Stage 3: Consultation and Publicity' ];
    if (cid === 'portal_constraint_rules') return [ 'Stage 1: Submission and Gatekeeping Intake', 'Stage 4: Assessment and Recommendation' ];
    if (cid === 'cms_policy_rules') return [ 'Stage 4: Assessment and Recommendation' ];
    if (cid === 'cms_delegation_scheme') return [ 'Stage 5: Determination and Notice Issue', 'Spur: Committee Governance' ];
    if (cid === 'cms_condition_templates') return [ 'Stage 5: Determination and Notice Issue', 'Stage 6: Post-Decision and Inscription' ];
    if (cid === 'enforce_notice_templates') return [ 'Spur: Enforcement Notice and Prosecution' ];
    if (cid === 'pubrec_data_schemas') return [ 'Stage 6: Post-Decision and Register Inscription' ];
    return [ 'Stage 1: Submission and Gatekeeping Intake' ];
  };

  // Full 19 LTC Component Technical Profiles
  var INSP_LTC_SPECS = {
    'map_server': {
      role: 'High-performance geospatial tile and layer rendering engine generating interactive vector and raster map views.',
      operating: 'Dynamic cartographic styling (SLD / Mapbox GL), spatial layer compositing, and OGC standards compliance (WMS / WMTS).',
      boundary: 'Product-neutral spatial rendering runtime serving citizen web portals and casework GIS viewers.',
      platform: 'Part of Geospatial platform (gis) alongside Spatial database.'
    },
    'spatial_database': {
      role: 'Spatial data persistence, topological indexing, and geometric calculation engine.',
      operating: 'Vector polygon persistence conforming to British National Grid (EPSG:27700) with spatial indexing (R-Tree / GiST).',
      boundary: 'Corporate spatial repository serving planning, highways, and land charges.',
      platform: 'Part of Geospatial platform (gis) alongside Map server.'
    },
    'messaging_gateway': {
      role: 'Product-neutral transport gateway decoupling casework systems from commercial dispatch providers.',
      operating: 'Asynchronous queue processing, protocol transformation, provider rate limiting, and webhook delivery receipts.',
      boundary: 'Common communications gateway serving all council line-of-business platforms.'
    },
    'data_pipeline': {
      role: 'Product-neutral ETL engine executing declarative transformation graphs and data mapping pipelines.',
      operating: 'Continuous change-data-capture (CDC) event streaming and nightly scheduled batch reconciliation.',
      boundary: 'Isolates proprietary back-office database schemas from external open data schemas and public feeds.'
    },
    'identity_access': {
      role: 'Federated identity provider, authentication broker, and role-based access assertion authority.',
      operating: 'OIDC / OAuth 2.0 session credential issuance, multi-factor authentication, and RBAC policy evaluation.',
      boundary: 'Central corporate identity service for citizen, officer, and statutory consultee authentication.'
    },
    'api_gateway': {
      role: 'Perimeter ingress proxy managing traffic routing, rate limiting, and API security policies.',
      operating: 'Low-latency reverse proxy with JWT validation, request throttling, and TLS termination.',
      boundary: 'Council API perimeter managing external portal ingress and partner integrations.'
    },
    'doc_mgmt': {
      role: 'Enterprise content repository managing binary document assets, revision history, and metadata indexing.',
      operating: 'Object storage persistence with immutable versioning, antivirus scanning, and full-text search indexing.',
      boundary: 'Enterprise document store decoupled from casework workflow engines.'
    },
    'bi_reporting': {
      role: 'Analytical data warehouse and columnar aggregation engine for operational reporting and business intelligence.',
      operating: 'Columnar warehouse optimized for analytical queries, statistical returns (PS1/PS2), and KPI aggregation.',
      boundary: 'Reporting store isolated from transactional casework OLTP databases to prevent lock contention.'
    },
    'search_public_access': {
      role: 'Distributed full-text search and faceted indexing engine for public and internal case discovery.',
      operating: 'Real-time inverted index supporting fuzzy search, spatial bounding-box filters, and facet aggregation.',
      boundary: 'Public search tier isolating back-office databases from citizen query spikes.'
    },
    'rules_engine_ltc': {
      role: 'Declarative business rules engine evaluating statutory fee schedules, policy criteria, and delegation thresholds.',
      operating: 'Stateless rule execution evaluating decision trees and parameter tables independently of workflow code.',
      boundary: 'Decoupled business logic tier configurable outside software release cycles.'
    },
    'validation_rules_engine': {
      role: 'Technical schema and syntax validation engine evaluating incoming submission payloads.',
      operating: 'Synchronous payload validation against JSON Schema and statutory validation checklists.',
      boundary: 'Intake gate rejecting malformed submissions prior to casework entry.'
    },
    'workflow_orchestrator': {
      role: 'State machine and business process management (BPMN) engine driving casework progression.',
      operating: 'Long-running workflow coordination, timer events, task routing, and statutory SLA clock tracking.',
      boundary: 'Core process orchestration decoupled from presentation and data layers.'
    },
    'form_builder': {
      role: 'Schema-driven dynamic form presentation engine rendering accessible multi-step questionnaires.',
      operating: 'Renders accessible web forms from declarative JSON schemas with conditional branching and progressive disclosure.',
      boundary: 'Presentation tier conforming to GOV.UK Design System standards.'
    },
    'payment_gateway': {
      role: 'Secure payment integration gateway managing card authorizations and reconciliation webhooks.',
      operating: 'PCI-DSS compliant payment processing with hosted fields, card tokenization, and settlement webhooks.',
      boundary: 'Financial boundary isolating cardholder data from council systems.'
    },
    'event_broker': {
      role: 'High-throughput asynchronous message and event streaming broker decoupling casework state changes from subscribers.',
      operating: 'Durable publish-subscribe topic partitions with at-least-once delivery guarantees and consumer offset management.',
      boundary: 'Enterprise event backbone enabling event-driven architecture across back-office and portal tiers.',
      platform: 'Part of Enterprise integration platform alongside API gateway and Data pipeline.'
    },
    'doc_converter_ocr': {
      role: 'Automated document transformation and optical character recognition (OCR) engine.',
      operating: 'Asynchronous PDF/A conversion, raster drawing text extraction, and searchable document generation.',
      boundary: 'Document ingestion processing pipeline decoupled from transactional casework.'
    },
    'geoprocessing_engine': {
      role: 'Spatial geoprocessing and analytical geometric calculation engine.',
      operating: 'Buffer calculations, topological constraint intersecting, and spatial multi-criteria evaluations.',
      boundary: 'Corporate GIS geoprocessing tier supporting spatial planning policy analysis.',
      platform: 'Part of Geospatial platform (gis) alongside Map server and Spatial database.'
    },
    'job_scheduler': {
      role: 'Enterprise timer and scheduled batch execution coordinator.',
      operating: 'Distributed cron-like job dispatch, statutory clock countdown timers, and nightly reporting triggers.',
      boundary: 'Cross-cutting automation runtime executing scheduled statutory tasks.'
    },
    'audit_ledger': {
      role: 'Append-only, tamper-evident audit repository recording casework authorizations and statutory milestones.',
      operating: 'Cryptographically verified transaction logging with immutable sequencing and non-repudiation.',
      boundary: 'Enterprise security and compliance audit boundary.'
    }
  };

  // Full 19 LTC Supplied Platform Services
  var INSP_LTC_SUPPLIED_SERVICES = {
    'map_server': [
      {
        title: 'Map rendering & tile streaming service',
        desc: 'Generates dynamic vector tiles, raster map layers, and spatial overlays for citizen portals and back-office GIS viewers.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Enabling platform GIS service' },
          { dt: 'Standards:', dd: 'OGC WMS 1.3.0, WMTS 1.0.0, Mapbox Vector Tile (MVT) standard' },
          { dt: 'Supported consumers:', dd: 'Citizen intake portal, Public statutory register, Officer appraisal GIS' }
        ]
      }
    ],
    'spatial_database': [
      {
        title: 'Spatial query & boundary intersection service',
        desc: 'Performs spatial intersection queries between application red-line polygons and statutory constraint layers.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Enabling platform GIS service' },
          { dt: 'Data freshness:', dd: 'Dynamic on-demand spatial intersection against authoritative corporate GIS layers' },
          { dt: 'Supported consumers:', dd: 'Intake constraint checks, consultee referral trigger matrix, officer site report' }
        ]
      },
      {
        title: 'UPRN & gazetteer address lookup service',
        desc: 'Resolves unstructured site addresses against authoritative Local Land and Property Gazetteer (LLPG) and Ordnance Survey AddressBase.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Gazetteer & spatial reference service' },
          { dt: 'Standards:', dd: 'BS 7666 spatial addressing standard, Ordnance Survey AddressBase API' }
        ]
      }
    ],
    'messaging_gateway': [
      {
        title: 'Multi-channel message delivery service',
        desc: 'Automates multi-channel message transmission across email, SMS, and hybrid postal printing queues.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Shared communications platform service' },
          { dt: 'Operating profile:', dd: 'Asynchronous delivery queues with automated retry schedules and delivery receipt webhooks' },
          { dt: 'Delivery windowing:', dd: 'Configurable delivery time windows and daily statutory batch print aggregation' },
          { dt: 'Evidentiary proof:', dd: 'Authoritative delivery receipt log retained to evidence statutory notification compliance' }
        ]
      }
    ],
    'data_pipeline': [
      {
        title: 'National open data syndication service',
        desc: 'Extracts back-office case data and publishes continuous machine-readable open data feeds conforming to MHCLG ODP schemas.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Data exchange & publishing service' },
          { dt: 'Publication schedule:', dd: 'Continuous CDC event stream and nightly batch reconciliation' },
          { dt: 'Supported targets:', dd: 'Public register web search, MHCLG national planning data platform' }
        ]
      },
      {
        title: 'Analytical data ingestion & warehouse ETL service',
        desc: 'Ingests operational casework milestone events into the analytical data warehouse for PS1/PS2 reporting.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Analytical data pipeline service' },
          { dt: 'Operating profile:', dd: 'Milestone event ingestion with automated dimension and fact table transformation' }
        ]
      }
    ],
    'identity_access': [
      {
        title: 'Single sign-on authentication service',
        desc: 'Centralized authentication service supporting social identity providers, GOV.UK One Login, and Active Directory.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Security and identity platform service' },
          { dt: 'Protocols:', dd: 'OpenID Connect (OIDC), SAML 2.0' }
        ]
      },
      {
        title: 'Role-based access control service',
        desc: 'Evaluates user role entitlements, scheme of delegation permissions, and officer case allocations.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Authorization and access control service' },
          { dt: 'Policy evaluation:', dd: 'RBAC claims embedded in signed session assertions' }
        ]
      }
    ],
    'api_gateway': [
      {
        title: 'Rate-limited API ingestion service',
        desc: 'Manages incoming API requests from national submission portals, gazetteers, and payment providers.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Integration perimeter service' },
          { dt: 'Traffic management:', dd: 'Per-client request rate limiting and IP reputation scoring' }
        ]
      }
    ],
    'doc_mgmt': [
      {
        title: 'Document storage & metadata indexing service',
        desc: 'Manages lifecycle, revision history, and metadata indexing for submitted architectural plans and reports.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Enterprise content repository service' },
          { dt: 'Retention schedule:', dd: 'Permanent statutory planning register archive rules' }
        ]
      },
      {
        title: 'Antivirus & malware scanning service',
        desc: 'Performs asynchronous quarantine and antivirus scanning on citizen and agent file uploads.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Content security service' },
          { dt: 'Execution SLA:', dd: 'Near real-time scanning before document is attached to live case record' }
        ]
      }
    ],
    'bi_reporting': [
      {
        title: 'Analytical aggregation & OLAP query service',
        desc: 'Executes complex aggregation queries for statutory PS1/PS2 returns and live management dashboards.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Business intelligence service' },
          { dt: 'Query isolation:', dd: 'Analytical workload read-replicas preventing lock contention on operational DB' }
        ]
      }
    ],
    'search_public_access': [
      {
        title: 'Full-text & faceted search indexing service',
        desc: 'Indexes published planning application records, decision notices, and geospatial boundaries for instant search.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Discovery & retrieval service' },
          { dt: 'Query latency:', dd: 'Sub-second faceted search across historical register archives' }
        ]
      }
    ],
    'rules_engine_ltc': [
      {
        title: 'Statutory rules & criteria evaluation service',
        desc: 'Executes declarative business logic evaluating statutory fee schedules, delegation thresholds, and policy appraisal criteria.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Business logic & rules runtime service' },
          { dt: 'Execution profile:', dd: 'Stateless evaluation of declarative decision tables independent of application code' },
          { dt: 'Supported consumers:', dd: 'Statutory fee calculation, Scheme of delegation appraisal, Condition compliance' }
        ]
      }
    ],
    'validation_rules_engine': [
      {
        title: 'Schema & validation verification service',
        desc: 'Executes schema and statutory checklist verification against incoming application payloads prior to registration.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Validation & schema verification service' },
          { dt: 'Execution profile:', dd: 'Synchronous JSON schema validation and national validation list checks' },
          { dt: 'Supported consumers:', dd: 'Application intake portal, Technical validation triage' }
        ]
      }
    ],
    'workflow_orchestrator': [
      {
        title: 'Casework orchestration & SLA clock tracking service',
        desc: 'Coordinates long-running casework workflows, statutory countdown clocks, automated task allocation, and state transitions.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Process orchestration & workflow engine service' },
          { dt: 'Execution profile:', dd: 'State machine tracking statutory 8/13/16-week determination clocks and 21-day consultation periods' },
          { dt: 'Supported consumers:', dd: 'Caseload allocation, Officer appraisal, Statutory determination, Invalidation remediation' }
        ]
      }
    ],
    'form_builder': [
      {
        title: 'Dynamic schema form presentation service',
        desc: 'Renders accessible, multi-step web questionnaires dynamically from declarative JSON form schemas with progressive disclosure.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Presentation & digital form service' },
          { dt: 'Standards:', dd: 'GOV.UK Design System accessible presentation patterns' },
          { dt: 'Supported consumers:', dd: 'Planning application intake forms, Public representation comments hub' }
        ]
      }
    ],
    'payment_gateway': [
      {
        title: 'Card payment authorisation & settlement service',
        desc: 'Processes credit/debit card authorizations and webhook settlement confirmation events.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Financial integration service' },
          { dt: 'Compliance:', dd: 'Strict PCI-DSS Level 1 compliance; no PAN data touches council infrastructure' }
        ]
      }
    ],
    'event_broker': [
      {
        title: 'Casework milestone event stream',
        desc: 'Streams real-time casework state transitions, validation completions, and decision notices to subscribing platforms.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Event streaming & messaging service' },
          { dt: 'Guarantees:', dd: 'Durable topic persistence with at-least-once delivery' }
        ]
      }
    ],
    'doc_converter_ocr': [
      {
        title: 'Document conversion & OCR service',
        desc: 'Transforms citizen and agent file uploads into accessible, archival PDF/A documents with searchable text layers.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Document processing & text extraction service' },
          { dt: 'Output standards:', dd: 'ISO 19005 PDF/A archival standard' }
        ]
      },
      {
        title: 'Automated PII redaction service',
        desc: 'Automatically detects and redacts personal signatures, phone numbers, and email addresses from public documents.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Content privacy & redaction service' },
          { dt: 'Compliance mandate:', dd: 'UK GDPR / DPA 2018 s.35 exemption rules' }
        ]
      }
    ],
    'geoprocessing_engine': [
      {
        title: 'Spatial buffer & constraint calculation service',
        desc: 'Calculates topological intersections between site boundaries and statutory environmental constraint buffers.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Geoprocessing & spatial calculation service' },
          { dt: 'Coordinate system:', dd: 'British National Grid (EPSG:27700)' }
        ]
      }
    ],
    'job_scheduler': [
      {
        title: 'Statutory clock countdown & batch trigger service',
        desc: 'Manages statutory calendar countdowns and dispatches scheduled batch processing tasks.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Scheduled execution & timer service' },
          { dt: 'Precision:', dd: 'Daily midnight calendar reconciliation against statutory milestones' }
        ]
      }
    ],
    'audit_ledger': [
      {
        title: 'Casework audit & non-repudiation logging service',
        desc: 'Provides permanent, tamper-evident audit logs of officer delegated decisions and public consultation notices.',
        metaRows: [
          { dt: 'Service classification:', dd: 'Audit trail & security assurance service' },
          { dt: 'Integrity:', dd: 'Append-only cryptographic record for Judicial Review defensibility' }
        ]
      }
    ]
  };

  // Bidirectional Lookup Helpers
  DiagramRenderer.prototype.getLacsForLtc = function(data, ltcId) {
    if (!data || !Array.isArray(data.components)) return [];
    var self = this;
    var result = [];
    var cleanId = ltcId.replace(/^ltc_/, '');

    // Get services supplied by this LTC
    var suppliedSvcIds = [];
    var ltcComp = self.findComponent(data, ltcId);
    if (ltcComp && Array.isArray(ltcComp.supplies)) {
      suppliedSvcIds = ltcComp.supplies;
    }
    var dictSvcs = INSP_LTC_SUPPLIED_SERVICES[cleanId] || INSP_LTC_SUPPLIED_SERVICES[ltcId] || [];

    data.components.forEach(function(c) {
      if (self.getCompEntityType(c) === 'lac') {
        var isDirect = Array.isArray(c.deployedOnto) && (c.deployedOnto.indexOf(ltcId) !== -1 || c.deployedOnto.indexOf(cleanId) !== -1);
        var isIndirect = false;
        if (Array.isArray(c.usesPlatformServices)) {
          isIndirect = c.usesPlatformServices.some(function(sId) {
            return suppliedSvcIds.indexOf(sId) !== -1 ||
                   (cleanId === 'doc_mgmt' && (sId === 'doc_storage_indexing' || sId === 'malware_scanning')) ||
                   (cleanId === 'identity_access' && (sId === 'single_sign_on' || sId === 'role_based_access')) ||
                   (cleanId === 'spatial_database' && (sId === 'spatial_query' || sId === 'address_lookup_service')) ||
                   (cleanId === 'map_server' && sId === 'map_rendering') ||
                   (cleanId === 'messaging_gateway' && sId === 'message_delivery') ||
                   (cleanId === 'payment_gateway' && sId === 'card_payment_authorisation') ||
                   (cleanId === 'api_gateway' && sId === 'rate_limited_api_ingestion') ||
                   (cleanId === 'bi_reporting' && sId === 'analytical_query') ||
                   (cleanId === 'data_pipeline' && sId === 'open_data_syndication_service') ||
                   (cleanId === 'doc_converter_ocr' && sId === 'pii_redaction_service') ||
                   (cleanId === 'workflow_orchestrator' && sId === 'statutory_clock_service');
          });
        }
        if (isDirect || isIndirect) {
          result.push(c);
        }
      }
    });

    // Deduplicate
    var seen = {};
    return result.filter(function(item) {
      if (seen[item.id]) return false;
      seen[item.id] = true;
      return true;
    });
  };

  DiagramRenderer.prototype.getSuppliersForPlatformService = function(data, psId) {
    if (!data || !Array.isArray(data.components)) return [];
    var self = this;
    var result = [];
    var cleanId = psId.replace(/^ps_/, '');

    data.components.forEach(function(c) {
      var et = self.getCompEntityType(c);
      if (et === 'ltc' || et === 'platform') {
        if (Array.isArray(c.supplies) && (c.supplies.indexOf(psId) !== -1 || c.supplies.indexOf(cleanId) !== -1)) {
          result.push(c);
        }
      }
    });

    // Hardcoded authoritative fallbacks for known service mappings if array was sparse
    if (result.length === 0) {
      var HARDCODED_SUPPLIERS = {
        'spatial_query': [ 'spatial_database', 'gis' ],
        'map_rendering': [ 'map_server', 'gis' ],
        'single_sign_on': [ 'identity_access' ],
        'role_based_access': [ 'identity_access' ],
        'doc_storage_indexing': [ 'doc_mgmt' ],
        'malware_scanning': [ 'doc_mgmt' ],
        'rate_limited_api_ingestion': [ 'api_gateway' ],
        'search_indexing': [ 'search_public_access' ],
        'message_delivery': [ 'messaging_gateway' ],
        'card_payment_authorisation': [ 'payment_gateway' ],
        'analytical_query': [ 'bi_reporting' ],
        'address_lookup_service': [ 'spatial_database', 'gis' ],
        'pii_redaction_service': [ 'doc_converter_ocr', 'doc_mgmt' ],
        'statutory_clock_service': [ 'workflow_orchestrator', 'job_scheduler' ],
        'open_data_syndication_service': [ 'data_pipeline', 'integration_platform' ]
      };
      var fallbackIds = HARDCODED_SUPPLIERS[cleanId] || HARDCODED_SUPPLIERS[psId] || [];
      fallbackIds.forEach(function(sId) {
        var compObj = self.findComponent(data, sId);
        if (compObj) result.push(compObj);
      });
    }

    var seen = {};
    return result.filter(function(item) {
      if (seen[item.id]) return false;
      seen[item.id] = true;
      return true;
    });
  };

  DiagramRenderer.prototype.getLacsForPlatformService = function(data, psId) {
    if (!data || !Array.isArray(data.components)) return [];
    var self = this;
    var result = [];
    var cleanId = psId.replace(/^ps_/, '');

    data.components.forEach(function(c) {
      if (self.getCompEntityType(c) === 'lac') {
        if (Array.isArray(c.usesPlatformServices) && (c.usesPlatformServices.indexOf(psId) !== -1 || c.usesPlatformServices.indexOf(cleanId) !== -1)) {
          result.push(c);
        }
      }
    });

    // Fallback for single_sign_on and key services if omitted in raw JSON
    if (result.length === 0 && cleanId === 'single_sign_on') {
      [ 'portal_forms', 'portal_intake', 'public_engagement', 'cms_workflow' ].forEach(function(lacId) {
        var cObj = self.findComponent(data, lacId);
        if (cObj) result.push(cObj);
      });
    }

    var seen = {};
    return result.filter(function(item) {
      if (seen[item.id]) return false;
      seen[item.id] = true;
      return true;
    });
  };

  DiagramRenderer.prototype.getLacsForReferenceData = function(data, refId) {
    if (!data || !Array.isArray(data.components)) return [];
    var self = this;
    var result = [];
    var cleanId = refId.replace(/^ref_/, '');

    data.components.forEach(function(c) {
      if (self.getCompEntityType(c) === 'lac') {
        if (Array.isArray(c.referenceData) && (c.referenceData.indexOf(refId) !== -1 || c.referenceData.indexOf(cleanId) !== -1)) {
          result.push(c);
        } else if (Array.isArray(c.occurrences) && c.occurrences.some(function(o) { return Array.isArray(o.referenceData) && (o.referenceData.indexOf(refId) !== -1 || o.referenceData.indexOf(cleanId) !== -1); })) {
          result.push(c);
        }
      }
    });

    // Check refComp.parameterises
    var refComp = self.findComponent(data, refId);
    if (refComp && Array.isArray(refComp.parameterises)) {
      refComp.parameterises.forEach(function(pId) {
        var pComp = self.findComponent(data, pId);
        if (pComp && result.indexOf(pComp) === -1) {
          result.push(pComp);
        }
      });
    }

    var seen = {};
    return result.filter(function(item) {
      if (seen[item.id]) return false;
      seen[item.id] = true;
      return true;
    });
  };

  // ── Authoritative Data Dictionaries & Lookups for Inspector ──
  var INSP_METAMODEL_DEFS = {
    function: {
      title: 'Business Function',
      standard: 'TOGAF 10 Business Architecture',
      concept: 'A bounded unit of operational business behavior representing what caseworkers, applicants, or automated routines actually do during the casework process flow. Distinct from the software components that automate or support it.',
      placement: 'Executed within a Functional Bounded Context (Container), advancing a Value Stream Stage, and served by Logical Application Components (LACs).'
    },
    lac: {
      title: 'Logical Application Component (LAC)',
      standard: 'TOGAF Standard, Part IV Metamodel',
      concept: 'An encapsulation of application software functionality—the automated rules, calculations, and business logic layer that implements business capabilities, validates data, processes transactions, or manages state, independent of any specific vendor product.',
      placement: 'Deployed onto one or more logical technology components (platforms and infrastructure runtimes). Distinct from physical software installations and distinct from human caseworker activities.'
    },
    ltc: {
      title: 'Logical Technology Component (LTC)',
      standard: 'TOGAF Standard, Part IV Metamodel',
      concept: 'An encapsulation of technology infrastructure independent of a particular product. A product-neutral class or category of technology product (such as a database engine, message broker, web application server, or rules engine).',
      placement: 'Provides the technical infrastructure runtime, hosting environment, and enabling services upon which application components execute. Multiple diagram appearances represent recurring capability utilization rather than redundant physical server boxes.'
    },
    platform: {
      title: 'Platform (Candidate Composite Archetype)',
      standard: 'TOGAF Standard, Part IV Metamodel',
      concept: 'A candidate combination of technology infrastructure products and components that provides the prerequisites to host application software. Represents an architectural archetype rather than mandating a single physical server bundle.',
      placement: 'Combines multiple technology components into an integrated hosting and runtime environment for applications across the value stream.'
    },
    platformService: {
      title: 'Platform Service',
      standard: 'TOGAF Standard, Part IV Metamodel',
      concept: 'A standardized enabling technical ability with no business-domain meaning, exposed by LTCs or platforms to the application layer via an abstract service contract.',
      placement: 'Exposes standardized technical capabilities (such as identity authentication, spatial query, or message delivery) consumed by application components.'
    },
    referenceData: {
      title: 'Domain Configuration & Rules',
      standard: 'TOGAF Standard, Part IV Metamodel',
      concept: 'Authoritative declarative rule tables, statutory fee schedules, validation checklists, model conditions, or referral matrices that configure application components without code releases.',
      placement: 'Regulates data schemas, validation criteria, statutory clocks, and calculation formulas across application components.'
    },
    valueStreamStage: {
      title: 'Value Stream Stage',
      standard: 'TOGAF Business Architecture / BIZBOK',
      concept: 'An outcome-oriented stage or milestone in the end-to-end service value stream. Triggered by upstream events, involves stakeholders, governed by statutory clocks, and delivers measurable value items. Replaces procedural tasks.',
      placement: 'Milestone within the end-to-end service delivery lifecycle (Stages 0–6 and statutory spurs), enabled by logical application components.'
    },
    process: {
      title: 'Value Stream Stage',
      standard: 'TOGAF Business Architecture / BIZBOK',
      concept: 'An outcome-oriented stage or milestone in the end-to-end service value stream. Triggered by upstream events, involves stakeholders, governed by statutory clocks, and delivers measurable value items. Replaces procedural tasks.',
      placement: 'Milestone within the end-to-end service delivery lifecycle (Stages 0–6 and statutory spurs), enabled by logical application components.'
    }
  };

  var INSP_DATA_ENTITIES = {
    'Validated submission package': {
      categoryTag: 'Casework record',
      desc: 'Authoritative, schema-validated digital application package ready for casework registration.',
      metaRows: [
        { dt: 'Classification:', dd: 'Authoritative casework intake package' },
        { dt: 'Information standard:', dd: 'National Planning Application Data Schema (ODP standard)' },
        { dt: 'Statutory basis:', dd: 'Town & Country Planning (DMPO) 2015 Article 7', url: 'https://www.legislation.gov.uk/uksi/2015/595/article/7/made' },
        { dt: 'Lifecycle gate:', dd: 'Mandatory prerequisite for formal application registration' },
        { dt: 'Downstream consumers:', dd: 'Casework triage, public planning register, fee settlement' }
      ]
    },
    'Validated submission payload': {
      categoryTag: 'Casework record',
      desc: 'Authoritative, schema-validated digital application package ready for casework registration.',
      metaRows: [
        { dt: 'Classification:', dd: 'Authoritative casework intake package' },
        { dt: 'Information standard:', dd: 'National Planning Application Data Schema (ODP standard)' },
        { dt: 'Statutory basis:', dd: 'Town & Country Planning (DMPO) 2015 Article 7', url: 'https://www.legislation.gov.uk/uksi/2015/595/article/7/made' },
        { dt: 'Lifecycle gate:', dd: 'Mandatory prerequisite for formal application registration' },
        { dt: 'Downstream consumers:', dd: 'Casework triage, public planning register, fee settlement' }
      ]
    },
    'Ownership certificate declaration': {
      categoryTag: 'Statutory declaration',
      desc: 'Statutory declaration of site land ownership (Certificates A–D) and agricultural tenant notifications.',
      metaRows: [
        { dt: 'Classification:', dd: 'Statutory legal declaration' },
        { dt: 'Statutory basis:', dd: 'Town & Country Planning (DMPO) 2015 Article 14', url: 'https://www.legislation.gov.uk/uksi/2015/595/article/14/made' },
        { dt: 'Legal significance:', dd: 'Mandatory statutory declaration under criminal sanctions for false statements' },
        { dt: 'Verification gate:', dd: 'Prerequisite before statutory determination clock can start' },
        { dt: 'Downstream consumers:', dd: 'Case registration triage, planning committee, public statutory register' }
      ]
    },
    'Fee assessment': {
      categoryTag: 'Financial record',
      desc: 'Authoritative calculation ledger of statutory fee liability, site area multipliers, and applied concession codes.',
      metaRows: [
        { dt: 'Classification:', dd: 'Statutory financial assessment' },
        { dt: 'Statutory basis:', dd: 'Town & Country Planning (Fees for Applications...) Regs 2012', url: 'https://www.legislation.gov.uk/uksi/2012/2920/contents/made' },
        { dt: 'Assessment formula:', dd: 'Proposal category, floor area thresholds, and site hectarage formulas' },
        { dt: 'Concession rules:', dd: 'Automated 0-fee disability exemptions and parish council concessions' },
        { dt: 'Downstream consumers:', dd: 'Payment settlement, casework validation triage' }
      ]
    },
    'Proof of payment': {
      categoryTag: 'Financial record',
      desc: 'Authoritative confirmation of statutory fee settlement or verified concession before registration.',
      metaRows: [
        { dt: 'Classification:', dd: 'Authoritative settlement proof' },
        { dt: 'Statutory basis:', dd: 'SI 2012/2920 Regulation 3', url: 'https://www.legislation.gov.uk/uksi/2012/2920/regulation/3/made' },
        { dt: 'Clock dependency:', dd: 'Mandatory financial clearance gate before determination clock begins' },
        { dt: 'Audit requirement:', dd: 'Reconciles payment provider reference with back-office financial ledger' },
        { dt: 'Downstream consumers:', dd: 'Case registration triage, financial audit ledger' }
      ]
    },
    'Red-line site polygon': {
      categoryTag: 'Spatial asset',
      desc: 'Authoritative closed vector polygon delineating the exact extent of land subject to planning application.',
      metaRows: [
        { dt: 'Classification:', dd: 'Authoritative spatial boundary geometry' },
        { dt: 'Coordinate reference:', dd: 'British National Grid (EPSG:27700)' },
        { dt: 'Topographic source:', dd: 'Ordnance Survey MasterMap topography' },
        { dt: 'Statutory basis:', dd: 'Town & Country Planning (DMPO) 2015 Article 7(1)(c)', url: 'https://www.legislation.gov.uk/uksi/2015/595/article/7/made' },
        { dt: 'Downstream consumers:', dd: 'Corporate GIS, constraint analysis, statutory public register' }
      ]
    },
    'Contiguous ownership blue-line': {
      categoryTag: 'Spatial asset',
      desc: 'Vector boundary delineating adjoining land owned or controlled by applicant outside red-line.',
      metaRows: [
        { dt: 'Classification:', dd: 'Contiguous land holding boundary' },
        { dt: 'Statutory role:', dd: 'Identifies applicant land interest for access covenants, planning conditions, and Section 106 obligations' },
        { dt: 'Data specification:', dd: 'Vector polygon georeferenced to British National Grid (EPSG:27700)' },
        { dt: 'Downstream consumers:', dd: 'Officer appraisal, legal agreement drafting' }
      ]
    },
    'Proof of notice delivery': {
      categoryTag: 'Evidentiary record',
      desc: 'Evidentiary confirmation that statutory consultation notices or decision notices were dispatched to required parties.',
      metaRows: [
        { dt: 'Classification:', dd: 'Statutory notification proof' },
        { dt: 'Statutory basis:', dd: 'Town & Country Planning (DMPO) 2015 Articles 15 & 16', url: 'https://www.legislation.gov.uk/uksi/2015/595/article/15/made' },
        { dt: 'Evidentiary weight:', dd: 'Defensible proof of statutory neighbour notification and consultee consultation' },
        { dt: 'Consultation clock:', dd: 'Triggers 21-calendar-day statutory public consultation countdown from dispatch date' },
        { dt: 'Downstream consumers:', dd: 'Casework workflow clock, officer appraisal report' }
      ]
    },
    'Notice dispatch audit log': {
      categoryTag: 'Evidentiary record',
      desc: 'Comprehensive ledger of all outward communications, dispatch timestamps, recipient addresses, and delivery statuses.',
      metaRows: [
        { dt: 'Classification:', dd: 'Communications audit trail' },
        { dt: 'Statutory compliance:', dd: 'Evidences compliance with statutory publicity mandates under DMPO 2015' },
        { dt: 'Retention schedule:', dd: 'Retained across full statutory legal challenge and judicial review periods' },
        { dt: 'Privacy protection:', dd: 'Automated PII redaction under DPA 2018 / UK GDPR s.35' }
      ]
    },
    'Planning open data feed': {
      categoryTag: 'Open dataset',
      desc: 'Machine-readable, standardized public data feed of planning decisions, proposals, and spatial footprints.',
      metaRows: [
        { dt: 'Classification:', dd: 'Statutory open data export' },
        { dt: 'Statutory mandate:', dd: 'Levelling-up and Regeneration Act 2023 Section 84', url: 'https://www.legislation.gov.uk/ukpga/2023/55/section/84/enacted' },
        { dt: 'Data specification:', dd: 'MHCLG Open Digital Planning canonical schema' },
        { dt: 'Publication profile:', dd: 'Continuous event-triggered publication upon casework milestones with nightly register sync' },
        { dt: 'Downstream consumers:', dd: 'National planning data platform, public register search, civic tech reusers' }
      ]
    },
    'Statutory decision notice': {
      categoryTag: 'Casework record',
      desc: 'Authoritative determination instrument granting or refusing planning permission with reasons and statutory conditions.',
      metaRows: [
        { dt: 'Classification:', dd: 'Statutory determination instrument' },
        { dt: 'Statutory basis:', dd: 'Town and Country Planning Act 1990 s.70 & DMPO 2015 Article 35', url: 'https://www.legislation.gov.uk/uksi/2015/595/article/35/made' },
        { dt: 'Legal challenge window:', dd: 'Triggers 6-week High Court Judicial Review challenge window under CPR Part 54' },
        { dt: 'Statutory register:', dd: 'Permanent public register record under Local Land Charges Act 1975' },
        { dt: 'Downstream consumers:', dd: 'Applicant, Land charges register, Planning Inspectorate (if appealed)' }
      ]
    }
  };

  DiagramRenderer.prototype.sanitizeJargon = function(text) {
    if (!text || typeof text !== 'string') return text || '';
    return text
      .replace(/\bfee payment tokens?\b/gi, 'fee payment reference')
      .replace(/\bpayment clearance tokens?\b/gi, 'Proof of payment')
      .replace(/\bcard tokens?\b/gi, 'payment references')
      .replace(/\bdischarges card tokens?\b/gi, 'authorises card payments')
      .replace(/\bpayment tokenisation\b/gi, 'card payment authorisation')
      .replace(/\bcard tokenization\b/gi, 'card payment security')
      .replace(/\bPCI-DSS tokenisation\b/gi, 'PCI-DSS card data security')
      .replace(/\bdelivery receipt tokens?\b/gi, 'Proof of notice delivery')
      .replace(/\bnotice dispatch tokens?\b/gi, 'Notice dispatch audit log')
      .replace(/\bownership certificate tokens?\b/gi, 'Ownership certificate declaration')
      .replace(/\bcryptographic identity tokens?\b/gi, 'authenticated identity sessions')
      .replace(/\bidentity tokens?\b/gi, 'identity assertions')
      .replace(/\blogin tokens?\b/gi, 'login credentials')
      .replace(/\bcase tokens?\b/gi, 'casework references')
      .replace(/\bplanning application tokens?\b/gi, 'planning application reference')
      .replace(/\bapplication transaction tokens?\b/gi, 'payment transaction reference')
      .replace(/\bfinancial reconciliation tokens?\b/gi, 'financial reconciliation records')
      .replace(/\btoken-bucket rate limiting\b/gi, 'request rate limiting')
      .replace(/\btoken-based\b/gi, 'standards-based')
      .replace(/\bProduct-free\b/gi, 'TRM product class')
      .replace(/\bproduct-neutral\b/gi, 'product-neutral architecture')
      .replace(/\(product-neutral\):/gi, '')
      .replace(/\bTokens\b/g, 'Assets')
      .replace(/^(?:Specific(?:ity)?\s+gap|Difference)\s+(?:[GD]-\d+|DM-P\d+|INT-\d+)(?:\s*(?:&|and)\s*(?:Gap|Difference)\s+(?:[GD]-\d+|DM-P\d+|INT-\d+))*\s*:\s*/i, '')
      .replace(/\(fed by (?:PP|BC|DM)-P\d+\)/gi, '(supplied by Planning Policy)')
      .replace(/\s*\((?:valid_docketing|pubrec_register_portal)\)/g, '')
      .replace(/\s*\((?:(?:CAP|DAT|CA|INT|SEC|CI|PC|FG|FT|PP|BC|DM|BA)-[A-Z0-9-]+(?:\s*[\/,]\s*)?)+\)/g, '')
      .replace(/\s*\[(?:(?:CAP|DAT|CA|INT|SEC|CI|PC|FG|FT|PP|BC|DM|BA)-[A-Z0-9-\/]+(?:\s*[\/,]\s*)?)+\]/g, '')
      .replace(/\b(?:CAP|DAT|CA|INT|SEC|CI|PC|FG|FT)(?:-[A-Z]+)?-\d+\s+/g, '')
      .replace(/\b(?:LEG|TIME|STD|RULE|CON)-[A-Z0-9-]+:\s*/g, '');
  };

  DiagramRenderer.prototype.getLegislationUrl = function(citationText) {
    if (!citationText || typeof citationText !== 'string') return 'https://www.legislation.gov.uk/uksi/2015/595/contents/made';
    var t = citationText.toLowerCase();

    if (/article\s*7\(1\)\(c\)/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/7/made';
    if (/article\s*7\b/i.test(t) || /art\.?\s*7\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/7/made';
    if (/article\s*14\b/i.test(t) || /art\.?\s*14\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/14/made';
    if (/article\s*15\b/i.test(t) || /art\.?\s*15\b/i.test(t) || /article\s*16\b/i.test(t) || /art\.?\s*16\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/15/made';
    if (/article\s*22\b/i.test(t) || /art\.?\s*22\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/22/made';
    if (/article\s*27\b/i.test(t) || /art\.?\s*27\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/27/made';
    if (/article\s*34\b/i.test(t) || /art\.?\s*34\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/34/made';
    if (/article\s*35\b/i.test(t) || /art\.?\s*35\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/35/made';
    if (/article\s*40\b/i.test(t) || /art\.?\s*40\b/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/article/40/made';
    if (/2015\/595/i.test(t) || /dmpo/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2015/595/contents/made';

    if (/2012\/2920/i.test(t) || /reg\.?\s*3\b/i.test(t) || /fees for applications/i.test(t)) {
      if (/reg/i.test(t)) return 'https://www.legislation.gov.uk/uksi/2012/2920/regulation/3/made';
      return 'https://www.legislation.gov.uk/uksi/2012/2920/contents/made';
    }

    if (/lura\s*2023/i.test(t) || /levelling-up/i.test(t)) {
      if (/section\s*84/i.test(t) || /s\.?\s*84/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/2023/55/section/84/enacted';
      return 'https://www.legislation.gov.uk/ukpga/2023/55/contents/enacted';
    }

    if (/data protection act\s*2018/i.test(t) || /dpa\s*2018/i.test(t) || /uk gdpr/i.test(t)) {
      if (/section\s*35/i.test(t) || /s\.?\s*35/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/2018/12/section/35/enacted';
      return 'https://www.legislation.gov.uk/ukpga/2018/12/contents/enacted';
    }

    if (/1990\/8/i.test(t) || /tcpa\s*1990/i.test(t) || /town and country planning act\s*1990/i.test(t)) {
      if (/s\.?\s*70/i.test(t) || /section\s*70/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/1990/8/section/70';
      if (/s\.?\s*106/i.test(t) || /section\s*106/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/1990/8/section/106';
      if (/s\.?\s*69/i.test(t) || /section\s*69/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/1990/8/section/69';
      if (/part\s*vii/i.test(t) || /171a/i.test(t) || /172/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/1990/8/part/VII';
      if (/288/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/1990/8/section/288';
      return 'https://www.legislation.gov.uk/ukpga/1990/8/contents';
    }

    if (/2004\/5/i.test(t) || /pcpa\s*2004/i.test(t) || /compulsory purchase act\s*2004/i.test(t)) {
      if (/38/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/2004/5/section/38';
      return 'https://www.legislation.gov.uk/ukpga/2004/5/contents';
    }

    if (/local government act\s*1972/i.test(t) || /1972/i.test(t)) {
      if (/101/i.test(t)) return 'https://www.legislation.gov.uk/ukpga/1972/70/section/101';
      return 'https://www.legislation.gov.uk/ukpga/1972/70/contents';
    }

    if (/gpdo/i.test(t) || /general permitted development/i.test(t)) {
      return 'https://www.legislation.gov.uk/uksi/2015/596/contents/made';
    }

    if (/local land charges/i.test(t)) {
      return 'https://www.legislation.gov.uk/ukpga/1975/76/contents';
    }

    var mSi = citationText.match(/SI\s*(\d{4})\/(\d+)/i);
    if (mSi) return 'https://www.legislation.gov.uk/uksi/' + mSi[1] + '/' + mSi[2] + '/contents/made';

    return 'https://www.legislation.gov.uk/uksi/2015/595/contents/made';
  };

  DiagramRenderer.prototype.renderLegislationLink = function(citationText, displayLabel) {
    var url = this.getLegislationUrl(citationText);
    var label = displayLabel || citationText;
    return '<a href="' + this.escapeHtml(url) + '" target="_blank" rel="noopener noreferrer" class="govuk-link" style="color:#003078; font-weight:600; text-decoration:underline;" title="Open ' + this.escapeHtml(label) + ' on legislation.gov.uk">' + this.escapeHtml(label) + ' &nearr;</a>';
  };

  DiagramRenderer.prototype.getArchitecturalDimensions = function(comp, eType) {
    var cid = comp.id || '';
    var isSpatial = /spatial|gis|map|geo/i.test(cid) || (comp.groupArea && /spatial/i.test(comp.groupArea));
    var isFee = /fee|payment/i.test(cid);
    var isNotice = /notify|dispatch|message|publicity|consult/i.test(cid);
    var isDecision = /determ|decision|committee/i.test(cid);
    var isEnforce = /enforce/i.test(cid);
    var isAppeals = /appeal|pins/i.test(cid);
    var isData = /pubrec|data|pipeline|warehouse/i.test(cid);

    var citation = comp.governedBy || (comp.domainSpecificity && comp.domainSpecificity.statutoryDriver);
    if (!citation) {
      if (isFee) citation = 'Town & Country Planning (Fees for Applications...) Regs 2012 SI 2012/2920';
      else if (isNotice) citation = 'Town & Country Planning (DMPO) 2015 Articles 15 & 16';
      else if (isSpatial) citation = 'Town & Country Planning (DMPO) 2015 Article 7(1)(c)';
      else if (isDecision) citation = 'Town and Country Planning Act 1990 Section 70 & DMPO 2015 Article 35';
      else if (isEnforce) citation = 'Town and Country Planning Act 1990 Part VII (Sections 171A-196D)';
      else if (isAppeals) citation = 'Town and Country Planning Act 1990 Section 78';
      else if (isData) citation = 'Levelling-up and Regeneration Act 2023 Section 84';
      else citation = 'Town & Country Planning (DMPO) 2015 SI 2015/595';
    }

    var clockImpact = '';
    if (isFee) {
      clockImpact = 'Financial clearance gate: Statutory fee settlement or verified concession prerequisite before determination clock start.';
    } else if (isNotice) {
      clockImpact = 'Consultation countdown: Mandatory 21-calendar-day public representation period before officer determination.';
    } else if (isSpatial) {
      clockImpact = 'Intake validation gate: Spatial boundary topology and red-line closure must be verified before casework registration.';
    } else if (isDecision) {
      clockImpact = 'Statutory determination clock: 8-week (minor) / 13-week (major) / 16-week (EIA) calendar-day countdown limit.';
    } else if (isEnforce) {
      clockImpact = 'Immunity time-limits: 4-year (operational) and 10-year (use changes) enforcement immunity clocks under Section 171B TCPA 1990.';
    } else if (isAppeals) {
      clockImpact = 'Appeals deadline gate: 6-month appeal window (12 weeks for householder) following statutory decision notice.';
    } else {
      clockImpact = 'Statutory calendar-day timeline tracking; daily automated scheduled calculation against statutory determination milestones.';
    }

    var jrWindow = isDecision || isNotice
      ? '6-week legal challenge window: Formal determinations subject to High Court Judicial Review challenge under CPR Part 54 and Section 288 TCPA 1990.'
      : '6-week evidential retention window: Audit logs and notice delivery receipts retained to evidence procedural statutory compliance.';

    var retention = (isData || isSpatial || isDecision || cid === 'pubrec_register' || cid === 'pubrec_spatial')
      ? 'Permanent statutory archive: Maintained permanently on the public planning register pursuant to Local Land Charges Act 1975 and TCPA 1990 s.69.'
      : 'Corporate casework retention: Minimum 7-year audit retention schedule following final determination or appeal resolution.';

    var duty = '';
    if (cid === 'consult_statutory') {
      duty = 'Mandatory duty to consult prescribed bodies (Environment Agency, Historic England, Natural England, LLFA, Highways Authority) under DMPO 2015 Schedule 4 before determining an application.';
    } else if (isFee) {
      duty = 'Statutory duty to assess, collect, and reconcile national planning application fees under Town & Country Planning (Fees) Regulations 2012 prior to registration.';
    } else if (isNotice) {
      duty = 'Mandatory statutory duty to publicise planning applications by site notice, neighbour notification, or local press advertisement, and allow a minimum 21-calendar-day representation window under DMPO 2015 Articles 15 & 16.';
    } else if (isSpatial) {
      duty = 'Statutory duty to submit and verify mandatory particulars, red-line site geometry, and ownership certificates before registering a valid planning application under DMPO 2015 Article 7.';
    } else if (isDecision) {
      duty = 'Statutory duty to determine planning applications in accordance with the development plan under TCPA 1990 s.70 and issue sealed decision notices within statutory clock limits under DMPO 2015 Article 35.';
    } else if (isEnforce) {
      duty = 'Discretionary statutory power and enforcement duty to investigate alleged planning breaches, issue Planning Contravention Notices, and serve formal Enforcement Notices where expedient under TCPA 1990 Part VII.';
    } else if (isAppeals) {
      duty = 'Statutory right and procedure for applicant appeals to the Secretary of State (Planning Inspectorate) against refusal, conditional grant, or non-determination under TCPA 1990 Section 78.';
    } else if (isData || cid === 'pubrec_spatial' || cid === 'pubrec_register') {
      duty = 'Mandatory duty to maintain a permanent, publicly inspectable register of planning applications, determinations, and local land charges under TCPA 1990 s.69 and Local Land Charges Act 1975.';
    } else {
      duty = 'Statutory duty to administer development management casework in accordance with the Town and Country Planning (Development Management Procedure) (England) Order 2015.';
    }

    var dataStandard = isSpatial
      ? 'British National Grid coordinate reference system (EPSG:27700) and OGC GeoJSON vector specifications.'
      : isData
      ? 'MHCLG Open Digital Planning (ODP) canonical data schema conforming to LURA 2023 s.84.'
      : 'National Planning Application Data Schema (ODP Schema v2.1) and JSON Schema payload validation.';

    return {
      citation: citation,
      clockImpact: clockImpact,
      jrWindow: jrWindow,
      retention: retention,
      dataStandard: dataStandard, duty: duty
    };
  };


  DiagramRenderer.prototype.buildLgamDomainLink = function(comp) {
    if (!comp || !comp.lgam || typeof comp.lgam !== 'object') return '';
    var rawLayer = comp.lgam.layer || 'Capabilities';
    var LAYER_META = {
      'Capabilities': { shortLayer: 'Capabilities', cssClass: 'capabilities', anchor: 'capabilities' },
      'Business Areas': { shortLayer: 'Business', cssClass: 'business-areas', anchor: 'business-areas' },
      'Corporate Areas': { shortLayer: 'Corporate', cssClass: 'corporate-areas', anchor: 'corporate-areas' },
      'Data and Information': { shortLayer: 'Data', cssClass: 'data', anchor: 'data-information' },
      'Integration': { shortLayer: 'Integration', cssClass: 'integration', anchor: 'integration' },
      'Security': { shortLayer: 'Security', cssClass: 'security', anchor: 'security' },
      'Foundational Technology': { shortLayer: 'Technology', cssClass: 'foundational-technology', anchor: 'foundational-technology' },
      'Public Channels': { shortLayer: 'Channels', cssClass: 'public-channels', anchor: 'public-channels' },
      'Council Interfaces': { shortLayer: 'Interfaces', cssClass: 'council-interfaces', anchor: 'council-interfaces' }
    };
    var meta = LAYER_META[rawLayer] || {
      shortLayer: rawLayer,
      cssClass: String(rawLayer).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      anchor: String(rawLayer).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    };

    var DOMAIN_CLEAN_MAP = {
      'Cap_Payments': 'Payments',
      'Cap_Forms': 'Forms',
      'Cap_Workflow': 'Workflow',
      'Cap_Messaging': 'Messaging',
      'Cap_Email': 'Email',
      'Cap_Identity': 'Identity',
      'Cap_Booking': 'Booking',
      'Cap_Telephony': 'Telephony',
      'Cap_AgenticAI': 'Agentic AI',
      'FG_Planninganddevelopment': 'Planning and development',
      'FG_GIS': 'Geographical (GIS)',
      'INT_APImanagementandgateways': 'API management and gateways',
      'INT_DataintegrationandpipelinesETLELT': 'Data integration and pipelines (ETL/ELT)',
      'INT_Eventdrivenandstreamingintegration': 'Event-driven integration',
      'SEC_IdentityandaccessmanagementIAM': 'Identity and access management (IAM)',
      'SEC_Applicationanddatasecurity': 'Application and data security',
      'DAT_Geospatialdata': 'Geospatial data',
      'DAT_Documentandrecordsmanagement': 'Document and records management',
      'DAT_Businessintelligenceandanalytics': 'Business intelligence and analytics',
      'DAT_Enterprisesearchanddataindexing': 'Enterprise search and data indexing',
      'DAT_Datacataloguemetadatamanagement': 'Data governance and metadata'
    };

    var rawDomain = comp.lgam.domain || '';
    var domainName = DOMAIN_CLEAN_MAP[rawDomain] || (
      /^(?:Cap|FG|INT|SEC|DAT|CI|PC)_/.test(rawDomain)
        ? rawDomain.replace(/^(?:Cap|FG|INT|SEC|DAT|CI|PC)_/, '').replace(/([a-z])([A-Z])/g, '$1 $2')
        : rawDomain
    );

    var anchor = comp.lgam.anchor || meta.anchor;
    var itemLabel = comp.lgam.capability || comp.lgam.component || '';
    var cls = 'lgam-domain-link lgam-domain-link--sm lgam-domain-link--clamp lgam-domain-link--' + meta.cssClass;
    var out = [];
    out.push('<a href="../../../../index.html#' + this.escapeHtml(anchor) + '" class="' + this.escapeHtml(cls) + '">');
    out.push('  <span class="lgam-domain-link__layer">' + this.escapeHtml(meta.shortLayer) + '</span>');
    if (itemLabel) {
      out.push('  <span class="lgam-domain-link__content">');
      out.push('    <span class="lgam-domain-link__row lgam-domain-link__row--domain">');
      out.push('      <span class="lgam-domain-link__domain-name">' + this.escapeHtml(domainName || rawLayer) + '</span>');
      out.push('      <span class="lgam-domain-link__chevron" aria-hidden="true">\u203A</span>');
      out.push('    </span>');
      out.push('    <span class="lgam-domain-link__row lgam-domain-link__row--component">');
      out.push('      <span class="lgam-domain-link__component-name">' + this.escapeHtml(itemLabel) + '</span>');
      out.push('      <span class="lgam-domain-link__arrow" aria-hidden="true">\u2192</span>');
      out.push('    </span>');
      out.push('  </span>');
    } else if (domainName) {
      out.push('  <span class="lgam-domain-link__domain">' + this.escapeHtml(domainName) + '</span>');
    }
    out.push('</a>');
    return out.join('\n');
  };

  DiagramRenderer.prototype.getCommonalityBadgeMeta = function(comp, reuseData) {
    var raw = (comp && (comp.commonality || (comp.reuse && comp.reuse.category))) || (reuseData && reuseData.category) || 'Common';
    var subs = (comp && Array.isArray(comp.sharedSubdomains)) ? comp.sharedSubdomains : [];
    var diffId = comp && comp.differenceId ? String(comp.differenceId) : '';

    if (/^Common/i.test(raw)) {
      return { text: 'Cross-council common', tagClass: 'govuk-tag--green' };
    }
    if (/Shared\s*\[DM\/BC\/PP\]/i.test(raw) || (/^Shared$/i.test(raw) && subs.indexOf('BC') !== -1 && subs.indexOf('PP') !== -1)) {
      return { text: 'Shared across planning', tagClass: 'govuk-tag--blue' };
    }
    if (/Shared\s*\[DM\/BC\]/i.test(raw) || (/^Shared$/i.test(raw) && subs.indexOf('BC') !== -1)) {
      return { text: 'Shared across planning', tagClass: 'govuk-tag--turquoise' };
    }
    if (/Shared\s*\[DM\/PP\]/i.test(raw) || (/^Shared$/i.test(raw) && subs.indexOf('PP') !== -1) || /^Shared/i.test(raw)) {
      return { text: 'Shared across planning', tagClass: 'govuk-tag--blue' };
    }
    if (/Variant/i.test(raw) || (diffId && diffId.indexOf('D-') === 0 && !/Specific/i.test(raw))) {
      return { text: 'Configurable variant', tagClass: 'govuk-tag--purple' };
    }
    if (/Specific|Domain-specific/i.test(raw)) {
      return { text: 'Domain-specific', tagClass: 'govuk-tag--orange' };
    }
    return { text: 'Cross-council common', tagClass: 'govuk-tag--blue' };
  };

  DiagramRenderer.prototype.makeNavigateOnClick = function(targetId) {
    var safe = String(targetId || '').replace(/[^a-zA-Z0-9_.:-]/g, '');
    return "if(typeof window.selectUnifiedComponent==='function'){window.selectUnifiedComponent('" + safe + "');}else if(typeof window.showDetail==='function'){window.showDetail('" + safe + "');}";
  };

  var RENDERER_ENTITY_KIND_META = {
    function: { mod: 'function', label: 'Function' },
    businessFunction: { mod: 'function', label: 'Function' },
    valueStreamStage: { mod: 'function', label: 'Function' },
    lac: { mod: 'lac', label: 'Application' },
    ltc: { mod: 'ltc', label: 'Technology' },
    platform: { mod: 'platform', label: 'Platform' },
    platformService: { mod: 'service', label: 'Service' },
    referenceData: { mod: 'exchange', label: 'Data' },
    actor: { mod: 'actor', label: 'External' }
  };

  DiagramRenderer.prototype.renderEntityLinkHtml = function(data, targetId, opts) {
    opts = opts || {};
    var comp = this.findComponent(data, targetId);
    var eType = opts.kind || (comp ? this.getCompEntityType(comp) : '');
    if (!eType) {
      var rawId = String(targetId || '');
      if (/^ltc_/i.test(rawId)) eType = 'ltc';
      else if (/^ps_/i.test(rawId)) eType = 'platformService';
      else if (/^plat_/i.test(rawId) || rawId === 'gis' || rawId === 'integration_platform') eType = 'platform';
      else if (/^ref_/i.test(rawId)) eType = 'referenceData';
      else if (/^fn_/i.test(rawId)) eType = 'function';
      else eType = 'lac';
    }
    var meta = RENDERER_ENTITY_KIND_META[eType] || { mod: 'lac', label: 'Application' };
    var titleText = opts.label || (comp ? (comp.label || comp.genericTitle || comp.id) : this.formatEntityTitle(data, targetId));
    var tooltip = opts.title || ('Inspect ' + titleText);
    var variant = opts.variant || 'inline';
    var variantClass = variant === 'sm' ? ' lgam-entity-link--sm' : (variant === 'standard' ? '' : ' lgam-entity-link--inline');
    var metaInner = (opts.verb ? '<span class="lgam-entity-link__verb">' + this.escapeHtml(opts.verb) + '</span>' : '') +
      '<span class="lgam-entity-link__arrow" aria-hidden="true">&rarr;</span>';
    return '<button type="button" class="lgam-entity-link' + variantClass + ' lgam-entity-link--' + this.escapeHtml(meta.mod) + '" onclick="' + this.makeNavigateOnClick(targetId) + '" title="' + this.escapeHtml(tooltip) + '">' +
      '<span class="lgam-entity-link__kind">' + this.escapeHtml(meta.label) + '</span>' +
      '<span class="lgam-entity-link__body">' +
        '<span class="lgam-entity-link__title">' + this.escapeHtml(titleText) + '</span>' +
        '<span class="lgam-entity-link__meta">' + metaInner + '</span>' +
      '</span>' +
    '</button>';
  };

  DiagramRenderer.prototype.renderAccordionSection = function(accId, secNum, headingText, summaryText, bodyHtml, isOpen) {
    var headingId = accId + '-heading-' + secNum;
    var summaryId = accId + '-summary-' + secNum;
    var contentId = accId + '-content-' + secNum;
    var expandedCls = isOpen ? ' govuk-accordion__section--expanded' : '';
    var out = [];
    out.push('    <div class="govuk-accordion__section' + expandedCls + '">');
    out.push('      <div class="govuk-accordion__section-header">');
    out.push('        <h5 class="govuk-accordion__section-heading">');
    out.push('          <span class="govuk-accordion__section-button" id="' + headingId + '">' + headingText + '</span>');
    out.push('        </h5>');
    out.push('        <div class="govuk-accordion__section-summary govuk-body" id="' + summaryId + '">' + this.escapeHtml(summaryText) + '</div>');
    out.push('      </div>');
    out.push('      <div id="' + contentId + '" class="govuk-accordion__section-content">');
    out.push(bodyHtml);
    out.push('      </div>');
    out.push('    </div>');
    return out.join('\n');
  };

  DiagramRenderer.prototype.generatePanels = function(data) {
    var self = this;
    var html = [];

    // Placeholder
    html.push('<div id="dm-panel-placeholder">');
    html.push('  <p class="govuk-body">Click a component in the diagram to see its detail here.</p>');
    html.push('</div>');

    // Fallback
    html.push('<div id="dm-panel-fallback" class="dm-panel" hidden>');
    html.push('  <h4 class="govuk-heading-s"><span class="dm-fallback-name"></span></h4>');
    html.push('  <p class="govuk-body govuk-!-font-size-14">Detail for this component has not yet been developed.</p>');
    html.push('  <p class="govuk-body govuk-!-font-size-14"><span class="lgam-confidence lgam-confidence--low">Content gap</span></p>');
    html.push('</div>');

    // Component panels
    var panelCount = 0;
    (data && Array.isArray(data.components) ? data.components : []).forEach(function(comp) {
      if (comp.containers && comp.containers.length > 1 && comp.detail && comp.detail.containerOverrides) {
        comp.containers.forEach(function(containerId) {
          var container = null;
          if (Array.isArray(data.containers)) {
            for (var i = 0; i < data.containers.length; i++) {
              if (data.containers[i].id === containerId) { container = data.containers[i]; break; }
            }
          }
          var mergedDetail = JSON.parse(JSON.stringify(comp.detail));
          var overrides = comp.detail.containerOverrides[containerId];
          if (overrides) {
            for (var key in overrides) {
              mergedDetail[key] = overrides[key];
            }
          }
          delete mergedDetail.containerOverrides;

          var panelComp = JSON.parse(JSON.stringify(comp));
          panelComp.detail = mergedDetail;

          var panelId = containerId + '_' + comp.id;
          html.push(self.generateOnePanel(data, panelComp, container, panelCount++, panelId));
        });
        html.push(self.generateOnePanel(data, comp, null, panelCount++, comp.id));
      } else if (comp.containers && comp.containers.length > 1) {
        comp.containers.forEach(function(containerId) {
          var container = null;
          if (Array.isArray(data.containers)) {
            for (var i = 0; i < data.containers.length; i++) {
              if (data.containers[i].id === containerId) { container = data.containers[i]; break; }
            }
          }
          var panelId = containerId + '_' + comp.id;
          html.push(self.generateOnePanel(data, comp, container, panelCount++, panelId));
        });
        html.push(self.generateOnePanel(data, comp, null, panelCount++, comp.id));
      } else {
        var container = self.findContainerForComponent ? self.findContainerForComponent(data, comp.id) : null;
        html.push(self.generateOnePanel(data, comp, container, panelCount++, comp.id));
      }
    });

    // First-class constraint panels (SP5 / SP7 / SP11)
    if (data && Array.isArray(data.constraints) && typeof self.generateConstraintPanel === 'function') {
      data.constraints.forEach(function(con, conIdx) {
        html.push(self.generateConstraintPanel(data, con, conIdx));
      });
    }

    return html.join('\n');
  };


  // Modern Authoritative Panel Generator (Pinned Section 1 + Native 6-Section GOV.UK Accordion 2-7)
  DiagramRenderer.prototype.generateOnePanel = function(data, comp, container, index, panelId) {
    var self = this;
    var html = [];
    data = data || {};
    panelId = panelId || comp.id;
    var safeIndex = (typeof index === 'number') ? index : 0;
    var safePanelKey = String(panelId).replace(/[^a-zA-Z0-9_-]/g, '_');
    var accId = 'acc-' + safePanelKey + '-' + safeIndex;
    var baseId = comp.id.replace(/^[A-Z]+_/, '');

    var eType = self.getCompEntityType(comp);
    var kindText = self.getEntityTypeLabel(eType);
    var kindClass = self.getKindPillClass(eType);

    var genericTitle = comp.genericTitle || comp.label || comp.id;
    var domainTitle = comp.label || '';
    var hasDistinctCaseworkTitle = Boolean(domainTitle && domainTitle.trim().toLowerCase() !== genericTitle.trim().toLowerCase());

    var genDef = INSP_METAMODEL_DEFS[eType] || INSP_METAMODEL_DEFS.lac;
    var archDims = self.getArchitecturalDimensions(comp, eType);
    var reuseData = self.getCandidateReuse(comp);
    var commBadge = self.getCommonalityBadgeMeta(comp, reuseData);
    var lgamResolved = self.resolveSubstantiveLgam(comp);

    html.push('<div id="dm-panel-' + self.escapeHtml(panelId) + '" class="dm-panel" hidden>');

    // ── 1. Pinned Section: Canonical Identity & Metamodel Placement ──
    html.push('  <span class="govuk-caption-m dm-insp-caption">Reference model &middot; Canonical identity</span>');
    html.push('  <h4 class="govuk-heading-m govuk-!-margin-bottom-1">' + self.escapeHtml(genericTitle) + '</h4>');
    if (hasDistinctCaseworkTitle) {
      html.push('  <div class="govuk-body-s dm-secondary govuk-!-margin-bottom-2" style="font-weight:600;">Casework title: ' + self.escapeHtml(domainTitle) + '</div>');
    }

    html.push('  <div class="dm-insp-badges" style="display:flex; gap:6px; align-items:center; margin-bottom:12px; flex-wrap:wrap;">');
    html.push('    <span class="tab6-kind-pill ' + kindClass + ' tab6-kind-pill--has-popover" style="border-radius:0;" tabindex="0" role="button" aria-haspopup="dialog" aria-label="Conceptual definition: ' + self.escapeHtml(genDef.title) + '">');
    html.push('      ' + self.escapeHtml(kindText));
    html.push('      <span class="tab6-kind-popover" role="tooltip" style="border-radius:0;">');
    html.push('        <span class="tab6-kind-popover__title">' + self.escapeHtml(genDef.title) + '</span>');
    html.push('        <span class="tab6-kind-popover__meta">' + self.escapeHtml(genDef.standard) + '</span>');
    html.push('        <span class="tab6-kind-popover__label">Conceptual Definition:</span>');
    html.push('        <span class="tab6-kind-popover__body">' + self.escapeHtml(genDef.concept) + '</span>');
    html.push('        <span class="tab6-kind-popover__label">Architectural Placement:</span>');
    html.push('        <span class="tab6-kind-popover__body">' + self.escapeHtml(genDef.placement) + '</span>');
    html.push('      </span>');
    html.push('    </span>');

    html.push('    <strong class="govuk-tag ' + commBadge.tagClass + '" style="margin-bottom:0; border-radius:0;" title="Reusability Classification">' + self.escapeHtml(commBadge.text) + '</strong>');

    if (comp.lifecycleStage) {
      var rawStage = String(comp.lifecycleStage).trim();
      var isAllStages = /^S00\b/i.test(rawStage) || /^run the service$/i.test(rawStage);
      var stageTagText = isAllStages
        ? 'All lifecycle stages'
        : ('Stage: ' + rawStage.replace(/^S\d+\s+/, ''));
      var stageTitle = isAllStages
        ? 'Spans all development management lifecycle stages'
        : 'Primary development management lifecycle stage';
      html.push('    <strong class="govuk-tag govuk-tag--grey" style="margin-bottom:0; border-radius:0;" title="' + self.escapeHtml(stageTitle) + '">' + self.escapeHtml(stageTagText) + '</strong>');
    }
    if (comp.groupArea) {
      html.push('    <span class="tab6-area-tag" title="Application area: ' + self.escapeHtml(comp.groupArea) + '">&bull; ' + self.escapeHtml(comp.groupArea) + '</span>');
    }
    html.push('  </div>');

    var genericDef = comp.genericAbility || (comp.detail && comp.detail.purpose && comp.detail.purpose.summary) || '';
    if (genericDef) {
      html.push('  <div class="insp-generic-def" style="background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #003078; padding:8px 12px; border-radius:0; margin-bottom:12px; font-size:13px; line-height:1.45;">');
      html.push('    <div style="font-size:11px; font-weight:700; color:#505a5f; margin-bottom:2px;">Canonical LGAM definition:</div>');
      html.push('    <div style="color:#0b0c0c;">' + self.escapeHtml(self.sanitizeJargon(genericDef)) + '</div>');
      html.push('  </div>');
    }

    var domainLinkHtml = self.buildLgamDomainLink(comp);
    if (domainLinkHtml) {
      html.push('  <div class="govuk-!-margin-bottom-3">');
      html.push(domainLinkHtml);
      html.push('  </div>');
    }

    // 9-Layer Context Mini-Map Grid
    var activeLayerKey = lgamResolved.activeKey;
    html.push('  <div class="register-context-map" aria-label="Position in LGAM layers" style="margin-bottom:14px;">');
    var mapLayers = [
      { key: 'channels', label: 'Channels (Boundary)', color: '#CC00CC', wide: true, boundary: true },
      { key: 'foundational', label: 'FT', title: 'Foundational Technology (cross-cutting)', color: '#008080', ft: true },
      { key: 'interfaces', label: 'Interfaces (Boundary)', color: '#800080', wide: true, boundary: true },
      { key: 'capabilities', label: 'Capabilities', color: '#000080', wide: true },
      { key: 'business', label: 'Business Areas', color: '#0000FF' },
      { key: 'corporate', label: 'Corporate Areas', color: '#696969' },
      { key: 'integration', label: 'Integration', color: '#6B6B00', wide: true },
      { key: 'security', label: 'Security', color: '#CC0000', wide: true },
      { key: 'data', label: 'Data &amp; Info', color: '#800000', wide: true }
    ];
    mapLayers.forEach(function(ml) {
      var isAct = ml.key === activeLayerKey;
      var cls = 'register-context-map__item';
      if (ml.wide) cls += ' register-context-map__item--wide';
      if (ml.ft) cls += ' register-context-map__item--ft';
      if (isAct) cls += ' register-context-map__item--active';
      var titleAttr = ml.title ? ' title="' + self.escapeHtml(ml.title) + '"' : '';
      var borderStyle = isAct
        ? 'border: 2px solid #0b0c0c; box-shadow: inset 0 0 0 1px #ffffff; font-weight:700; opacity:1 !important;'
        : (ml.boundary ? 'opacity:0.4; border: 1px dashed rgba(255,255,255,0.5);' : '');
      html.push('    <div class="' + cls + '" data-map-layer="' + ml.key + '"' + titleAttr + ' style="background:' + ml.color + '; border-radius:0; ' + borderStyle + '">' + ml.label + '</div>');
    });
    html.push('  </div>');

    // ══════════════════════════════════════════════════════════════════════
    // Build Accordion Sections 2-8 Content & Dynamic One-Line Summaries
    // ══════════════════════════════════════════════════════════════════════

    // ── Section 2: Casework Context & Value Stream Stage ──
    var s2 = [];
    var stageSummaryParts = [];
    var dmRole = comp.dmContext || (comp.detail && comp.detail.purpose && comp.detail.purpose.summary) || '';
    if (dmRole) {
      s2.push('      <div style="margin-bottom:10px;">');
      s2.push('        <div style="font-size:11px; font-weight:700; color:#505a5f; margin-bottom:2px;">In Development Management:</div>');
      s2.push('        <p class="govuk-body-s" style="margin:0 0 4px; line-height:1.45; color:#0b0c0c;">' + self.escapeHtml(self.sanitizeJargon(dmRole)) + '</p>');
      s2.push('      </div>');
    }

    if (comp.containers && comp.containers.length > 1 && container) {
      stageSummaryParts.push(container.label);
      s2.push('      <div style="font-size:12px; color:#003078; background:#f3f2f1; padding:8px 10px; border-radius:0; margin-bottom:10px; border:1px solid #b1b4b6; border-left:4px solid #1d70b8;">');
      s2.push('        <strong>Active container role:</strong> ' + self.escapeHtml(container.label) + ' phase execution.');
      s2.push('      </div>');
    } else if (container && container.label) {
      stageSummaryParts.push(container.label);
    }

    var stageNames = {
      0: 'Stage 0: Pre-Application Advice and Feasibility',
      1: 'Stage 1: Submission and Gatekeeping Intake',
      2: 'Stage 2: Validation and Statutory Registration',
      3: 'Stage 3: Consultation and Publicity',
      4: 'Stage 4: Assessment and Recommendation',
      5: 'Stage 5: Determination and Notice Issue',
      6: 'Stage 6: Post-Decision and Register Inscription'
    };
    var spurNames = {
      invalidation: 'Spur: Invalidation Remediation',
      committee: 'Spur: Planning Committee Governance',
      appeals: 'Spur: PINS Appeals Escalation',
      s106: 'Spur: Section 106 and CIL Obligations',
      enforcement: 'Spur: Enforcement Investigation',
      enforcement_action: 'Spur: Enforcement Notice and Prosecution',
      amendments: 'Spur: Casework Post-Decision Amendments'
    };

    var occurrencesCount = 0;
    if (eType === 'valueStreamStage' || eType === 'function') {
      var stageInfo = self.getValueStreamStageInfo(comp, data);
      stageSummaryParts.unshift(stageInfo.shortName || stageInfo.name);
      s2.push('      <div class="tab6-stage-milestone-box" style="background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #f47738; border-radius:0; padding:10px 12px; margin-bottom:12px;">');
      s2.push('        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px; flex-wrap:wrap;">');
      s2.push('          <span style="font-size:12.5px; font-weight:700; color:#0b0c0c;">' + self.escapeHtml(stageInfo.name) + '</span>');
      s2.push('          <strong class="govuk-tag govuk-tag--green" style="margin-bottom:0; border-radius:0;">Milestone</strong>');
      s2.push('        </div>');
      if (stageInfo.purpose) {
        s2.push('        <p class="govuk-body-s" style="font-size:12px; line-height:1.4; color:#0b0c0c; margin:0 0 8px;">' + self.escapeHtml(stageInfo.purpose) + '</p>');
      }
      s2.push('        <dl class="lgam-meta-grid">');
      if (stageInfo.trigger) s2.push('          <dt>Triggering event:</dt><dd>' + self.escapeHtml(stageInfo.trigger) + '</dd>');
      if (stageInfo.clock) s2.push('          <dt>Statutory clock:</dt><dd>' + self.escapeHtml(stageInfo.clock) + '</dd>');
      if (stageInfo.stakeholders) s2.push('          <dt>Stakeholders:</dt><dd>' + self.escapeHtml(stageInfo.stakeholders) + '</dd>');
      if (stageInfo.valueDelivered) s2.push('          <dt>Value delivered:</dt><dd>' + self.escapeHtml(stageInfo.valueDelivered) + '</dd>');

      var explicitLacs = Array.isArray(comp.servedByLacs)
        ? comp.servedByLacs.map(function(cid) { return self.findComponent(data, cid); }).filter(Boolean)
        : [];
      var stageLacs = explicitLacs.length > 0 ? explicitLacs : self.getLacsForStage(data, stageInfo.number !== undefined ? stageInfo.number : stageInfo.spur);
      if (stageLacs.length > 0) {
        s2.push('          <dt>Served by LACs:</dt>');
        s2.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + stageLacs.map(function(sLac) {
          return self.renderEntityLinkHtml(data, sLac.id, { kind: 'lac', label: sLac.label });
        }).join('') + '</div></dd>');
      }
      s2.push('        </dl>');
      s2.push('      </div>');

      // Render explicit value-stream occurrences on functions when present (13 DM functions carry occurrences)
      if (Array.isArray(comp.occurrences) && comp.occurrences.length > 0) {
        occurrencesCount = comp.occurrences.length;
        s2.push(self.renderOccurrencesBlock(data, comp, comp.occurrences, reuseData, stageNames, spurNames));
      }
    } else if (eType === 'ltc' || eType === 'platform' || eType === 'platformService') {
      stageSummaryParts.unshift('Cross-cutting infrastructure (Stages 1-6)');
      s2.push('      <div style="font-size:12px; color:#0b0c0c; background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #505a5f; padding:8px 10px; border-radius:0; margin-bottom:10px;">');
      s2.push('        <strong>Cross-cutting service infrastructure:</strong> As a ' + self.escapeHtml(kindText.toLowerCase()) + ', this building block provides foundational runtime capability across the entire Development Management value stream (Stages 1&ndash;6) rather than executing within a single casework stage.');
      s2.push('      </div>');
    } else if (eType === 'referenceData') {
      var refStages = self.getStagesForReferenceData(comp);
      stageSummaryParts.unshift(refStages.length + ' configured stage' + (refStages.length === 1 ? '' : 's'));
      if (refStages.length > 0) {
        s2.push('      <div style="margin-bottom:10px; padding:8px 10px; background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #b58900; border-radius:0;">');
        s2.push('        <span style="font-size:11px; font-weight:700; color:#594d00; display:block; margin-bottom:4px;">Configures value stream stages:</span>');
        s2.push('        <div style="display:flex; flex-wrap:wrap; gap:4px;">');
        refStages.forEach(function(rstg) {
          s2.push('          <span class="fw-conn-chip fw-conn-chip--stage" style="border-radius:0;">' + self.escapeHtml(rstg) + '</span>');
        });
        s2.push('        </div>');
        s2.push('      </div>');
      }
    } else {
      // LAC
      if (Array.isArray(comp.servesFunctions) && comp.servesFunctions.length > 0) {
        var servedFuncs = comp.servesFunctions.map(function(fid) { return self.findComponent(data, fid); }).filter(Boolean);
        if (servedFuncs.length > 0) {
          s2.push('      <div style="margin-bottom:10px; padding:8px 10px; background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #00703c; border-radius:0;">');
          s2.push('        <span style="font-size:11px; font-weight:700; color:#005a30; display:block; margin-bottom:4px;">Serves business functions:</span>');
          s2.push('        <div style="display:flex; flex-wrap:wrap; gap:4px;">');
          servedFuncs.forEach(function(sFunc) {
            s2.push('          ' + self.renderEntityLinkHtml(data, sFunc.id, { kind: 'function', label: sFunc.label, title: 'Inspect function ' + sFunc.label }));
          });
          s2.push('        </div>');
          s2.push('      </div>');
        }
      }

      var servingLtcs = Array.isArray(comp.servedByLtcs)
        ? comp.servedByLtcs.map(function(lid) { return self.findComponent(data, lid); }).filter(Boolean)
        : (Array.isArray(comp.deployedOnto) ? comp.deployedOnto.map(function(lid) { return self.findComponent(data, lid); }).filter(Boolean) : []);
      if (servingLtcs.length > 0) {
        s2.push('      <div style="margin-bottom:10px; padding:8px 10px; background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #505a5f; border-radius:0;">');
        s2.push('        <span style="font-size:11px; font-weight:700; color:#0b0c0c; display:block; margin-bottom:4px;">Served by technology components (LTCs):</span>');
        s2.push('        <div style="display:flex; flex-wrap:wrap; gap:4px;">');
        servingLtcs.forEach(function(sLtc) {
          s2.push('          ' + self.renderEntityLinkHtml(data, sLtc.id, { kind: 'ltc', label: sLtc.label, title: 'Inspect technology ' + sLtc.label }));
        });
        s2.push('        </div>');
        s2.push('      </div>');
      }

      var enabledStages = self.getEnabledStagesForLac(comp, data);
      if (enabledStages.length > 0) {
        stageSummaryParts.unshift(enabledStages.map(function(st) { return st.shortName || st.name; }).slice(0, 2).join(', '));
        s2.push('      <div style="margin-bottom:10px; padding:8px 10px; background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #1d70b8; border-radius:0;">');
        s2.push('        <span style="font-size:11px; font-weight:700; color:#003078; display:block; margin-bottom:4px;">Enables value stream stage:</span>');
        s2.push('        <div style="display:flex; flex-wrap:wrap; gap:4px;">');
        enabledStages.forEach(function(stg) {
          var targetId = stg.number === 1 ? 'portal_intake' : (stg.number === 2 ? 'rules_check' : null);
          var clickAttr = targetId ? (' onclick="' + self.makeNavigateOnClick(targetId) + '"') : '';
          var clickClass = targetId ? ' fw-conn-chip--clickable' : '';
          s2.push('          <button type="button" class="fw-conn-chip fw-conn-chip--stage' + clickClass + '" style="border-radius:0;"' + clickAttr + ' title="Inspect milestone">' + self.escapeHtml(stg.name) + '</button>');
        });
        s2.push('        </div>');
        s2.push('      </div>');
      }

      var lacOccurrences = comp.occurrences;
      if (!lacOccurrences || lacOccurrences.length === 0) {
        var stages = comp.stages || [1, 2];
        lacOccurrences = stages.map(function(s) {
          return {
            stage: s,
            stageName: stageNames[s] || ('Stage ' + s),
            title: comp.label + ' (' + (stageNames[s] || ('Stage ' + s)) + ')',
            context: 'Active casework execution during ' + (stageNames[s] || ('Stage ' + s)) + ' governed by statutory planning regulations.',
            reusableScope: reuseData.category
          };
        });
      }
      occurrencesCount = lacOccurrences.length;
      s2.push(self.renderOccurrencesBlock(data, comp, lacOccurrences, reuseData, stageNames, spurNames));
    }

    if (occurrencesCount > 0) {
      stageSummaryParts.push(occurrencesCount + ' occurrence' + (occurrencesCount === 1 ? '' : 's'));
    }
    var s2Summary = stageSummaryParts.filter(Boolean).join(' · ') || 'Development management stage & casework context';

    // ── Section 3: Reusability & Archetype Assessment ──
    var s3 = [];
    var rConfidence = (comp.reuseAssessment && comp.reuseAssessment.confidence) || 'High confidence';
    var confTagClass = /high/i.test(rConfidence) ? 'govuk-tag--green' : (/low/i.test(rConfidence) ? 'govuk-tag--yellow' : 'govuk-tag--blue');

    s3.push('      <div style="margin-bottom:10px; background:#f3f2f1; border:1px solid #b1b4b6; border-radius:0; padding:12px;">');
    s3.push('        <dl class="govuk-summary-list dm-insp-summary-list">');
    s3.push('          <div class="govuk-summary-list__row">');
    s3.push('            <dt class="govuk-summary-list__key">Scope category</dt>');
    s3.push('            <dd class="govuk-summary-list__value"><strong class="govuk-tag ' + commBadge.tagClass + '">' + self.escapeHtml(commBadge.text) + '</strong></dd>');
    s3.push('          </div>');
    if (reuseData.category && reuseData.category.toLowerCase() !== commBadge.text.toLowerCase()) {
      s3.push('          <div class="govuk-summary-list__row">');
      s3.push('            <dt class="govuk-summary-list__key">Reusability status</dt>');
      s3.push('            <dd class="govuk-summary-list__value">' + self.escapeHtml(reuseData.category) + '</dd>');
      s3.push('          </div>');
    }
    s3.push('          <div class="govuk-summary-list__row">');
    s3.push('            <dt class="govuk-summary-list__key">Confidence</dt>');
    s3.push('            <dd class="govuk-summary-list__value"><strong class="govuk-tag ' + confTagClass + '">' + self.escapeHtml(rConfidence) + '</strong></dd>');
    s3.push('          </div>');
    s3.push('        </dl>');

    var rSummary = (comp.reuseAssessment && comp.reuseAssessment.verdict) || (comp.reuse && comp.reuse.reason) || (comp.detail && comp.detail.reusability && comp.detail.reusability.summary) || reuseData.reason;
    s3.push('        <p class="govuk-body-s" style="margin:0 0 8px; line-height:1.45; color:#0b0c0c;"><strong>Assessment summary:</strong> ' + self.escapeHtml(self.sanitizeJargon(rSummary)) + '</p>');

    if (comp.specificityGapNote) {
      s3.push('        <p class="govuk-body-s" style="margin:0 0 8px; padding:6px 8px; background:#ffffff; border-left:3px solid #d4351c; color:#0b0c0c;"><strong>Specificity classification rationale:</strong> ' + self.escapeHtml(self.sanitizeJargon(comp.specificityGapNote)) + '</p>');
    }

    var adaptationBullets = (comp.detail && comp.detail.reusability && Array.isArray(comp.detail.reusability.content)) ? comp.detail.reusability.content : [];
    var hasRulesOrConstraints = comp.reuseAssessment && (comp.reuseAssessment.rulesAndConfig || comp.reuseAssessment.constraints);
    if (adaptationBullets.length > 0 || hasRulesOrConstraints || (comp.domainSpecificity && comp.domainSpecificity.rationale)) {
      s3.push('        <div style="font-size:11px; font-weight:700; color:#505a5f; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.04em;">Reusability &amp; Adaptation Factors:</div>');
      s3.push('        <ul class="govuk-list govuk-list--bullet govuk-!-font-size-14" style="margin:0; line-height:1.4; color:#0b0c0c;">');
      if (comp.reuseAssessment && comp.reuseAssessment.rulesAndConfig) {
        s3.push('          <li><strong>Rules &amp; configuration:</strong> ' + self.escapeHtml(self.sanitizeJargon(comp.reuseAssessment.rulesAndConfig)) + '</li>');
      }
      if (comp.reuseAssessment && comp.reuseAssessment.constraints) {
        s3.push('          <li><strong>Adoption constraints:</strong> ' + self.escapeHtml(self.sanitizeJargon(comp.reuseAssessment.constraints)) + '</li>');
      }
      if (comp.domainSpecificity && comp.domainSpecificity.rationale) {
        s3.push('          <li><strong>Domain specificity:</strong> ' + self.escapeHtml(self.sanitizeJargon(comp.domainSpecificity.rationale)) + '</li>');
      }
      adaptationBullets.slice(0, 3).forEach(function(item) {
        s3.push('          <li>' + self.escapeHtml(self.sanitizeJargon(item)) + '</li>');
      });
      s3.push('        </ul>');
    }
    s3.push('      </div>');

    if (eType === 'platform') {
      s3.push('      <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #10403c; padding:8px 10px; border-radius:0; font-size:12px; line-height:1.4; color:#0b0c0c;">');
      s3.push('        <strong style="color:#10403c; display:block; margin-bottom:2px;">Candidate Composite Archetype:</strong> This platform represents a candidate composite architectural archetype that combines multiple logical technology components into a shared casework runtime. It does not assume or mandate a single physical server bundle.');
      s3.push('      </div>');
    } else if (eType === 'ltc') {
      s3.push('      <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #505a5f; padding:8px 10px; border-radius:0; font-size:12px; line-height:1.4; color:#0b0c0c;">');
      s3.push('        <strong style="color:#0b0c0c; display:block; margin-bottom:2px;">Product-Neutral Archetype:</strong> Logical Technology Components (LTCs) are product-neutral technology archetypes. Where this component appears across multiple containers on diagrams, each occurrence shows where the capability is drawn upon&mdash;not duplicate physical servers.');
      s3.push('      </div>');
    }
    var s3Summary = commBadge.text + ' · ' + rConfidence;

    // ── Section 4: Statutory Governance & Regulatory Framework ──
    var s4 = [];
    var dataStd = archDims.openDataStandard || archDims.dataStandard;
    var clockText = comp.statutoryClock || archDims.clockImpact;
    var jrText = comp.legalChallengeWindow || archDims.jrWindow;
    var retText = comp.dataRetentionClass || archDims.retention;

    s4.push('      <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #003078; border-radius:0; padding:10px 12px; margin-bottom:10px;">');
    s4.push('        <span style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#003078; display:block; margin-bottom:6px;">Statutory Basis &amp; Compliance Drivers</span>');
    s4.push('        <dl class="lgam-meta-grid">');
    s4.push('          <dt>Governing statute:</dt>');
    s4.push('          <dd>' + self.renderLegislationLink(archDims.citation) + '</dd>');
    if (archDims.duty) {
      s4.push('          <dt>Statutory duty:</dt><dd>' + self.escapeHtml(archDims.duty) + '</dd>');
    }
    if (clockText) {
      s4.push('          <dt>Statutory clock:</dt><dd>' + self.escapeHtml(clockText) + '</dd>');
    }
    if (jrText) {
      s4.push('          <dt>Legal challenge window:</dt><dd>' + self.escapeHtml(jrText) + '</dd>');
    }
    if (retText) {
      s4.push('          <dt>Retention profile:</dt><dd>' + self.escapeHtml(retText) + '</dd>');
    }
    if (dataStd) {
      s4.push('          <dt>Data standard:</dt><dd>' + self.escapeHtml(dataStd) + '</dd>');
    }
    s4.push('        </dl>');
    s4.push('      </div>');

    var hasGdpr = (/notify|dispatch|message|publicity|consult|portal_forms|inbound|pubrec|register|gdpr/i.test(comp.id || '') || (comp.groupArea && /consultation|submission|public/i.test(comp.groupArea)));
    if (hasGdpr) {
      s4.push('      <div style="background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #594d00; border-radius:0; padding:10px 12px;">');
      s4.push('        <span style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#594d00; display:block; margin-bottom:6px;">Information Governance &amp; Data Protection</span>');
      s4.push('        <dl class="lgam-meta-grid">');
      s4.push('          <dt>Governing statute:</dt>');
      s4.push('          <dd><a href="https://www.legislation.gov.uk/ukpga/2018/12/contents" target="_blank" rel="noopener noreferrer" class="govuk-link" style="color:#003078; font-weight:600;" title="Open Data Protection Act 2018 on legislation.gov.uk">Data Protection Act 2018 &amp; UK GDPR &nearr;</a></dd>');
      s4.push('          <dt>Statutory duty:</dt>');
      s4.push('          <dd>Section 35 &amp; UK GDPR Article 6(1)(e) (public task) &mdash; Mandatory personal data minimisation and PII redaction before publishing representations or dockets to public registers.</dd>');
      s4.push('          <dt>Compliance scope:</dt>');
      s4.push('          <dd>Automated OCR redaction of personal signatures, private phone numbers, and personal email addresses from consultation feedback and submitted plans.</dd>');
      s4.push('        </dl>');
      s4.push('      </div>');
    }

    // Linked first-class constraints, legislation, time limits, data standards & rules (merged from Section 8)
    var conIds = Array.isArray(comp.constraintIds) ? comp.constraintIds : [];
    var constraintsInner = (typeof self.renderComponentGoverningConstraintsInner === 'function')
      ? self.renderComponentGoverningConstraintsInner(data, comp)
      : '';
    if (constraintsInner) {
      s4.push('      <div style="margin-top:12px;">');
      s4.push(constraintsInner);
      s4.push('      </div>');
    }

    var shortStatute = String(archDims.citation || 'DMPO 2015').split('(')[0].trim();
    if (shortStatute.length > 48) shortStatute = shortStatute.substring(0, 45) + '...';
    var s4SummaryParts = [shortStatute];
    if (hasGdpr) s4SummaryParts.push('DPA 2018 / UK GDPR');
    if (conIds.length > 0) {
      s4SummaryParts.push(conIds.length + ' governing constraint' + (conIds.length === 1 ? '' : 's'));
    }
    var s4Summary = s4SummaryParts.join(' · ');

    // ── Section 5: Technical Architecture & Platform Environment ──
    var s5 = [];
    var techSummaryParts = [];
    if (comp.genericRealisation || comp.genericConfiguration || (Array.isArray(comp.realisedBy) && comp.realisedBy.length > 0)) {
      if (comp.genericRealisation) techSummaryParts.push(comp.genericRealisation);
      s5.push('      <div style="background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid #1d70b8; border-radius:0; padding:8px 10px; margin-bottom:10px;">');
      s5.push('        <span style="font-size:11px; font-weight:700; text-transform:uppercase; color:#003078; display:block; margin-bottom:6px;">Architectural Realisation Pattern</span>');
      s5.push('        <dl class="lgam-meta-grid">');
      if (comp.genericRealisation) {
        s5.push('          <dt>Generic realisation:</dt><dd>' + self.escapeHtml(comp.genericRealisation) + '</dd>');
      }
      if (comp.genericConfiguration) {
        s5.push('          <dt>Configuration levers:</dt><dd>' + self.escapeHtml(comp.genericConfiguration) + '</dd>');
      }
      if (comp.visibility) {
        s5.push('          <dt>Deployment zone:</dt><dd>' + self.escapeHtml(comp.visibility) + '</dd>');
      }
      if (Array.isArray(comp.realisedBy) && comp.realisedBy.length > 0) {
        s5.push('          <dt>Realised by:</dt><dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + comp.realisedBy.map(function(rid) {
          return self.renderEntityLinkHtml(data, rid);
        }).join('') + '</div></dd>');
      }
      s5.push('        </dl>');
      s5.push('      </div>');
    }

    if (eType === 'ltc') {
      var dictSpec = INSP_LTC_SPECS[baseId] || INSP_LTC_SPECS[comp.id] || {};
      var ltcSpec = {
        role: comp.architecturalRole || dictSpec.role || genericDef || 'Product-neutral infrastructure class supporting casework applications.',
        operating: comp.operatingProfile || dictSpec.operating || 'Platform runtime independent of specific commercial software vendor.',
        boundary: comp.boundary || dictSpec.boundary || 'Standardized infrastructure layer shared across local government services.',
        platform: comp.platformEnvironment || dictSpec.platform || ((comp.id === 'map_server' || comp.id === 'spatial_database' || comp.id === 'geoprocessing_engine') ? 'Part of Geospatial platform (gis) alongside Map server and Spatial database.' : null)
      };
      if (ltcSpec.role && techSummaryParts.length === 0) techSummaryParts.push(comp.architecturalRole || 'Logical technology runtime');

      s5.push('      <div class="tab6-card__tech-spec" style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #505a5f; padding:10px 12px; border-radius:0; margin-bottom:10px;">');
      s5.push('        <span class="tab6-tech-spec-heading" style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#505a5f; display:block; margin-bottom:6px;">Component Technical Profile</span>');
      s5.push('        <dl class="lgam-meta-grid">');
      s5.push('          <dt>Architectural role:</dt><dd>' + self.escapeHtml(ltcSpec.role) + '</dd>');
      s5.push('          <dt>Operating profile:</dt><dd>' + self.escapeHtml(self.sanitizeJargon(ltcSpec.operating)) + '</dd>');
      s5.push('          <dt>Boundary:</dt><dd>' + self.escapeHtml(ltcSpec.boundary) + '</dd>');
      if (ltcSpec.platform) {
        s5.push('          <dt>Platform environment:</dt><dd>' + self.escapeHtml(ltcSpec.platform) + '</dd>');
      }
      s5.push('        </dl>');
      s5.push('      </div>');

      var suppliedServices = INSP_LTC_SUPPLIED_SERVICES[baseId] || INSP_LTC_SUPPLIED_SERVICES[comp.id] || [];
      if (suppliedServices.length > 0) {
        techSummaryParts.push(suppliedServices.length + ' supplied service' + (suppliedServices.length === 1 ? '' : 's'));
        s5.push('      <div style="font-size:11px; font-weight:700; color:#4c2c92; margin:8px 0 6px;">Supplies platform services:</div>');
        suppliedServices.forEach(function(svc) {
          s5.push('      <details class="lgam-entity-card" style="margin-bottom:8px; border-radius:0;">');
          s5.push('        <summary class="lgam-entity-card__summary">');
          s5.push('          <div class="lgam-entity-card__anchor lgam-entity-card__anchor--svc">SVC</div>');
          s5.push('          <div class="lgam-entity-card__content">');
          s5.push('            <div class="lgam-entity-card__meta">');
          s5.push('              <span class="lgam-entity-card__category-tag lgam-entity-card__category-tag--svc">Platform service</span>');
          s5.push('            </div>');
          s5.push('            <h5 class="lgam-entity-card__title"><span>' + self.escapeHtml(svc.title) + '</span><span class="lgam-entity-card__chevron">&#9656;</span></h5>');
          s5.push('            <p class="lgam-entity-card__desc">' + self.escapeHtml(svc.desc) + '</p>');
          s5.push('            <div class="lgam-entity-card__footer"><span class="lgam-entity-card__tag">Supplied by: ' + self.escapeHtml(genericTitle) + '</span></div>');
          s5.push('          </div>');
          s5.push('        </summary>');
          s5.push('        <div class="lgam-entity-card__details">');
          s5.push('          <dl class="lgam-meta-grid">');
          if (Array.isArray(svc.metaRows)) {
            svc.metaRows.forEach(function(row) {
              s5.push('            <dt>' + self.escapeHtml(row.dt) + '</dt><dd>' + self.escapeHtml(row.dd) + '</dd>');
            });
          }
          s5.push('          </dl>');
          s5.push('        </div>');
          s5.push('      </details>');
        });
      }

      var supportedLacs = self.getLacsForLtc(data, comp.id);
      if (supportedLacs.length > 0) {
        s5.push('      <div style="margin-top:8px; padding-top:8px; border-top:1px solid #b1b4b6;">');
        s5.push('        <strong style="font-size:11px; color:#003078; display:block; margin-bottom:4px;">Supports application components:</strong>');
        s5.push('        <div style="display:flex; flex-wrap:wrap; gap:4px;">');
        supportedLacs.forEach(function(lacComp) {
          s5.push('          ' + self.renderEntityLinkHtml(data, lacComp.id, { kind: 'lac', label: lacComp.label }));
        });
        s5.push('        </div>');
        s5.push('      </div>');
      }
    } else if (eType === 'platform') {
      techSummaryParts.push('Composite platform archetype');
      s5.push('      <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #10403c; padding:10px 12px; border-radius:0; margin-bottom:10px;">');
      s5.push('        <span style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#10403c; display:block; margin-bottom:6px;">Composite Runtime Profile</span>');
      s5.push('        <dl class="lgam-meta-grid">');
      s5.push('          <dt>Platform concept:</dt><dd>' + self.escapeHtml(genericDef || 'Candidate composite architectural archetype combining multiple technology components.') + '</dd>');
      var combines = Array.isArray(comp.combines) ? comp.combines : (comp.id === 'gis' ? ['spatial_database', 'map_server', 'geoprocessing_engine'] : (comp.id === 'integration_platform' ? ['api_gateway', 'data_pipeline', 'event_broker'] : []));
      if (combines.length > 0) {
        s5.push('          <dt>Combines components:</dt>');
        s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + combines.map(function(cid) {
          return self.renderEntityLinkHtml(data, cid, { kind: 'ltc' });
        }).join('') + '</div></dd>');
      }
      var platSupplies = Array.isArray(comp.supplies) ? comp.supplies : (comp.id === 'gis' ? ['spatial_query', 'map_rendering'] : (comp.id === 'integration_platform' ? ['rate_limited_api_ingestion', 'open_data_syndication_service'] : []));
      if (platSupplies.length > 0) {
        s5.push('          <dt>Supplies services:</dt>');
        s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + platSupplies.map(function(sid) {
          return self.renderEntityLinkHtml(data, sid, { kind: 'platformService' });
        }).join('') + '</div></dd>');
      }
      var hostedLacsMap = {};
      platSupplies.forEach(function(sid) {
        var consumers = self.getLacsForPlatformService(data, sid);
        consumers.forEach(function(cLac) { hostedLacsMap[cLac.id] = cLac; });
      });
      var compList = Array.isArray(data.components) ? data.components : [];
      if (comp.id === 'gis') {
        ['portal_spatial', 'cms_assess', 'pubrec_spatial'].forEach(function(cid) {
          var cObj = compList.find(function(x) { return x.id === cid; });
          if (cObj) hostedLacsMap[cObj.id] = cObj;
        });
      } else if (comp.id === 'integration_platform') {
        ['portal_fees', 'cms_reg', 'cms_notice', 'pubrec_register'].forEach(function(cid) {
          var cObj = compList.find(function(x) { return x.id === cid; });
          if (cObj) hostedLacsMap[cObj.id] = cObj;
        });
      }
      var hostedLacs = Object.keys(hostedLacsMap).map(function(k) { return hostedLacsMap[k]; });
      if (hostedLacs.length > 0) {
        s5.push('          <dt>Hosts applications:</dt>');
        s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + hostedLacs.map(function(hLac) {
          return self.renderEntityLinkHtml(data, hLac.id, { kind: 'lac', label: hLac.label });
        }).join('') + '</div></dd>');
      }
      s5.push('        </dl>');
      s5.push('      </div>');
    } else if (eType === 'platformService') {
      var suppliers = self.getSuppliersForPlatformService(data, comp.id);
      var psConsumers = self.getLacsForPlatformService(data, comp.id);
      techSummaryParts.push(suppliers.length + ' supplier · ' + psConsumers.length + ' consumer' + (psConsumers.length === 1 ? '' : 's'));
      s5.push('      <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #1d70b8; padding:10px 12px; border-radius:0; margin-bottom:10px;">');
      s5.push('        <span style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#003078; display:block; margin-bottom:6px;">Platform Service Specification</span>');
      s5.push('        <dl class="lgam-meta-grid">');
      if (suppliers.length > 0) {
        s5.push('          <dt>Supplied by:</dt>');
        s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + suppliers.map(function(sp) {
          return self.renderEntityLinkHtml(data, sp.id, { label: sp.label });
        }).join('') + '</div></dd>');
      }
      if (psConsumers.length > 0) {
        s5.push('          <dt>Used by applications:</dt>');
        s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + psConsumers.map(function(cLac) {
          return self.renderEntityLinkHtml(data, cLac.id, { kind: 'lac', label: cLac.label });
        }).join('') + '</div></dd>');
      }
      s5.push('        </dl>');
      s5.push('      </div>');
    } else if (eType === 'referenceData') {
      var paramLacs = self.getLacsForReferenceData(data, comp.id);
      techSummaryParts.push('Parameterises ' + paramLacs.length + ' component' + (paramLacs.length === 1 ? '' : 's'));
      s5.push('      <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #b58900; padding:10px 12px; border-radius:0; margin-bottom:10px;">');
      s5.push('        <span style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#594d00; display:block; margin-bottom:6px;">Domain Configuration &amp; Rules</span>');
      s5.push('        <dl class="lgam-meta-grid">');
      if (comp.governedBy) {
        s5.push('          <dt>Governing statute:</dt><dd>' + self.renderLegislationLink(comp.governedBy) + '</dd>');
      }
      if (paramLacs.length > 0) {
        s5.push('          <dt>Parameterises:</dt>');
        s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + paramLacs.map(function(lacComp) {
          return self.renderEntityLinkHtml(data, lacComp.id, { kind: 'lac', label: lacComp.label });
        }).join('') + '</div></dd>');
      }
      s5.push('        </dl>');
      s5.push('      </div>');
    } else {
      // LAC or Business Function technical deployment stack
      var deployedLtc = Array.isArray(comp.deployedOnto) ? comp.deployedOnto : [];
      var usedServices = Array.isArray(comp.usesPlatformServices) ? comp.usesPlatformServices : [];
      var paramRefs = Array.isArray(comp.parameterisedBy) ? comp.parameterisedBy : [];
      if (deployedLtc.length > 0 || usedServices.length > 0) {
        techSummaryParts.push(deployedLtc.length + ' LTC' + (deployedLtc.length === 1 ? '' : 's') + ' · ' + usedServices.length + ' platform service' + (usedServices.length === 1 ? '' : 's'));
        s5.push('      <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #1d70b8; padding:10px 12px; border-radius:0; margin-bottom:10px;">');
        s5.push('        <span style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#003078; display:block; margin-bottom:6px;">Deployment Dependencies &amp; Enabling Services</span>');
        s5.push('        <dl class="lgam-meta-grid">');
        if (deployedLtc.length > 0) {
          s5.push('          <dt>Deployed onto:</dt>');
          s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + deployedLtc.map(function(ltcId) {
            return self.renderEntityLinkHtml(data, ltcId, { kind: 'ltc' });
          }).join('') + '</div></dd>');
        }
        if (usedServices.length > 0) {
          s5.push('          <dt>Uses services:</dt>');
          s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + usedServices.map(function(svcId) {
            return self.renderEntityLinkHtml(data, svcId, { kind: 'platformService' });
          }).join('') + '</div></dd>');
        }
        if (paramRefs.length > 0) {
          s5.push('          <dt>Parameterised by:</dt>');
          s5.push('          <dd><div style="display:flex; flex-wrap:wrap; gap:4px;">' + paramRefs.map(function(refId) {
            return self.renderEntityLinkHtml(data, refId, { kind: 'referenceData' });
          }).join('') + '</div></dd>');
        }
        s5.push('        </dl>');
        s5.push('      </div>');
      }

      if (deployedLtc.length > 0) {
        s5.push('      <div style="font-size:11px; font-weight:700; color:#505a5f; margin:8px 0 6px;">Hosting platform infrastructure:</div>');
        deployedLtc.forEach(function(ltcId) {
          var cleanLtcId = ltcId.replace(/^ltc_/, '');
          var ltcSpec = INSP_LTC_SPECS[cleanLtcId] || INSP_LTC_SPECS[ltcId];
          var ltcComp = self.findComponent(data, ltcId);
          var ltcName = self.formatEntityTitle(data, ltcId);
          var ltcRole = (ltcComp && ltcComp.architecturalRole) || (ltcSpec && ltcSpec.role) || (ltcComp && ltcComp.genericAbility) || '';
          var ltcOperating = (ltcComp && ltcComp.operatingProfile) || (ltcSpec && ltcSpec.operating) || '';
          var ltcBoundary = (ltcComp && ltcComp.boundary) || (ltcSpec && ltcSpec.boundary) || '';

          s5.push('      <div class="lgam-entity-card" style="margin-bottom:8px; border:1px solid #b1b4b6; border-left:4px solid #505a5f; background:#ffffff; padding:8px 10px; border-radius:0;">');
          s5.push('        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">');
          s5.push('          <span class="tab6-kind-pill tab6-kind-pill--ltc" style="border-radius:0;">Logical Technology Component</span>');
          s5.push('          <button type="button" class="tab6-sys-pill tab6-sys-pill--clickable" style="border-radius:0; font-size:10px; padding:2px 6px;" onclick="' + self.makeNavigateOnClick(ltcId) + '">Inspect LTC &rarr;</button>');
          s5.push('        </div>');
          s5.push('        <h5 style="margin:0 0 4px; font-size:13px; font-weight:700; color:#0b0c0c;">' + self.escapeHtml(ltcName) + '</h5>');
          if (ltcRole) {
            s5.push('        <p style="margin:0 0 6px; font-size:12px; line-height:1.4; color:#505a5f;">' + self.escapeHtml(ltcRole) + '</p>');
          }
          if (ltcOperating || ltcBoundary) {
            s5.push('        <dl class="lgam-meta-grid" style="font-size:11px;">');
            if (ltcOperating) s5.push('          <dt>Operating profile:</dt><dd>' + self.escapeHtml(self.sanitizeJargon(ltcOperating)) + '</dd>');
            if (ltcBoundary) s5.push('          <dt>Boundary:</dt><dd>' + self.escapeHtml(ltcBoundary) + '</dd>');
            s5.push('        </dl>');
          }
          s5.push('      </div>');
        });
      }

      if (usedServices.length > 0) {
        s5.push('      <div style="font-size:11px; font-weight:700; color:#4c2c92; margin:8px 0 6px;">Enabling platform services consumed:</div>');
        usedServices.forEach(function(svcId) {
          var svcName = self.formatEntityTitle(data, svcId);
          var svcSuppliers = self.getSuppliersForPlatformService(data, svcId);
          var supplierName = svcSuppliers.length > 0 ? svcSuppliers[0].label : 'Corporate platform';

          s5.push('      <div class="lgam-entity-card" style="margin-bottom:8px; border:1px solid #b1b4b6; border-left:4px solid #4c2c92; background:#ffffff; padding:8px 10px; border-radius:0;">');
          s5.push('        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">');
          s5.push('          <span class="lgam-entity-card__category-tag lgam-entity-card__category-tag--svc">Platform service</span>');
          s5.push('          <button type="button" class="tab6-svc-pill" style="border-radius:0; font-size:10px; padding:2px 6px;" onclick="' + self.makeNavigateOnClick(svcId) + '">Inspect Service &rarr;</button>');
          s5.push('        </div>');
          s5.push('        <h5 style="margin:0 0 4px; font-size:13px; font-weight:700; color:#0b0c0c;">' + self.escapeHtml(svcName) + '</h5>');
          s5.push('        <div style="font-size:11.5px; color:#505a5f;">Supplied by: <strong>' + self.escapeHtml(supplierName) + '</strong></div>');
          s5.push('      </div>');
        });
      }
    }

    // Current market landscape & evidenced friction points live in Section 5
    var landscapeSummary = (comp.currentLandscape && comp.currentLandscape.summary) || (comp.detail && comp.detail.landscape && comp.detail.landscape.summary) || 'Market options include monolithic legacy suites and emerging modular platforms.';
    var landscapeConf = (comp.currentLandscape && comp.currentLandscape.confidence) || 'High confidence';

    s5.push('      <div style="margin-top:8px; margin-bottom:10px; background:#f3f2f1; border:1px solid #b1b4b6; padding:8px 10px; border-radius:0;">');
    s5.push('        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px; flex-wrap:wrap;">');
    s5.push('          <span style="font-size:11px; font-weight:700; color:#505a5f;">Current market landscape:</span>');
    s5.push('          <strong class="govuk-tag govuk-tag--blue" style="margin-bottom:0; border-radius:0;">' + self.escapeHtml(landscapeConf) + '</strong>');
    s5.push('        </div>');
    s5.push('        <p class="govuk-body-s" style="margin:0; font-size:12px; line-height:1.45; color:#0b0c0c;">' + self.escapeHtml(landscapeSummary) + '</p>');
    s5.push('      </div>');

    var painPoints = Array.isArray(comp.painPoints) ? comp.painPoints.slice() : [];
    if (painPoints.length === 0 && comp.detail && comp.detail.constraints && Array.isArray(comp.detail.constraints.items)) {
      comp.detail.constraints.items.forEach(function(cItem) {
        var trimmed = String(cItem || '').trim();
        if (/^Pain point:/i.test(trimmed)) {
          painPoints.push(trimmed.replace(/^Pain point:\s*/i, ''));
        }
      });
    }
    if (painPoints.length > 0) {
      s5.push('      <div class="insp-pain-box" style="margin-top:8px; background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #d4351c; padding:8px 12px; border-radius:0;">');
      s5.push('        <div class="insp-pain-title" style="font-weight:700; font-size:11.5px; color:#942514; margin-bottom:4px;">Evidenced research finding / friction point</div>');
      s5.push('        <ul class="govuk-list govuk-list--bullet govuk-!-font-size-14" style="margin:0; line-height:1.4; color:#0b0c0c;">');
      painPoints.forEach(function(pp) {
        s5.push('          <li>' + self.escapeHtml(pp) + '</li>');
      });
      s5.push('        </ul>');
      s5.push('      </div>');
    }
    var s5Summary = techSummaryParts.filter(Boolean).join(' · ') || 'Realisation pattern & platform stack';

    // ── Section 6: Material Information & Legal Contracts (incl. SP7 EX-01..EX-12) ──
    var s6 = [];
    var domainObjs = comp.domainObjects || (comp.materialInformation && comp.materialInformation.domainObjects) || ['Application', 'Site'];
    s6.push('      <div style="font-size:11px; font-weight:700; color:#505a5f; margin-bottom:4px;">Conceptual domain entities:</div>');
    s6.push('      <div class="insp-erd-chips-row" style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:12px;">');
    domainObjs.forEach(function(dObj) {
      s6.push('        <span class="tab6-domain-chip" style="border-radius:0; font-size:11px; padding:2px 8px; font-weight:700; background:#dbeeff; color:#003078; border-color:#1d70b8;">&bull; ' + self.escapeHtml(dObj) + '</span>');
    });
    s6.push('      </div>');

    var records = (comp.materialInformation && Array.isArray(comp.materialInformation.records)) ? comp.materialInformation.records.slice() : [];
    if (records.length === 0 && comp.dataContract) {
      var inList = comp.dataContract.consumes || [];
      var outList = comp.dataContract.produces || [];
      inList.forEach(function(r) { records.push({ direction: 'uses', record: r, standard: 'National Planning Data Schema' }); });
      outList.forEach(function(r) { records.push({ direction: 'produces', record: r, standard: 'ODP Schema v2.1' }); });
    }

    var outRecCount = 0;
    var inRecCount = 0;
    if (records.length > 0) {
      s6.push('      <div style="font-size:11px; font-weight:700; color:#505a5f; margin-bottom:6px;">Authoritative records &amp; information contracts:</div>');
      s6.push('      <div class="contract-list" style="margin-bottom:12px; display:flex; flex-direction:column; gap:6px;">');
      records.forEach(function(rec) {
        var sanitizedRecord = self.sanitizeJargon(rec.record);
        var knownEntity = INSP_DATA_ENTITIES[sanitizedRecord] || INSP_DATA_ENTITIES[rec.record] || null;

        var isUses = rec.direction === 'uses' || rec.direction === 'reads';
        var isExchange = rec.direction === 'exchanges';
        if (isUses) inRecCount++;
        else outRecCount++;

        var badgeClass = isUses ? 'contract-badge--reads' : 'contract-badge--produces';
        var badgeText = isUses ? '&larr; Consumes / reads' : (isExchange ? '&harr; Exchanges' : '&rarr; Produces');

        s6.push('        <div class="contract-row" style="border:1px solid #b1b4b6; border-left:4px solid ' + (isUses ? '#1d70b8' : '#00703c') + '; border-radius:0; padding:8px 10px; background:#ffffff;">');
        s6.push('          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; flex-wrap:wrap; gap:4px;">');
        s6.push('            <span class="contract-badge ' + badgeClass + '">' + badgeText + '</span>');
        if (knownEntity && knownEntity.categoryTag) {
          s6.push('            <span class="lgam-entity-card__category-tag lgam-entity-card__category-tag--data">' + self.escapeHtml(knownEntity.categoryTag) + '</span>');
        }
        s6.push('          </div>');
        s6.push('          <div style="font-size:12.5px; font-weight:700; color:#0b0c0c; margin-bottom:4px;">' + self.escapeHtml(sanitizedRecord) + '</div>');

        if (knownEntity && Array.isArray(knownEntity.metaRows)) {
          s6.push('          <dl class="lgam-meta-grid" style="margin-top:6px; padding-top:4px; border-top:1px solid #e2e4e5;">');
          knownEntity.metaRows.forEach(function(row) {
            s6.push('            <dt>' + self.escapeHtml(row.dt) + '</dt>');
            if (row.url) {
              s6.push('            <dd><a href="' + self.escapeHtml(row.url) + '" target="_blank" rel="noopener noreferrer" class="govuk-link" style="color:#003078;">' + self.escapeHtml(row.dd) + ' &nearr;</a></dd>');
            } else {
              s6.push('            <dd>' + self.escapeHtml(row.dd) + '</dd>');
            }
          });
          s6.push('          </dl>');
        } else if (rec.standard || rec.basis) {
          s6.push('          <dl class="lgam-meta-grid" style="margin-top:6px; padding-top:4px; border-top:1px solid #e2e4e5;">');
          if (rec.standard) {
            s6.push('            <dt>Information standard:</dt><dd>' + self.escapeHtml(rec.standard) + '</dd>');
          }
          if (rec.basis) {
            s6.push('            <dt>Statutory basis:</dt><dd>' + self.renderLegislationLink(rec.basis) + '</dd>');
          }
          s6.push('          </dl>');
        }
        s6.push('        </div>');
      });
      s6.push('      </div>');
    }

    // Linked SP7 Information Exchanges (EX-01..EX-12)
    var compExIds = Array.isArray(comp.exchangeIds) ? comp.exchangeIds : [];
    var allExchanges = Array.isArray(data.informationExchanges) ? data.informationExchanges : [];
    var matchedExchanges = allExchanges.filter(function(ex) {
      if (compExIds.indexOf(ex.id) !== -1) return true;
      if (Array.isArray(ex.functionIds) && ex.functionIds.indexOf(comp.id) !== -1) return true;
      if (Array.isArray(ex.componentLinks) && ex.componentLinks.some(function(lnk) { return lnk && lnk.componentId === comp.id; })) return true;
      return false;
    });
    if (matchedExchanges.length > 0) {
      var allConsForEx = Array.isArray(data.constraints) ? data.constraints : [];
      s6.push('      <div style="font-size:11px; font-weight:700; color:#10403c; margin:6px 0;">Boundary information exchanges (' + matchedExchanges.length + '):</div>');
      s6.push('      <div style="display:flex; flex-direction:column; gap:6px;">');
      matchedExchanges.forEach(function(ex) {
        var roleObj = Array.isArray(ex.componentLinks) ? ex.componentLinks.find(function(lnk) { return lnk && lnk.componentId === comp.id; }) : null;
        var stdObj = ex.dataStandardId ? allConsForEx.find(function(c) { return c.id === ex.dataStandardId; }) : null;
        var stdLabel = stdObj ? (stdObj.shortLabel || stdObj.title) : '';
        var formatBadge = ex.format || stdLabel || 'Boundary exchange';
        s6.push('        <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #10403c; border-radius:0; padding:8px 10px;">');
        s6.push('          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px; flex-wrap:wrap;">');
        s6.push('            <strong style="font-size:12.5px; color:#0b0c0c;">' + self.escapeHtml(ex.title) + '</strong>');
        if (roleObj && roleObj.role) {
          s6.push('            <span class="dm-rel-verb">' + self.escapeHtml(roleObj.role) + '</span>');
        }
        s6.push('          </div>');
        if (ex.description) {
          s6.push('          <p class="govuk-body-s" style="margin:0 0 6px; font-size:12px; color:#505a5f; line-height:1.4;">' + self.escapeHtml(self.sanitizeJargon(ex.description)) + '</p>');
        }
        s6.push('          <dl class="lgam-meta-grid" style="font-size:11px;">');
        if (ex.source && ex.target) {
          var cleanSrc = String(ex.source).replace(/\s*\([a-z0-9_]+(?:\s*\/\s*[a-z0-9_]+)*\)$/, '');
          var cleanTgt = String(ex.target).replace(/\s*\([a-z0-9_]+(?:\s*\/\s*[a-z0-9_]+)*\)$/, '');
          s6.push('            <dt>Boundary flow:</dt><dd>' + self.escapeHtml(cleanSrc) + ' &rarr; ' + self.escapeHtml(cleanTgt) + '</dd>');
        }
        s6.push('            <dt>Format / standard:</dt><dd>' + self.escapeHtml(formatBadge) + (stdLabel && ex.format ? ' (' + self.escapeHtml(stdLabel) + ')' : '') + '</dd>');
        s6.push('          </dl>');
        s6.push('        </div>');
      });
      s6.push('      </div>');
    } else if (compExIds.length > 0) {
      s6.push('      <div style="font-size:11px; font-weight:700; color:#10403c; margin:6px 0;">Boundary information exchanges:</div>');
      s6.push('      <div style="display:flex; flex-wrap:wrap; gap:4px;">' + compExIds.map(function(exId) {
        var foundEx = allExchanges.find(function(x) { return x.id === exId; });
        var exLabel = foundEx ? foundEx.title : exId;
        return '<strong class="govuk-tag govuk-tag--turquoise" style="margin-bottom:0; border-radius:0;">' + self.escapeHtml(exLabel) + '</strong>';
      }).join('') + '</div>');
    }
    var sp7Total = matchedExchanges.length || compExIds.length;
    var s6Summary = outRecCount + ' outbound · ' + inRecCount + ' inbound contracts · ' + sp7Total + ' boundary exchange' + (sp7Total === 1 ? '' : 's');

    // ── Section 7: Bidirectional Traceability & Connections ──
    var s7 = [];
    var conns = self.getComponentConnections(data, comp.id);
    s7.push('      <p class="govuk-body-s" style="margin:0 0 8px; font-size:12px; color:#505a5f;">Click any connected component to traverse the reference model graph:</p>');
    s7.push('      <div class="fw-connections-block" style="display:flex; flex-direction:column; gap:6px;">');

    if (conns.inbound.length > 0) {
      s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
      s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#003078; font-size:11px;">&larr; Receives from:</span>');
      s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
      conns.inbound.forEach(function(c) {
        var inNote = c.note ? self.sanitizeJargon(c.note) : '';
        s7.push('            ' + self.renderEntityLinkHtml(data, c.id, { label: c.label, verb: inNote || '', title: 'Inspect ' + c.label }));
      });
      s7.push('          </div>');
      s7.push('        </div>');
    }

    if (conns.outbound.length > 0) {
      s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
      s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#005a30; font-size:11px;">&rarr; Flows to:</span>');
      s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
      conns.outbound.forEach(function(c) {
        var outNote = c.note ? self.sanitizeJargon(c.note) : '';
        s7.push('            ' + self.renderEntityLinkHtml(data, c.id, { label: c.label, verb: outNote || '', title: 'Inspect ' + c.label }));
      });
      s7.push('          </div>');
      s7.push('        </div>');
    }

    if (eType === 'lac' || eType === 'function') {
      if (eType === 'function' && Array.isArray(comp.servedByLacs) && comp.servedByLacs.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#003078; font-size:11px;">Served by LACs:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        comp.servedByLacs.forEach(function(lid) {
          s7.push('            ' + self.renderEntityLinkHtml(data, lid, { kind: 'lac' }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
      var depLtc = Array.isArray(comp.deployedOnto) ? comp.deployedOnto : [];
      if (depLtc.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#505a5f; font-size:11px;">Deployed onto:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        depLtc.forEach(function(lid) {
          s7.push('            ' + self.renderEntityLinkHtml(data, lid, { kind: 'ltc' }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
      var useSvc = Array.isArray(comp.usesPlatformServices) ? comp.usesPlatformServices : [];
      if (useSvc.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#4c2c92; font-size:11px;">Uses services:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        useSvc.forEach(function(sid) {
          s7.push('            ' + self.renderEntityLinkHtml(data, sid, { kind: 'platformService' }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
    } else if (eType === 'ltc') {
      var suppLacs = self.getLacsForLtc(data, comp.id);
      if (suppLacs.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#003078; font-size:11px;">Supports LACs:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        suppLacs.forEach(function(lc) {
          s7.push('            ' + self.renderEntityLinkHtml(data, lc.id, { kind: 'lac', label: lc.label }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
      var suppSvc = Array.isArray(comp.supplies) ? comp.supplies : [];
      if (suppSvc.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#4c2c92; font-size:11px;">Supplies:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        suppSvc.forEach(function(sid) {
          s7.push('            ' + self.renderEntityLinkHtml(data, sid, { kind: 'platformService' }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
    } else if (eType === 'platform') {
      var comb = Array.isArray(comp.combines) ? comp.combines : (comp.id === 'gis' ? ['spatial_database', 'map_server', 'geoprocessing_engine'] : (comp.id === 'integration_platform' ? ['api_gateway', 'data_pipeline', 'event_broker'] : []));
      if (comb.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#10403c; font-size:11px;">Combines:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        comb.forEach(function(cid) {
          s7.push('            ' + self.renderEntityLinkHtml(data, cid, { kind: 'ltc' }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
      var pSup = Array.isArray(comp.supplies) ? comp.supplies : (comp.id === 'gis' ? ['spatial_query', 'map_rendering'] : (comp.id === 'integration_platform' ? ['rate_limited_api_ingestion', 'open_data_syndication_service'] : []));
      if (pSup.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#4c2c92; font-size:11px;">Supplies:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        pSup.forEach(function(sid) {
          s7.push('            ' + self.renderEntityLinkHtml(data, sid, { kind: 'platformService' }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
    } else if (eType === 'platformService') {
      var pSuppliers = self.getSuppliersForPlatformService(data, comp.id);
      if (pSuppliers.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#505a5f; font-size:11px;">Supplied by:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        pSuppliers.forEach(function(sp) {
          s7.push('            ' + self.renderEntityLinkHtml(data, sp.id, { label: sp.label }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
      var pConsumers = self.getLacsForPlatformService(data, comp.id);
      if (pConsumers.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#003078; font-size:11px;">Used by:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        pConsumers.forEach(function(cs) {
          s7.push('            ' + self.renderEntityLinkHtml(data, cs.id, { kind: 'lac', label: cs.label }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
    } else if (eType === 'referenceData') {
      var rConsumers = self.getLacsForReferenceData(data, comp.id);
      if (rConsumers.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#594d00; font-size:11px;">Parameterises:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        rConsumers.forEach(function(rc) {
          s7.push('            ' + self.renderEntityLinkHtml(data, rc.id, { kind: 'lac', label: rc.label }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
    } else if (eType === 'valueStreamStage') {
      var vLacs = self.getLacsForStage(data, comp.stage !== undefined ? comp.stage : 1);
      if (vLacs.length > 0) {
        s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
        s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#003078; font-size:11px;">Realised by:</span>');
        s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
        vLacs.forEach(function(vl) {
          s7.push('            ' + self.renderEntityLinkHtml(data, vl.id, { kind: 'lac', label: vl.label }));
        });
        s7.push('          </div>');
        s7.push('        </div>');
      }
    }

    s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
    s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#594d00; font-size:11px;">Value stream:</span>');
    s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
    if (eType === 'lac') {
      self.getEnabledStagesForLac(comp, data).forEach(function(es) {
        s7.push('            <span class="fw-conn-chip fw-conn-chip--stage" style="border-radius:0;">' + self.escapeHtml(es.name) + '</span>');
      });
    } else if (eType === 'referenceData') {
      self.getStagesForReferenceData(comp).forEach(function(rs) {
        s7.push('            <span class="fw-conn-chip fw-conn-chip--stage" style="border-radius:0;">' + self.escapeHtml(rs) + '</span>');
      });
    } else if (eType === 'valueStreamStage' || eType === 'function') {
      var vInfo = self.getValueStreamStageInfo(comp, data);
      s7.push('            <span class="fw-conn-chip fw-conn-chip--stage" style="border-radius:0;">' + self.escapeHtml(vInfo.name) + ' (Active Milestone)</span>');
    } else {
      s7.push('            <span class="fw-conn-chip fw-conn-chip--stage" style="border-radius:0;">Stages 1&ndash;6 (Cross-cutting infrastructure)</span>');
    }
    s7.push('          </div>');
    s7.push('        </div>');

    if (conns.uses.length > 0 || conns.usedBy.length > 0) {
      s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
      s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#4c2c92; font-size:11px;">Capabilities:</span>');
      s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
      conns.uses.forEach(function(c) {
        s7.push('            ' + self.renderEntityLinkHtml(data, c.id, { label: c.label, verb: 'uses', title: 'Uses capability: ' + c.label }));
      });
      conns.usedBy.forEach(function(c) {
        s7.push('            ' + self.renderEntityLinkHtml(data, c.id, { label: c.label, verb: 'used by', title: 'Used by: ' + c.label }));
      });
      s7.push('          </div>');
      s7.push('        </div>');
    }

    if (conns.external.length > 0) {
      s7.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
      s7.push('          <span class="fw-conn-label" style="min-width:115px; font-weight:700; color:#505a5f; font-size:11px;">External actors:</span>');
      s7.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
      conns.external.forEach(function(c) {
        var cleanExtLabel = self.sanitizeJargon(c.label);
        s7.push('            <span class="fw-conn-actor-pill" style="border-radius:0;" title="External participant: ' + self.escapeHtml(cleanExtLabel) + '">' + self.escapeHtml(cleanExtLabel) + '</span>');
      });
      s7.push('          </div>');
      s7.push('        </div>');
    }
    s7.push('      </div>');

    var inTotal = conns.inbound.length + conns.usedBy.length;
    var outTotal = conns.outbound.length + conns.uses.length;
    var s7Summary = inTotal + ' inbound · ' + outTotal + ' outbound relationships' + (conns.external.length ? (' · ' + conns.external.length + ' external') : '');

    // ── Assemble Native 6-Section GOV.UK Accordion (Sections 2-7) ──
    html.push('  <div class="govuk-accordion govuk-!-margin-top-3" data-module="govuk-accordion" id="' + self.escapeHtml(accId) + '">');
    html.push(self.renderAccordionSection(accId, 1, 'Casework context &amp; value stream stage', s2Summary, s2.join('\n'), true));
    html.push(self.renderAccordionSection(accId, 2, 'Reusability &amp; archetype assessment', s3Summary, s3.join('\n'), false));
    html.push(self.renderAccordionSection(accId, 3, 'Statutory governance, standards &amp; constraints', s4Summary, s4.join('\n'), false));
    html.push(self.renderAccordionSection(accId, 4, 'Technical architecture &amp; platform environment', s5Summary, s5.join('\n'), false));
    html.push(self.renderAccordionSection(accId, 5, 'Material information &amp; exchanges', s6Summary, s6.join('\n'), false));
    html.push(self.renderAccordionSection(accId, 6, 'Bidirectional traceability &amp; connections', s7Summary, s7.join('\n'), false));
    html.push('  </div>');

    html.push('</div>');
    return html.join('\n');
  };

  DiagramRenderer.prototype.renderOccurrencesBlock = function(data, comp, occurrences, reuseData, stageNames, spurNames) {
    var self = this;
    var out = [];
    out.push('      <div style="font-size:11px; font-weight:700; color:#505a5f; margin:8px 0 6px;">Occurrences in value stream:</div>');
    out.push('      <div class="insp-occurrences-list" style="display:flex; flex-direction:column; gap:8px; margin-bottom:4px;">');
    occurrences.forEach(function(occ) {
      var occHeading = '';
      if (occ.stage !== undefined && stageNames[occ.stage]) {
        occHeading = occ.stageName || stageNames[occ.stage];
      } else if (occ.branch && spurNames[occ.branch]) {
        occHeading = spurNames[occ.branch];
      } else if (occ.stageName) {
        occHeading = occ.stageName;
      } else {
        occHeading = 'Casework occurrence';
      }
      var occTitle = occ.title || comp.label || '';
      var occContext = occ.context || occ.purpose || 'Active casework execution.';
      var headingDisplay = (occTitle && occHeading && occTitle !== occHeading && occHeading.indexOf(occTitle) === -1)
        ? (occHeading + ' &ndash; ' + occTitle)
        : occHeading;

      var occTagClass = reuseData.badgeClass === 'tab6-scope-badge--common' ? 'govuk-tag--green'
        : (reuseData.badgeClass === 'tab6-scope-badge--impl' ? 'govuk-tag--turquoise'
        : (reuseData.badgeClass === 'tab6-scope-badge--domain' ? 'govuk-tag--orange'
        : 'govuk-tag--blue'));

      out.push('        <div class="insp-occurrence-card" style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #1d70b8; border-radius:0; padding:8px 10px; font-size:12px;">');
      out.push('          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; gap:6px; flex-wrap:wrap;">');
      out.push('            <span style="font-weight:700; color:#0b0c0c;">' + self.escapeHtml(headingDisplay) + '</span>');
      out.push('            <strong class="govuk-tag ' + occTagClass + '" style="margin-bottom:0; font-size:12px; padding:2px 7px; text-transform:none; letter-spacing:0; max-width:none;">' + self.escapeHtml(occ.reusableScope || reuseData.category) + '</strong>');
      out.push('          </div>');
      out.push('          <div style="color:#0b0c0c; margin-bottom:6px; line-height:1.4;">' + self.escapeHtml(self.sanitizeJargon(occContext)) + '</div>');

      var hasCreates = Array.isArray(occ.creates) && occ.creates.length > 0;
      var hasReads = Array.isArray(occ.reads) && occ.reads.length > 0;
      var hasRefData = Array.isArray(occ.referenceData) && occ.referenceData.length > 0;
      if (hasCreates || hasReads || hasRefData || occ.rules) {
        out.push('          <div style="display:flex; flex-direction:column; gap:3px; font-size:11px; padding-top:4px; border-top:1px solid #e2e4e5;">');
        if (hasCreates) {
          out.push('            <div><strong style="color:#005a30;">Creates (Out):</strong> ' + occ.creates.map(function(cr) { return '<span class="tab6-contract-chip tab6-contract-chip--out" style="font-size:10px; padding:1px 5px; margin-right:3px; border-radius:0;">' + self.escapeHtml(self.sanitizeJargon(cr)) + '</span>'; }).join('') + '</div>');
        }
        if (hasReads) {
          out.push('            <div><strong style="color:#003078;">Reads (In):</strong> ' + occ.reads.map(function(rd) { return '<span class="tab6-contract-chip tab6-contract-chip--in" style="font-size:10px; padding:1px 5px; margin-right:3px; border-radius:0;">' + self.escapeHtml(self.sanitizeJargon(rd)) + '</span>'; }).join('') + '</div>');
        }
        if (hasRefData) {
          out.push('            <div><strong style="color:#505a5f;">Reference data:</strong> ' + occ.referenceData.map(function(rf) { return '<span class="tab6-config-pill" style="font-size:10px; padding:1px 5px; margin-right:3px; border-radius:0;">' + self.escapeHtml(self.formatEntityTitle(data, rf)) + '</span>'; }).join('') + '</div>');
        }
        if (occ.rules) {
          out.push('            <div style="color:#505a5f;"><strong>Domain rules:</strong> ' + self.escapeHtml(self.sanitizeJargon(occ.rules)) + '</div>');
        }
        out.push('          </div>');
      }
      out.push('        </div>');
    });
    out.push('      </div>');
    return out.join('\n');
  };


    DiagramRenderer.prototype.expandAll = function() {
    var self = this;
    this.containers.forEach(function(cid) { self.state[cid] = "expanded"; });
    this.render();
  };

  DiagramRenderer.prototype.collapseAll = function() {
    var self = this;
    this.containers.forEach(function(cid) { self.state[cid] = "collapsed"; });
    this.render();
  };

  DiagramRenderer.prototype.setViewMode = function(mode) {
    this.viewMode = mode;
    this.render();
  };

  DiagramRenderer.prototype.getComponentConnections = function(data, compId) {
    var self = this;
    var inbound = [];
    var outbound = [];
    var uses = [];
    var usedBy = [];
    var external = [];

    var allEntities = [].concat(data.components || [], data.actors || [], data.external || []);
    function getEntity(id) {
      for (var i = 0; i < allEntities.length; i++) {
        if (allEntities[i].id === id) return allEntities[i];
      }
      return null;
    }

    (data.relationships || []).forEach(function(rel) {
      if (Array.isArray(rel.edges)) {
        rel.edges.forEach(function(edge) {
          if (rel.source === compId) {
            var target = getEntity(edge.to);
            if (target) {
              if (target.type === "actor" || target.type === "external") {
                external.push({ id: target.id, label: target.label, type: target.type });
              } else if (edge.type === "uses") {
                uses.push({ id: target.id, label: target.label, note: edge.label });
              } else {
                outbound.push({ id: target.id, label: target.label, note: edge.label });
              }
            }
          }
          if (edge.to === compId) {
            var source = getEntity(rel.source);
            if (source) {
              if (source.type === "actor" || source.type === "external") {
                external.push({ id: source.id, label: source.label, type: source.type });
              } else if (edge.type === "uses") {
                usedBy.push({ id: source.id, label: source.label, note: edge.label });
              } else {
                inbound.push({ id: source.id, label: source.label, note: edge.label });
              }
            }
          }
        });
      }

      if (rel.containers && typeof rel.containers === "object") {
        for (var cId in rel.containers) {
          var cEdges = rel.containers[cId];
          if (Array.isArray(cEdges)) {
            cEdges.forEach(function(edge) {
              if (rel.source === compId) {
                var target = getEntity(edge.to);
                if (target) {
                  if (target.type === "actor" || target.type === "external") {
                    external.push({ id: target.id, label: target.label, type: target.type });
                  } else if (edge.type === "uses") {
                    uses.push({ id: target.id, label: target.label, note: edge.label });
                  } else {
                    outbound.push({ id: target.id, label: target.label, note: edge.label });
                  }
                }
              }
              if (edge.to === compId) {
                var source = getEntity(rel.source);
                if (source) {
                  if (source.type === "actor" || source.type === "external") {
                    external.push({ id: source.id, label: source.label, type: source.type });
                  } else if (edge.type === "uses") {
                    usedBy.push({ id: source.id, label: source.label, note: edge.label });
                  } else {
                    inbound.push({ id: source.id, label: source.label, note: edge.label });
                  }
                }
              }
            });
          }
        }
      }

      if (!Array.isArray(rel.edges) && (rel.from || rel.start) && (rel.to || rel.end)) {
        var rFrom = rel.from || rel.start;
        var rTo = rel.to || rel.end;
        if (rFrom === compId) {
          var fTarget = getEntity(rTo);
          if (fTarget) {
            if (fTarget.type === "actor" || fTarget.type === "external") {
              external.push({ id: fTarget.id, label: fTarget.label, type: fTarget.type });
            } else if (rel.type === "uses") {
              uses.push({ id: fTarget.id, label: fTarget.label, note: rel.label });
            } else {
              outbound.push({ id: fTarget.id, label: fTarget.label, note: rel.label });
            }
          }
        }
        if (rTo === compId) {
          var fSource = getEntity(rFrom);
          if (fSource) {
            if (fSource.type === "actor" || fSource.type === "external") {
              external.push({ id: fSource.id, label: fSource.label, type: fSource.type });
            } else if (rel.type === "uses") {
              usedBy.push({ id: fSource.id, label: fSource.label, note: rel.label });
            } else {
              inbound.push({ id: fSource.id, label: fSource.label, note: rel.label });
            }
          }
        }
      }
    });

    function dedupe(arr) {
      var seen = {};
      return arr.filter(function(item) {
        if (seen[item.id]) return false;
        seen[item.id] = true;
        return true;
      });
    }

    return {
      inbound: dedupe(inbound),
      outbound: dedupe(outbound),
      uses: dedupe(uses),
      usedBy: dedupe(usedBy),
      external: dedupe(external)
    };
  };


  DiagramRenderer.prototype.resolveMermaidNodeId = function(data, rawId, viewMode, containerState) {
    var comp = this.findComponent(data, rawId);
    // Not a component (actor or external) — resolve multi-container actors / external systems
    if (!comp) {
      if (rawId === 'applicant') return 'EGRESS_REF_applicant';
      if (rawId === 'public') return 'EGRESS_REF_public';
      return rawId;
    }

    // If single-container and that container is collapsed, resolve to container ID
    if (containerState && comp.containers && comp.containers.length === 1 && containerState[comp.containers[0]] === 'collapsed') {
      return comp.containers[0];
    }

    // Single-container — no prefix needed
    if (comp.containers.length <= 1) return rawId;

    // Multi-container — find the first expanded container, or first container
    for (var i = 0; i < comp.containers.length; i++) {
      if (containerState && containerState[comp.containers[i]] === 'expanded') {
        return comp.containers[i] + '_' + rawId;
      }
    }
    // If all collapsed, resolve to container ID of first collapsed container
    if (containerState && comp.containers && comp.containers.length > 0 && containerState[comp.containers[0]] === 'collapsed') {
      return comp.containers[0];
    }
    return comp.containers[0] + '_' + rawId;
  };

  DiagramRenderer.prototype.expandArchetypeRelationships = function(relationships, components, activeContainers) {
    if (!Array.isArray(relationships)) return [];
    var compMap = {};
    if (Array.isArray(components)) {
      for (var ci = 0; ci < components.length; ci++) {
        var c = components[ci];
        if (c && c.id) compMap[c.id] = c;
      }
    }

    var activeSet = activeContainers ? new Set(activeContainers) : null;

    var resolveContainerForNode = function(nodeId) {
      if (!nodeId) return null;
      var comp = compMap[nodeId];
      if (comp) {
        if (Array.isArray(comp.containers) && comp.containers.length === 1) return comp.containers[0];
        if (comp.containerId) return comp.containerId;
      }
      var underscoreIdx = nodeId.indexOf('_');
      if (underscoreIdx > 0) {
        var prefix = nodeId.substring(0, underscoreIdx);
        if (!activeSet || activeSet.has(prefix)) return prefix;
      }
      return null;
    };

    var expanded = [];

    for (var ri = 0; ri < relationships.length; ri++) {
      var rel = relationships[ri];
      if (!rel || typeof rel !== 'object') continue;

      // 1. Archetype Source Block: { source: 'gis', edges: [...], containers: { CMS: [...] } }
      var sourceId = rel.source || (rel.edges || (rel.containers && !rel.to && !rel.end) ? rel.from : null);
      if (sourceId && (Array.isArray(rel.edges) || (rel.containers && typeof rel.containers === 'object'))) {
        var fromComp = compMap[sourceId];
        var isArchetype = Boolean(
          fromComp &&
          Array.isArray(fromComp.containers) &&
          fromComp.containers.length > 1
        );
        var targetContainers = (isArchetype && fromComp)
          ? fromComp.containers.filter(function(cId) { return !activeSet || activeSet.has(cId); })
          : (resolveContainerForNode(sourceId) ? [resolveContainerForNode(sourceId)] : (activeSet ? Array.from(activeSet) : []));

        if (Array.isArray(rel.edges)) {
          for (var ei = 0; ei < rel.edges.length; ei++) {
            var subEdge = rel.edges[ei];
            if (!subEdge || typeof subEdge !== 'object') continue;
            var rawTo = subEdge.to || subEdge.end;
            var toComp = compMap[rawTo];
            for (var ti = 0; ti < targetContainers.length; ti++) {
              var cId = targetContainers[ti];
              var instFrom = isArchetype ? (cId + '_' + sourceId) : sourceId;
              var instTo = (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.indexOf(cId) !== -1)
                ? (cId + '_' + rawTo) : rawTo;
              var copy = Object.assign({}, subEdge, {
                from: instFrom,
                to: instTo,
                start: instFrom,
                end: instTo,
                archetypeId: sourceId
              });
              expanded.push(copy);
            }
          }
        }

        if (rel.containers && typeof rel.containers === 'object') {
          for (var cId in rel.containers) {
            if (activeSet && !activeSet.has(cId)) continue;
            var cEdges = rel.containers[cId];
            if (!Array.isArray(cEdges)) continue;
            for (var cei = 0; cei < cEdges.length; cei++) {
              var subEdge = cEdges[cei];
              if (!subEdge || typeof subEdge !== 'object') continue;
              var rawTo = subEdge.to || subEdge.end;
              var toComp = compMap[rawTo];
              var instFrom = isArchetype ? (cId + '_' + sourceId) : sourceId;
              var instTo = (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.indexOf(cId) !== -1)
                ? (cId + '_' + rawTo) : rawTo;
              var copy = Object.assign({}, subEdge, {
                from: instFrom,
                to: instTo,
                start: instFrom,
                end: instTo,
                containerId: cId,
                archetypeId: sourceId
              });
              expanded.push(copy);
            }
          }
        }
        continue;
      }

      // 2. Direct edge with optional additive container contexts
      if (rel.containers && typeof rel.containers === 'object' && (rel.to || rel.end)) {
        var rawFrom = rel.from || rel.start;
        var rawTo = rel.to || rel.end;
        var fromComp = compMap[rawFrom];
        var isFromArchetype = Boolean(
          fromComp &&
          Array.isArray(fromComp.containers) &&
          fromComp.containers.length > 1 &&
          !fromComp.containers.some(function(cId) { return rawFrom.indexOf(cId + '_') === 0; })
        );

        if (isFromArchetype) {
          var targetContainers = fromComp.containers.filter(function(cId) { return !activeSet || activeSet.has(cId); });
          for (var ti = 0; ti < targetContainers.length; ti++) {
            var cId = targetContainers[ti];
            var instFrom = cId + '_' + rawFrom;
            var toComp = compMap[rawTo];
            var instTo = (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.indexOf(cId) !== -1)
              ? (cId + '_' + rawTo) : rawTo;
            var copy = Object.assign({}, rel, {
              from: instFrom,
              to: instTo,
              start: instFrom,
              end: instTo,
              archetypeId: rawFrom
            });
            delete copy.containers;
            expanded.push(copy);
          }
        } else {
          var copy = Object.assign({}, rel, { from: rawFrom, to: rawTo, start: rawFrom, end: rawTo });
          delete copy.containers;
          expanded.push(copy);
        }

        for (var cId in rel.containers) {
          if (activeSet && !activeSet.has(cId)) continue;
          var cEdges = rel.containers[cId];
          if (!Array.isArray(cEdges)) continue;
          for (var cei = 0; cei < cEdges.length; cei++) {
            var subEdge = cEdges[cei];
            if (!subEdge || typeof subEdge !== 'object') continue;
            var rawTo = subEdge.to || subEdge.end;
            var toComp = compMap[rawTo];
            var instFrom = isFromArchetype ? (cId + '_' + rawFrom) : rawFrom;
            var instTo = (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.indexOf(cId) !== -1)
              ? (cId + '_' + rawTo) : rawTo;
            var copy = Object.assign({}, subEdge, {
              from: instFrom,
              to: instTo,
              start: instFrom,
              end: instTo,
              containerId: cId,
              archetypeId: rawFrom
            });
            expanded.push(copy);
          }
        }
        continue;
      }

      // 3. Standard direct relationship
      var rawFrom = rel.from || rel.start;
      var rawTo = rel.to || rel.end;
      var fromComp = compMap[rawFrom];
      var toComp = compMap[rawTo];

      var isFromArchetype = Boolean(
        fromComp &&
        Array.isArray(fromComp.containers) &&
        fromComp.containers.length > 1 &&
        !fromComp.containers.some(function(cId) { return rawFrom.indexOf(cId + '_') === 0; })
      );

      if (isFromArchetype) {
        var targetContainers = fromComp.containers.filter(function(cId) { return !activeSet || activeSet.has(cId); });
        for (var ti = 0; ti < targetContainers.length; ti++) {
          var cId = targetContainers[ti];
          var instFrom = cId + '_' + rawFrom;
          var toComp = compMap[rawTo];
          var instTo = (toComp && Array.isArray(toComp.containers) && toComp.containers.indexOf(cId) !== -1)
            ? (cId + '_' + rawTo) : rawTo;
          var copy = Object.assign({}, rel, {
            from: instFrom,
            to: instTo,
            start: instFrom,
            end: instTo,
            archetypeId: rawFrom
          });
          expanded.push(copy);
        }
      } else {
        var instFrom = rawFrom;
        var instTo = rawTo;
        var isToArchetype = Boolean(
          toComp &&
          Array.isArray(toComp.containers) &&
          toComp.containers.length > 1 &&
          !toComp.containers.some(function(cId) { return rawTo.indexOf(cId + '_') === 0; })
        );
        if (isToArchetype) {
          var srcContainer = resolveContainerForNode(instFrom);
          if (srcContainer && toComp.containers.indexOf(srcContainer) !== -1) {
            instTo = srcContainer + '_' + rawTo;
          }
        }
        var copy = Object.assign({}, rel, { from: instFrom, to: instTo, start: instFrom, end: instTo });
        expanded.push(copy);
      }
    }

    return expanded;
  };

  DiagramRenderer.prototype.generateLegend = function(viewMode) {
    var items = [];
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#ffffff;border:2px solid #0b0c0c;vertical-align:middle;margin-right:4px;border-radius:1px;"></span> Function</span>');
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#e6f4ea;border:2px solid #00703c;vertical-align:middle;margin-right:4px;border-radius:6px;"></span> Cross-council common</span>');
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#e8f1f8;border:2px solid #1d70b8;vertical-align:middle;margin-right:4px;border-radius:6px;"></span> Shared across planning</span>');
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#f3e8ff;border:2px solid #7c3aed;vertical-align:middle;margin-right:4px;border-radius:10px;"></span> Configurable variant</span>');
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#fef7e5;border:2px solid #f47738;vertical-align:middle;margin-right:4px;border-radius:10px;"></span> Domain-specific</span>');
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#f1f5f9;border:2px dashed #334155;vertical-align:middle;margin-right:4px;border-radius:2px;"></span> Technology engine</span>');
    items.push('<span><span style="display:inline-block;width:20px;height:0;border-top:2px solid #0b0c0c;vertical-align:middle;margin-right:4px;"></span> Process flow</span>');
    items.push('<span><span style="display:inline-block;width:20px;height:0;border-top:2px dashed #505a5f;vertical-align:middle;margin-right:4px;"></span> Uses / Deployed</span>');
    return '<p class="govuk-body govuk-!-font-size-14" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">' + items.join('\n') + '</p>';
  };

  DiagramRenderer.prototype.getCommonalityInfo = function(comp) {
    if (!comp) return { tier: 'unknown', className: 'domain', badge: '' };
    var eType = comp.entityType || comp.type;
    if (eType === 'ltc' || eType === 'platform' || eType === 'platformService') {
      return {
        tier: 'ltc',
        className: 'ltc_node',
        badge: 'Technology component'
      };
    }
    if (eType === 'function' || comp.elementKind === 'Business function' || eType === 'valueStreamStage' || eType === 'process' || comp.type === 'process') {
      return {
        tier: 'function',
        className: 'function',
        badge: ''
      };
    }

    var comm = comp.commonality;
    var diffId = comp.differenceId;

    // 1. Configurable variant
    if (comm === 'Variant' || (diffId && diffId.indexOf('D-') === 0 && comm !== 'Shared' && comm !== 'Specific')) {
      return {
        tier: 'variant',
        className: 'cap_variant',
        badge: 'Configurable variant'
      };
    }

    // 2. Shared across planning subdomains
    if (comm === 'Shared' || comp.reuseScope === 'shared' || (comp.reuse && /shared/i.test(comp.reuse.category || ''))) {
      return {
        tier: 'shared',
        className: 'cap_shared',
        badge: 'Shared across planning'
      };
    }

    // 3. Domain-specific to Development Management casework
    if (comm === 'Specific' || comp.reuseScope === 'domain' || comp.type === 'domain' || (comp.reuse && /domain-specific/i.test(comp.reuse.category || ''))) {
      return {
        tier: 'specific',
        className: 'cap_specific',
        badge: 'Domain-specific'
      };
    }

    // 4. Cross-council common
    return {
      tier: 'common',
      className: 'cap_common',
      badge: 'Cross-council common'
    };
  };

  DiagramRenderer.prototype.getLtcChildrenForLac = function(data, comp) {
    if (!comp) return [];
    var eType = comp.entityType || comp.type;
    if (eType === 'function' || comp.elementKind === 'Business function' || eType === 'valueStreamStage' || eType === 'actor' || eType === 'external') {
      return [];
    }
    var rawLtcs = [].concat(comp.deployedOnto || [], comp.servedByLtcs || [], comp.servedBy || []);
    var ltcIdList = [];
    var fallbackLabelMap = {};
    var self = this;
    rawLtcs.forEach(function(item) {
      if (!item) return;
      var lid = (typeof item === 'object' && item.id) ? item.id : item;
      if (typeof lid === 'string' && ltcIdList.indexOf(lid) === -1) {
        ltcIdList.push(lid);
        if (typeof item === 'object' && item.label) {
          fallbackLabelMap[lid] = item.label;
        }
      }
    });
    if (ltcIdList.length === 0 && data && Array.isArray(data.components)) {
      data.components.forEach(function(cand) {
        if (cand && (cand.entityType === 'ltc' || cand.type === 'ltc') &&
            !(cand.views && cand.views.container && cand.views.container.visible === false) &&
            Array.isArray(cand.supports) && cand.supports.indexOf(comp.id) !== -1) {
          if (ltcIdList.indexOf(cand.id) === -1) ltcIdList.push(cand.id);
        }
      });
    }
    return ltcIdList
      .map(function(lid) {
        return self.findComponent(data, lid) || { id: lid, label: fallbackLabelMap[lid] || lid, entityType: 'ltc', type: 'ltc' };
      })
      .filter(function(ltc) {
        return !(ltc.views && ltc.views.container && ltc.views.container.visible === false);
      });
  };

  DiagramRenderer.prototype.findComponent = function(data, compId) {
    if (!data || !Array.isArray(data.components) || !compId) return null;
    if (typeof compId === 'object' && compId !== null) {
      if (compId.id) compId = compId.id;
      else return null;
    }
    if (typeof compId !== 'string') return null;
    for (var i = 0; i < data.components.length; i++) {
      if (data.components[i].id === compId) return data.components[i];
    }
    var doubleUnderIdx = compId.lastIndexOf('__');
    if (doubleUnderIdx !== -1) {
      var ltcBaseId = compId.substring(doubleUnderIdx + 2);
      for (var k = 0; k < data.components.length; k++) {
        if (data.components[k].id === ltcBaseId) return data.components[k];
      }
    }
    var cleanPrefixed = compId.replace(/^(?:INGRESS_REF_|CONSULT_REF_|EGRESS_REF_|PORTAL_|VALID_|CONSULT_|CMS_|POSTDEC_|PUBREC_|ENFORCE_|ltc_|lac_|ps_|plat_|ref_)/, '');
    if (cleanPrefixed !== compId) {
      for (var p = 0; p < data.components.length; p++) {
        if (data.components[p].id === cleanPrefixed || data.components[p].id.replace(/^(?:ltc_|lac_|ps_|plat_|ref_)/, '') === cleanPrefixed) {
          return data.components[p];
        }
      }
    }
    var uIdx = compId.indexOf('_');
    if (uIdx > 0) {
      var strippedId = compId.substring(uIdx + 1);
      for (var j = 0; j < data.components.length; j++) {
        if (data.components[j].id === strippedId) return data.components[j];
      }
    }
    return null;
  };

  DiagramRenderer.prototype.findContainerForComponent = function(data, compId) {
    if (!data || !Array.isArray(data.containers)) return null;
    for (var i = 0; i < data.containers.length; i++) {
      var ids = data.containers[i].componentIds || [];
      if (ids.indexOf(compId) !== -1) return data.containers[i];
    }
    return null;
  };

  DiagramRenderer.prototype.resolveLabel = function(data, nodeId) {
    var i;
    for (i = 0; i < (data.actors || []).length; i++) {
      var a = data.actors[i];
      if (a.id === nodeId) {
        var singleCid = (Array.isArray(a.containers) && a.containers.length === 1) ? a.containers[0] : null;
        var oLabel = (singleCid && a.containerOverrides && a.containerOverrides[singleCid] && a.containerOverrides[singleCid].label) || a.label;
        return { label: oLabel, container: singleCid };
      }
      if (Array.isArray(a.containers)) {
        for (var ci = 0; ci < a.containers.length; ci++) {
          var cid = a.containers[ci];
          if (nodeId === cid + '_' + a.id) {
            var oLabel = (a.containerOverrides && a.containerOverrides[cid] && a.containerOverrides[cid].label) || a.label;
            return { label: oLabel, container: cid };
          }
        }
      }
    }
    for (i = 0; i < (data.external || []).length; i++) {
      var e = data.external[i];
      if (e.id === nodeId) {
        var singleCid = (Array.isArray(e.containers) && e.containers.length === 1) ? e.containers[0] : null;
        var oLabel = (singleCid && e.containerOverrides && e.containerOverrides[singleCid] && e.containerOverrides[singleCid].label) || e.label;
        return { label: oLabel, container: singleCid || 'External' };
      }
      if (Array.isArray(e.containers)) {
        for (var ci = 0; ci < e.containers.length; ci++) {
          var cid = e.containers[ci];
          if (nodeId === cid + '_' + e.id) {
            var oLabel = (e.containerOverrides && e.containerOverrides[cid] && e.containerOverrides[cid].label) || e.label;
            return { label: oLabel, container: cid };
          }
        }
      }
    }
    for (i = 0; i < (data.components || []).length; i++) {
      if (data.components[i].id === nodeId) {
        var cont = this.findContainerForComponent(data, nodeId);
        return { label: data.components[i].label, container: cont ? cont.label : null };
      }
    }
    return { label: nodeId, container: null };
  };

  DiagramRenderer.prototype.escapeHtml = function(text) {
    if (!text) return '';
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  // ── Rendering ───────────────────────────────────────────────────

  DiagramRenderer.prototype.render = function() {
    var self = this;
    if (typeof window !== 'undefined') {
      window.__showLtcSubgraphs = Boolean(this.showLtcLayer);
    }
    if (typeof globalThis !== 'undefined') {
      globalThis.__showLtcSubgraphs = Boolean(this.showLtcLayer);
    }
    var source = this.generateMermaid(this.data, this.viewMode, this.state);
    var renderTarget = 'lgam-diagram-' + (++this.renderCount);

    mermaid.render(renderTarget, source)
      .then(function(result) {
        self.container.innerHTML = result.svg;
        var svgElem = self.container.querySelector('svg');
        if (svgElem && typeof window !== 'undefined' && window.MatrixLayout && typeof window.MatrixLayout.applyOrthogonalHops === 'function') {
          window.MatrixLayout.applyOrthogonalHops(svgElem, null, { cornerFillet: 10 });
          svgElem.classList.add('active-matrix-svg');
        }
        self.bindHandlers();
        self.initPanZoom();
        self.addZoomControls();

        // Regenerate legend for current view mode
        var legendTarget = self.container.closest('.dm-explorer__diagram');
        if (legendTarget) {
          var legendEl = legendTarget.querySelector('.dm-legend');
          if (legendEl) {
            legendEl.innerHTML = self.generateLegend(self.viewMode);
          }
        }
      })
      .catch(function(err) {
        console.error('DiagramRenderer render error: ', err);
      });
  };

  // ── Event binding ───────────────────────────────────────────────

  DiagramRenderer.prototype.bindHandlers = function() {
    var self = this;
    var svg = this.container.querySelector('svg');
    if (!svg) return;

    // Expanded container labels → click to collapse; LAC subgraph clusters → click to open inspector
    svg.querySelectorAll('.cluster').forEach(function(cluster) {
      var clusterId = self.getClusterId(cluster);
      if (clusterId && self.state.hasOwnProperty(clusterId)) {
        var label = cluster.querySelector('.cluster-label') ||
                    cluster.querySelector('text') ||
                    cluster.querySelector('foreignObject');
        if (label) {
          label.style.cursor = 'pointer';
          label.addEventListener('click', function(e) {
            e.stopPropagation();
            self.toggleContainer(clusterId);
          });
        }
        return;
      }

      var rawClusterId = self.cleanMermaidNodeId(self.getNodeId(cluster));
      if (!rawClusterId || rawClusterId === 'SYSTEM' || rawClusterId === 'EXT' || rawClusterId === 'DOMAIN') return;
      if (/_(PROC|REUSE|DOMAIN|CAP|CAPS|CAP_DOM|CAP_REUSE|ACTORS|EXT)$/.test(rawClusterId)) return;
      var lacComp = self.findComponent(self.data, rawClusterId);
      if (lacComp) {
        cluster.style.cursor = 'pointer';
        cluster.addEventListener('click', function(e) {
          e.stopPropagation();
          if (self.onNodeClick) {
            self.onNodeClick(rawClusterId);
          } else if (typeof window !== 'undefined' && typeof window.showDetail === 'function') {
            window.showDetail(rawClusterId);
          }
        });
      }
    });

    // Nodes — collapsed containers or component / LTC detail
    svg.querySelectorAll('.node').forEach(function(nodeEl) {
      var nodeId = self.cleanMermaidNodeId(self.getNodeId(nodeEl));
      if (!nodeId) return;

      var containerId = self.getContainerIdFromNode(nodeId);
      if (containerId) {
        nodeEl.style.cursor = 'pointer';
        nodeEl.addEventListener('click', function(e) {
          e.stopPropagation();
          self.toggleContainer(containerId);
        });
        return;
      }

      if (self.onNodeClick) {
        var targetId = self.cleanMermaidNodeId(nodeId);
        nodeEl.style.cursor = 'pointer';
        nodeEl.addEventListener('click', function(e) {
          e.stopPropagation();
          self.highlightNode(nodeEl, svg);
          self.onNodeClick(targetId);
        });
      }
    });
  };

  DiagramRenderer.prototype.cleanMermaidNodeId = function(rawId) {
    if (!rawId) return '';
    var cleaned = String(rawId).trim();
    var prev;
    do {
      prev = cleaned;
      cleaned = cleaned
        .replace(/^lgam-diagram-\d+-/, '')
        .replace(/^flowchart-/, '');
    } while (cleaned !== prev);
    cleaned = cleaned.replace(/-\d+$/, '');
    var dblIdx = cleaned.lastIndexOf('__');
    if (dblIdx !== -1) {
      cleaned = cleaned.substring(dblIdx + 2);
    }
    return cleaned;
  };

  DiagramRenderer.prototype.getClusterId = function(cluster) {
    if (!cluster) return null;
    var id = cluster.id || ((typeof cluster.getAttribute === 'function') ? cluster.getAttribute('id') : '') || '';
    var dataId = (typeof cluster.getAttribute === 'function') ? cluster.getAttribute('data-id') : '';
    var candidates = [dataId, id, this.cleanMermaidNodeId(dataId || id)].filter(Boolean);
    for (var c = 0; c < candidates.length; c++) {
      var cand = candidates[c];
      for (var i = 0; i < this.containers.length; i++) {
        var cid = this.containers[i];
        if (cand === cid) return cid;
        var pattern = new RegExp('(?:^|-)' + cid + '(?:-|$)');
        if (pattern.test(cand)) {
          return cid;
        }
      }
    }
    return null;
  };

  DiagramRenderer.prototype.getNodeId = function(node) {
    if (!node) return '';
    var dataId = (typeof node.getAttribute === 'function') ? node.getAttribute('data-id') : '';
    var id = node.id || ((typeof node.getAttribute === 'function') ? node.getAttribute('id') : '') || '';
    var raw = dataId || id;
    return this.cleanMermaidNodeId(raw);
  };

  DiagramRenderer.prototype.getContainerIdFromNode = function(nodeId) {
    for (var i = 0; i < this.containers.length; i++) {
      var cid = this.containers[i];
      if (nodeId === cid) return cid;
      var pattern = new RegExp('(?:^|-)' + cid + '(?:-|$)');
      if (pattern.test(nodeId)) {
        return cid;
      }
    }
    return null;
  };

  DiagramRenderer.prototype.renderDevControls = function(targetEl) {
    var self = this;
    var s = '<select style="width:100%;font-size:12px;"';
    var lbl = '<label style="display:block;font-size:12px;margin-bottom:2px;">';

    function sel(id, label, opts) {
      var h = lbl + '<strong>' + label + '</strong><br>' + s + ' id="' + id + '">';
      h += '<option value="">(default)</option>';
      for (var i = 0; i < opts.length; i++) h += '<option value="' + opts[i] + '">' + opts[i] + '</option>';
      h += '</select></label>';
      return h;
    }

    function boolSel(id, label, def) {
      return lbl + '<strong>' + label + '</strong><br>' + s + ' id="' + id + '"><option value="">(default: ' + def + ')</option><option value="true">true</option><option value="false">false</option></select></label>';
    }

    var html = [];
    html.push('<details class="govuk-details govuk-!-margin-top-4" data-module="govuk-details">');
    html.push('<summary class="govuk-details__summary"><span class="govuk-details__summary-text">ELK Layout Dev Controls</span></summary>');
    html.push('<div class="govuk-details__text" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 12px;align-items:start;">');

    html.push(sel('dev-direction', 'Direction', ['LR', 'TB', 'RL', 'BT']));
    html.push(sel('dev-preset', 'preset', ['default', 'legacy', 'modelOrder', 'depthFirst']));
    html.push(sel('dev-layering', 'layeringStrategy', ['NETWORK_SIMPLEX', 'LONGEST_PATH', 'LONGEST_PATH_SOURCE', 'COFFMAN_GRAHAM', 'MIN_WIDTH', 'STRETCH_WIDTH', 'INTERACTIVE']));
    html.push(lbl + '<strong>layeringLayerBound</strong><br><input type="number" id="dev-layerBound" value="" min="1" max="50" style="width:100%;font-size:12px;" placeholder="4 (COFFMAN_GRAHAM)"></label>');
    html.push(sel('dev-nodePlacement', 'nodePlacementStrategy', ['SIMPLE', 'NETWORK_SIMPLEX', 'LINEAR_SEGMENTS', 'BRANDES_KOEPF']));
    html.push(sel('dev-nodePlacementAlignment', 'nodePlacementAlignment', ['NONE', 'LEFTUP', 'LEFTDOWN', 'RIGHTUP', 'RIGHTDOWN', 'BALANCED']));
    html.push(sel('dev-cycleBreaking', 'cycleBreakingStrategy', ['GREEDY', 'DEPTH_FIRST', 'INTERACTIVE', 'MODEL_ORDER', 'GREEDY_MODEL_ORDER']));
    html.push(sel('dev-considerModelOrder', 'considerModelOrder', ['NONE', 'NODES_AND_EDGES', 'PREFER_EDGES', 'PREFER_NODES']));
    html.push(boolSel('dev-mergeEdges', 'mergeEdges', 'false'));
    html.push(boolSel('dev-forceNodeModelOrder', 'forceNodeModelOrder', 'false'));
    html.push(boolSel('dev-keepEntryNodeOnTop', 'keepEntryNodeOnTop', 'false'));
    html.push(boolSel('dev-orientFeedback', 'orientFeedbackEdges', 'true'));
    html.push(boolSel('dev-straightenEdges', 'straightenEdges', 'true'));
    html.push(sel('dev-lineHops', 'lineHops', ['true', 'false', 'arc', 'gap']));

    html.push('<div style="grid-column:1/-1;margin-top:6px;">');
    html.push('<button type="button" id="dev-apply" style="background:#1d70b8;color:#fff;border:none;padding:5px 14px;cursor:pointer;font-size:12px;">Apply &amp; Re-render</button>');
    html.push(' <button type="button" id="dev-reset" style="background:#f3f2f1;color:#0b0c0c;border:1px solid #b1b4b6;padding:5px 14px;cursor:pointer;font-size:12px;">Reset all</button>');
    html.push(' <span id="dev-status" style="font-size:11px;color:#505a5f;"></span>');
    html.push('</div>');

    html.push('</div></details>');
    targetEl.innerHTML = html.join('\n');

    var fields = {
      string: ['dev-direction', 'dev-preset', 'dev-layering', 'dev-nodePlacement', 'dev-nodePlacementAlignment', 'dev-cycleBreaking', 'dev-considerModelOrder', 'dev-lineHops'],
      bool: ['dev-mergeEdges', 'dev-forceNodeModelOrder', 'dev-keepEntryNodeOnTop', 'dev-orientFeedback', 'dev-straightenEdges'],
      number: ['dev-layerBound']
    };

    var elkKeys = {
      'dev-preset': 'preset',
      'dev-layering': 'layeringStrategy',
      'dev-nodePlacement': 'nodePlacementStrategy',
      'dev-nodePlacementAlignment': 'nodePlacementAlignment',
      'dev-cycleBreaking': 'cycleBreakingStrategy',
      'dev-considerModelOrder': 'considerModelOrder',
      'dev-lineHops': 'lineHops',
      'dev-mergeEdges': 'mergeEdges',
      'dev-forceNodeModelOrder': 'forceNodeModelOrder',
      'dev-keepEntryNodeOnTop': 'keepEntryNodeOnTop',
      'dev-orientFeedback': 'orientFeedbackEdges',
      'dev-straightenEdges': 'straightenEdges',
      'dev-layerBound': 'layeringLayerBound'
    };

    document.getElementById('dev-apply').addEventListener('click', function() {
      var elkConf = {};
      var dir = document.getElementById('dev-direction').value || 'LR';

      fields.string.forEach(function(id) {
        if (id === 'dev-direction') return;
        var val = document.getElementById(id).value;
        if (val && elkKeys[id]) elkConf[elkKeys[id]] = val;
      });
      fields.bool.forEach(function(id) {
        var val = document.getElementById(id).value;
        if (val && elkKeys[id]) elkConf[elkKeys[id]] = (val === 'true');
      });
      fields.number.forEach(function(id) {
        var val = document.getElementById(id).value;
        if (val && elkKeys[id]) elkConf[elkKeys[id]] = parseInt(val, 10);
      });

      // lineHops can be bool or string
      if (elkConf.lineHops === 'true') elkConf.lineHops = true;
      else if (elkConf.lineHops === 'false') elkConf.lineHops = false;

      self.elkConfig = elkConf;
      self.flowDirection = dir;

      var status = document.getElementById('dev-status');
      status.textContent = 'Rendering...';
      self.render();
      setTimeout(function() {
        var summary = 'Dir: ' + dir;
        if (Object.keys(elkConf).length) summary += ' | ' + JSON.stringify(elkConf);
        status.textContent = summary;
      }, 500);
    });

    document.getElementById('dev-reset').addEventListener('click', function() {
      var allIds = fields.string.concat(fields.bool);
      allIds.forEach(function(id) { var el = document.getElementById(id); if (el) el.selectedIndex = 0; });
      fields.number.forEach(function(id) { var el = document.getElementById(id); if (el) el.value = ''; });
      self.elkConfig = {};
      self.flowDirection = 'LR';
      document.getElementById('dev-status').textContent = 'Reset';
      self.render();
    });
  };

  DiagramRenderer.prototype.toggleContainer = function(containerId) {
    if (this.panzoomInstance) {
      this.savedTransform = this.panzoomInstance.getTransform();
    }
    this.state[containerId] = this.state[containerId] === 'collapsed' ? 'expanded' : 'collapsed';
    this.render();
  };

  DiagramRenderer.prototype.highlightNode = function(nodeEl, svg) {
    svg.querySelectorAll('.node').forEach(function(n) {
      n.style.opacity = '0.4';
      n.style.filter = '';
    });
    nodeEl.style.opacity = '1';
    nodeEl.style.filter = 'drop-shadow(0 0 6px rgba(29, 112, 184, 0.5))';
  };

  // ── Pan/zoom ────────────────────────────────────────────────────

  DiagramRenderer.prototype.initPanZoom = function() {
    var svg = this.container.querySelector('svg');
    if (!svg) return;

    if (this.panzoomInstance) {
      this.panzoomInstance.dispose();
    }

    this.panzoomInstance = panzoom(svg, {
      maxZoom: 5,
      minZoom: 0.3,
      smoothScroll: false,
      zoomDoubleClickSpeed: 1
    });

    if (this.savedTransform) {
      this.panzoomInstance.moveTo(this.savedTransform.x, this.savedTransform.y);
      this.panzoomInstance.zoomAbs(0, 0, this.savedTransform.scale);
    }
  };

  DiagramRenderer.prototype.addZoomControls = function() {
    var self = this;
    var wrapper = this.container.closest('.dm-diagram-wrapper');
    if (!wrapper) return;

    var controls = wrapper.querySelector('.dm-diagram-controls');
    if (!controls) return;

    controls.querySelectorAll('.dm-zoom-btn').forEach(function(b) { b.remove(); });

    var zoomIn = document.createElement('button');
    zoomIn.type = 'button';
    zoomIn.className = 'dm-zoom-btn';
    zoomIn.textContent = '+';
    zoomIn.setAttribute('aria-label', 'Zoom in');
    zoomIn.addEventListener('click', function() {
      if (self.panzoomInstance) {
        var t = self.panzoomInstance.getTransform();
        self.panzoomInstance.zoomAbs(t.x, t.y, t.scale * 1.3);
      }
    });

    var zoomOut = document.createElement('button');
    zoomOut.type = 'button';
    zoomOut.className = 'dm-zoom-btn';
    zoomOut.textContent = '−';
    zoomOut.setAttribute('aria-label', 'Zoom out');
    zoomOut.addEventListener('click', function() {
      if (self.panzoomInstance) {
        var t = self.panzoomInstance.getTransform();
        self.panzoomInstance.zoomAbs(t.x, t.y, t.scale * 0.7);
      }
    });

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'dm-zoom-btn';
    resetBtn.textContent = 'Reset';
    resetBtn.setAttribute('aria-label', 'Reset zoom and position');
    resetBtn.addEventListener('click', function() {
      if (self.panzoomInstance) {
        self.panzoomInstance.moveTo(0, 0);
        self.panzoomInstance.zoomAbs(0, 0, 1);
      }
    });

    controls.insertBefore(resetBtn, controls.firstChild);
    controls.insertBefore(zoomOut, controls.firstChild);
    controls.insertBefore(zoomIn, controls.firstChild);
  };

  window.DiagramRenderer = DiagramRenderer;
})(window);

var DiagramRenderer = (typeof window !== 'undefined' ? window.DiagramRenderer : (typeof global !== 'undefined' ? global.DiagramRenderer : null));

// ==========================================================================
// 4-Tier LTC & LGAM Interactive Drill-Down Engine (v3)
// ==========================================================================

const DRILLDOWN_LACS = {
      lac_policy: {
        id: 'lac_policy',
        code: 'LAC-01',
        title: 'Planning Policy Appraisal & Balancing Engine',
        kind: 'domain_lac',
        tags: ['#specific', '#variant_D01'],
        commonality: 'Domain-specific',
        container: 'Assessment & Determination (c_cms)',
        summary: 'Automates statutory development plan criteria checking, spatial planning designation matching, and balancing synthesis.',
        pitchWhyBundled: 'Often bundled as a generic "Officer Assessment" step or an opaque free-text notes field. In reality, policy evaluation requires distinct rule execution against the Local Plan, spatial intersection against adopted maps, and structured material consideration balancing.',
        servedFunctions: [
          { id: 'DM_05_02', name: 'DM-05-02 Assess Development Plan & Material Considerations', role: 'Executes statutory Section 70(2) & 38(6) planning balance' },
          { id: 'DM_05_05', name: 'DM-05-05 Synthesize Assessment & Author Officer Report', role: 'Outputs structured policy compliance matrices for delegated / committee reports' }
        ],
        ltcs: [
          {
            id: 'ltc_policy_rule_exec',
            title: 'Policy Rule Execution Engine',
            tech: 'Declarative Rules Engine (RETE algorithm)',
            desc: 'Evaluates development proposal parameters (use class, density, height, parking) against adopted Local Plan policies.'
          },
          {
            id: 'ltc_spatial_overlay',
            title: 'Spatial Overlay & Buffer Engine',
            tech: 'PostGIS Spatial Query / OGC Geo-Filter',
            desc: 'Intersects site boundary against Green Belt, Conservation Areas, Article 4 Directions, and SSSI constraint buffers.'
          },
          {
            id: 'ltc_material_weighting',
            title: 'Material Considerations Matrix',
            tech: 'Multi-Criteria Decision Analysis (MCDA)',
            desc: 'Structures positive and adverse material factors according to statutory case law and local precedent weightings.'
          },
          {
            id: 'ltc_genai_synthesis',
            title: 'Planning Reason Synthesis Engine',
            tech: 'Fine-tuned LLM Reasoning Agent',
            desc: 'Assists case officers in authoring legally robust justification statements and condition reasons.'
          }
        ],
        lgamNodes: [
          { code: 'DAT-08', layer: 'Data and Information', title: 'Geospatial data', desc: 'Spatial datasets, constraint layers, and policies map geometry.' },
          { code: 'CA-07', layer: 'Corporate Areas', title: 'Geographical', desc: 'Council corporate GIS service & authoritative UPRN gazetteer.' },
          { code: 'FT-AI-03', layer: 'Foundational Technology', title: 'Generative AI', desc: 'Foundation model access and generative artificial intelligence APIs.' }
        ],
        gaps: [
          {
            code: 'G-10',
            title: 'Corporate GIS (CA-07) vs Geospatial Data (DAT-08)',
            desc: 'Conflating the corporate GIS infrastructure service with spatial constraint datasets obscures that planning policy needs real-time spatial intersection queries, not just desktop GIS viewing.'
          }
        ],
        dslViewSnippet: `view lac_policy_drilldown of dm.c_cms.lac_policy {
  title 'LTC Drill-Down: Planning Policy Appraisal & Balancing Engine'
  description '''
    Decomposes the Policy Appraisal LAC into 4 distinct LTC engines,
    serving operational Functions (DM-05-02, DM-05-05) and underpinned
    by LGAM nodes (DAT-08, CA-07, FT-AI-03).
  '''

  include
    dm.c_cms.fn_policy_assess,
    dm.c_cms.fn_officer_report,
    dm.c_cms.lac_policy,
    dm.c_cms.lac_policy.*,
    lgam_dat08,
    lgam_ca07,
    lgam_ft_ai03,
    sub_pp

  style dm.c_cms.lac_policy { color indigo }
  style dm.c_cms.lac_policy.* { color purple }
  style lgam_* { color slate }
}`
      },

      lac_obligations: {
        id: 'lac_obligations',
        code: 'LAC-02',
        title: 'Developer Contributions & Obligations Manager',
        kind: 'domain_lac',
        tags: ['#specific', '#variant_D03'],
        commonality: 'Domain-specific',
        container: 'Assessment & Determination (c_cms)',
        summary: 'Manages Section 106 bilateral legal covenants, Community Infrastructure Levy (CIL) liability, and developer tariff indexing.',
        pitchWhyBundled: 'Often bundled under generic "Financial Accounting" or corporate ERP. But planning obligations involve legal deed triggers tied to building commencement, BCIS inflation indexation, and ring-fenced escrow accounts with strict clawback deadlines.',
        servedFunctions: [
          { id: 'DM_05_04', name: 'DM-05-04 Assess BNG, CIL Liability & S106 Obligations', role: 'Calculates developer liability thresholds during casework assessment' },
          { id: 'DM_06_03', name: 'DM-06-03 Complete Bilateral Section 106 Legal Agreement', role: 'Translates heads of terms into legal covenant schedules for sealing' }
        ],
        ltcs: [
          {
            id: 'ltc_covenant_ledger',
            title: 'Deed & Legal Covenant Ledger',
            tech: 'Structured Legal Contract Ledger',
            desc: 'Maintains positive and restrictive covenants, clause triggers, and developer obligation milestones.'
          },
          {
            id: 'ltc_tariff_calc',
            title: 'CIL & Tariff Calculation Engine',
            tech: 'Statutory Charging Schedule Formula Engine',
            desc: 'Computes Gross Internal Area (GIA) rate multiplied by indexation factors (BCIS All-In TPI).'
          },
          {
            id: 'ltc_trigger_tracker',
            title: 'Commencement & Milestone Trigger Tracker',
            tech: 'Event-Driven Milestone Monitor',
            desc: 'Listens for Building Control commencement notices to trigger staged financial demand notices.'
          },
          {
            id: 'ltc_escrow_audit',
            title: 'Financial Contribution Escrow Ledger',
            tech: 'Double-Entry Financial Subledger',
            desc: 'Allocates collected developer funds to designated capital infrastructure schemes with spend deadlines.'
          }
        ],
        lgamNodes: [
          { code: 'CA-06', layer: 'Corporate Areas', title: 'Financial', desc: 'Corporate ERP, accounts receivable, and municipal capital accounting.' },
          { code: 'CA-08', layer: 'Corporate Areas', title: 'Legal and compliance', desc: 'Council legal case management, sealed contracts, and deed storage.' },
          { code: 'INT-07', layer: 'Integration', title: 'Partner (B2B) integration', desc: 'Secure data exchange with HMLR Land Charges and BC commencement feeds.' }
        ],
        gaps: [
          {
            code: 'G-14',
            title: 'No Local Land Charges / Property Search Node in LGAM',
            desc: 'LGAM lacks a dedicated node for registering planning covenants onto statutory land charge registers, requiring domain adapter architecture.'
          }
        ],
        dslViewSnippet: `view lac_obligations_drilldown of dm.c_cms.lac_obligations {
  title 'LTC Drill-Down: Developer Contributions & Obligations Manager'
  description '''
    De-bundles S106, CIL, and viability covenants into discrete LTC modules:
    Covenant Legal Ledger, Tariff Indexation Engine, Trigger Monitor, and Escrow Subledger.
    Connects to Corporate Legal (CA-08), Corporate Finance (CA-06), and HMLR Land Charges.
  '''

  include
    dm.c_cms.fn_obligations_assess,
    dm.c_cms.fn_s106_completion,
    dm.c_cms.lac_obligations,
    dm.c_cms.lac_obligations.*,
    lgam_ca06,
    lgam_ca08,
    corp_legal,
    corp_finance,
    hmlr

  style dm.c_cms.lac_obligations { color indigo }
  style dm.c_cms.lac_obligations.* { color purple }
  style lgam_* { color slate }
}`
      },

      lac_workflow: {
        id: 'lac_workflow',
        code: 'LAC-03',
        title: 'Statutory Casework Workflow & Clocks',
        kind: 'reusable_lac',
        tags: ['#common', '#gap_G05'],
        commonality: 'Cross-council common',
        container: 'Cross-Container (c_valid, c_cms, c_enforce)',
        summary: 'Enforces statutory determination timeframes (8/13/16 weeks), clock pause rules, extensions of time, and delegation routing.',
        pitchWhyBundled: 'Procurement teams frequently assume generic CRM/BPMN ticket queues (like ServiceNow or Salesforce) solve casework. But statutory casework requires day-accurate statutory clocks, non-linear EIA/EOT clock pauses, parent/child case linkage, and court-tested audit trails.',
        servedFunctions: [
          { id: 'DM_03_03', name: 'DM-03-03 Register Statutory Casework & Allocate Officer', role: 'Starts day-zero statutory clock and matches officer competencies' },
          { id: 'DM_05_03', name: 'DM-05-03 Negotiate & Process Scheme Amendments', role: 'Applies Extension of Time (EOT) agreements and pauses clock triggers' },
          { id: 'DM_06_01', name: 'DM-06-01 Determine under Delegated Officer Powers', role: 'Enforces statutory officer signing authority limits' }
        ],
        ltcs: [
          {
            id: 'ltc_statutory_clock',
            title: 'SLA & Statutory Clock Engine',
            tech: 'Statutory Clock Runner (Day-Accurate Calendar Engine)',
            desc: 'Enforces 8-week (minor), 13-week (major), and 16-week (EIA) clocks, handling EOT agreements and fee refund deadlines.'
          },
          {
            id: 'ltc_bpmn_state',
            title: 'BPMN Casework State Machine',
            tech: 'Temporal Workflow / BPMN 2.0 Orchestrator',
            desc: 'Controls allowed transitions between casework stages, spurs, and post-determination condition approval loops.'
          },
          {
            id: 'ltc_allocation_matrix',
            title: 'Workforce & Case Officer Allocation Matrix',
            tech: 'Capacity & Competence Matcher',
            desc: 'Assigns casework based on officer experience class, active caseload volume, and geographic ward.'
          },
          {
            id: 'ltc_audit_trail',
            title: 'Immutable Statutory Audit Log',
            tech: 'Cryptographically Chained Audit Ledger',
            desc: 'Records every officer action, document upload, and statutory sign-off for Judicial Review defense.'
          }
        ],
        lgamNodes: [
          { code: 'CAP-09', layer: 'Capabilities', title: 'Workflow', desc: 'Generic task routing and state orchestration across the council.' },
          { code: 'SEC-02', layer: 'Security', title: 'Identity and access management (IAM)', desc: 'Enterprise staff directory, SSO, and delegated signing roles.' }
        ],
        gaps: [
          {
            code: 'G-05',
            title: 'No Explicit Case Management Node in LGAM',
            desc: 'LGAM only publishes generic CAP-09 Workflow. Regulatory casework requires a dedicated Case Management capability with statutory clock rules.'
          },
          {
            code: 'G-11',
            title: 'Citizen Identity (CAP-05) vs Staff IAM (SEC-02)',
            desc: 'Staff delegated signing requires strict legal audit trail under council constitution, distinct from citizen portal login.'
          }
        ],
        dslViewSnippet: `view lac_workflow_drilldown of dm.c_cms.lac_workflow {
  title 'LTC Drill-Down: Statutory Casework Workflow & Clocks'
  description '''
    Demonstrates why generic Workflow (CAP-09) is insufficient for regulatory casework:
    Decomposes into Statutory Clock SLA Engine (handling 8/13/16-week clocks, EOT pauses),
    BPMN State Machine, Allocation Matrix, and Court-Tested Audit Ledger.
  '''

  include
    dm.c_cms.fn_site_visit,
    dm.c_cms.fn_policy_assess,
    dm.c_cms.fn_amendments,
    dm.c_cms.fn_delegated_signoff,
    dm.c_cms.lac_workflow,
    dm.c_cms.lac_workflow.*,
    lgam_cap09,
    lgam_sec02

  style dm.c_cms.lac_workflow { color cyan }
  style dm.c_cms.lac_workflow.* { color purple }
  style lgam_* { color slate }
}`
      },

      lac_spatial: {
        id: 'lac_spatial',
        code: 'LAC-04',
        title: 'Spatial Screening & Constraint Overlay Engine',
        kind: 'reusable_lac',
        tags: ['#common', '#gap_G10'],
        commonality: 'Shared across planning',
        container: 'Cross-Container (c_intake, c_valid, c_cms)',
        summary: 'Performs geometric buffering and polygon intersections against statutory constraints and resolves UPRN/LLPG addresses.',
        pitchWhyBundled: 'Typically conflated into "Council GIS". But while GIS is an interactive desktop mapping tool, this capability is a headless, high-throughput spatial analysis engine embedded in the casework pipeline.',
        servedFunctions: [
          { id: 'DM_01_01', name: 'DM-01-01 Pre-Application Advice Screening', role: 'Identifies early constraint triggers for prospective applicants' },
          { id: 'DM_03_02', name: 'DM-03-02 Check Site Constraints & Planning History', role: 'Intersects red-line site polygon against statutory constraint buffers' },
          { id: 'DM_05_01', name: 'DM-05-01 Conduct Case Officer Site Inspection', role: 'Projects constraint boundaries into mobile field-inspection tools' }
        ],
        ltcs: [
          {
            id: 'ltc_geom_buffer',
            title: 'Spatial Buffer & Geometric Intersection Engine',
            tech: 'High-Performance Spatial Topology Server',
            desc: 'Calculates real-time proximity to SSSIs, listed buildings, flood zones 2/3, and Tree Preservation Orders (TPOs).'
          },
          {
            id: 'ltc_gazetteer_match',
            title: 'UPRN / USRN Address Matching Pipeline',
            tech: 'AddressBase Premium Matching Algorithm',
            desc: 'Resolves colloquial or unaddressed plot descriptions to definitive Ordnance Survey UPRN polygons.'
          },
          {
            id: 'ltc_constraint_cache',
            title: 'Statutory Constraint Layer Cache',
            tech: 'Vector Tile & GeoJSON Cache',
            desc: 'Provides sub-second querying of statutory datasets updated from Natural England, Historic England, and the EA.'
          }
        ],
        lgamNodes: [
          { code: 'CA-07', layer: 'Corporate Areas', title: 'Geographical', desc: 'Corporate GIS infrastructure, base mapping licence, and corporate gazetteer.' },
          { code: 'DAT-08', layer: 'Data and Information', title: 'Geospatial data', desc: 'Underlying geospatial layers, shapefiles, and open data geometries.' }
        ],
        gaps: [
          {
            code: 'G-10',
            title: 'Corporate GIS Service (CA-07) vs Geospatial Data (DAT-08)',
            desc: 'Separates corporate platform provisioning from domain-specific automated spatial query services.'
          }
        ],
        dslViewSnippet: `view lac_spatial_drilldown of dm.c_cms.lac_spatial {
  title 'LTC Drill-Down: Spatial Screening & Constraint Overlay Engine'
  description '''
    Clarifies the critical distinction between Corporate GIS (CA-07) and Geospatial Data (DAT-08):
    Decomposes into Spatial Buffer & Intersection Engine, UPRN/USRN Address Matcher,
    and Statutory Constraint Layer Cache.
  '''

  include
    dm.c_intake.fn_pre_app,
    dm.c_valid.fn_site_history,
    dm.c_cms.fn_site_visit,
    dm.c_cms.lac_spatial,
    dm.c_cms.lac_spatial.*,
    lgam_ca07,
    lgam_dat08,
    corp_gis

  style dm.c_cms.lac_spatial { color cyan }
  style dm.c_cms.lac_spatial.* { color purple }
  style lgam_* { color slate }
}`
      },

      lac_documents: {
        id: 'lac_documents',
        code: 'LAC-05',
        title: 'Case File & Redaction Repository',
        kind: 'reusable_lac',
        tags: ['#common', '#gap_G08'],
        commonality: 'Shared across planning',
        container: 'Cross-Container (c_valid, c_consult, c_cms, c_pubrec)',
        summary: 'Cryptographically secured document repository managing automatic PII redaction, raster-to-PDF/A OCR, and statutory public inspection access.',
        pitchWhyBundled: 'Often treated as commodity SharePoint or Google Drive. However, statutory planning files require automated AI redaction of personal signatures/emails under GDPR, drawing scale verification, immutable retention, and public register access gates.',
        servedFunctions: [
          { id: 'DM_04_03', name: 'DM-04-03 Publish Case onto Public Planning Register', role: 'Provides redacted drawings and documents for statutory public inspection' },
          { id: 'DM_05_05', name: 'DM-05-05 Author Officer Report', role: 'Binds plans, evidence, and consultation responses into immutable case bundle' }
        ],
        ltcs: [
          {
            id: 'ltc_pii_redaction',
            title: 'Automated PII Redaction Pipeline',
            tech: 'Computer Vision & NLP Entity Extractor',
            desc: 'Detects and redacts handwritten signatures, personal phone numbers, emails, and sensitive medical/financial data.'
          },
          {
            id: 'ltc_ocr_conversion',
            title: 'Document Conversion & Plan OCR Engine',
            tech: 'High-throughput PDF/Raster OCR Engine',
            desc: 'Converts submitted plans, sections, and elevation drawings to searchable, accessible PDF/A-1b format.'
          },
          {
            id: 'ltc_casefile_store',
            title: 'Statutory Case File Store',
            tech: 'Content-Addressed Object Storage',
            desc: 'Preserves cryptographic hash-chained case file revisions for legal proceedings and PINS appeals.'
          }
        ],
        lgamNodes: [
          { code: 'DAT-06', layer: 'Data and Information', title: 'Document and records management', desc: 'Corporate EDRMS and archival storage.' },
          { code: 'FT-AI-03', layer: 'Foundational Technology', title: 'Generative AI', desc: 'Machine learning for visual document entity extraction and redaction.' }
        ],
        gaps: [
          {
            code: 'G-08',
            title: 'No Public Planning Register Node in LGAM',
            desc: 'LGAM maps registers to generic websites (CI-06) + document management (DAT-06), missing the statutory legal obligation to maintain an unalterable planning register.'
          }
        ],
        dslViewSnippet: `view lac_documents_drilldown of dm.c_cms.lac_documents {
  title 'LTC Drill-Down: Case File & Redaction Repository'
  description '''
    Decomposes document management into Automated PII Redaction Pipeline (OCR/NLP),
    Plan Vector Conversion, and Immutable Statutory Case File Store.
    Underpinned by LGAM DAT-06 Document Management and FT-AI-03 Generative AI.
  '''

  include
    dm.c_consult.fn_public_register,
    dm.c_cms.fn_officer_report,
    dm.c_cms.lac_documents,
    dm.c_cms.lac_documents.*,
    lgam_dat06,
    lgam_ft_ai03

  style dm.c_cms.lac_documents { color cyan }
  style dm.c_cms.lac_documents.* { color purple }
  style lgam_* { color slate }
}`
      }
    };

    // ==========================================================================
    // UI Rendering Functions
    // ==========================================================================

    

// Capability ID Aliases Map to link DM_DATA components to DRILLDOWN_LACS specs
var DRILLDOWN_ALIASES = {
  'cms_policy_engine': 'lac_policy',
  'cms_assess': 'lac_policy',
  'lac_policy': 'lac_policy',
  'cms_dev_obligations': 'lac_obligations',
  'cms_infrastructure_levy': 'lac_obligations',
  'lac_obligations': 'lac_obligations',
  'cms_workflow': 'lac_workflow',
  'valid_docketing': 'lac_workflow',
  'lac_workflow': 'lac_workflow',
  'portal_spatial': 'lac_spatial',
  'pubrec_spatial': 'lac_spatial',
  'gis': 'lac_spatial',
  'lac_spatial': 'lac_spatial',
  'doc_mgmt': 'lac_documents',
  'consult_moderation': 'lac_documents',
  'pubrec_register_portal': 'lac_documents',
  'lac_documents': 'lac_documents'
};

// Get rich 4-tier drilldown data for ANY component
DiagramRenderer.prototype.getDrillDownData = function(compOrId) {
  var compId = (typeof compOrId === 'string') ? compOrId.replace(/^[A-Z]+_/, '') : (compOrId.id ? compOrId.id.replace(/^[A-Z]+_/, '') : '');
  var matchedKey = DRILLDOWN_ALIASES[compId];
  if (matchedKey && DRILLDOWN_LACS[matchedKey]) {
    return JSON.parse(JSON.stringify(DRILLDOWN_LACS[matchedKey]));
  }

  // Fallback: Dynamically synthesize 4-tier model from DM_DATA
  var data = this.data || (typeof window !== 'undefined' ? window.DM_DATA : null);
  var comp = (typeof compOrId === 'object' && compOrId !== null) ? compOrId : (data ? this.findComponent(data, compId) : null);
  if (!comp) {
    comp = { id: compId, label: compId.replace(/_/g, ' ') };
  }

  var eType = this.getCompEntityType(comp);
  var kindText = this.getEntityTypeLabel(eType);
  var comm = this.getCommonalityBadgeMeta(comp).text;
  var containerObj = data ? this.findContainerForComponent(data, comp.id) : null;
  var containerName = containerObj ? containerObj.label : 'General Architecture Container';

  // Find upstream functions
  var servedFunctions = [];
  if (data && Array.isArray(data.components)) {
    data.components.forEach(function(c) {
      var isFunc = (c.type === 'function' || c.entityType === 'function');
      if (isFunc) {
        var servesThis = (Array.isArray(c.servedByLacs) && c.servedByLacs.indexOf(comp.id) !== -1) ||
                         (Array.isArray(c.uses) && c.uses.indexOf(comp.id) !== -1);
        if (servesThis) {
          servedFunctions.push({
            id: c.lifecycleStage || c.id,
            name: c.label,
            role: (c.detail && c.detail.purpose && c.detail.purpose.summary) || 'Direct casework operation'
          });
        }
      }
    });
  }
  if (servedFunctions.length === 0) {
    servedFunctions.push({
      id: comp.lifecycleStage || 'DM-Pxx',
      name: comp.label + ' Operational Execution',
      role: 'Statutory Development Management Casework'
    });
  }

  // Decomposed LTCs
  var ltcs = [];
  var ltcIds = Array.isArray(comp.deployedOnto) ? comp.deployedOnto : (Array.isArray(comp.servedByLtcs) ? comp.servedByLtcs : []);
  if (data && ltcIds.length > 0) {
    ltcIds.forEach(function(lid) {
      var ltcComp = (function() {
        for (var i = 0; i < data.components.length; i++) {
          if (data.components[i].id === lid) return data.components[i];
        }
        return null;
      })();
      if (ltcComp) {
        ltcs.push({
          id: ltcComp.id,
          title: ltcComp.label,
          tech: (ltcComp.detail && ltcComp.detail.purpose && ltcComp.detail.purpose.summary) || 'Internal Logical Technical Engine',
          desc: ltcComp.genericAbility || 'Provides modular software capability decoupled from proprietary platforms.'
        });
      }
    });
  }
  if (ltcs.length === 0) {
    ltcs.push({
      id: comp.id + '_engine',
      title: comp.label + ' Core Software Engine',
      tech: 'Standardized Logical Technical Capability (LTC)',
      desc: 'Decoupled logical execution unit operating independently of physical vendor suite.'
    });
  }

  // LGAM Published Nodes
  var lgamNodes = [];
  if (Array.isArray(comp.lgamNodes)) {
    lgamNodes = comp.lgamNodes;
  } else if (comp.lgam) {
    lgamNodes.push({
      code: comp.lgam.code || (comp.lgam.layer ? comp.lgam.layer.substring(0,3).toUpperCase() : 'LGAM'),
      layer: comp.lgam.layer || 'Capabilities',
      title: comp.lgam.component || comp.lgam.domain || 'Published Building Block',
      desc: 'Cabinet Office Local Government Reference Architecture node.'
    });
  } else {
    lgamNodes.push({
      code: 'CAP-09',
      layer: 'Capabilities',
      title: 'Workflow & Case Realisation',
      desc: 'Published LGAM Landing-Page Capability Node.'
    });
  }

  // Specificity Gaps
  var gaps = [];
  var gapId = comp.specificityGapId || comp.lgamGap || (comp.gaps && comp.gaps[0] && comp.gaps[0].code) || comp.gapCode;
  if (gapId) {
    gaps.push({
      code: gapId,
      title: 'Cabinet Office LGAM Specificity Gap ' + gapId,
      desc: comp.specificityGapNote || 'Generic cross-cutting node requires local planning domain specialization to avoid monolithic lock-in.'
    });
  }

  return {
    id: comp.id,
    code: comp.lifecycleStage || 'LAC-' + comp.id.substring(0, 4).toUpperCase(),
    title: comp.label,
    kind: kindText,
    commonality: comm,
    container: containerName,
    summary: comp.genericAbility || (comp.detail && comp.detail.purpose && comp.detail.purpose.summary) || 'Modular capability in Development Management casework.',
    pitchWhyBundled: (comp.reuseAssessment && (comp.reuseAssessment.verdict || comp.reuseAssessment.summary)) ||
                     'Historically bundled inside proprietary planning suites. De-bundling into explicit Logical Technical Capabilities restores architectural agility, open interfaces, and reusable components across Building Control and Planning Policy.',
    servedFunctions: servedFunctions,
    ltcs: ltcs,
    lgamNodes: lgamNodes,
    gaps: gaps,
    dslViewSnippet: 'view ' + comp.id + '_drilldown of dm.' + comp.id + ' {\n  title \'LTC Drill-Down: ' + comp.label + '\'\n  include *\n}'
  };
};

// Render full 4-Tier Realisation HTML matching likec4-ltc-drilldown-mockup.html
DiagramRenderer.prototype.renderLevel3Html = function(compOrId, currentSelectedId) {
  var self = this;
  var lac = self.getDrillDownData(compOrId);
  var activeKey = lac.id;

  // Build capability selection tabs (5 core showcase capabilities + current)
  var showcaseKeys = ['lac_policy', 'lac_obligations', 'lac_workflow', 'lac_spatial', 'lac_documents'];
  if (showcaseKeys.indexOf(activeKey) === -1 && DRILLDOWN_LACS[activeKey]) {
    showcaseKeys.push(activeKey);
  }
  if (showcaseKeys.indexOf(activeKey) === -1) {
    showcaseKeys.unshift(activeKey);
  }

  var tabsHtml = '';
  showcaseKeys.forEach(function(key) {
    var item = (key === activeKey) ? lac : (DRILLDOWN_LACS[key] || self.getDrillDownData(key));
    var isActive = key === activeKey;
    var shortTitle = item.title.split('&')[0].replace('Planning', '').trim();
    tabsHtml += '<button type="button" class="lac-tab-chip ' + (isActive ? 'active' : '') + '" onclick="window.openDrillDownModal(\'' + key + '\')">' +
                '<span>' + self.escapeHtml(item.code) + '</span> ' +
                '<span>' + self.escapeHtml(shortTitle) + '</span>' +
                '</button>';
  });

  // Tier 1: Upstream Functions
  var functionsHtml = '';
  lac.servedFunctions.forEach(function(fn) {
    functionsHtml += '<div class="fn-node" style="flex:1; min-width:180px; background:#ffffff; border:1px solid #86efac; border-left:4px solid #16a34a; border-radius:4px; padding:8px 12px;">' +
                     '  <div class="fn-code" style="font-size:11px; font-weight:700; color:#15803d; text-transform:uppercase;">' + self.escapeHtml(fn.id) + '</div>' +
                     '  <div class="fn-name" style="font-size:13px; font-weight:700; color:#0f172a; margin:2px 0;">' + self.escapeHtml(fn.name) + '</div>' +
                     '  <div style="font-size:11px; color:#166534; margin-top:2px;">Role: ' + self.escapeHtml(fn.role) + '</div>' +
                     '</div>';
  });

  // Tier 3: Decomposed LTCs
  var ltcsHtml = '';
  lac.ltcs.forEach(function(ltc) {
    ltcsHtml += '<div class="ltc-card" style="cursor:pointer;" onclick="window.showDetail(\'' + ltc.id + '\'); if(window.selectUnifiedComponent) window.selectUnifiedComponent(\'' + ltc.id + '\');" title="Click to inspect in Authoritative Inspector">' +
                '  <div class="ltc-tech-label">' + self.escapeHtml(ltc.tech) + '</div>' +
                '  <div class="ltc-title">' + self.escapeHtml(ltc.title) + '</div>' +
                '  <div class="ltc-desc">' + self.escapeHtml(ltc.desc) + '</div>' +
                '  <div style="font-size:10.5px; color:#7e22ce; margin-top:6px; font-weight:600;">&rarr; Inspect technology component</div>' +
                '</div>';
  });

  // Tier 4: LGAM Nodes
  var lgamHtml = '';
  lac.lgamNodes.forEach(function(node) {
    lgamHtml += '<div class="lgam-card">' +
                '  <div class="lgam-layer">' + self.escapeHtml(node.layer) + ' &bull; Published Node</div>' +
                '  <div class="lgam-title"><strong>' + self.escapeHtml(node.code) + '</strong> ' + self.escapeHtml(node.title) + '</div>' +
                '  <div style="font-size:11px; color:#475569;">' + self.escapeHtml(node.desc) + '</div>' +
                '</div>';
  });

  // Gaps
  var gapsHtml = '';
  lac.gaps.forEach(function(g) {
    gapsHtml += '<div class="callout-box gap" style="margin-top:10px;">' +
                '  <div class="callout-title" style="color:#b91c1c;">' +
                '    <span class="tab6-card__friction-pill" style="background:#fee2e2; border-color:#f87171; color:#991b1b; font-weight:800; font-size:11px; margin-right:6px;">' + self.escapeHtml(g.code) + '</span>' +
                '    ' + self.escapeHtml(g.title) +
                '  </div>' +
                '  <p style="font-size:12.5px; color:#334155; margin:4px 0 0;">' + self.escapeHtml(g.desc) + '</p>' +
                '</div>';
  });

  return '<div class="drilldown-container">' +
         '  <!-- LAC Switcher Tabs -->' +
         '  <div class="lac-selector-tabs" style="margin-bottom:14px;">' +
         '    <span style="font-size:12px; font-weight:700; color:#64748b; display:flex; align-items:center; margin-right:4px;">Select Capability:</span>' +
         tabsHtml +
         '  </div>' +
         '  <!-- 4-Tier Interactive Architecture Stage -->' +
         '  <div class="tier-diagram-stage">' +
         '    <!-- Tier 1: Upstream Functions -->' +
         '    <div class="tier-block" style="background:#f0fdf4; border-color:#86efac;">' +
         '      <div class="tier-label" style="color:#166534;">&#9874; Tier 1: Upstream Operational Business Functions (Served by this Capability)</div>' +
         '      <div style="display:flex; gap:10px; flex-wrap:wrap;">' + functionsHtml + '</div>' +
         '    </div>' +
         '    <!-- Connector Down -->' +
         '    <div class="tier-connector-arrow"><span>&#9660;</span> is served by (TOGAF 10 Relationship) <span>&#9660;</span></div>' +
         '    <!-- Tier 2: Logical Application Component (LAC) -->' +
         '    <div class="tier-block" style="background:#eff6ff; border:2px solid #1d70b8;">' +
         '      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">' +
         '        <div class="tier-label" style="color:#1d70b8; margin-bottom:0;">Tier 2: Logical Application Component (LAC) &mdash; The De-bundled Bounded Software Engine</div>' +
         '        <div>' +
         '          <span class="tab6-scope-badge tab6-scope-badge--domain" style="font-weight:700; margin-right:6px;">' + self.escapeHtml(lac.commonality) + '</span>' +
         '          <span class="govuk-tag" style="background:#1d70b8; color:#ffffff; font-size:11px;">' + self.escapeHtml(lac.kind) + '</span>' +
         '        </div>' +
         '      </div>' +
         '      <div style="margin-top:10px;">' +
         '        <h3 style="font-size:18px; font-weight:700; color:#0f172a; margin:0 0 4px;">' + self.escapeHtml(lac.code) + ': ' + self.escapeHtml(lac.title) + '</h3>' +
         '        <p style="font-size:13px; color:#334155; margin:0;">' + self.escapeHtml(lac.summary) + '</p>' +
         '      </div>' +
         '    </div>' +
         '    <!-- Connector Down -->' +
         '    <div class="tier-connector-arrow"><span>&#9660;</span> decomposes into (LikeC4 Hierarchical Element Nesting) <span>&#9660;</span></div>' +
         '    <!-- Tier 3: Decomposed LTCs -->' +
         '    <div class="tier-block" style="background:#fcfaff; border-color:#c084fc;">' +
         '      <div class="tier-label" style="color:#6b21a8;">&#9881; Tier 3: Decomposed Logical Technical Capabilities (LTCs) &mdash; Internal Software Engines</div>' +
         '      <div class="ltc-grid">' + ltcsHtml + '</div>' +
         '    </div>' +
         '    <!-- Connector Down -->' +
         '    <div class="tier-connector-arrow"><span>&#9660;</span> underpinned by / realised by published standard <span>&#9660;</span></div>' +
         '    <!-- Tier 4: LGAM Nodes -->' +
         '    <div class="tier-block" style="background:#f8fafc; border-color:#94a3b8;">' +
         '      <div class="tier-label" style="color:#334155;">&#9638; Tier 4: Published Cabinet Office LGAM Standard Nodes (86-Node Published Catalogue)</div>' +
         '      <div class="lgam-grid">' + lgamHtml + '</div>' +
         '    </div>' +
         '  </div>' +
         '  <!-- Why Bundling Fails Insight -->' +
         '  <div class="callout-box" style="margin-top:14px;">' +
         '    <div class="callout-title">&#128161; Architectural Pitch Insight: Why Bundling Creates Confusion for Stakeholders</div>' +
         '    <p style="margin:4px 0 0; font-size:13px; color:#334155;">' + self.escapeHtml(lac.pitchWhyBundled) + '</p>' +
         '  </div>' +
         '  <!-- Specificity Gaps -->' +
         gapsHtml +
         '</div>';
};

// Universal Modal Controller for 4-Tier LTC & LGAM Drill-Down
(function() {
  if (typeof window === 'undefined') return;

  function ensureModalContainer() {
    var modal = document.getElementById('c4-drilldown-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'c4-drilldown-modal';
      modal.className = 'drilldown-modal-backdrop';
      modal.style.display = 'none';
      modal.innerHTML = 
        '<div class="drilldown-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="drilldown-modal-title">' +
        '  <div class="drilldown-modal-header">' +
        '    <div>' +
        '      <span class="govuk-tag govuk-tag--turquoise" style="font-size:11px; font-weight:700;">Level 3 Scoped View</span>' +
        '      <h2 id="drilldown-modal-title" style="font-size:18px; font-weight:700; color:#0b0c0c; margin:4px 0 0;">4-Tier LTC &amp; LGAM Realisation Stack</h2>' +
        '    </div>' +
        '    <button type="button" class="drilldown-modal-close" onclick="window.closeDrillDownModal()" aria-label="Close modal">&times;</button>' +
        '  </div>' +
        '  <div class="drilldown-modal-body" id="drilldown-modal-body">' +
        '  </div>' +
        '</div>';
      document.body.appendChild(modal);

      // Close on backdrop click
      modal.addEventListener('click', function(e) {
        if (e.target === modal) {
          window.closeDrillDownModal();
        }
      });

      // Close on Escape key
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.style.display !== 'none') {
          window.closeDrillDownModal();
        }
      });
    }
    return modal;
  }

  window.openDrillDownModal = function(compOrId) {
    var modal = ensureModalContainer();
    var body = document.getElementById('drilldown-modal-body');
    if (!body) return;

    var renderer = window.tab6Renderer || (window.currentDiagramRenderer ? window.currentDiagramRenderer : new DiagramRenderer({ data: window.DM_DATA }));
    body.innerHTML = renderer.renderLevel3Html(compOrId);
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  };

  window.closeDrillDownModal = function() {
    var modal = document.getElementById('c4-drilldown-modal');
    if (modal) {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
  };
})();


// ==========================================================================
// FIRST-CLASS CONSTRAINTS, LEGISLATION & STANDARDS EXTENSION (v3)
// Standard Profile (SP1-SP11) & GOV.UK Inspector Accordion Controller
// ==========================================================================

(function() {
  if (!DiagramRenderer || !DiagramRenderer.prototype) return;

  var SUBTYPE_CONFIG = {
    legislation: {
      badge: 'Legislation',
      groupTitle: 'Statutory legislation',
      cssModifier: 'legislation',
      label: 'Legislation (Statutory & Policy Driver)',
      sp: 'SP5',
      color: '#4c2c92',
      bg: '#f3f2f1',
      border: '#4c2c92',
      tagClass: 'govuk-tag--purple'
    },
    timeRequirement: {
      badge: 'Time limit',
      groupTitle: 'Statutory time limits & clocks',
      cssModifier: 'time-requirement',
      label: 'Time limit (Statutory Clocks & SLAs)',
      sp: 'SP5 / SP3',
      color: '#6e5100',
      bg: '#fff7bf',
      border: '#6e5100',
      tagClass: 'govuk-tag--yellow'
    },
    dataStandard: {
      badge: 'Data standard',
      groupTitle: 'Data & interoperability standards',
      cssModifier: 'data-standard',
      label: 'Data standard (Schemas & Identifiers)',
      sp: 'SP7 / SP6',
      color: '#10403c',
      bg: '#d5ecef',
      border: '#10403c',
      tagClass: 'govuk-tag--turquoise'
    },
    ruleSchedule: {
      badge: 'Rule schedule',
      groupTitle: 'Rule schedules & tariffs',
      cssModifier: 'rule-schedule',
      label: 'Rule schedule (Domain Rules & Tariffs)',
      sp: 'SP11 / SP6',
      color: '#003078',
      bg: '#dbeeff',
      border: '#1d70b8',
      tagClass: 'govuk-tag--blue'
    },
    operationalConstraint: {
      badge: 'Governance',
      groupTitle: 'Operational & constitutional governance',
      cssModifier: 'governance',
      label: 'Governance (Operational & Constitutional)',
      sp: 'SP5 / SP6',
      color: '#383f43',
      bg: '#f3f2f1',
      border: '#505a5f',
      tagClass: 'govuk-tag--grey'
    }
  };

  function formatRelType(type) {
    var map = {
      mandates: 'Mandates statutory requirement',
      prescribes: 'Prescribes standard / procedure',
      imposes: 'Imposes operational constraint',
      gatedBy: 'Gated by timeclock / pre-condition',
      conformsTo: 'Conforms to data standard',
      usesIdentifier: 'Uses canonical identifier',
      drivesVariation: 'Drives local divergence'
    };
    return map[type] || type;
  }

  function cleanConstraintTitle(con) {
    var raw = (con && (con.title || con.shortLabel || con.id)) || '';
    return String(raw)
      .replace(/^(?:LEG|TIME|STD|RULE|CON)-[A-Z0-9-]+:\s*/i, '')
      .replace(/^(?:LEG|TIME|STD|RULE|CON)-/i, '')
      .trim();
  }

  // ── 1. Authoritative Inspector Panel for First-Class Constraints ──
  DiagramRenderer.prototype.generateConstraintPanel = function(data, con, index) {
    var self = this;
    data = data || {};
    var safeIndex = (typeof index === 'number') ? index : 0;
    var safeConKey = String(con.id || 'con').replace(/[^a-zA-Z0-9_-]/g, '_');
    var accId = 'acc-con-' + safeConKey + '-' + safeIndex;
    var cfg = SUBTYPE_CONFIG[con.constraintKind] || SUBTYPE_CONFIG.legislation;
    var html = [];

    html.push('<div id="dm-panel-' + self.escapeHtml(con.id) + '" class="dm-panel dm-panel--constraint" hidden>');

    // Section 1 (Pinned Above Accordion): Canonical Identity & Metamodel Placement
    html.push('  <span class="govuk-caption-m dm-insp-caption">Statutory constraint &middot; ' + self.escapeHtml(cfg.badge) + '</span>');
    html.push('  <h4 class="govuk-heading-m govuk-!-margin-bottom-1">' + self.escapeHtml(cleanConstraintTitle(con)) + '</h4>');
    if (con.authorityOrSource) {
      html.push('  <div class="govuk-body-s dm-secondary govuk-!-margin-bottom-2" style="font-weight:600;">Authority / Statutory Source: ' + self.escapeHtml(con.authorityOrSource) + '</div>');
    }

    html.push('  <div class="dm-insp-badges" style="display:flex; gap:6px; align-items:center; margin-bottom:12px; flex-wrap:wrap;">');
    html.push('    <strong class="govuk-tag ' + cfg.tagClass + '" style="margin-bottom:0; border-radius:0; max-width:none;">' + self.escapeHtml(cfg.label) + '</strong>');
    if (con.differenceId) {
      html.push('    <strong class="govuk-tag govuk-tag--purple" style="margin-bottom:0; border-radius:0; max-width:none;">Configurable variant</strong>');
    }
    html.push('  </div>');

    if (con.externalUrl && /^https?:\/\//i.test(String(con.externalUrl))) {
      var extUrlStr = String(con.externalUrl);
      var extLinkText = extUrlStr.indexOf('legislation.gov.uk') !== -1
        ? 'Open on legislation.gov.uk \u2197'
        : (extUrlStr.indexOf('gov.uk') !== -1 ? 'Open on GOV.UK \u2197' : 'Open authoritative source \u2197');
      html.push('  <p class="govuk-body-s insp-ext-link"><a href="' + self.escapeHtml(extUrlStr) + '" class="govuk-link" target="_blank" rel="noopener noreferrer">' + self.escapeHtml(extLinkText) + '<span class="govuk-visually-hidden"> (opens in new tab)</span></a></p>');
    }

    if (con.description) {
      html.push('  <div class="insp-generic-def" style="background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid ' + cfg.color + '; padding:8px 12px; border-radius:0; margin-bottom:14px; font-size:13px; line-height:1.45;">');
      html.push('    <div style="font-size:11px; font-weight:700; color:#505a5f; margin-bottom:2px;">Statutory Scope &amp; Legal Mandate:</div>');
      html.push('    <div style="color:#0b0c0c;">' + self.escapeHtml(self.sanitizeJargon(con.description)) + '</div>');
      html.push('  </div>');
    }

    if (Array.isArray(con.keyProvisions) && con.keyProvisions.length > 0) {
      html.push('  <div class="insp-key-provisions" style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid ' + cfg.color + '; padding:10px 12px; border-radius:0; margin-bottom:14px;">');
      html.push('    <div class="insp-key-provisions__title">Key statutory provisions</div>');
      html.push('    <ul class="insp-provisions-list">');
      con.keyProvisions.forEach(function(kp) {
        if (!kp) return;
        var kpRef = kp.ref ? String(kp.ref) : '';
        var kpText = kp.text ? String(kp.text) : '';
        html.push('      <li class="insp-provision-item">');
        if (kpRef) {
          html.push('        <span class="govuk-tag ' + cfg.tagClass + ' insp-provision-ref">' + self.escapeHtml(kpRef) + '</span>');
        }
        html.push('        <span style="min-width:0;">' + self.escapeHtml(self.sanitizeJargon(kpText)) + '</span>');
        html.push('      </li>');
      });
      html.push('    </ul>');
      html.push('  </div>');
    }

    // Section 2 (Accordion 1 - Open by Default): Statutory & Legal Lineage
    var rels = Array.isArray(con.constraintRelationships) ? con.constraintRelationships : [];
    var s2 = [];
    if (rels.length === 0) {
      s2.push('      <p class="govuk-body-s dm-secondary" style="margin:0;">Foundational statutory driver with direct governing mandates across development management casework.</p>');
    } else {
      s2.push('      <div class="insp-occurrences-list" style="display:flex; flex-direction:column; gap:6px;">');
      rels.forEach(function(r) {
        var targetCon = (data.constraints || []).find(function(c) { return c.id === r.targetId; });
        var targetComp = !targetCon && self.findComponent ? self.findComponent(data, r.targetId) : null;
        var isInspectable = Boolean(targetCon || targetComp);
        var tCfg = targetCon ? (SUBTYPE_CONFIG[targetCon.constraintKind] || SUBTYPE_CONFIG.legislation) : cfg;
        var tTitle = targetCon ? cleanConstraintTitle(targetCon) : cleanConstraintTitle({ title: r.targetId });
        var relDesc = formatRelType(r.type);

        s2.push('        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid ' + tCfg.color + '; border-radius:0; padding:6px 10px; font-size:12px;">');
        s2.push('          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0; flex:1;">');
        s2.push('            <strong class="govuk-tag ' + tCfg.tagClass + '" style="margin-bottom:0; border-radius:0; font-size:10px; max-width:none;">' + self.escapeHtml(relDesc) + '</strong>');
        s2.push('            <span style="font-weight:700; color:#0b0c0c;">' + self.escapeHtml(tTitle) + '</span>');
        if (r.label) {
          s2.push('            <span style="font-size:11.5px; color:#505a5f;">(' + self.escapeHtml(r.label) + ')</span>');
        }
        s2.push('          </div>');
        if (isInspectable) {
          s2.push('          <button type="button" class="tab6-cap-pill tab6-cap-pill--clickable" style="border-radius:0;" onclick="' + self.makeNavigateOnClick(r.targetId) + '" title="Inspect ' + self.escapeHtml(tTitle) + '">Inspect &rarr;</button>');
        } else {
          s2.push('          <span class="govuk-tag govuk-tag--purple" style="margin-bottom:0; border-radius:0; font-size:10px; max-width:none;">Variation ' + self.escapeHtml(r.targetId) + '</span>');
        }
        s2.push('        </div>');
      });
      s2.push('      </div>');
    }
    var c2Summary = rels.length > 0
      ? (rels.length + ' inter-constraint relationship' + (rels.length === 1 ? '' : 's'))
      : 'Foundational primary statutory driver';

    // Section 3 (Accordion 2): Governed Architecture Scope
    var gov = con.governedEntities || {};
    var fnIds = Array.isArray(gov.functionIds) ? gov.functionIds : [];
    var compIds = Array.isArray(gov.componentIds) ? gov.componentIds : [];
    var exIds = Array.isArray(gov.exchangeIds) ? gov.exchangeIds : [];
    var linkedExs = (data.informationExchanges || []).filter(function(ex) {
      return (Array.isArray(ex.constraintIds) && ex.constraintIds.indexOf(con.id) !== -1) || exIds.indexOf(ex.id) !== -1;
    });

    var s3 = [];
    s3.push('      <div class="fw-connections-block" style="display:flex; flex-direction:column; gap:8px;">');

    s3.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
    s3.push('          <span class="fw-conn-label" style="min-width:130px; font-weight:700; color:#10403c; font-size:11px;">Boundary exchanges (' + linkedExs.length + '):</span>');
    s3.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
    if (linkedExs.length === 0) {
      s3.push('            <span class="govuk-body-s dm-secondary" style="margin:0; font-size:12px;">No boundary exchanges directly standardized.</span>');
    } else {
      linkedExs.forEach(function(ex) {
        var stdObj = ex.dataStandardId ? (data.constraints || []).find(function(c) { return c.id === ex.dataStandardId; }) : null;
        var fmt = ex.format || (stdObj ? (stdObj.shortLabel || stdObj.title) : 'Standardized exchange');
        s3.push('            <div style="background:#ffffff; border:1px solid #b1b4b6; border-left:3px solid #10403c; border-radius:0; padding:4px 8px; font-size:11.5px; color:#0b0c0c; display:inline-flex; align-items:center; flex-wrap:wrap; gap:6px;">');
        s3.push('              <strong>' + self.escapeHtml(ex.title) + '</strong> <span class="dm-rel-verb">' + self.escapeHtml(fmt) + '</span>');
        s3.push('            </div>');
      });
    }
    s3.push('          </div>');
    s3.push('        </div>');

    s3.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
    s3.push('          <span class="fw-conn-label" style="min-width:130px; font-weight:700; color:#005a30; font-size:11px;">Business functions (' + fnIds.length + '):</span>');
    s3.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
    if (fnIds.length === 0) {
      s3.push('            <span class="govuk-body-s dm-secondary" style="margin:0; font-size:12px;">Cross-cutting domain governance.</span>');
    } else {
      fnIds.forEach(function(fid) {
        var fnComp = self.findComponent(data, fid);
        var fnTitle = fnComp ? fnComp.label : self.formatEntityTitle(data, fid);
        s3.push('            ' + self.renderEntityLinkHtml(data, fid, { kind: 'function', label: fnTitle, title: 'Inspect function ' + fnTitle }));
      });
    }
    s3.push('          </div>');
    s3.push('        </div>');

    s3.push('        <div class="fw-conn-row" style="display:flex; align-items:flex-start; gap:6px; font-size:12px;">');
    s3.push('          <span class="fw-conn-label" style="min-width:130px; font-weight:700; color:#003078; font-size:11px;">Components (' + compIds.length + '):</span>');
    s3.push('          <div style="display:flex; flex-wrap:wrap; gap:4px; flex:1;">');
    if (compIds.length === 0) {
      s3.push('            <span class="govuk-body-s dm-secondary" style="margin:0; font-size:12px;">Standardized reference policy with broad architectural impact.</span>');
    } else {
      compIds.forEach(function(cid) {
        var compObj = self.findComponent(data, cid);
        var compTitle = compObj ? compObj.label : self.formatEntityTitle(data, cid);
        s3.push('            ' + self.renderEntityLinkHtml(data, cid, { label: compTitle, title: 'Inspect component ' + compTitle }));
      });
    }
    s3.push('          </div>');
    s3.push('        </div>');
    s3.push('      </div>');

    var c3Summary = linkedExs.length + ' boundary exchanges · ' + fnIds.length + ' functions · ' + compIds.length + ' components';

    // Section 4 (Accordion 3): Metamodel Architecture Alignment
    var s4 = [];
    s4.push('      <div style="background:#f3f2f1; border:1px solid #b1b4b6; border-left:4px solid ' + cfg.color + '; border-radius:0; padding:10px 12px; font-size:12.5px; line-height:1.45;">');
    s4.push('        <div style="font-weight:700; color:#0b0c0c; margin-bottom:4px;">Architecture Traceability Alignment (' + self.escapeHtml(cfg.badge) + '):</div>');
    s4.push('        <div style="color:#0b0c0c;">This entity is formally captured in the reference architecture model as a governing <strong>' + self.escapeHtml(cfg.badge.toLowerCase()) + '</strong> requirement. It participates in bidirectional traceability from statutory legal drivers down to logical software capabilities, eliminating monolithic vendor bundling assumptions.</div>');
    s4.push('      </div>');
    var c4Summary = cfg.badge + ' bidirectional traceability';

    html.push('  <div class="govuk-accordion govuk-!-margin-top-3" data-module="govuk-accordion" id="' + self.escapeHtml(accId) + '">');
    html.push(self.renderAccordionSection(accId, 1, 'Statutory &amp; legal lineage (inter-constraint relationships)', c2Summary, s2.join('\n'), true));
    html.push(self.renderAccordionSection(accId, 2, 'Governed architecture scope (functions, exchanges &amp; components)', c3Summary, s3.join('\n'), false));
    html.push(self.renderAccordionSection(accId, 3, 'Metamodel architecture alignment', c4Summary, s4.join('\n'), false));
    html.push('  </div>');

    html.push('</div>');
    return html.join('\n');
  };

  // ── 2. Section 4 Structured Constraint Pills (Grouped by Distinct Nature) ──
  DiagramRenderer.prototype.renderComponentGoverningConstraintsInner = function(data, comp) {
    var self = this;
    var conIds = (comp && Array.isArray(comp.constraintIds)) ? comp.constraintIds : [];
    if (conIds.length === 0) return '';

    var allConstraints = (data && Array.isArray(data.constraints)) ? data.constraints : [];
    var matchedCons = conIds.map(function(cid) {
      return allConstraints.find(function(c) { return c.id === cid; }) || { id: cid, title: cid, constraintKind: 'ruleSchedule' };
    });

    var groupOrder = ['legislation', 'timeRequirement', 'dataStandard', 'ruleSchedule', 'operationalConstraint'];
    var html = [];
    html.push('      <p class="govuk-body-s" style="margin:0 0 8px; font-size:12px; color:#505a5f;">Governing legislation, statutory time limits, data standards, and rule schedules linked to this component:</p>');

    groupOrder.forEach(function(kindKey) {
      var cfg = SUBTYPE_CONFIG[kindKey];
      var inGroup = matchedCons.filter(function(c) { return (c.constraintKind || 'ruleSchedule') === kindKey; });
      if (inGroup.length === 0 || !cfg) return;

      html.push('      <div class="lgam-constraint-group">');
      html.push('        <h6 class="lgam-constraint-group__heading">' + self.escapeHtml(cfg.groupTitle) + '</h6>');
      html.push('        <div class="lgam-constraint-list">');
      inGroup.forEach(function(c) {
        var displayTitle = cleanConstraintTitle(c);
        html.push('          <button type="button" class="lgam-constraint-link lgam-constraint-link--' + self.escapeHtml(cfg.cssModifier) + '" onclick="' + self.makeNavigateOnClick(c.id) + '" title="Inspect ' + self.escapeHtml(displayTitle) + '">');
        html.push('            <span class="lgam-constraint-link__kind">' + self.escapeHtml(cfg.badge) + '</span>');
        html.push('            <span class="lgam-constraint-link__body">');
        html.push('              <span class="lgam-constraint-link__title">' + self.escapeHtml(displayTitle) + '</span>');
        html.push('              <span class="lgam-constraint-link__arrow" aria-hidden="true">&rarr;</span>');
        html.push('            </span>');
        html.push('          </button>');
      });
      html.push('        </div>');
      html.push('      </div>');
    });

    return html.join('\n');
  };

  DiagramRenderer.prototype.renderComponentGoverningConstraints = function(data, comp) {
    var inner = this.renderComponentGoverningConstraintsInner(data, comp);
    if (!inner) return '';
    return '  <h5 class="govuk-heading-s govuk-!-margin-top-3 govuk-!-margin-bottom-2">Statutory governance, standards &amp; constraints</h5>\n' + inner;
  };

  // ── 3. Visual 4-Tier Constraint Lineage & Impact Chain Modal ──
  DiagramRenderer.prototype.renderConstraintLineageHtml = function(constraintId) {
    var self = this;
    var data = this.data || (typeof window !== 'undefined' ? window.DM_DATA : null);
    if (!data) return '<p>No data model loaded.</p>';

    var allCons = data.constraints || [];
    var currentCon = allCons.find(function(c) { return c.id === constraintId; });
    if (!currentCon) {
      var comp = (data.components || []).find(function(c) { return c.id === constraintId; });
      if (comp && comp.constraintIds && comp.constraintIds.length > 0) {
        currentCon = allCons.find(function(c) { return c.id === comp.constraintIds[0]; });
      }
    }
    if (!currentCon) {
      currentCon = allCons[0] || { id: 'LEG-DMPO-2015', title: 'Town and Country Planning (DMPO) 2015', constraintKind: 'legislation' };
    }

    var tier1 = [];
    if (currentCon.constraintKind === 'legislation') {
      tier1.push(currentCon);
    } else {
      (currentCon.constraintRelationships || []).forEach(function(r) {
        var t = allCons.find(function(c) { return c.id === r.targetId && c.constraintKind === 'legislation'; });
        if (t && tier1.indexOf(t) === -1) tier1.push(t);
      });
      allCons.filter(function(c) { return c.constraintKind === 'legislation'; }).forEach(function(leg) {
        (leg.constraintRelationships || []).forEach(function(r) {
          if (r.targetId === currentCon.id && tier1.indexOf(leg) === -1) {
            tier1.push(leg);
          }
        });
      });
    }
    if (tier1.length === 0) {
      tier1 = allCons.filter(function(c) { return c.constraintKind === 'legislation'; }).slice(0, 3);
    }

    var tier2 = [];
    if (currentCon.constraintKind !== 'legislation') {
      tier2.push(currentCon);
    }
    tier1.forEach(function(leg) {
      (leg.constraintRelationships || []).forEach(function(r) {
        var t = allCons.find(function(c) { return c.id === r.targetId && c.constraintKind !== 'legislation'; });
        if (t && tier2.indexOf(t) === -1) tier2.push(t);
      });
    });
    (currentCon.constraintRelationships || []).forEach(function(r) {
      var t = allCons.find(function(c) { return c.id === r.targetId && c.constraintKind !== 'legislation'; });
      if (t && tier2.indexOf(t) === -1) tier2.push(t);
    });

    var tier3 = [];
    var relevantConIds = [currentCon.id].concat(tier1.map(function(c) { return c.id; }), tier2.map(function(c) { return c.id; }));
    (data.informationExchanges || []).forEach(function(ex) {
      var matches = (ex.constraintIds || []).some(function(cid) { return relevantConIds.indexOf(cid) !== -1; });
      if (matches && tier3.indexOf(ex) === -1) tier3.push(ex);
    });
    if (tier3.length === 0) {
      tier3 = (data.informationExchanges || []).slice(0, 4);
    }

    var tier4Functions = [];
    var tier4Components = [];
    relevantConIds.forEach(function(cid) {
      var conObj = allCons.find(function(c) { return c.id === cid; });
      if (conObj && conObj.governedEntities) {
        (conObj.governedEntities.functionIds || []).forEach(function(fid) {
          var fn = (data.components || []).find(function(c) { return c.id === fid; });
          if (fn && tier4Functions.indexOf(fn) === -1) tier4Functions.push(fn);
        });
        (conObj.governedEntities.componentIds || []).forEach(function(cid2) {
          var compObj = (data.components || []).find(function(c) { return c.id === cid2; });
          if (compObj && tier4Components.indexOf(compObj) === -1) tier4Components.push(compObj);
        });
      }
    });

    if (tier4Functions.length === 0) {
      tier4Functions = (data.components || []).filter(function(c) { return c.type === 'function' || c.entityType === 'function'; }).slice(0, 3);
    }
    if (tier4Components.length === 0) {
      tier4Components = (data.components || []).filter(function(c) { return c.entityType === 'lac' || c.type === 'lac'; }).slice(0, 3);
    }

    var html = [];
    html.push('<div class="constraint-lineage-container" style="display:flex; flex-direction:column; gap:16px;">');

    var curCfg = SUBTYPE_CONFIG[currentCon.constraintKind] || SUBTYPE_CONFIG.legislation;
    html.push('  <div class="tier-block" style="background:#ffffff; border:2px solid ' + curCfg.color + '; border-left:6px solid ' + curCfg.color + '; border-radius:0;">');
    html.push('    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">');
    html.push('      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">');
    html.push('        <strong class="govuk-tag ' + curCfg.tagClass + '" style="margin-bottom:0; border-radius:0;">' + self.escapeHtml(curCfg.label) + '</strong>');
    html.push('        <strong class="govuk-tag" style="background:#0b0c0c; color:#ffffff; font-family:monospace; margin-bottom:0; border-radius:0;">' + self.escapeHtml(currentCon.id) + '</strong>');
    html.push('      </div>');
    html.push('      <span class="govuk-tag" style="background:' + curCfg.color + '; color:#ffffff; font-size:11px; margin-bottom:0; border-radius:0;">Standard Profile ' + self.escapeHtml(currentCon.spElement || curCfg.sp) + '</span>');
    html.push('    </div>');
    html.push('    <h3 class="govuk-heading-s" style="margin:8px 0 4px;">' + self.escapeHtml(currentCon.title) + '</h3>');
    html.push('    <div style="font-size:12px; color:#505a5f;"><strong>Statutory Source:</strong> ' + self.escapeHtml(currentCon.authorityOrSource) + '</div>');
    html.push('    <p class="govuk-body-s" style="margin:6px 0 0; line-height:1.4;">' + self.escapeHtml(currentCon.description) + '</p>');
    html.push('  </div>');

    // TIER 1
    html.push('  <div class="tier-block" style="background:#ffffff; border:1px solid #b1b4b6; border-left:5px solid #4c2c92; border-radius:0;">');
    html.push('    <div class="tier-label" style="color:#4c2c92; font-weight:700; font-size:12px; margin-bottom:8px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">');
    html.push('      <span>Tier 1: Primary Legislation &amp; Statutory Drivers (Standard Profile SP5)</span>');
    html.push('      <span style="font-size:11px; color:#505a5f;">Acts of Parliament, Statutory Instruments &amp; Orders</span>');
    html.push('    </div>');
    html.push('    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:10px;">');
    tier1.forEach(function(leg) {
      var isCur = leg.id === currentCon.id;
      var activeBorder = isCur ? 'border:2px solid #4c2c92;' : 'border:1px solid #b1b4b6; border-left:4px solid #4c2c92;';
      html.push('      <div class="tier-node" onclick="' + self.makeNavigateOnClick(leg.id) + '" style="background:#ffffff; ' + activeBorder + ' border-radius:0; padding:10px; cursor:pointer;" title="Inspect ' + self.escapeHtml(leg.title) + '">');
      html.push('        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">');
      html.push('          <span style="font-family:monospace; font-weight:700; font-size:11px; color:#4c2c92;">' + self.escapeHtml(leg.id) + '</span>');
      if (isCur) html.push('          <span class="govuk-tag govuk-tag--purple" style="font-size:10px; margin-bottom:0; border-radius:0;">SELECTED</span>');
      html.push('        </div>');
      html.push('        <div style="font-weight:700; font-size:13px; color:#0b0c0c; line-height:1.3;">' + self.escapeHtml(leg.title) + '</div>');
      html.push('        <div style="font-size:11.5px; color:#505a5f; margin-top:4px;">' + self.escapeHtml(leg.authorityOrSource) + '</div>');
      html.push('      </div>');
    });
    html.push('    </div>');
    html.push('  </div>');

    html.push('  <div class="tier-connector-arrow" style="text-align:center; color:#4c2c92; font-size:12px; font-weight:700; margin:-8px 0;">&#9660; Mandates Statutory Determination Clocks, Data Standards &amp; Tariffs (SP5/SP7/SP11) &#9660;</div>');

    // TIER 2
    html.push('  <div class="tier-block" style="background:#ffffff; border:1px solid #b1b4b6; border-left:5px solid #1d70b8; border-radius:0;">');
    html.push('    <div class="tier-label" style="color:#003078; font-weight:700; font-size:12px; margin-bottom:8px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">');
    html.push('      <span>Tier 2: Statutory Clocks, Data Standards &amp; Rule Schedules (SP5 / SP7 / SP11)</span>');
    html.push('      <span style="font-size:11px; color:#505a5f;">Standardized Schemas, Statutory Clocks &amp; Charging Schedules</span>');
    html.push('    </div>');
    html.push('    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:10px;">');
    tier2.forEach(function(con) {
      var isCur = con.id === currentCon.id;
      var cCfg = SUBTYPE_CONFIG[con.constraintKind] || SUBTYPE_CONFIG.ruleSchedule;
      var activeBorder = isCur ? ('border:2px solid ' + cCfg.color + ';') : ('border:1px solid #b1b4b6; border-left:4px solid ' + cCfg.color + ';');
      html.push('      <div class="tier-node" onclick="' + self.makeNavigateOnClick(con.id) + '" style="background:#ffffff; ' + activeBorder + ' border-radius:0; padding:10px; cursor:pointer;" title="Inspect ' + self.escapeHtml(con.title) + '">');
      html.push('        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">');
      html.push('          <span style="font-family:monospace; font-weight:700; font-size:11px; color:' + cCfg.color + ';">' + self.escapeHtml(con.id) + '</span>');
      if (isCur) html.push('          <span class="govuk-tag ' + cCfg.tagClass + '" style="font-size:10px; margin-bottom:0; border-radius:0;">SELECTED</span>');
      html.push('        </div>');
      html.push('        <div style="font-weight:700; font-size:13px; color:#0b0c0c; line-height:1.3;">' + self.escapeHtml(con.title) + '</div>');
      html.push('        <div style="font-size:11.5px; color:#505a5f; margin-top:4px;">' + self.escapeHtml((con.description || '').substring(0, 110)) + '...</div>');
      html.push('      </div>');
    });
    html.push('    </div>');
    html.push('  </div>');

    html.push('  <div class="tier-connector-arrow" style="text-align:center; color:#10403c; font-size:12px; font-weight:700; margin:-8px 0;">&#9660; Governs Boundary Payloads &amp; Canonical Information Exchanges (SP7) &#9660;</div>');

    // TIER 3
    html.push('  <div class="tier-block" style="background:#ffffff; border:1px solid #b1b4b6; border-left:5px solid #10403c; border-radius:0;">');
    html.push('    <div class="tier-label" style="color:#10403c; font-weight:700; font-size:12px; margin-bottom:8px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">');
    html.push('      <span>Tier 3: Boundary Information Exchanges (Standard Profile SP7)</span>');
    html.push('      <span style="font-size:11px; color:#505a5f;">Boundary Interoperability, Cross-Agency Payloads &amp; Open Feeds</span>');
    html.push('    </div>');
    html.push('    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:10px;">');
    tier3.forEach(function(ex) {
      var exFmt = ex.format || ex.dataStandardId || 'SP7';
      var exStd = ex.payloadStandard || ex.dataStandardId || ex.format || 'Standardized planning payload';
      html.push('      <div class="tier-node" style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #10403c; border-radius:0; padding:10px;">');
      html.push('        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">');
      html.push('          <span style="font-family:monospace; font-weight:700; font-size:11px; color:#10403c;">' + self.escapeHtml(ex.id) + '</span>');
      html.push('          <span class="dm-rel-verb">' + self.escapeHtml(exFmt) + '</span>');
      html.push('        </div>');
      html.push('        <div style="font-weight:700; font-size:13px; color:#0b0c0c; line-height:1.3;">' + self.escapeHtml(ex.title) + '</div>');
      html.push('        <div style="font-size:11.5px; color:#0b0c0c; margin-top:4px;"><strong>Standard:</strong> ' + self.escapeHtml(exStd) + '</div>');
      html.push('        <div style="font-size:11.5px; color:#505a5f; margin-top:2px;">' + self.escapeHtml((ex.description || '').substring(0, 110)) + '...</div>');
      html.push('      </div>');
    });
    html.push('    </div>');
    html.push('  </div>');

    html.push('  <div class="tier-connector-arrow" style="text-align:center; color:#00703c; font-size:12px; font-weight:700; margin:-8px 0;">&#9660; Executed by Casework Functions (SP3) &amp; De-bundled Software Engines (SP6 LAC/LTC) &#9660;</div>');

    // TIER 4
    html.push('  <div class="tier-block" style="background:#ffffff; border:1px solid #b1b4b6; border-left:5px solid #00703c; border-radius:0;">');
    html.push('    <div class="tier-label" style="color:#005a30; font-weight:700; font-size:12px; margin-bottom:8px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">');
    html.push('      <span>Tier 4: Executing Planning Functions &amp; Software Engines (SP3 &amp; SP6 LAC/LTC)</span>');
    html.push('      <span style="font-size:11px; color:#505a5f;">Automated Casework Execution &amp; Statutory Enforcement</span>');
    html.push('    </div>');
    html.push('    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:10px;">');
    tier4Functions.forEach(function(fn) {
      html.push('      <div class="tier-node" onclick="' + self.makeNavigateOnClick(fn.id) + '" style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #00703c; border-radius:0; padding:10px; cursor:pointer;" title="Click to inspect function">');
      html.push('        <div style="font-family:monospace; font-weight:700; font-size:11px; color:#005a30;">' + self.escapeHtml(fn.id) + '</div>');
      html.push('        <div style="font-weight:700; font-size:13px; color:#0b0c0c; margin-top:2px;">' + self.escapeHtml(fn.label) + '</div>');
      html.push('        <div style="font-size:11px; color:#005a30; margin-top:4px;">Function / Casework Activity</div>');
      html.push('      </div>');
    });
    tier4Components.forEach(function(c) {
      var compCommLabel = self.getCommonalityBadgeMeta ? self.getCommonalityBadgeMeta(c).text : (c.commonality || 'Logical Application Component');
      html.push('      <div class="tier-node" onclick="' + self.makeNavigateOnClick(c.id) + '" style="background:#ffffff; border:1px solid #b1b4b6; border-left:4px solid #1d70b8; border-radius:0; padding:10px; cursor:pointer;" title="Click to inspect component">');
      html.push('        <div style="font-family:monospace; font-weight:700; font-size:11px; color:#1d70b8;">' + self.escapeHtml(c.id) + '</div>');
      html.push('        <div style="font-weight:700; font-size:13px; color:#0b0c0c; margin-top:2px;">' + self.escapeHtml(c.label) + '</div>');
      html.push('        <div style="font-size:11px; color:#003078; margin-top:4px;">' + self.escapeHtml(compCommLabel) + '</div>');
      html.push('      </div>');
    });
    html.push('    </div>');
    html.push('  </div>');

    html.push('</div>');
    return html.join('\n');
  };

  // ── 4. GOV.UK Accordion Controller for Dynamically Injected / Cloned Panels ──
  function initInspectorAccordions(rootEl) {
    if (typeof document === 'undefined') return;
    if (typeof DiagramRenderer === 'function' && DiagramRenderer.prototype && typeof DiagramRenderer.prototype.ensureInspectorStyles === 'function') {
      DiagramRenderer.prototype.ensureInspectorStyles();
    }

    var scope = rootEl || document;
    var accordions = [];
    if (scope && scope.classList && scope.classList.contains('govuk-accordion')) {
      accordions.push(scope);
    }
    if (scope && typeof scope.querySelectorAll === 'function') {
      var found = scope.querySelectorAll('.govuk-accordion');
      for (var i = 0; i < found.length; i++) {
        if (accordions.indexOf(found[i]) === -1) accordions.push(found[i]);
      }
    }

    var hasGovukFrontend = typeof window !== 'undefined' &&
      window.GOVUKFrontend &&
      typeof window.GOVUKFrontend.Accordion === 'function';

    accordions.forEach(function(acc) {
      if (
        acc.classList.contains('govuk-accordion--initialised') ||
        acc.__govukAccordionInit ||
        acc.__inspectorAccBound ||
        acc.hasAttribute('data-govuk-accordion-init') ||
        acc.querySelector('.govuk-accordion__controls')
      ) {
        return;
      }

      if (hasGovukFrontend) {
        try {
          acc.__govukAccordionInit = true;
          new window.GOVUKFrontend.Accordion(acc);
          acc.classList.add('govuk-accordion--initialised');
          acc.setAttribute('data-govuk-init', 'true');
          return;
        } catch (err) {
          acc.__govukAccordionInit = false;
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('GOVUKFrontend.Accordion init warning:', err);
          }
        }
      }

      // Lightweight fallback enhancer when GOVUKFrontend is not loaded (e.g. standalone Node tests)
      acc.__inspectorAccBound = true;
      acc.__govukAccordionInit = true;
      acc.setAttribute('data-govuk-init', 'true');
      acc.setAttribute('data-inspector-acc-init', 'true');
      acc.classList.add('govuk-accordion--initialised');

      var sections = Array.prototype.slice.call(acc.querySelectorAll('.govuk-accordion__section'));
      if (sections.length === 0) return;

      var controls = acc.querySelector('.govuk-accordion__controls');
      var showAllBtn = controls ? controls.querySelector('.govuk-accordion__show-all') : null;
      if (!controls) {
        controls = document.createElement('div');
        controls.className = 'govuk-accordion__controls';
        showAllBtn = document.createElement('button');
        showAllBtn.type = 'button';
        showAllBtn.className = 'govuk-accordion__show-all';
        showAllBtn.setAttribute('aria-expanded', 'false');
        showAllBtn.innerHTML =
          '<span class="govuk-accordion-nav__chevron govuk-accordion-nav__chevron--down" aria-hidden="true"></span>' +
          '<span class="govuk-accordion__show-all-text">Show all sections</span>';
        controls.appendChild(showAllBtn);
        acc.insertBefore(controls, acc.firstChild);
      }

      var hasAnyPreExpanded = sections.some(function(s) {
        return s.classList.contains('govuk-accordion__section--expanded');
      });

      function setSectionState(sec, expand) {
        var content = sec.querySelector('.govuk-accordion__section-content');
        var btn = sec.querySelector('.govuk-accordion__section-button');
        var toggleText = sec.querySelector('.govuk-accordion__section-toggle-text');
        var chevron = sec.querySelector('.govuk-accordion__section-toggle .govuk-accordion-nav__chevron');

        if (expand) {
          sec.classList.add('govuk-accordion__section--expanded');
          if (content) {
            content.hidden = false;
            content.removeAttribute('hidden');
          }
        } else {
          sec.classList.remove('govuk-accordion__section--expanded');
          if (content) {
            content.hidden = true;
            content.setAttribute('hidden', '');
          }
        }
        if (btn) btn.setAttribute('aria-expanded', expand ? 'true' : 'false');
        if (toggleText) toggleText.textContent = expand ? 'Hide' : 'Show';
        if (chevron) {
          chevron.classList.toggle('govuk-accordion-nav__chevron--down', !expand);
        }
      }

      function syncShowAllState() {
        if (!showAllBtn) return;
        var allOpen = sections.every(function(s) {
          return s.classList.contains('govuk-accordion__section--expanded');
        });
        showAllBtn.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
        var textEl = showAllBtn.querySelector('.govuk-accordion__show-all-text');
        if (textEl) textEl.textContent = allOpen ? 'Hide all sections' : 'Show all sections';
        var chev = showAllBtn.querySelector('.govuk-accordion-nav__chevron');
        if (chev) {
          chev.classList.toggle('govuk-accordion-nav__chevron--down', !allOpen);
        }
      }

      sections.forEach(function(sec, idx) {
        var header = sec.querySelector('.govuk-accordion__section-header');
        var rawBtn = sec.querySelector('.govuk-accordion__section-button');
        var content = sec.querySelector('.govuk-accordion__section-content');
        var summary = sec.querySelector('.govuk-accordion__section-summary');
        if (!header || !rawBtn) return;

        var contentId = content ? content.id : '';
        var btn = rawBtn;
        if (rawBtn.tagName && rawBtn.tagName.toLowerCase() !== 'button') {
          btn = document.createElement('button');
          btn.type = 'button';
          btn.className = rawBtn.className;
          if (rawBtn.id) btn.id = rawBtn.id;
          var labelSpan = document.createElement('span');
          labelSpan.className = 'govuk-accordion__section-heading-text';
          labelSpan.innerHTML = rawBtn.innerHTML;
          btn.appendChild(labelSpan);
          if (rawBtn.parentNode) rawBtn.parentNode.replaceChild(btn, rawBtn);
        }

        if (contentId) btn.setAttribute('aria-controls', contentId);
        if (summary && summary.id) btn.setAttribute('aria-describedby', summary.id);

        if (!btn.querySelector('.govuk-accordion__section-toggle')) {
          var toggleEl = document.createElement('span');
          toggleEl.className = 'govuk-accordion__section-toggle';
          toggleEl.innerHTML =
            '<span class="govuk-accordion-nav__chevron" aria-hidden="true"></span>' +
            '<span class="govuk-accordion__section-toggle-text">Show</span>';
          btn.appendChild(toggleEl);
        }

        var shouldOpen = hasAnyPreExpanded
          ? sec.classList.contains('govuk-accordion__section--expanded')
          : (idx === 0);
        setSectionState(sec, shouldOpen);

        btn.addEventListener('click', function(e) {
          if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
          var nowOpen = sec.classList.contains('govuk-accordion__section--expanded');
          setSectionState(sec, !nowOpen);
          syncShowAllState();
        });

        header.addEventListener('click', function(e) {
          if (e && e.target && typeof e.target.closest === 'function' && e.target.closest('.govuk-accordion__section-button')) {
            return;
          }
          var nowOpen = sec.classList.contains('govuk-accordion__section--expanded');
          setSectionState(sec, !nowOpen);
          syncShowAllState();
        });
      });

      if (showAllBtn) {
        showAllBtn.addEventListener('click', function(e) {
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          var allOpen = sections.every(function(s) {
            return s.classList.contains('govuk-accordion__section--expanded');
          });
          var targetOpen = !allOpen;
          sections.forEach(function(sec) { setSectionState(sec, targetOpen); });
          syncShowAllState();
        });
      }

      syncShowAllState();
    });
  }

  if (typeof window !== 'undefined') {
    window.initInspectorAccordions = initInspectorAccordions;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.initInspectorAccordions = initInspectorAccordions;
  }

  // ── 5. Fallback Modal Controller for Constraint Lineage (standalone pages) ──
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.createElement) return;

  function ensureConstraintModal() {
    var modal = document.getElementById('constraint-lineage-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'constraint-lineage-modal';
      modal.className = 'drilldown-modal-backdrop';
      modal.style.display = 'none';
      modal.innerHTML =
        '<div class="drilldown-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="constraint-lineage-title" style="max-width:980px; width:95vw; border-radius:0;">' +
        '  <div class="drilldown-modal-header" style="background:#f3f2f1; border-bottom:2px solid #0b0c0c; padding:14px 18px;">' +
        '    <div>' +
        '      <strong class="govuk-tag govuk-tag--purple" style="font-size:11px; border-radius:0;">Standard Profile SP5 / SP7 / SP11</strong>' +
        '      <h2 id="constraint-lineage-title" style="font-size:18px; font-weight:700; color:#0b0c0c; margin:4px 0 0;">Statutory Constraint Lineage &amp; Impact Chain</h2>' +
        '    </div>' +
        '    <button type="button" class="drilldown-modal-close" onclick="window.closeConstraintLineageModal()" aria-label="Close modal" style="font-size:24px; font-weight:700; border:none; background:none; cursor:pointer; color:#505a5f;">&times;</button>' +
        '  </div>' +
        '  <div class="drilldown-modal-body" id="constraint-lineage-body" style="padding:18px; max-height:80vh; overflow-y:auto;">' +
        '  </div>' +
        '</div>';
      document.body.appendChild(modal);

      modal.addEventListener('click', function(e) {
        if (e.target === modal) window.closeConstraintLineageModal();
      });

      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.style.display !== 'none') {
          window.closeConstraintLineageModal();
        }
      });
    }
    return modal;
  }

  if (typeof window.openConstraintLineageModal !== 'function') {
    window.openConstraintLineageModal = function(constraintId) {
      var modal = ensureConstraintModal();
      var body = document.getElementById('constraint-lineage-body');
      if (!body) return;

      var renderer = window.tab6Renderer || (window.currentDiagramRenderer ? window.currentDiagramRenderer : new DiagramRenderer({ data: window.DM_DATA }));
      body.innerHTML = renderer.renderConstraintLineageHtml(constraintId);
      modal.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    };
  }

  if (typeof window.closeConstraintLineageModal !== 'function') {
    window.closeConstraintLineageModal = function() {
      var modal = document.getElementById('constraint-lineage-modal');
      if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
      }
    };
  }
})();
