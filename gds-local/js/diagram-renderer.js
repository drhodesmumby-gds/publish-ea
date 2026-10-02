/**
 * LGAM Diagram Renderer
 *
 * Loads Mermaid diagram source from a .mmd file, preprocesses it to inject
 * view state (collapsed/expanded containers), renders via Mermaid, and binds
 * click handlers for interactive expand/collapse and detail panel display.
 *
 * Usage:
 *   var renderer = new DiagramRenderer({
 *     container: document.getElementById('diagram-target'),
 *     sourceUrl: '../../../../js/diagrams/dm-container.mmd',
 *     containers: ['PORTAL', 'VALIDATE', 'CMS', 'CONSULT', 'DATASVC'],
 *     defaultView: 'collapsed',
 *     onNodeClick: function(nodeId) { showDetail(nodeId); }
 *   });
 *   renderer.init();
 */
(function(window) {
  'use strict';

  function DiagramRenderer(opts) {
    this.container = opts.container;
    this.sourceEl = opts.sourceEl || null;
    this.containers = opts.containers || [];
    this.defaultView = opts.defaultView || 'collapsed';
    this.onNodeClick = opts.onNodeClick || null;
    this.source = '';
    this.state = {};
    this.renderCount = 0;

    this.containers.forEach(function(id) {
      this.state[id] = this.defaultView;
    }.bind(this));
  }

  DiagramRenderer.prototype.init = function() {
    if (this.sourceEl) {
      this.source = this.sourceEl.textContent.trim();
    }
    if (!this.source) {
      this.container.innerHTML = '<p class="govuk-body">Diagram source not found.</p>';
      return;
    }
    this.render();
  };

  DiagramRenderer.prototype.preprocess = function() {
    var processed = this.source;

    // Inject @{ view: ... } metadata for each tracked container
    var viewLines = [];
    for (var id in this.state) {
      viewLines.push('  ' + id + '@{ view: ' + this.state[id] + ' }');
    }

    // Insert view directives before the classDef lines
    // Find the first classDef line and insert before it
    var classDefIndex = processed.indexOf('classDef ');
    if (classDefIndex !== -1) {
      // Find the start of that line
      var lineStart = processed.lastIndexOf('\n', classDefIndex);
      var before = processed.substring(0, lineStart + 1);
      var after = processed.substring(lineStart + 1);
      processed = before + '\n  %% View state\n' + viewLines.join('\n') + '\n\n  ' + after;
    }

    return processed;
  };

  DiagramRenderer.prototype.render = function() {
    var self = this;
    var processed = this.preprocess();
    var renderTarget = 'lgam-diagram-' + (++this.renderCount);

    mermaid.render(renderTarget, processed)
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

  DiagramRenderer.prototype.bindHandlers = function() {
    var self = this;
    var svg = this.container.querySelector('svg');
    if (!svg) return;

    // Diagnostic: log what Mermaid actually generated
    var allNodes = svg.querySelectorAll('.node');
    var allClusters = svg.querySelectorAll('.cluster');
    console.group('DiagramRenderer: SVG structure after render');
    console.log('State:', JSON.stringify(this.state));
    console.log('Clusters found:', allClusters.length);
    allClusters.forEach(function(c) { console.log('  cluster:', c.id, c.querySelector('text')?.textContent); });
    console.log('Nodes found:', allNodes.length);
    allNodes.forEach(function(n) { console.log('  node:', n.id, n.classList.toString()); });
    console.groupEnd();

    // Bind click handlers on cluster labels (expanded subgraphs) for collapse
    var clusters = svg.querySelectorAll('.cluster');
    clusters.forEach(function(cluster) {
      var clusterId = self.getClusterId(cluster);
      if (clusterId && self.state.hasOwnProperty(clusterId)) {
        // Make the cluster label clickable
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

    // Bind click handlers on all nodes
    svg.querySelectorAll('.node').forEach(function(nodeEl) {
      var nodeId = self.getNodeId(nodeEl);
      if (!nodeId) return;

      // Check if this node represents a collapsed container
      var containerId = self.getContainerIdFromNode(nodeId);
      if (containerId) {
        nodeEl.style.cursor = 'pointer';
        nodeEl.addEventListener('click', function(e) {
          e.stopPropagation();
          self.toggleContainer(containerId);
        });
        return;
      }

      // Otherwise it's a component node — bind detail panel click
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
    // Mermaid generates cluster IDs like "flowchart-PORTAL-NNN" or similar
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
    // Regular nodes: "{svgId}-flowchart-{nodeId}-{counter}"
    var match = id.match(/flowchart-([a-zA-Z_]+)-\d+$/);
    if (match) return match[1];
    return id; // Return full ID for other matching
  };

  DiagramRenderer.prototype.getContainerIdFromNode = function(nodeId) {
    // Collapsed subgraph IDs: "{svgId}-{SUBGRAPH_ID}" e.g. "lgam-diagram-1-DATASVC"
    for (var i = 0; i < this.containers.length; i++) {
      var cid = this.containers[i];
      if (nodeId.indexOf('-' + cid) !== -1) {
        return cid;
      }
    }
    return null;
  };

  DiagramRenderer.prototype.toggleContainer = function(containerId) {
    // Save current viewport before re-render
    if (this.panzoomInstance) {
      this.savedTransform = this.panzoomInstance.getTransform();
    }
    this.state[containerId] = this.state[containerId] === 'collapsed' ? 'expanded' : 'collapsed';
    this.render();
  };

  DiagramRenderer.prototype.initPanZoom = function() {
    var svg = this.container.querySelector('svg');
    if (!svg) return;

    // Destroy previous instance if exists
    if (this.panzoomInstance) {
      this.panzoomInstance.dispose();
    }

    this.panzoomInstance = panzoom(svg, {
      maxZoom: 5,
      minZoom: 0.3,
      smoothScroll: false,
      zoomDoubleClickSpeed: 1 // disable double-click zoom (interferes with node clicks)
    });

    // Restore saved transform if re-rendering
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

    // Remove any existing zoom controls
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

  DiagramRenderer.prototype.highlightNode = function(nodeEl, svg) {
    svg.querySelectorAll('.node').forEach(function(n) {
      n.style.opacity = '0.4';
      n.style.filter = '';
    });
    nodeEl.style.opacity = '1';
    nodeEl.style.filter = 'drop-shadow(0 0 6px rgba(29, 112, 184, 0.5))';
  };

  window.DiagramRenderer = DiagramRenderer;
})(window);
