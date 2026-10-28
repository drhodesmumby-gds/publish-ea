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
    this.container = opts.container;
    this.data = opts.data || null;
    this.containers = opts.containers || [];
    this.defaultView = opts.defaultView || 'collapsed';
    this.viewMode = opts.viewMode || 'container';
    this.onNodeClick = opts.onNodeClick || null;
    this.state = {};
    this.renderCount = 0;
    this.savedTransform = null;
    this.panzoomInstance = null;

    var self = this;
    this.containers.forEach(function(id) {
      var isPerimeter = (self.data && Array.isArray(self.data.containers))
        ? self.data.containers.some(function(c) { return c && c.id === id && c.role === 'perimeter'; })
        : (id.indexOf('_REF') !== -1);
      if (!isPerimeter) {
        self.state[id] = self.defaultView;
      }
    });
  }

  // ── Initialisation ──────────────────────────────────────────────

  DiagramRenderer.prototype.init = function() {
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
          lines.push('      ' + nodeId + '["' + label + '"]');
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
        lines.push('    ' + e.id + '["' + e.label + '"]');
      });
      lines.push('  end');
      lines.push('');
    }

    // System boundary
    lines.push('  subgraph SYSTEM["' + data.meta.system + ' System"]');
    lines.push('');

    // Containers with components — subcontainer model groups by type
    var renderedSubcontainers = [];
    systemContainers.forEach(function(container) {
      var isCollapsed = containerState && containerState[container.id] === 'collapsed';
      lines.push('    subgraph ' + container.id + '["' + container.label + ' #91;Container#93;"]');
      if (isCollapsed) {
        lines.push('    end');
        lines.push('');
        return;
      }

      var compIds = container.componentIds || [];

      // Group visible components by type
      var groups = { process: [], reusable: [], domain: [] };
      compIds.forEach(function(compId) {
        var comp = self.findComponent(data, compId);
        if (!comp) return;
        var viewConf = (comp.views && comp.views[viewMode]) || {};
        if (viewConf.visible === false) return;
        var bucket = groups[comp.type] || groups.process;
        bucket.push({ comp: comp, compId: compId });
      });

      var subcontainers = [
        { key: 'process', suffix: 'PROC', label: 'Process' },
        { key: 'reusable', suffix: 'REUSE', label: 'Reusable capabilities' },
        { key: 'domain', suffix: 'DOMAIN', label: 'Domain capabilities' }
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
          var displayLabel = viewConf.label || comp.label;
          var showTags = viewConf.showTags !== undefined ? viewConf.showTags : true;
          if (showTags) {
            var tag;
            if (comp.type === 'reusable') tag = 'Reusable';
            else if (comp.type === 'domain') tag = 'Domain';
            else tag = 'Process';
            displayLabel = displayLabel + ' #91;' + tag + '#93;';
          }
          var nodeId = comp.containers.length > 1 ? container.id + '_' + comp.id : comp.id;
          var shape;
          if (comp.type === 'reusable') {
            shape = '("' + displayLabel + '")';
          } else if (comp.type === 'domain') {
            shape = '(["' + displayLabel + '"])';
          } else {
            shape = '["' + displayLabel + '"]';
          }
          lines.push('        ' + nodeId + shape);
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
    effectiveRelationships.forEach(function(rel) {
      // Skip relationships where either end is hidden in this view
      var fromComp = self.findComponent(data, rel.from);
      var toComp = self.findComponent(data, rel.to);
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
          var pCid = rel.from.substring(0, uIdxFrom);
          if (containerState[pCid] === 'collapsed') return;
        }
        var uIdxTo = rel.to.indexOf('_');
        if (uIdxTo > 0) {
          var pCidTo = rel.to.substring(0, uIdxTo);
          if (containerState[pCidTo] === 'collapsed') return;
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
            var hasFrom = cIds.indexOf(rel.from) !== -1 || cIds.indexOf(fromComp.id) !== -1 || rel.from.indexOf(cObj.id + '_') === 0;
            var hasTo = cIds.indexOf(rel.to) !== -1 || cIds.indexOf(toComp.id) !== -1 || rel.to.indexOf(cObj.id + '_') === 0;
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
            if (fId === tId) return;
            var edgeKey = fId + '->' + tId + ':' + (rel.type || 'primary');
            if (seenEdgeKeys.has(edgeKey)) return;
            seenEdgeKeys.add(edgeKey);
            var line = self.renderRelationship(rel, viewMode, fId, tId);
            if (line && emittedEdgeLines.indexOf(line) === -1) {
              emittedEdgeLines.push(line);
              lines.push('  ' + line);
            }
          });
        } else {
          var fromId = self.resolveMermaidNodeId(data, rel.from, viewMode, containerState);
          var toId = self.resolveMermaidNodeId(data, rel.to, viewMode, containerState);
          if (fromId === toId) return;
          var edgeKey = fromId + '->' + toId + ':' + (rel.type || 'primary');
          if (seenEdgeKeys.has(edgeKey)) return;
          seenEdgeKeys.add(edgeKey);
          var line = self.renderRelationship(rel, viewMode, fromId, toId);
          if (line && emittedEdgeLines.indexOf(line) === -1) {
            emittedEdgeLines.push(line);
            lines.push('  ' + line);
          }
        }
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

    // Click callbacks (prefixed IDs for multi-container, skip hidden)
    systemContainers.forEach(function(container) {
      if (containerState && containerState[container.id] === 'collapsed') {
        lines.push('  click ' + container.id + ' call showDetail()');
        return;
      }
      (container.componentIds || []).forEach(function(compId) {
        var comp = self.findComponent(data, compId);
        if (!comp) return;
        var viewConf = (comp.views && comp.views[viewMode]) || {};
        if (viewConf.visible === false) return;
        var nodeId = comp.containers.length > 1 ? container.id + '_' + comp.id : comp.id;
        lines.push('  click ' + nodeId + ' call showDetail()');
      });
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

    // ClassDefs — three component types
    lines.push('  classDef person fill:#fef7e5,stroke:#f47738,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef process fill:#fff,stroke:#0b0c0c,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef reusable fill:#e6f3ec,stroke:#00703c,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef domain fill:#fef7e5,stroke:#f47738,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef external fill:#f3f2f1,stroke:#505a5f,stroke-width:2px,color:#0b0c0c');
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
    var reusableIds = [];
    var domainIds = [];
    systemContainers.forEach(function(container) {
      if (containerState && containerState[container.id] === 'collapsed') return;
      (container.componentIds || []).forEach(function(compId) {
        var comp = self.findComponent(data, compId);
        if (!comp) return;
        var viewConf = (comp.views && comp.views[viewMode]) || {};
        if (viewConf.visible === false) return;
        var nodeId = comp.containers.length > 1 ? container.id + '_' + comp.id : comp.id;
        if (comp.type === 'process') processIds.push(nodeId);
        else if (comp.type === 'reusable') reusableIds.push(nodeId);
        else if (comp.type === 'domain') domainIds.push(nodeId);
      });
    });

    if (personIds.length) lines.push('  class ' + personIds.join(',') + ' person');
    if (processIds.length) lines.push('  class ' + processIds.join(',') + ' process');
    if (reusableIds.length) lines.push('  class ' + reusableIds.join(',') + ' reusable');
    if (domainIds.length) lines.push('  class ' + domainIds.join(',') + ' domain');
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

    console.log(lines.join('\n'));
    return lines.join('\n');
  };

  DiagramRenderer.prototype.renderRelationship = function(rel, viewMode, fromId, toId) {
    var style, label;
    fromId = fromId || rel.from;
    toId = toId || rel.to;

    if (viewMode === 'process') {
      if (rel.type === 'primary' && rel.processOrder) {
        style = 'solid';
        label = rel.processOrder + '. ' + (rel.label || '');
      } else if (rel.type === 'primary') {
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
      style = (rel.type === 'primary') ? 'solid' : 'dashed';
      label = rel.label || '';
    }

    var arrow = (rel.type === 'uses') ? '-.-' : ((style === 'solid') ? '-->' : '-.->');
    if (label) {
      return fromId + ' ' + arrow + '|"' + label + '"| ' + toId;
    }
    return fromId + ' ' + arrow + ' ' + toId;
  };

  // ── Panel generation ────────────────────────────────────────────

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

    // Component panels (container-specific for multi-container components)
    var panelCount = 0;
    data.components.forEach(function(comp) {
      if (comp.containers.length > 1 && comp.detail && comp.detail.containerOverrides) {
        // Multi-container with overrides: one panel per container context
        comp.containers.forEach(function(containerId) {
          var container = null;
          for (var i = 0; i < data.containers.length; i++) {
            if (data.containers[i].id === containerId) { container = data.containers[i]; break; }
          }
          // Merge detail: start with base, overlay container-specific overrides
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

          // Panel ID includes container prefix to match the Mermaid node ID
          var panelId = containerId + '_' + comp.id;
          html.push(self.generateOnePanel(data, panelComp, container, panelCount++, panelId));
        });
      } else if (comp.containers.length > 1) {
        // Multi-container without overrides: one panel per container (same content, different panel ID)
        comp.containers.forEach(function(containerId) {
          var container = null;
          for (var i = 0; i < data.containers.length; i++) {
            if (data.containers[i].id === containerId) { container = data.containers[i]; break; }
          }
          var panelId = containerId + '_' + comp.id;
          html.push(self.generateOnePanel(data, comp, container, panelCount++, panelId));
        });
      } else {
        // Single-container: one panel
        var container = self.findContainerForComponent(data, comp.id);
        html.push(self.generateOnePanel(data, comp, container, panelCount++, comp.id));
      }
    });

    return html.join('\n');
  };

  DiagramRenderer.prototype.generateOnePanel = function(data, comp, container, index, panelId) {
    var self = this;
    var html = [];
    panelId = panelId || comp.id;
    var accId = 'acc-' + index;

    html.push('<div id="dm-panel-' + panelId + '" class="dm-panel" hidden>');
    html.push('  <h4 class="govuk-heading-s govuk-!-margin-bottom-1">' + this.escapeHtml(comp.label) + '</h4>');
    // Show container context for multi-container components
    if (comp.containers.length > 1 && container) {
      html.push('  <p class="govuk-body govuk-!-font-size-14 govuk-!-margin-bottom-1" style="color:#505a5f;">In: ' + this.escapeHtml(container.label) + '</p>');
    }

    // Classification tag
    var tagClass, tagText;
    if (comp.type === 'reusable') {
      tagClass = 'govuk-tag--green';
      tagText = 'Reusable capability';
    } else if (comp.type === 'domain') {
      tagClass = 'govuk-tag--yellow';
      tagText = 'Domain capability';
    } else {
      tagClass = 'govuk-tag--grey';
      tagText = 'Process step';
    }
    html.push('  <span class="govuk-tag ' + tagClass + '">' + tagText + '</span>');

    // LGAM domain link using lgam-domain-link component
    if (comp.lgam) {
      var layerAnchors = {
        'Capabilities': 'capabilities',
        'Business Areas': 'business-areas',
        'Data and Information': 'data-information',
        'Integration': 'integration',
        'Security': 'security',
        'Foundational Technology': 'foundational-technology',
        'Public Channels': 'public-channels',
        'Council Interfaces': 'council-interfaces',
        'Corporate Areas': 'corporate-areas'
      };
      var layerCssClasses = {
        'Capabilities': 'capabilities',
        'Business Areas': 'business-areas',
        'Data and Information': 'data',
        'Integration': 'integration',
        'Security': 'security',
        'Foundational Technology': 'foundational-technology',
        'Public Channels': 'public-channels',
        'Council Interfaces': 'council-interfaces',
        'Corporate Areas': 'corporate-areas'
      };
      var anchor = comp.lgam.anchor || layerAnchors[comp.lgam.layer] || '';
      var cssClass = layerCssClasses[comp.lgam.layer] || '';
      var layerShort = comp.lgam.layer === 'Data and Information' ? 'Data' :
                       comp.lgam.layer === 'Foundational Technology' ? 'Technology' :
                       comp.lgam.layer === 'Public Channels' ? 'Channels' :
                       comp.lgam.layer === 'Council Interfaces' ? 'Interfaces' :
                       comp.lgam.layer === 'Corporate Areas' ? 'Corporate' :
                       comp.lgam.layer === 'Business Areas' ? 'Business' :
                       comp.lgam.layer;

      var specific = comp.lgam.capability || comp.lgam.component;

      html.push('  <a href="../../../../index.html#' + anchor + '" class="lgam-domain-link lgam-domain-link--sm lgam-domain-link--' + cssClass + ' govuk-!-margin-top-2">');
      html.push('    <span class="lgam-domain-link__layer">' + self.escapeHtml(layerShort) + '</span>');

      if (specific) {
        html.push('    <span class="lgam-domain-link__content">');
        html.push('      <span class="lgam-domain-link__row lgam-domain-link__row--domain">');
        html.push('        <span class="lgam-domain-link__domain-name">' + self.escapeHtml(comp.lgam.domain) + '</span>');
        html.push('        <span class="lgam-domain-link__chevron" aria-hidden="true">›</span>');
        html.push('      </span>');
        html.push('      <span class="lgam-domain-link__row lgam-domain-link__row--component">');
        html.push('        <span class="lgam-domain-link__component-name">' + self.escapeHtml(specific) + '</span>');
        html.push('        <span class="lgam-domain-link__arrow" aria-hidden="true">→</span>');
        html.push('      </span>');
        html.push('    </span>');
      } else {
        html.push('    <span class="lgam-domain-link__domain">' + self.escapeHtml(comp.lgam.domain) + '</span>');
      }

      html.push('  </a>');
    }

    if (comp.detail) {
      html.push('  <div class="govuk-accordion govuk-!-margin-top-3" data-module="govuk-accordion" id="' + accId + '">');

      var sections = [
        { key: 'purpose', title: 'Purpose', listKey: 'content' },
        { key: 'functions', title: 'Functions supported', listKey: 'items' },
        { key: 'landscape', title: 'Current landscape', listKey: 'content' },
        { key: 'reusability', title: 'Reusability', listKey: 'content' }
      ];

      sections.forEach(function(section, si) {
        var detail = comp.detail[section.key];
        if (!detail) return;

        html.push('    <div class="govuk-accordion__section">');
        html.push('      <div class="govuk-accordion__section-header">');
        html.push('        <h5 class="govuk-accordion__section-heading">');
        html.push('          <span class="govuk-accordion__section-button" id="' + accId + '-h-' + si + '">' + section.title + '</span>');
        html.push('        </h5>');
        html.push('        <div class="govuk-accordion__section-summary" id="' + accId + '-s-' + si + '">' + self.escapeHtml(detail.summary || '') + '</div>');
        html.push('      </div>');
        html.push('      <div class="govuk-accordion__section-content" id="' + accId + '-c-' + si + '">');

        var items = detail[section.listKey] || detail.content || [];
        if (items.length > 0) {
          html.push('        <ul class="govuk-list govuk-list--bullet govuk-!-font-size-14">');
          items.forEach(function(item) {
            html.push('          <li>' + item + '</li>');
          });
          html.push('        </ul>');
        }

        // Confidence marker on reusability
        if (section.key === 'reusability' && detail.confidence) {
          var confClass = detail.confidence === 'high' ? 'lgam-confidence--high' :
                          detail.confidence === 'low' ? 'lgam-confidence--low' : 'lgam-confidence--medium';
          var confLabel = detail.confidence === 'high' ? 'High confidence' :
                          detail.confidence === 'low' ? 'Low confidence' : 'Requires validation';
          html.push('        <p class="govuk-body govuk-!-font-size-14"><span class="lgam-confidence ' + confClass + '">' + confLabel + '</span></p>');
        }

        html.push('      </div>');
        html.push('    </div>');
      });

      // Auto-generated connections as 5th accordion section
      var inbound = [];
      var outbound = [];
      var effectiveRelationships = (typeof window !== 'undefined' && window.MatrixLayout && typeof window.MatrixLayout.expandArchetypeRelationships === 'function')
        ? window.MatrixLayout.expandArchetypeRelationships(data.relationships || [], data.components || [])
        : self.expandArchetypeRelationships(data.relationships || [], data.components || []);

      effectiveRelationships.forEach(function(rel) {
        if (rel.to === comp.id) {
          var resolved = self.resolveLabel(data, rel.from);
          var text = '<strong>' + self.escapeHtml(resolved.label) + '</strong>';
          if (resolved.container) text += ' (' + self.escapeHtml(resolved.container) + ')';
          if (rel.label) text += ' &mdash; ' + rel.label;
          inbound.push(text);
        }
        if (rel.from === comp.id) {
          var resolved = self.resolveLabel(data, rel.to);
          var text = '<strong>' + self.escapeHtml(resolved.label) + '</strong>';
          if (resolved.container) text += ' (' + self.escapeHtml(resolved.container) + ')';
          if (rel.label) text += ' &mdash; ' + rel.label;
          outbound.push(text);
        }
      });

      if (inbound.length > 0 || outbound.length > 0) {
        var connCount = inbound.length + outbound.length;
        var si = 4;
        html.push('    <div class="govuk-accordion__section">');
        html.push('      <div class="govuk-accordion__section-header">');
        html.push('        <h5 class="govuk-accordion__section-heading">');
        html.push('          <span class="govuk-accordion__section-button" id="' + accId + '-h-' + si + '">Connections</span>');
        html.push('        </h5>');
        html.push('        <div class="govuk-accordion__section-summary" id="' + accId + '-s-' + si + '">' + connCount + ' connection' + (connCount !== 1 ? 's' : '') + ' (' + inbound.length + ' inbound, ' + outbound.length + ' outbound)</div>');
        html.push('      </div>');
        html.push('      <div class="govuk-accordion__section-content" id="' + accId + '-c-' + si + '">');
        html.push('        <ul class="govuk-list govuk-list--bullet govuk-!-font-size-14">');
        inbound.forEach(function(text) {
          html.push('          <li>Receives from: ' + text + '</li>');
        });
        outbound.forEach(function(text) {
          html.push('          <li>Sends to: ' + text + '</li>');
        });
        html.push('        </ul>');
        html.push('      </div>');
        html.push('    </div>');
      }

      html.push('  </div>');
    }

    html.push('</div>');
    return html.join('\n');
  };

  DiagramRenderer.prototype.resolveMermaidNodeId = function(data, rawId, viewMode, containerState) {
    var comp = this.findComponent(data, rawId);
    // Not a component (actor or external) — use as-is
    if (!comp) return rawId;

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
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#fff;border:2px solid #0b0c0c;vertical-align:middle;margin-right:4px;border-radius:1px;"></span> Process step</span>');
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#e6f3ec;border:2px solid #00703c;vertical-align:middle;margin-right:4px;border-radius:6px;"></span> Reusable capability</span>');
    items.push('<span><span style="display:inline-block;width:12px;height:12px;background:#fef7e5;border:2px solid #f47738;vertical-align:middle;margin-right:4px;border-radius:10px;"></span> Domain capability</span>');
    items.push('<span><span style="display:inline-block;width:20px;height:0;border-top:2px solid #0b0c0c;vertical-align:middle;margin-right:4px;"></span> Process flow</span>');
    items.push('<span><span style="display:inline-block;width:20px;height:0;border-top:2px dashed #505a5f;vertical-align:middle;margin-right:4px;"></span> Uses / data</span>');
    return '<p class="govuk-body govuk-!-font-size-14" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">' + items.join('\n') + '</p>';
  };

  DiagramRenderer.prototype.findComponent = function(data, compId) {
    for (var i = 0; i < data.components.length; i++) {
      if (data.components[i].id === compId) return data.components[i];
    }
    return null;
  };

  DiagramRenderer.prototype.findContainerForComponent = function(data, compId) {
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

    // Expanded container labels → click to collapse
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
      }
    });

    // Nodes — collapsed containers or component detail
    svg.querySelectorAll('.node').forEach(function(nodeEl) {
      var nodeId = self.getNodeId(nodeEl);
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
        nodeEl.style.cursor = 'pointer';
        nodeEl.addEventListener('click', function(e) {
          e.stopPropagation();
          self.highlightNode(nodeEl, svg);
          self.onNodeClick(nodeId);
        });
      }
    });
  };

  DiagramRenderer.prototype.getClusterId = function(cluster) {
    var id = cluster.id || '';
    for (var i = 0; i < this.containers.length; i++) {
      var cid = this.containers[i];
      if (id === cid) return cid;
      var pattern = new RegExp('(?:^|-)' + cid + '(?:-|$)');
      if (pattern.test(id)) {
        return cid;
      }
    }
    return null;
  };

  DiagramRenderer.prototype.getNodeId = function(node) {
    var id = node.id || '';
    var match = id.match(/flowchart-([a-zA-Z_]+)-\d+$/);
    if (match) return match[1];
    return id;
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
