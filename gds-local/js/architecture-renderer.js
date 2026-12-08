/**
 * Dedicated Architectural Diagram Renderer for LGAM
 *
 * Implements a true 3-tier functional container model:
 * - Domain capabilities in the top landscape row
 * - Business Process flow in the middle landscape row
 * - Reusable capabilities in the bottom landscape row
 *
 * Places functional containers across a 3-column macro pipeline:
 * - Col 1: Submission Portal (Intake)
 * - Col 2: Case Management & Consultations
 * - Col 3: Publication & Records (top) & Enforcement (bottom)
 *
 * Generates crisp, fully-styled SVG with clean orthogonal routing,
 * preserving DOM IDs for interactive detail panel clicks and panzoom.
 */
(function(window) {
  'use strict';

  function ArchitectureRenderer(opts) {
    this.container = opts.container;
    this.data = opts.data || null;
    this.onNodeClick = opts.onNodeClick || null;
    this.viewMode = opts.viewMode || 'container';
    this.panzoomInstance = null;
  }

  ArchitectureRenderer.prototype.init = function() {
    if (!this.data) {
      this.container.innerHTML = '<p class="govuk-body">No architecture data provided.</p>';
      return;
    }
    this.render();
  };

  ArchitectureRenderer.prototype.render = function() {
    var self = this;
    var data = this.data;
    var viewMode = this.viewMode;

    var compLookup = {};
    data.components.forEach(function(c) { compLookup[c.id] = c; });

    function getNodeId(compId, containerId) {
      var c = compLookup[compId];
      return (c && c.containers && c.containers.length > 1) ? (containerId + '_' + compId) : compId;
    }

    // Geometry constants
    var NODE_W = 142;
    var NODE_H = 46;
    var GAP_X = 22;
    var ROW_GAP_Y = 32;
    var BAND_PAD_TOP = 26;
    var BAND_PAD_BOTTOM = 14;
    var BAND_PAD_X = 14;
    var CONT_PAD_TOP = 36;
    var CONT_PAD_BOTTOM = 18;
    var CONT_PAD_X = 18;

    // 1. Calculate layout for each container
    var containerLayouts = {};
    data.containers.forEach(function(c) {
      var cid = c.id;
      var compIds = c.componentIds || [];

      var groups = { domain: [], process: [], reusable: [] };
      compIds.forEach(function(id) {
        var comp = compLookup[id];
        if (!comp) return;
        var viewConf = (comp.views && comp.views[viewMode]) || {};
        if (viewConf.visible === false) return;
        groups[comp.type || 'process'].push(comp);
      });

      // Sort process steps by processOrder or workflow order if available
      if (groups.process.length > 1) {
        var orderMap = {
          'portal_intake': 1, 'portal_fees': 2, 'portal_spatial': 3, 'rules_check': 4,
          'cms_reg': 1, 'cms_alloc': 2, 'cms_assess': 3, 'cms_determ': 4, 'cms_conditions': 5, 'cms_reporting': 6,
          'consult_public': 1, 'consult_statutory': 2,
          'enforce_investigate': 1, 'enforce_action': 2,
          'pubrec_register': 1, 'pubrec_data': 2
        };
        groups.process.sort(function(a, b) {
          return (orderMap[a.id] || 99) - (orderMap[b.id] || 99);
        });
      }

      var maxCols = Math.max(groups.domain.length, groups.process.length, groups.reusable.length, 1);
      var innerW = maxCols * NODE_W + (maxCols - 1) * GAP_X;
      var contW = innerW + 2 * (BAND_PAD_X + CONT_PAD_X);

      // Heights of bands
      var bandHeight = NODE_H + BAND_PAD_TOP + BAND_PAD_BOTTOM;
      var contH = CONT_PAD_TOP + CONT_PAD_BOTTOM + (3 * bandHeight) + (2 * ROW_GAP_Y);

      containerLayouts[cid] = {
        id: cid,
        label: c.label,
        groups: groups,
        maxCols: maxCols,
        width: contW,
        height: contH,
        bandHeight: bandHeight
      };
    });

    // 2. Macro Positioning (3-Column Architecture)
    var MARGIN_X = 30;
    var MARGIN_Y = 40;
    var COL_GAP = 90;
    var ROW_GAP = 50;

    // Column 1: Submission Portal
    var cPortal = containerLayouts['PORTAL'];
    cPortal.x = MARGIN_X + 180; // reserve space for actors on left
    cPortal.y = MARGIN_Y;

    // Column 2: Case Management (top) & Consultations (bottom)
    var cCms = containerLayouts['CMS'];
    var cConsult = containerLayouts['CONSULT'];
    var col2X = cPortal.x + cPortal.width + COL_GAP;
    cCms.x = col2X;
    cCms.y = MARGIN_Y;

    cConsult.x = col2X;
    cConsult.y = cCms.y + cCms.height + ROW_GAP;

    // Column 3: Publication (top) & Enforcement (bottom)
    var cPubrec = containerLayouts['PUBREC'];
    var cEnforce = containerLayouts['ENFORCE'];
    var col3X = col2X + cCms.width + COL_GAP;

    cPubrec.x = col3X;
    cPubrec.y = MARGIN_Y;

    cEnforce.x = col3X;
    cEnforce.y = cPubrec.y + cPubrec.height + ROW_GAP;

    // Macro bounding box
    var canvasW = col3X + Math.max(cPubrec.width, cEnforce.width) + MARGIN_X + 180;
    var canvasH = Math.max(cConsult.y + cConsult.height, cEnforce.y + cEnforce.height) + MARGIN_Y + 40;

    // Positions of all leaf nodes for edge connection
    var nodePositions = {};

    // Calculate leaf node positions within each container
    Object.keys(containerLayouts).forEach(function(cid) {
      var cl = containerLayouts[cid];
      var bands = [
        { key: 'domain', suffix: 'DOMAIN', label: 'Domain capabilities', y: cl.y + CONT_PAD_TOP },
        { key: 'process', suffix: 'PROC', label: 'Process', y: cl.y + CONT_PAD_TOP + cl.bandHeight + ROW_GAP_Y },
        { key: 'reusable', suffix: 'REUSE', label: 'Reusable capabilities', y: cl.y + CONT_PAD_TOP + 2 * (cl.bandHeight + ROW_GAP_Y) }
      ];

      bands.forEach(function(band) {
        var items = cl.groups[band.key];
        var count = items.length;
        var bandW = cl.width - 2 * CONT_PAD_X;
        var startX = cl.x + CONT_PAD_X + BAND_PAD_X;

        items.forEach(function(comp, idx) {
          var nid = getNodeId(comp.id, cid);
          var x = startX + idx * (NODE_W + GAP_X);
          var y = band.y + BAND_PAD_TOP;
          nodePositions[nid] = {
            id: nid,
            comp: comp,
            x: x,
            y: y,
            width: NODE_W,
            height: NODE_H,
            cx: x + NODE_W / 2,
            cy: y + NODE_H / 2,
            n: { x: x + NODE_W / 2, y: y },
            s: { x: x + NODE_W / 2, y: y + NODE_H },
            w: { x: x, y: y + NODE_H / 2 },
            e: { x: x + NODE_W, y: y + NODE_H / 2 }
          };
        });
      });
    });

    // Actors positioning (Left of Portal)
    var actorY = cPortal.y + CONT_PAD_TOP + cPortal.bandHeight + ROW_GAP_Y + BAND_PAD_TOP - 20;
    data.actors.forEach(function(a, idx) {
      var x = MARGIN_X;
      var y = actorY + idx * (NODE_H + 20);
      nodePositions[a.id] = {
        id: a.id,
        actor: a,
        x: x,
        y: y,
        width: 140,
        height: NODE_H,
        cx: x + 70,
        cy: y + NODE_H / 2,
        e: { x: x + 140, y: y + NODE_H / 2 }
      };
    });

    // External Systems positioning (Top right lane)
    var extX = col3X;
    var extY = MARGIN_Y - 20;

    // 3. Render SVG
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + canvasW + ' ' + canvasH);
    svg.setAttribute('style', 'width: 100%; height: 100%; font-family: "GDS Transport", Arial, sans-serif;');

    var defs = document.createElementNS(NS, 'defs');
    defs.innerHTML = [
      '<marker id="arch-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0b0c0c"/>',
      '</marker>',
      '<marker id="arch-arrow-dashed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '  <path d="M 0 1 L 10 5 L 0 9 z" fill="#505a5f"/>',
      '</marker>'
    ].join('\n');
    svg.appendChild(defs);

    var gRoot = document.createElementNS(NS, 'g');
    svg.appendChild(gRoot);

    // Draw System Boundary
    var sysRect = document.createElementNS(NS, 'rect');
    sysRect.setAttribute('x', MARGIN_X + 160);
    sysRect.setAttribute('y', MARGIN_Y - 24);
    sysRect.setAttribute('width', canvasW - MARGIN_X - 180);
    sysRect.setAttribute('height', canvasH - MARGIN_Y);
    sysRect.setAttribute('fill', 'none');
    sysRect.setAttribute('stroke', '#0b0c0c');
    sysRect.setAttribute('stroke-width', '2.5');
    sysRect.setAttribute('rx', '8');
    gRoot.appendChild(sysRect);

    var sysLabel = document.createElementNS(NS, 'text');
    sysLabel.setAttribute('x', MARGIN_X + 180);
    sysLabel.setAttribute('y', MARGIN_Y - 6);
    sysLabel.setAttribute('font-size', '14px');
    sysLabel.setAttribute('font-weight', 'bold');
    sysLabel.setAttribute('fill', '#0b0c0c');
    sysLabel.textContent = (data.meta && data.meta.system ? data.meta.system : 'System') + ' System Boundary';
    gRoot.appendChild(sysLabel);

    // Draw Functional Containers and Sub-Bands
    Object.keys(containerLayouts).forEach(function(cid) {
      var cl = containerLayouts[cid];

      // Container background box
      var cRect = document.createElementNS(NS, 'rect');
      cRect.setAttribute('x', cl.x);
      cRect.setAttribute('y', cl.y);
      cRect.setAttribute('width', cl.width);
      cRect.setAttribute('height', cl.height);
      cRect.setAttribute('fill', '#fafafa');
      cRect.setAttribute('stroke', '#b1b4b6');
      cRect.setAttribute('stroke-width', '1.8');
      cRect.setAttribute('rx', '6');
      gRoot.appendChild(cRect);

      // Container header label
      var cLabel = document.createElementNS(NS, 'text');
      cLabel.setAttribute('x', cl.x + 16);
      cLabel.setAttribute('y', cl.y + 22);
      cLabel.setAttribute('font-size', '14px');
      cLabel.setAttribute('font-weight', 'bold');
      cLabel.setAttribute('fill', '#0b0c0c');
      cLabel.textContent = cl.label + ' [Container]';
      gRoot.appendChild(cLabel);

      // 3 Sub-Bands
      var bands = [
        { key: 'domain', label: 'Domain capabilities', y: cl.y + CONT_PAD_TOP },
        { key: 'process', label: 'Process', y: cl.y + CONT_PAD_TOP + cl.bandHeight + ROW_GAP_Y },
        { key: 'reusable', label: 'Reusable capabilities', y: cl.y + CONT_PAD_TOP + 2 * (cl.bandHeight + ROW_GAP_Y) }
      ];

      bands.forEach(function(band) {
        var bRect = document.createElementNS(NS, 'rect');
        bRect.setAttribute('x', cl.x + CONT_PAD_X);
        bRect.setAttribute('y', band.y);
        bRect.setAttribute('width', cl.width - 2 * CONT_PAD_X);
        bRect.setAttribute('height', cl.bandHeight);
        bRect.setAttribute('fill', '#ffffff');
        bRect.setAttribute('stroke', '#d4d4d4');
        bRect.setAttribute('stroke-width', '1');
        bRect.setAttribute('stroke-dasharray', '4 3');
        bRect.setAttribute('rx', '4');
        gRoot.appendChild(bRect);

        var bText = document.createElementNS(NS, 'text');
        bText.setAttribute('x', cl.x + CONT_PAD_X + 12);
        bText.setAttribute('y', band.y + 17);
        bText.setAttribute('font-size', '11px');
        bText.setAttribute('font-weight', '600');
        bText.setAttribute('fill', '#505a5f');
        bText.textContent = band.label;
        gRoot.appendChild(bText);
      });
    });

    // Draw Actor Nodes
    data.actors.forEach(function(a) {
      var pos = nodePositions[a.id];
      if (!pos) return;
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'node actor-node');
      g.setAttribute('id', 'node-' + a.id);

      var rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', pos.x);
      rect.setAttribute('y', pos.y);
      rect.setAttribute('width', pos.width);
      rect.setAttribute('height', pos.height);
      rect.setAttribute('fill', '#fef7e5');
      rect.setAttribute('stroke', '#f47738');
      rect.setAttribute('stroke-width', '2');
      rect.setAttribute('rx', '18');
      g.appendChild(rect);

      var txt = document.createElementNS(NS, 'text');
      txt.setAttribute('x', pos.cx);
      txt.setAttribute('y', pos.cy + 4);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '12px');
      txt.setAttribute('font-weight', 'bold');
      txt.setAttribute('fill', '#0b0c0c');
      txt.textContent = a.label;
      g.appendChild(txt);
      gRoot.appendChild(g);
    });

    // Draw Component Nodes
    Object.keys(nodePositions).forEach(function(nid) {
      var pos = nodePositions[nid];
      if (!pos.comp) return;
      var comp = pos.comp;

      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'node component-node');
      g.setAttribute('id', 'node-' + nid);
      g.style.cursor = 'pointer';

      var fill = '#ffffff', stroke = '#0b0c0c', rx = '2', tag = 'Process';
      if (comp.type === 'reusable') {
        fill = '#e6f3ec'; stroke = '#00703c'; rx = '6'; tag = 'Reusable';
      } else if (comp.type === 'domain') {
        fill = '#fef7e5'; stroke = '#f47738'; rx = '6'; tag = 'Domain';
      }

      var rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', pos.x);
      rect.setAttribute('y', pos.y);
      rect.setAttribute('width', pos.width);
      rect.setAttribute('height', pos.height);
      rect.setAttribute('fill', fill);
      rect.setAttribute('stroke', stroke);
      rect.setAttribute('stroke-width', '2');
      rect.setAttribute('rx', rx);
      g.appendChild(rect);

      var viewConf = (comp.views && comp.views[viewMode]) || {};
      var labelText = viewConf.label || comp.label;

      var txt = document.createElementNS(NS, 'text');
      txt.setAttribute('x', pos.cx);
      txt.setAttribute('y', pos.cy - 1);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '11px');
      txt.setAttribute('font-weight', 'bold');
      txt.setAttribute('fill', '#0b0c0c');
      txt.textContent = labelText;
      g.appendChild(txt);

      var tagTxt = document.createElementNS(NS, 'text');
      tagTxt.setAttribute('x', pos.cx);
      tagTxt.setAttribute('y', pos.cy + 13);
      tagTxt.setAttribute('text-anchor', 'middle');
      tagTxt.setAttribute('font-size', '9px');
      tagTxt.setAttribute('fill', '#505a5f');
      tagTxt.textContent = '[' + tag + ']';
      g.appendChild(tagTxt);

      gRoot.appendChild(g);
    });

    // Draw Relationships
    var gEdges = document.createElementNS(NS, 'g');
    gEdges.setAttribute('class', 'relationships');
    gRoot.insertBefore(gEdges, gRoot.firstChild); // place below nodes

    data.relationships.forEach(function(rel) {
      if (rel.type === 'uses') {
        // Find container and draw clean vertical connector
        var sharedC = null;
        for (var ci = 0; ci < data.containers.length; ci++) {
          var cIds = data.containers[ci].componentIds || [];
          if (cIds.indexOf(rel.from) !== -1 && cIds.indexOf(rel.to) !== -1) {
            sharedC = data.containers[ci].id;
            break;
          }
        }
        if (!sharedC) return;
        var pFrom = nodePositions[getNodeId(rel.from, sharedC)];
        var pTo = nodePositions[getNodeId(rel.to, sharedC)];
        if (!pFrom || !pTo) return;

        var isDomain = (pTo.comp && pTo.comp.type === 'domain');
        var path = document.createElementNS(NS, 'path');

        var d;
        if (isDomain) {
          // Process (North) to Domain (South)
          var yMid = (pFrom.n.y + pTo.s.y) / 2;
          d = 'M ' + pFrom.cx + ' ' + pFrom.n.y + ' V ' + yMid + ' H ' + pTo.cx + ' V ' + pTo.s.y;
        } else {
          // Process (South) to Reusable (North)
          var yMid = (pFrom.s.y + pTo.n.y) / 2;
          d = 'M ' + pFrom.cx + ' ' + pFrom.s.y + ' V ' + yMid + ' H ' + pTo.cx + ' V ' + pTo.n.y;
        }

        path.setAttribute('d', d);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', '#505a5f');
        path.setAttribute('stroke-width', '1.3');
        path.setAttribute('stroke-dasharray', '4 3');
        path.setAttribute('marker-end', 'url(#arch-arrow-dashed)');
        gEdges.appendChild(path);

      } else if (rel.type === 'primary' || rel.type === 'data') {
        // Resolve endpoints
        function resolveNodePos(id) {
          if (nodePositions[id]) return nodePositions[id];
          var comp = compLookup[id];
          if (comp && comp.containers) {
            for (var i = 0; i < comp.containers.length; i++) {
              var cand = comp.containers[i] + '_' + id;
              if (nodePositions[cand]) return nodePositions[cand];
            }
          }
          return null;
        }

        var pFrom = (rel.from === 'rules_check') ? nodePositions['rules_check'] :
                    (rel.from === 'cms_determ') ? nodePositions['cms_determ'] :
                    (rel.from === 'cms_conditions') ? nodePositions['cms_conditions'] :
                    resolveNodePos(rel.from);

        var pTo = (rel.to === 'cms_reg') ? nodePositions['cms_reg'] :
                  (rel.to === 'pubrec_register') ? nodePositions['pubrec_register'] :
                  (rel.to === 'cms_conditions') ? nodePositions['cms_conditions'] :
                  (rel.to === 'enforce_investigate') ? nodePositions['enforce_investigate'] :
                  (rel.to === 'consult_statutory') ? nodePositions['consult_statutory'] :
                  (rel.to === 'cms_assess') ? nodePositions['cms_assess'] :
                  resolveNodePos(rel.to);

        if (!pFrom || !pTo) return;

        var path = document.createElementNS(NS, 'path');
        var d;

        // Same row horizontal connection
        if (Math.abs(pFrom.cy - pTo.cy) < 15 && pTo.w.x > pFrom.e.x) {
          d = 'M ' + pFrom.e.x + ' ' + pFrom.e.y + ' H ' + pTo.w.x;
        } else if (pTo.w.x >= pFrom.e.x) {
          // East to West with step
          var xMid = (pFrom.e.x + pTo.w.x) / 2;
          d = 'M ' + pFrom.e.x + ' ' + pFrom.e.y + ' H ' + xMid + ' V ' + pTo.w.y + ' H ' + pTo.w.x;
        } else {
          // Loopback / backward step (e.g. consult back to CMS)
          var yMid = (pFrom.n.y + pTo.s.y) / 2;
          d = 'M ' + pFrom.w.x + ' ' + pFrom.w.y + ' H ' + (pFrom.w.x - 20) + ' V ' + pTo.w.y + ' H ' + pTo.w.x;
        }

        path.setAttribute('d', d);
        path.setAttribute('fill', 'none');
        if (rel.type === 'primary') {
          path.setAttribute('stroke', '#0b0c0c');
          path.setAttribute('stroke-width', '1.8');
          path.setAttribute('marker-end', 'url(#arch-arrow)');
        } else {
          path.setAttribute('stroke', '#505a5f');
          path.setAttribute('stroke-width', '1.4');
          path.setAttribute('stroke-dasharray', '5 3');
          path.setAttribute('marker-end', 'url(#arch-arrow-dashed)');
        }
        gEdges.appendChild(path);
      }
    });

    this.container.innerHTML = '';
    this.container.appendChild(svg);

    // Event binding
    this.bindHandlers();
    this.initPanZoom();
  };

  ArchitectureRenderer.prototype.bindHandlers = function() {
    var self = this;
    var svg = this.container.querySelector('svg');
    if (!svg) return;

    svg.querySelectorAll('.component-node').forEach(function(nodeEl) {
      nodeEl.addEventListener('click', function(e) {
        e.stopPropagation();
        var id = (nodeEl.id || '').replace(/^node-/, '');

        svg.querySelectorAll('.component-node rect').forEach(function(r) {
          r.style.strokeWidth = '2px';
        });
        var r = nodeEl.querySelector('rect');
        if (r) r.style.strokeWidth = '4px';

        if (self.onNodeClick) {
          self.onNodeClick(id);
        }
      });
    });
  };

  ArchitectureRenderer.prototype.initPanZoom = function() {
    var svg = this.container.querySelector('svg');
    if (!svg || typeof window.panzoom !== 'function') return;

    if (this.panzoomInstance) {
      try { this.panzoomInstance.dispose(); } catch (e) {}
    }
    this.panzoomInstance = window.panzoom(svg, {
      maxZoom: 5,
      minZoom: 0.15,
      smoothScroll: false
    });
  };

  window.ArchitectureRenderer = ArchitectureRenderer;
})(window);
