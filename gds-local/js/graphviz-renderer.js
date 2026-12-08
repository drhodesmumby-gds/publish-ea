/**
 * Graphviz Architecture Diagram Renderer
 *
 * Generates Graphviz DOT syntax from the LGAM data model and renders
 * it client-side using @hpcc-js/wasm (WebAssembly Graphviz).
 *
 * Uses `constraint=false` on "uses" relationships so capability dependencies
 * drape cleanly without pushing nodes across the horizontal (LR) timeline.
 */
(function(window) {
  'use strict';

  function GraphvizRenderer(opts) {
    this.container = opts.container;
    this.data = opts.data || null;
    this.onNodeClick = opts.onNodeClick || null;
    this.viewMode = opts.viewMode || 'container';
    this.options = Object.assign({
      splines: 'polyline', // 'polyline', 'ortho', 'spline'
      nodesep: 0.35,
      ranksep: 0.7,
      constraintUses: false // uses edges have constraint=false
    }, opts.options || {});
    this.panzoomInstance = null;
  }

  GraphvizRenderer.prototype.init = function() {
    if (!this.data) {
      this.container.innerHTML = '<p class="govuk-body">No architecture data provided.</p>';
      return;
    }
    this.render();
  };

  GraphvizRenderer.prototype.findComponent = function(data, compId) {
    for (var i = 0; i < data.components.length; i++) {
      if (data.components[i].id === compId) return data.components[i];
    }
    return null;
  };

  GraphvizRenderer.prototype.getNodeId = function(data, compId, containerId) {
    var comp = this.findComponent(data, compId);
    if (comp && comp.containers && comp.containers.length > 1) {
      return containerId + '_' + compId;
    }
    return compId;
  };

  GraphvizRenderer.prototype.generateDot = function(data, viewMode, opts) {
    var self = this;
    opts = opts || this.options;
    var lines = [];

    lines.push('digraph Architecture {');
    lines.push('  rankdir=LR;');
    lines.push('  compound=true;');
    lines.push('  newrank=true;');
    lines.push('  nodesep=' + (opts.nodesep || 0.35) + ';');
    lines.push('  ranksep=' + (opts.ranksep || 0.7) + ';');
    lines.push('  splines=' + (opts.splines || 'polyline') + ';');
    lines.push('  pad="0.25,0.25";');
    lines.push('  bgcolor="transparent";');
    lines.push('');
    lines.push('  graph [fontname="GDS Transport, Arial, sans-serif", fontsize=12];');
    lines.push('  node [fontname="GDS Transport, Arial, sans-serif", fontsize=10.5, margin="0.14,0.08"];');
    lines.push('  edge [fontname="GDS Transport, Arial, sans-serif", fontsize=9, color="#0b0c0c"];');
    lines.push('');

    // Actors
    lines.push('  // Actors');
    data.actors.forEach(function(a) {
      lines.push('  ' + a.id + ' [id="' + a.id + '", label="' + a.label + '", shape=box, style="rounded,filled", fillcolor="#fef7e5", color="#f47738", penwidth=2];');
    });
    lines.push('');

    // External systems
    if (data.external && data.external.length > 0) {
      lines.push('  subgraph cluster_EXT {');
      lines.push('    label="External Systems";');
      lines.push('    style="filled,dashed";');
      lines.push('    fillcolor="#f8f8f8";');
      lines.push('    color="#b1b4b6";');
      lines.push('    penwidth=1;');
      lines.push('    margin=12;');
      data.external.forEach(function(e) {
        lines.push('    ' + e.id + ' [id="' + e.id + '", label="' + e.label + '", shape=box, style=filled, fillcolor="#f3f2f1", color="#505a5f", penwidth=2];');
      });
      lines.push('  }');
      lines.push('');
    }

    // System Boundary
    var sysName = (data.meta && data.meta.system) ? data.meta.system : 'System';
    lines.push('  subgraph cluster_SYSTEM {');
    lines.push('    label="' + sysName + ' System";');
    lines.push('    style=solid;');
    lines.push('    color="#0b0c0c";');
    lines.push('    penwidth=2.5;');
    lines.push('    bgcolor="#ffffff";');
    lines.push('    margin=16;');
    lines.push('');

    // Containers
    data.containers.forEach(function(container) {
      var cid = container.id;
      var clabel = container.label;
      var compIds = container.componentIds || [];

      lines.push('    subgraph cluster_' + cid + ' {');
      lines.push('      label="' + clabel + ' [Container]";');
      lines.push('      style=solid;');
      lines.push('      color="#b1b4b6";');
      lines.push('      bgcolor="#fafafa";');
      lines.push('      penwidth=1.5;');
      lines.push('      margin=14;');
      lines.push('');

      var groups = { domain: [], process: [], reusable: [] };
      compIds.forEach(function(compId) {
        var comp = self.findComponent(data, compId);
        if (!comp) return;
        var viewConf = (comp.views && comp.views[viewMode]) || {};
        if (viewConf.visible === false) return;
        var bucket = groups[comp.type] || groups.process;
        bucket.push({ comp: comp, compId: compId });
      });

      var subBands = [
        { key: 'domain', suffix: 'DOMAIN', label: 'Domain capabilities', fill: '#fef7e5', stroke: '#f47738', style: 'rounded,filled', tag: 'Domain' },
        { key: 'process', suffix: 'PROC', label: 'Process', fill: '#ffffff', stroke: '#0b0c0c', style: 'filled', tag: 'Process' },
        { key: 'reusable', suffix: 'REUSE', label: 'Reusable capabilities', fill: '#e6f3ec', stroke: '#00703c', style: 'rounded,filled', tag: 'Reusable' }
      ];

      subBands.forEach(function(band) {
        var items = groups[band.key];
        if (!items || items.length === 0) return;

        var subId = cid + '_' + band.suffix;
        lines.push('      subgraph cluster_' + subId + ' {');
        lines.push('        label="' + band.label + '";');
        lines.push('        style=dashed;');
        lines.push('        color="#d4d4d4";');
        lines.push('        bgcolor="#ffffff";');
        lines.push('        penwidth=1;');
        lines.push('        margin=10;');

        var nodeIds = [];
        items.forEach(function(item) {
          var comp = item.comp;
          var nid = self.getNodeId(data, item.compId, cid);
          nodeIds.push(nid);
          var viewConf = (comp.views && comp.views[viewMode]) || {};
          var displayLabel = viewConf.label || comp.label;
          if (viewConf.showTags !== false) {
            displayLabel = displayLabel + '\\n[' + band.tag + ']';
          }
          displayLabel = displayLabel.replace(/"/g, '\\"');
          lines.push('        ' + nid + ' [id="' + nid + '", label="' + displayLabel + '", shape=box, style="' + band.style + '", fillcolor="' + band.fill + '", color="' + band.stroke + '", penwidth=2];');
        });

        // Chain invisible horizontal edges within domain and reusable bands loosely
        if (band.key !== 'process' && nodeIds.length > 1) {
          lines.push('        ' + nodeIds.join(' -> ') + ' [style=invis, weight=1];');
        }

        lines.push('      }');
        lines.push('');
      });

      lines.push('    }');
      lines.push('');
    });

    lines.push('  }');
    lines.push('');

    // Macro stage alignment: Stage 2 (CMS & Consult), Stage 3 (Pubrec & Enforce)
    lines.push('  // Macro stage alignment so containers share columns/rows cleanly');
    lines.push('  { rank=same; cms_reg; consult_public; }');
    lines.push('  { rank=same; pubrec_register; enforce_investigate; }');
    lines.push('');

    // Relationships
    lines.push('  // Relationships');
    data.relationships.forEach(function(rel) {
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

      if (rel.type === 'uses') {
        var sharedContainer = null;
        for (var ci = 0; ci < data.containers.length; ci++) {
          var cIds = data.containers[ci].componentIds || [];
          if (cIds.indexOf(rel.from) !== -1 && cIds.indexOf(rel.to) !== -1) {
            sharedContainer = data.containers[ci].id;
            break;
          }
        }
        if (!sharedContainer) return;
        var uFrom = self.getNodeId(data, rel.from, sharedContainer);
        var uTo = self.getNodeId(data, rel.to, sharedContainer);
        var isDomain = toComp && toComp.type === 'domain';

        // Orthogonal compass ports: north for domain, south for reusable
        if (isDomain) {
          lines.push('  ' + uFrom + ':n -> ' + uTo + ':s [style=dashed, color="#505a5f", penwidth=1.2, constraint=false];');
        } else {
          lines.push('  ' + uFrom + ':s -> ' + uTo + ':n [style=dashed, color="#505a5f", penwidth=1.2, constraint=false];');
        }
      } else {
        // Primary / external edges
        function resolveNodeId(id, comp) {
          if (!comp || !comp.containers || comp.containers.length <= 1) return id;
          return comp.containers[0] + '_' + id;
        }

        var fNid, tNid;
        if (rel.from === 'rules_check' && rel.to === 'cms_reg') {
          fNid = 'rules_check'; tNid = 'cms_reg';
        } else if (rel.from === 'cms_determ' && rel.to === 'pubrec_register') {
          fNid = 'cms_determ'; tNid = 'pubrec_register';
        } else if (rel.from === 'cms_determ' && rel.to === 'cms_conditions') {
          fNid = 'cms_determ'; tNid = 'cms_conditions';
        } else if (rel.from === 'cms_conditions' && rel.to === 'enforce_investigate') {
          fNid = 'cms_conditions'; tNid = 'enforce_investigate';
        } else if (rel.from === 'gis') {
          fNid = 'CMS_gis'; tNid = rel.to;
        } else {
          fNid = resolveNodeId(rel.from, fromComp);
          tNid = resolveNodeId(rel.to, toComp);
        }

        var attrs = [];
        if (rel.type === 'external') {
          attrs.push('style=dashed');
          attrs.push('penwidth=1.2');
          attrs.push('color="#505a5f"');
          attrs.push('constraint=false');
          if (rel.label) attrs.push('label="' + rel.label.replace(/"/g, '\\"') + '"');
        } else if (rel.from === 'consult_statutory' && rel.to === 'cms_assess') {
          attrs.push('style=solid');
          attrs.push('penwidth=1.6');
          attrs.push('color="#0b0c0c"');
          attrs.push('constraint=false');
          if (rel.label) attrs.push('label="' + rel.label.replace(/"/g, '\\"') + '"');
        } else if (rel.type === 'primary') {
          attrs.push('style=solid');
          attrs.push('penwidth=1.6');
          attrs.push('color="#0b0c0c"');
          var lbl = rel.label || '';
          if (viewMode === 'process' && rel.processOrder) {
            lbl = rel.processOrder + (lbl ? '. ' + lbl : '');
          }
          if (lbl) attrs.push('label="' + lbl.replace(/"/g, '\\"') + '"');
        } else {
          attrs.push('style=dashed');
          attrs.push('penwidth=1.2');
          attrs.push('color="#505a5f"');
          if (rel.label) attrs.push('label="' + rel.label.replace(/"/g, '\\"') + '"');
        }

        lines.push('  ' + fNid + ' -> ' + tNid + ' [' + attrs.join(', ') + '];');
      }
    });

    lines.push('}');
    return lines.join('\n');
  };

  GraphvizRenderer.prototype.render = function() {
    var self = this;
    var dotSource = this.generateDot(this.data, this.viewMode, this.options);

    // Check for @hpcc-js/wasm-graphviz or @hpcc-js/wasm
    var hpccWasm = window['@hpcc-js/wasm-graphviz'] || window['@hpcc-js/wasm'];

    if (hpccWasm && hpccWasm.Graphviz) {
      hpccWasm.Graphviz.load().then(function(graphviz) {
        var svg = graphviz.dot(dotSource);
        self.container.innerHTML = svg;
        self.bindHandlers();
        self.initPanZoom();
      }).catch(function(err) {
        console.error('Graphviz render error:', err);
        self.container.innerHTML = '<p class="govuk-body" style="color:red">Graphviz error: ' + err + '</p>';
      });
    } else if (window.Viz) {
      var viz = new window.Viz();
      viz.renderSVGElement(dotSource).then(function(element) {
        self.container.innerHTML = '';
        self.container.appendChild(element);
        self.bindHandlers();
        self.initPanZoom();
      }).catch(function(err) {
        console.error('Viz.js render error:', err);
        self.container.innerHTML = '<p class="govuk-body" style="color:red">Viz.js error: ' + err + '</p>';
      });
    } else {
      self.container.innerHTML = '<p class="govuk-body">Graphviz engine (@hpcc-js/wasm) not loaded yet.</p>';
    }
  };

  GraphvizRenderer.prototype.bindHandlers = function() {
    var self = this;
    var svg = this.container.querySelector('svg');
    if (!svg) return;

    svg.querySelectorAll('g.node').forEach(function(nodeEl) {
      nodeEl.style.cursor = 'pointer';
      nodeEl.addEventListener('click', function(e) {
        e.stopPropagation();
        var id = nodeEl.id || '';
        // If node has <title>, use its text as nodeId
        var titleEl = nodeEl.querySelector('title');
        var nodeId = titleEl ? titleEl.textContent.trim() : id;

        // Visual highlight
        svg.querySelectorAll('g.node polygon, g.node path, g.node ellipse').forEach(function(shape) {
          shape.style.strokeWidth = '';
        });
        var targetShape = nodeEl.querySelector('polygon, path, ellipse');
        if (targetShape) targetShape.style.strokeWidth = '4px';

        if (self.onNodeClick) {
          self.onNodeClick(nodeId);
        }
      });
    });
  };

  GraphvizRenderer.prototype.initPanZoom = function() {
    var svg = this.container.querySelector('svg');
    if (!svg || typeof window.panzoom !== 'function') return;

    svg.style.width = '100%';
    svg.style.height = '100%';

    if (this.panzoomInstance) {
      try { this.panzoomInstance.dispose(); } catch (e) {}
    }
    this.panzoomInstance = window.panzoom(svg, {
      maxZoom: 5,
      minZoom: 0.2,
      smoothScroll: false
    });
  };

  window.GraphvizRenderer = GraphvizRenderer;
})(window);
