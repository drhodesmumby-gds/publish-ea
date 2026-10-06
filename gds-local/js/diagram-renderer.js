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
      self.state[id] = self.defaultView;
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

    lines.push('---');
    lines.push('config:');
    lines.push('  flowchart:');
    lines.push('    curve: stepBefore');
    lines.push('---');
    lines.push('flowchart LR');

    // Actors
    data.actors.forEach(function(a) {
      lines.push('  ' + a.id + '(["' + a.label + '"])');
    });
    lines.push('');

    // External systems subgraph
    if (data.external.length > 0) {
      lines.push('  subgraph EXT["External Systems"]');
      data.external.forEach(function(e) {
        lines.push('    ' + e.id + '["' + e.label + '"]');
      });
      lines.push('  end');
      lines.push('');
    }

    // System boundary
    lines.push('  subgraph SYSTEM["' + data.meta.system + ' System"]');
    lines.push('');

    // Containers with components (flat lookup)
    data.containers.forEach(function(container) {
      var compIds = container.componentIds || [];
      lines.push('    subgraph ' + container.id + '["' + container.label + ' #91;Container#93;"]');
      compIds.forEach(function(compId) {
        var comp = self.findComponent(data, compId);
        if (!comp) return;
        var tag = comp.reusable === true ? 'Reusable' : 'Domain';
        var label = comp.label + ' #91;' + tag + '#93;';
        var shape = comp.reusable === true
          ? '("' + label + '")'
          : '["' + label + '"]';
        lines.push('      ' + comp.id + shape);
      });
      lines.push('    end');
      lines.push('');
    });

    lines.push('  end');
    lines.push('');

    // Relationships
    data.relationships.forEach(function(rel) {
      var line = self.renderRelationship(rel, viewMode);
      if (line) lines.push('  ' + line);
    });
    lines.push('');

    // Container collapsed/expanded state
    for (var cid in containerState) {
      if (containerState.hasOwnProperty(cid)) {
        lines.push('  ' + cid + '@{ view: ' + containerState[cid] + ' }');
      }
    }
    lines.push('');

    // Click callbacks for all components
    data.components.forEach(function(comp) {
      lines.push('  click ' + comp.id + ' call showDetail()');
    });
    lines.push('');

    // ClassDefs
    lines.push('  classDef person fill:#fef7e5,stroke:#f47738,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef domain fill:#fff,stroke:#0b0c0c,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef external fill:#f3f2f1,stroke:#505a5f,stroke-width:2px,color:#0b0c0c');
    lines.push('  classDef reusable fill:#e6f3ec,stroke:#00703c,stroke-width:2px,color:#0b0c0c');
    lines.push('');

    // Class assignments
    var personIds = data.actors.map(function(a) { return a.id; });
    var externalIds = data.external.map(function(e) { return e.id; });
    var domainIds = [];
    var reusableIds = [];
    data.components.forEach(function(comp) {
      if (comp.reusable === true) reusableIds.push(comp.id);
      else domainIds.push(comp.id);
    });

    if (personIds.length) lines.push('  class ' + personIds.join(',') + ' person');
    if (domainIds.length) lines.push('  class ' + domainIds.join(',') + ' domain');
    if (reusableIds.length) lines.push('  class ' + reusableIds.join(',') + ' reusable');
    if (externalIds.length) lines.push('  class ' + externalIds.join(',') + ' external');
    lines.push('');

    // Subgraph styling - system boundary heavier than containers
    lines.push('  style SYSTEM fill:none,stroke:#0b0c0c,stroke-width:3px,stroke-dasharray:0');
    lines.push('  style EXT fill:#f8f8f8,stroke:#b1b4b6,stroke-width:1px,stroke-dasharray:5');
    data.containers.forEach(function(container) {
      lines.push('  style ' + container.id + ' fill:#fafafa,stroke:#b1b4b6,stroke-width:1px');
    });

    return lines.join('\n');
  };

  DiagramRenderer.prototype.renderRelationship = function(rel, viewMode) {
    var style, label;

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
      } else {
        return null;
      }
    } else {
      style = (rel.type === 'primary') ? 'solid' : 'dashed';
      label = rel.label || '';
    }

    var arrow = (style === 'solid') ? '-->' : '-.->';
    if (label) {
      return rel.from + ' ' + arrow + '|"' + label + '"| ' + rel.to;
    }
    return rel.from + ' ' + arrow + ' ' + rel.to;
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

    // Component panels
    var panelCount = 0;
    data.components.forEach(function(comp) {
      var container = self.findContainerForComponent(data, comp.id);
      html.push(self.generateOnePanel(data, comp, container, panelCount++));
    });

    return html.join('\n');
  };

  DiagramRenderer.prototype.generateOnePanel = function(data, comp, container, index) {
    var self = this;
    var html = [];
    var panelId = 'dm-panel-' + comp.id;
    var accId = 'acc-' + index;

    html.push('<div id="' + panelId + '" class="dm-panel" hidden>');
    html.push('  <h4 class="govuk-heading-s govuk-!-margin-bottom-1">' + this.escapeHtml(comp.label) + '</h4>');

    // Classification tag
    var tagClass = comp.reusable === true ? 'govuk-tag--green' : 'govuk-tag--yellow';
    var tagText = comp.reusable === true ? 'Reusable' : 'Domain-specific';
    html.push('  <span class="govuk-tag ' + tagClass + '">' + tagText + '</span>');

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
      data.relationships.forEach(function(rel) {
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
    for (i = 0; i < data.actors.length; i++) {
      if (data.actors[i].id === nodeId) return { label: data.actors[i].label, container: null };
    }
    for (i = 0; i < data.external.length; i++) {
      if (data.external[i].id === nodeId) return { label: data.external[i].label, container: 'External' };
    }
    for (i = 0; i < data.components.length; i++) {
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
        self.bindHandlers();
        self.initPanZoom();
        self.addZoomControls();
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
      if (id.indexOf(this.containers[i]) !== -1) {
        return this.containers[i];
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
      if (nodeId.indexOf('-' + cid) !== -1) {
        return cid;
      }
    }
    return null;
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
