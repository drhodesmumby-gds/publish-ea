(function() {
/**
 * Matrix Layout Adapter for Local Government Architecture Diagrams
 * Pure geometric layout resolving hierarchical compound mixed graphs.
 */

const CONFIG = {
  containerPaddingX: 32,
  containerPaddingY: 36,
  headerHeight: 40,
  subgraphHeaderHeight: 32,
  subgraphPaddingX: 24,
  subgraphPaddingY: 24,
  processGapX: 32,
  capGridGapX: 64,
  capGridGapY: 24,
  interRowGapY: 96,
  capSubgraphsGapX: 48,
  coreSpineGapX: 96,
  tierGapY: 128,
};

/**
 * Compute balanced column count for capability grid compartments.
 * Balances aspect ratio based on node count, avoiding tall 4+ row towers.
 */
function computeBalancedCols(nodeCount, maxCols = 4) {
  if (nodeCount <= 0) return 0;
  if (nodeCount === 1) return 1;
  if (nodeCount === 2) return 2;
  if (nodeCount === 3) return 2; // 2 rows (2 and 1) - compact width
  if (nodeCount === 4) return 2; // 2 rows of 2
  if (nodeCount <= 6) return Math.min(3, maxCols); // 2 rows of 3 (or 3+2)
  if (nodeCount <= 8) return Math.min(4, maxCols); // 2 rows of 4
  return Math.min(Math.ceil(nodeCount / 2), maxCols);
}

/**
 * Computes micro-layout for a perimeter envelope container (West, East, North).
 * West/East: Column layout (TB) stacking _ACTORS above _EXT.
 * North: Row layout (LR) placing _ACTORS to the West and _EXT to the East.
 */
function computePerimeterMicroLayout(container, { originX = 0, originY = 0 } = {}) {
  const actorNodes = container.actorNodes || container.actors || [];
  const externalNodes = container.externalNodes || container.external || [];
  const position = container.position || 'west';

  const nodeGapY = 32;
  const nodeGapX = 24;
  const compPadX = 16;
  const compPadY = 16;
  const subgraphHeaderHeight = CONFIG.subgraphHeaderHeight || 32;

  if (position === 'north') {
    // -------------------------------------------------------------
    // Horizontal row layout (LR):
    // _ACTORS on the West (left), _EXT on the East (right)
    // -------------------------------------------------------------
    const hasActors = actorNodes.length > 0;
    const hasExt = externalNodes.length > 0;

    let maxNodeH = 48;
    for (const n of [...actorNodes, ...externalNodes]) {
      if (n.height && n.height > maxNodeH) maxNodeH = n.height;
    }

    const compHeight = subgraphHeaderHeight + 2 * compPadY + maxNodeH;
    const compTopY = originY + 28;
    const containerHeight = Math.max(140, (compTopY - originY) + compHeight + CONFIG.containerPaddingY);
    const compCenterY = compTopY + compHeight / 2;
    const nodeY = compTopY + subgraphHeaderHeight + compPadY + maxNodeH / 2;

    const positionedActors = [];
    let actorsBox = null;
    let currX = originX + CONFIG.containerPaddingX;

    if (hasActors) {
      const actorsStartX = currX;
      let nodeStartX = actorsStartX + compPadX;
      for (let i = 0; i < actorNodes.length; i++) {
        const node = actorNodes[i];
        const w = node.width || 140;
        const h = node.height || 44;
        const nx = nodeStartX + w / 2;
        positionedActors.push({
          ...node,
          x: nx,
          y: nodeY,
          width: w,
          height: h,
          type: 'actor',
        });
        nodeStartX += w + nodeGapX;
      }
      const innerW = (nodeStartX - nodeGapX) - (actorsStartX + compPadX);
      const boxW = innerW + 2 * compPadX;
      actorsBox = {
        id: `${container.id}_ACTORS`,
        x: actorsStartX + boxW / 2,
        y: compCenterY,
        width: boxW,
        height: compHeight,
      };
      currX = actorsStartX + boxW + (hasExt ? nodeGapX : 0);
    }

    const positionedExt = [];
    let extBox = null;

    if (hasExt) {
      const extStartX = currX;
      let nodeStartX = extStartX + compPadX;
      for (let i = 0; i < externalNodes.length; i++) {
        const node = externalNodes[i];
        const w = node.width || 140;
        const h = node.height || 48;
        const nx = nodeStartX + w / 2;
        positionedExt.push({
          ...node,
          x: nx,
          y: nodeY,
          width: w,
          height: h,
          type: 'external',
        });
        nodeStartX += w + nodeGapX;
      }
      const innerW = (nodeStartX - nodeGapX) - (extStartX + compPadX);
      const boxW = innerW + 2 * compPadX;
      extBox = {
        id: `${container.id}_EXT`,
        x: extStartX + boxW / 2,
        y: compCenterY,
        width: boxW,
        height: compHeight,
      };
      currX = extStartX + boxW;
    }

    const containerWidth = (currX - originX) + CONFIG.containerPaddingX;

    return {
      ...container,
      id: container.id,
      role: 'perimeter',
      position: 'north',
      x: originX + containerWidth / 2,
      y: originY + containerHeight / 2,
      width: containerWidth,
      height: containerHeight,
      actorsBox,
      extBox,
      actorNodes: positionedActors,
      externalNodes: positionedExt,
      allNodes: [...positionedActors, ...positionedExt],
      processNodes: [],
      domainCapNodes: [],
      reuseCapNodes: [],
      subgraphs: {
        actors: actorsBox,
        ext: extBox,
      },
      ports: {},
    };
  }

  // -------------------------------------------------------------
  // Column layout (TB): West or East perimeter container
  // Stack _ACTORS compartment above _EXT compartment
  // -------------------------------------------------------------
  const allNodes = [...actorNodes, ...externalNodes];
  const maxNodeW = allNodes.length > 0 ? Math.max(...allNodes.map(n => n.width || 140)) : 140;
  const containerWidth = maxNodeW + 2 * CONFIG.containerPaddingX; // approx 220px
  const centerX = originX + containerWidth / 2;

  const containerHeaderClearance = CONFIG.headerHeight + CONFIG.containerPaddingY;
  let currY = originY + containerHeaderClearance;

  const positionedActors = [];
  let actorsBox = null;

  if (actorNodes.length > 0) {
    const boxTopY = currY;
    let nodeYStart = boxTopY + subgraphHeaderHeight + compPadY;
    for (let i = 0; i < actorNodes.length; i++) {
      const node = actorNodes[i];
      const w = node.width || 140;
      const h = node.height || 44;
      const ny = nodeYStart + h / 2;
      positionedActors.push({
        ...node,
        x: centerX,
        y: ny,
        width: w,
        height: h,
        type: 'actor',
      });
      nodeYStart += h + nodeGapY;
    }
    const innerH = (nodeYStart - nodeGapY) - (boxTopY + subgraphHeaderHeight + compPadY);
    const boxH = subgraphHeaderHeight + compPadY + innerH + compPadY;
    const boxW = maxNodeW + 2 * 12;
    actorsBox = {
      id: `${container.id}_ACTORS`,
      x: centerX,
      y: boxTopY + boxH / 2,
      width: boxW,
      height: boxH,
    };
    currY = boxTopY + boxH + nodeGapY;
  }

  const positionedExt = [];
  let extBox = null;

  if (externalNodes.length > 0) {
    const boxTopY = currY;
    let nodeYStart = boxTopY + subgraphHeaderHeight + compPadY;
    for (let i = 0; i < externalNodes.length; i++) {
      const node = externalNodes[i];
      const w = node.width || 140;
      const h = node.height || 48;
      const ny = nodeYStart + h / 2;
      positionedExt.push({
        ...node,
        x: centerX,
        y: ny,
        width: w,
        height: h,
        type: 'external',
      });
      nodeYStart += h + nodeGapY;
    }
    const innerH = (nodeYStart - nodeGapY) - (boxTopY + subgraphHeaderHeight + compPadY);
    const boxH = subgraphHeaderHeight + compPadY + innerH + compPadY;
    const boxW = maxNodeW + 2 * 12;
    extBox = {
      id: `${container.id}_EXT`,
      x: centerX,
      y: boxTopY + boxH / 2,
      width: boxW,
      height: boxH,
    };
    currY = boxTopY + boxH;
  }

  const containerHeight = (currY - originY) + CONFIG.containerPaddingY;

  return {
    ...container,
    id: container.id,
    role: 'perimeter',
    position: position || 'west',
    x: centerX,
    y: originY + containerHeight / 2,
    width: containerWidth,
    height: containerHeight,
    actorsBox,
    extBox,
    actorNodes: positionedActors,
    externalNodes: positionedExt,
    allNodes: [...positionedActors, ...positionedExt],
    processNodes: [],
    domainCapNodes: [],
    reuseCapNodes: [],
    subgraphs: {
      actors: actorsBox,
      ext: extBox,
    },
    ports: {},
  };
}

/**
 * Computes micro-layout for a single functional container.
 * Arranges Row 1 (collinear process steps) and Row 2 (domain & reusable capability grids).
 */
function computeContainerMicroLayout(container, { originX = 0, originY = 0 } = {}) {
  if (container.role === 'perimeter') {
    return computePerimeterMicroLayout(container, { originX, originY });
  }

  const pNodes = container.processNodes || [];
  const domNodes = container.domainCapNodes || [];
  const reuseNodes = container.reuseCapNodes || [];

  const isCore = container.role === 'core';
  const hasProc = pNodes.length > 0;
  const hasDom = domNodes.length > 0;
  const hasReuse = reuseNodes.length > 0;
  const hasCaps = hasDom || hasReuse;

  // Collapsed container micro-layout
  if (!hasProc && !hasCaps) {
    const cWidth = Math.max(160, container.width || 160);
    const cHeight = Math.max(128, container.height || 128);
    const centerX = originX + cWidth / 2;
    const centerY = originY + cHeight / 2;
    const ports = {
      [container.id]: {
        x: centerX,
        y: centerY,
        nodeId: container.id,
        north: { x: centerX, y: originY },
        south: { x: centerX, y: originY + cHeight },
        west: { x: originX, y: centerY },
        east: { x: originX + cWidth, y: centerY },
      }
    };
    return {
      ...container,
      id: container.id,
      isCollapsed: true,
      x: centerX,
      y: centerY,
      width: cWidth,
      height: cHeight,
      processNodes: [],
      domainCapNodes: [],
      reuseCapNodes: [],
      subgraphs: {},
      ports,
    };
  }

  function packGrid(nodes, startX, startY, customCols = null) {
    if (nodes.length === 0) {
      return { nodes: [], width: 0, height: 0, colWidths: [], numCols: 0, numRows: 0 };
    }

    const cols = customCols || computeBalancedCols(nodes.length);
    const numRows = Math.ceil(nodes.length / cols);
    const colWidths = new Array(cols).fill(0);
    const rowHeights = new Array(numRows).fill(0);

    // Pass 1: compute max column widths and row heights
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const w = node.width || 140;
      const h = node.height || 44;
      colWidths[col] = Math.max(colWidths[col], w);
      rowHeights[row] = Math.max(rowHeights[row], h);
    }

    // Cumulative offsets
    const colOffsets = [0];
    for (let c = 1; c < cols; c++) {
      colOffsets[c] = colOffsets[c - 1] + colWidths[c - 1] + CONFIG.capGridGapX;
    }

    const rowOffsets = [0];
    for (let r = 1; r < numRows; r++) {
      rowOffsets[r] = rowOffsets[r - 1] + rowHeights[r - 1] + CONFIG.capGridGapY;
    }

    const totalColsUsed = Math.min(nodes.length, cols);
    const totalInnerWidth = colOffsets[totalColsUsed - 1] + colWidths[totalColsUsed - 1];
    const totalInnerHeight = rowOffsets[numRows - 1] + rowHeights[numRows - 1];

    const gridW = 2 * CONFIG.subgraphPaddingX + totalInnerWidth;
    const gridH = CONFIG.subgraphHeaderHeight + 2 * CONFIG.subgraphPaddingY + totalInnerHeight;

    // Pass 2: assign positions
    const positioned = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const w = node.width || 140;
      const h = node.height || 44;

      const cellLeft = startX + CONFIG.subgraphPaddingX + colOffsets[col];
      const cellTop = startY + CONFIG.subgraphHeaderHeight + CONFIG.subgraphPaddingY + rowOffsets[row];
      const nodeX = cellLeft + colWidths[col] / 2;
      const nodeY = cellTop + h / 2;

      positioned.push({ ...node, width: w, height: h, x: nodeX, y: nodeY, col, row });
    }

    return { nodes: positioned, width: gridW, height: gridH, colWidths, numCols: cols, numRows, startX, startY };
  }

  const containerHeaderClearance = CONFIG.headerHeight + CONFIG.containerPaddingY;
  const topCompartmentY = originY + containerHeaderClearance;
  const domBoxStartX = originX + CONFIG.containerPaddingX;

  // Barycentric capability alignment & process workflow sequence
  const rawEdges = Array.isArray(container.edges)
    ? container.edges
    : (Array.isArray(container.relationships)
      ? container.relationships
      : ((typeof window !== 'undefined' && (window.DIAGRAM_DATA?.relationships || window.DM_DATA_PROPOSED?.relationships || window.DM_DATA?.relationships)) ||
         (typeof globalThis !== 'undefined' && (globalThis.DIAGRAM_DATA?.relationships || globalThis.DM_DATA_PROPOSED?.relationships || globalThis.DM_DATA?.relationships)) || []));

  function sortProcessNodesByWorkflow(nodes, edges) {
    if (!nodes || nodes.length <= 1) return nodes || [];
    const pSet = new Set(nodes.map(n => n.id));

    // Determine processOrder ranking from edges
    const nodeOrder = new Map();
    for (const n of nodes) {
      let minOrder = Infinity;
      for (const e of (edges || [])) {
        if (!e) continue;
        const src = e.start || e.from;
        const dst = e.end || e.to;
        const po = e.processOrder;
        if (typeof po === 'number') {
          if (src === n.id) minOrder = Math.min(minOrder, po);
          if (dst === n.id) minOrder = Math.min(minOrder, po + 0.1);
        }
      }
      if (minOrder !== Infinity) {
        nodeOrder.set(n.id, minOrder);
      }
    }

    // Directed intra-process graph in-degree
    const inDegree = new Map();
    for (const n of nodes) {
      inDegree.set(n.id, 0);
    }
    for (const e of (edges || [])) {
      if (!e) continue;
      const src = e.start || e.from;
      const dst = e.end || e.to;
      if (pSet.has(src) && pSet.has(dst) && (e.type === 'primary' || e.type === 'intra_process' || !e.type)) {
        inDegree.set(dst, (inDegree.get(dst) || 0) + 1);
      }
    }

    const hasOrderSignals = Array.from(nodeOrder.values()).some(v => v !== Infinity) ||
                            Array.from(inDegree.values()).some(v => v > 0);

    if (!hasOrderSignals) {
      return nodes;
    }

    return [...nodes].map((node, originalIdx) => ({
      node,
      originalIdx,
      po: nodeOrder.get(node.id) ?? Infinity,
      inDeg: inDegree.get(node.id) || 0,
    })).sort((a, b) => {
      if (a.po !== Infinity || b.po !== Infinity) {
        if (a.po !== b.po) return a.po - b.po;
      }
      if (a.inDeg !== b.inDeg) return a.inDeg - b.inDeg;
      return a.originalIdx - b.originalIdx;
    }).map(item => item.node);
  }

  const sortedProcNodes = sortProcessNodesByWorkflow(pNodes, rawEdges);

  let currX = originX + CONFIG.containerPaddingX;
  const positionedProcNodes = [];
  let maxProcHeight = 0;

  for (const node of sortedProcNodes) {
    const w = node.width || 140;
    const h = node.height || 48;
    maxProcHeight = Math.max(maxProcHeight, h);
    positionedProcNodes.push({
      ...node,
      width: w,
      height: h,
      x: currX + w / 2,
    });
    currX += w + CONFIG.processGapX;
  }
  const procContentWidth = hasProc ? (currX - CONFIG.processGapX) - (originX + CONFIG.containerPaddingX) : 0;

  const allCapNodes = [...domNodes, ...reuseNodes];
  const edges = expandArchetypeRelationships(rawEdges, allCapNodes, [container.id]);

  const procXMap = new Map(positionedProcNodes.map(p => [p.id, p.x]));

  // General 2D Boundary-Aware Barycentric Affinity:
  // Computes horizontal attractor X from internal process steps and vertical exterior affinity
  // (whether the capability connects outside the container vs only to internal process steps).
  function getCapabilityAffinity(capNode, defaultIdx) {
    const capId = capNode.id;
    const callerXs = [];
    let hasExteriorConnection = false;

    for (const e of edges) {
      if (!e) continue;
      const srcId = e.start || e.from;
      const dstId = e.end || e.to;
      const matchesSrc = srcId === capId || srcId === `${container.id}_${capId}` || (typeof capId === 'string' && capId.endsWith(`_${srcId}`));
      const matchesDst = dstId === capId || dstId === `${container.id}_${capId}` || (typeof capId === 'string' && capId.endsWith(`_${dstId}`));
      if (!matchesSrc && !matchesDst) continue;

      const otherId = matchesDst ? srcId : dstId;
      if (procXMap.has(otherId)) {
        callerXs.push(procXMap.get(otherId));
      } else if (otherId && !allCapNodes.some(cn => cn.id === otherId || `${container.id}_${cn.id}` === otherId || (typeof cn.id === 'string' && cn.id.endsWith(`_${otherId}`)))) {
        // Connected to an entity outside this container's process/capability set (e.g. perimeter/external/other container)
        hasExteriorConnection = true;
      }
    }

    const bx = callerXs.length > 0
      ? (callerXs.reduce((a, b) => a + b, 0) / callerXs.length)
      : (originX + 10000 + defaultIdx);

    // In an inverted (Core) container, Row 0 faces the exterior (North) and Row N-1 faces internal _PROC (South).
    // In a standard (Branch) container, Row 0 faces internal _PROC (North) and Row N-1 faces the exterior (South).
    // Placing exterior-connected capabilities on the exterior-facing row (Row 0 when isCore) prevents vertical
    // exterior rays from piercing inner-row capabilities!
    const outerRowPriority = isCore ? (hasExteriorConnection ? 0 : 1) : (hasExteriorConnection ? 1 : 0);
    return { bx, outerRowPriority };
  }

  const sortedDomNodes = [...domNodes].map((node, idx) => ({
    node,
    idx,
    ...getCapabilityAffinity(node, idx),
  })).sort((a, b) => {
    if (a.outerRowPriority !== b.outerRowPriority) return a.outerRowPriority - b.outerRowPriority;
    if (Math.abs(a.bx - b.bx) > 0.001) return a.bx - b.bx;
    return a.idx - b.idx;
  }).map(item => item.node);

  const sortedReuseNodes = [...reuseNodes].map((node, idx) => ({
    node,
    idx,
    ...getCapabilityAffinity(node, idx),
  })).sort((a, b) => {
    if (a.outerRowPriority !== b.outerRowPriority) return a.outerRowPriority - b.outerRowPriority;
    if (Math.abs(a.bx - b.bx) > 0.001) return a.bx - b.bx;
    return a.idx - b.idx;
  }).map(item => item.node);

  // Level 1 Recursive Packing: pack each Compound LAC Subgraph around its measured child LTC leaf nodes
  function estimateClusterHeaderMetrics(label) {
    const text = String(label || '').replace(/#91;/g, '[').replace(/#93;/g, ']');
    const approxLines = Math.max(1, Math.ceil(text.length / 28));
    const lineH = 19;
    return {
      headerHeight: Math.max(44, approxLines * lineH + 18),
      minHeaderWidth: Math.min(220, Math.max(180, Math.round(text.length * 7.2))),
    };
  }

  function packLacSubcontainers(nodeList) {
    if (!Array.isArray(nodeList)) return;
    const lacPadX = 14;
    const lacPadY = 12;
    const ltcGapY = 10;
    const lacMinInnerW = 180;

    for (const node of nodeList) {
      if (!node || !node.isLacSubgraph || !Array.isArray(node.ltcChildren) || node.ltcChildren.length === 0) {
        continue;
      }

      const est = estimateClusterHeaderMetrics(node.label);
      const lacHeaderHeight = Math.max(44, node.measuredHeaderHeight || est.headerHeight);
      const minHeaderW = Math.max(lacMinInnerW, node.measuredHeaderWidth || est.minHeaderWidth || lacMinInnerW);

      let maxChildW = 0;
      let totalChildrenH = 0;
      for (let i = 0; i < node.ltcChildren.length; i++) {
        const child = node.ltcChildren[i];
        const cw = child.width || 140;
        const ch = child.height || 44;
        child.width = cw;
        child.height = ch;
        maxChildW = Math.max(maxChildW, cw);
        totalChildrenH += ch;
        if (i > 0) totalChildrenH += ltcGapY;
      }

      const innerW = Math.max(minHeaderW, maxChildW);
      const lacW = innerW + 2 * lacPadX;
      const lacH = lacHeaderHeight + lacPadY + totalChildrenH + lacPadY;

      node.width = lacW;
      node.height = lacH;
      node.lacHeaderHeight = lacHeaderHeight;
      node.isCompoundLac = true;

      let currTop = -lacH / 2 + lacHeaderHeight + lacPadY;
      for (let i = 0; i < node.ltcChildren.length; i++) {
        const child = node.ltcChildren[i];
        child.relDx = 0;
        child.relDy = currTop + child.height / 2;
        currTop += child.height + ltcGapY;
      }
    }
  }

  function translateLacChildren(gridNodes) {
    for (const lacNode of (gridNodes || [])) {
      if (lacNode && lacNode.isLacSubgraph && Array.isArray(lacNode.ltcChildren)) {
        lacNode.ltcChildren = lacNode.ltcChildren.map(child => ({
          ...child,
          x: lacNode.x + (child.relDx || 0),
          y: lacNode.y + (child.relDy || 0),
        }));
      }
    }
  }

  packLacSubcontainers(sortedDomNodes);
  packLacSubcontainers(sortedReuseNodes);

  let domGrid = { nodes: [], width: 0, height: 0, colWidths: [], numCols: 0, numRows: 0 };
  let reuseGrid = { nodes: [], width: 0, height: 0, colWidths: [], numCols: 0, numRows: 0 };
  let procBoxTop = 0, procBoxBottom = 0;
  let capBoxTop = 0, capBoxBottom = 0, capContentWidth = 0, capMaxHeight = 0, reuseBoxStartX = domBoxStartX;

  if (isCore) {
    // --- CORE CONTAINER: Inverted (Row 1 = Capabilities at TOP, Row 2 = Process at BOTTOM) ---
    capBoxTop = topCompartmentY;
    domGrid = packGrid(sortedDomNodes, domBoxStartX, capBoxTop);
    translateLacChildren(domGrid.nodes);
    reuseBoxStartX = hasDom
      ? domBoxStartX + domGrid.width + CONFIG.capSubgraphsGapX
      : domBoxStartX;
    reuseGrid = packGrid(sortedReuseNodes, reuseBoxStartX, capBoxTop);
    translateLacChildren(reuseGrid.nodes);

    capContentWidth = (hasDom ? domGrid.width : 0) +
                      (hasReuse ? reuseGrid.width : 0) +
                      (hasDom && hasReuse ? CONFIG.capSubgraphsGapX : 0);
    capMaxHeight = Math.max(domGrid.height, reuseGrid.height);
    capBoxBottom = hasCaps ? capBoxTop + capMaxHeight : capBoxTop;

    procBoxTop = hasCaps ? capBoxBottom + CONFIG.interRowGapY : topCompartmentY;
    const rowProcStartY = hasProc
      ? procBoxTop + CONFIG.subgraphHeaderHeight + CONFIG.subgraphPaddingY
      : procBoxTop;

    const procCenterY = rowProcStartY + maxProcHeight / 2;
    for (const node of positionedProcNodes) {
      node.y = procCenterY;
    }
    const rowProcBottom = rowProcStartY + maxProcHeight;
    procBoxBottom = hasProc ? rowProcBottom + CONFIG.subgraphPaddingY : procBoxTop;
  } else {
    // --- BRANCH CONTAINER: Standard (Row 1 = Process at TOP, Row 2 = Capabilities at BOTTOM) ---
    procBoxTop = topCompartmentY;
    const rowProcStartY = hasProc
      ? procBoxTop + CONFIG.subgraphHeaderHeight + CONFIG.subgraphPaddingY
      : procBoxTop;

    const procCenterY = rowProcStartY + maxProcHeight / 2;
    for (const node of positionedProcNodes) {
      node.y = procCenterY;
    }
    const rowProcBottom = rowProcStartY + maxProcHeight;
    procBoxBottom = hasProc ? rowProcBottom + CONFIG.subgraphPaddingY : procBoxTop;

    capBoxTop = hasProc ? procBoxBottom + CONFIG.interRowGapY : topCompartmentY;
    domGrid = packGrid(sortedDomNodes, domBoxStartX, capBoxTop);
    translateLacChildren(domGrid.nodes);
    reuseBoxStartX = hasDom
      ? domBoxStartX + domGrid.width + CONFIG.capSubgraphsGapX
      : domBoxStartX;
    reuseGrid = packGrid(sortedReuseNodes, reuseBoxStartX, capBoxTop);
    translateLacChildren(reuseGrid.nodes);

    capContentWidth = (hasDom ? domGrid.width : 0) +
                      (hasReuse ? reuseGrid.width : 0) +
                      (hasDom && hasReuse ? CONFIG.capSubgraphsGapX : 0);
    capMaxHeight = Math.max(domGrid.height, reuseGrid.height);
    capBoxBottom = hasCaps ? capBoxTop + capMaxHeight : capBoxTop;
  }

  const processSubgraphBox = hasProc ? {
    id: `${container.id}_PROC`,
    x: originX + CONFIG.containerPaddingX + procContentWidth / 2,
    y: (procBoxTop + procBoxBottom) / 2,
    width: procContentWidth + 2 * CONFIG.subgraphPaddingX,
    height: procBoxBottom - procBoxTop,
  } : null;

  const domainSubgraphBox = {
    id: `${container.id}_CAP_DOM`,
    x: domBoxStartX + domGrid.width / 2,
    y: capBoxTop + domGrid.height / 2,
    width: domGrid.width,
    height: domGrid.height,
  };

  const reuseSubgraphBox = {
    id: `${container.id}_CAP_REUSE`,
    x: reuseBoxStartX + reuseGrid.width / 2,
    y: capBoxTop + reuseGrid.height / 2,
    width: reuseGrid.width,
    height: reuseGrid.height,
  };

  const capabilitiesSubgraphBox = {
    id: `${container.id}_CAP`,
    x: domBoxStartX + capContentWidth / 2,
    y: capBoxTop + capMaxHeight / 2,
    width: capContentWidth,
    height: capMaxHeight,
  };

  const contentWidth = Math.max(procContentWidth, capContentWidth);
  const containerWidth = contentWidth + 2 * CONFIG.containerPaddingX;

  let containerHeight = CONFIG.headerHeight + 2 * CONFIG.containerPaddingY;
  if (hasProc && hasCaps) {
    containerHeight += (CONFIG.subgraphHeaderHeight + 2 * CONFIG.subgraphPaddingY) + maxProcHeight + CONFIG.interRowGapY + capMaxHeight;
  } else if (hasProc) {
    containerHeight += maxProcHeight;
  } else if (hasCaps) {
    containerHeight += capMaxHeight;
  }

  const ports = {};

  function computeGridPorts(grid, subgraphBox, startX) {
    const cols = grid.numCols || 1;
    const numRows = grid.numRows || 1;

    for (const node of grid.nodes) {
      const hasFacingBlocker = grid.nodes.some(n =>
        n.col === (node.col || 0) && (isCore ? ((n.row || 0) > (node.row || 0)) : ((n.row || 0) < (node.row || 0)))
      );
      const isMultiRow = hasFacingBlocker;
      const c = node.col || 0;
      const colOffsets = [0];
      for (let ci = 1; ci < cols; ci++) {
        colOffsets[ci] = colOffsets[ci - 1] + (grid.colWidths ? (grid.colWidths[ci - 1] || 140) : 140) + CONFIG.capGridGapX;
      }

      let aisleIndex = 0;
      let aisleX;
      let targetX = node.x;
      let isLeftOfAisle = true;

      if (cols <= 1) {
        aisleIndex = 0;
        aisleX = node.x + (node.width || 140) / 2 + CONFIG.capGridGapX / 2;
        isLeftOfAisle = true;
      } else {
        const mid = cols / 2;
        if (c < mid) {
          // Left half columns: use the interior aisle to their right (between c and c+1)
          aisleIndex = Math.min(c, cols - 2);
          isLeftOfAisle = true;
        } else {
          // Right half columns: use the interior aisle to their left (between c-1 and c)
          aisleIndex = Math.max(0, c - 1);
          isLeftOfAisle = false;
        }
        const colRight = startX + CONFIG.subgraphPaddingX + colOffsets[aisleIndex] + (grid.colWidths ? (grid.colWidths[aisleIndex] || 140) : 140);
        aisleX = colRight + CONFIG.capGridGapX / 2;
      }

      const aisleKey = `${subgraphBox.id}_aisle_${aisleIndex}`;
      const isSideEntry = isMultiRow;
      const sideFace = isLeftOfAisle ? "east" : "west";
      const exitDir = isLeftOfAisle ? -1 : 1;

      let intraRowGapY;
      if (isMultiRow) {
        if (isCore) {
          const belowNode = grid.nodes.find(n => n.col === node.col && n.row === node.row + 1);
          if (belowNode) {
            const currentBottom = node.y + (node.height || 44) / 2;
            const belowTop = belowNode.y - (belowNode.height || 44) / 2;
            intraRowGapY = (currentBottom + belowTop) / 2;
          } else {
            intraRowGapY = node.y + (node.height || 44) / 2 + CONFIG.capGridGapY / 2;
          }
        } else {
          const aboveNode = grid.nodes.find(n => n.col === node.col && n.row === node.row - 1);
          if (aboveNode) {
            const aboveBottom = aboveNode.y + (aboveNode.height || 44) / 2;
            const currentTop = node.y - (node.height || 44) / 2;
            intraRowGapY = (aboveBottom + currentTop) / 2;
          } else {
            intraRowGapY = node.y - (node.height || 44) / 2 - CONFIG.capGridGapY / 2;
          }
        }
      }

      const entryAnchorX = isMultiRow ? aisleX : node.x;
      const isHeaderColliding = !isCore && (Math.abs(entryAnchorX - subgraphBox.x) < 80);
      let shoulderLeftX = entryAnchorX;
      let shoulderRightX = entryAnchorX;

      if (isHeaderColliding) {
        if (cols <= 1 || isMultiRow) {
          shoulderLeftX = subgraphBox.x - subgraphBox.width / 2 + 16;
          shoulderRightX = subgraphBox.x + subgraphBox.width / 2 - 16;
        } else {
          const leftNode = grid.nodes.find(n => n.row === 0 && n.col === c - 1);
          shoulderLeftX = leftNode
            ? (leftNode.x + node.x) / 2
            : (subgraphBox.x - subgraphBox.width / 2 + 16);

          const rightNode = grid.nodes.find(n => n.row === 0 && n.col === c + 1);
          shoulderRightX = rightNode
            ? (node.x + rightNode.x) / 2
            : (subgraphBox.x + subgraphBox.width / 2 - 16);
        }
      }

      const headerClearY = capBoxTop + CONFIG.subgraphHeaderHeight + (CONFIG.subgraphPaddingY / 2);
      const portBoundaryY = isCore ? capBoxBottom : capBoxTop;

      ports[node.id] = {
        x: node.x,
        y: portBoundaryY,
        subgraphId: subgraphBox.id,
        subgraphX: subgraphBox.x,
        subgraphWidth: subgraphBox.width,
        nodeWidth: node.width || 140,
        nodeId: node.id,
        row: node.row || 0,
        col: node.col || 0,
        entryType: isMultiRow ? "aisle" : (isCore ? "bottom" : "top"),
        isSideEntry,
        sideFace,
        exitDir,
        aisleIndex,
        aisleKey,
        aisleX,
        targetX,
        intraRowGapY,
        headerBypass: isHeaderColliding,
        shoulderLeftX,
        shoulderRightX,
        headerClearY,
      };
    }
  }

  computeGridPorts(domGrid, domainSubgraphBox, domBoxStartX);
  computeGridPorts(reuseGrid, reuseSubgraphBox, reuseBoxStartX);

  return {
    ...container,
    id: container.id,
    x: originX + containerWidth / 2,
    y: originY + containerHeight / 2,
    width: containerWidth,
    height: containerHeight,
    processNodes: positionedProcNodes,
    domainCapNodes: domGrid.nodes,
    reuseCapNodes: reuseGrid.nodes,
    subgraphs: {
      proc: processSubgraphBox,
      cap: capabilitiesSubgraphBox,
      dom: domainSubgraphBox,
      reuse: reuseSubgraphBox,
    },
    ports,
  };
}

/**
 * Macro Layout Engine
 * Arranges Core containers on Tier 0 (topological spine)
 * Arranges Branch containers on Tier 1+ using 1D greedy interval scheduling.
 */
function computeMacroLayout(containers, interContainerEdges = [], { originX = 0, originY = 0 } = {}) {
  const containerMap = new Map(containers.map(c => [
    c.id,
    {
      ...c,
      width: c.width || 400,
      height: c.height || 300,
    }
  ]));

  // 1. Separate Core, Perimeter, and Branch/Satellite
  const coreContainers = Array.from(containerMap.values()).filter(c => c.role === 'core');
  const perimeterContainers = Array.from(containerMap.values()).filter(c => c.role === 'perimeter');
  const branchContainers = Array.from(containerMap.values()).filter(c => c.role !== 'core' && c.role !== 'perimeter');

  // Handle case with 0 core containers: treat branch containers as primary horizontal tier (Tier 0)
  if (coreContainers.length === 0) {
    const branchGraph = new Map(branchContainers.map(c => [c.id, []]));
    const branchInDegree = new Map(branchContainers.map(c => [c.id, 0]));

    for (const edge of interContainerEdges) {
      if (branchGraph.has(edge.start) && branchGraph.has(edge.end)) {
        branchGraph.get(edge.start).push(edge.end);
        branchInDegree.set(edge.end, (branchInDegree.get(edge.end) || 0) + 1);
      }
    }

    const queue = branchContainers.filter(c => branchInDegree.get(c.id) === 0).map(c => c.id);
    const orderedBranchIds = [];
    while (queue.length > 0) {
      const currId = queue.shift();
      orderedBranchIds.push(currId);
      for (const nextId of (branchGraph.get(currId) || [])) {
        branchInDegree.set(nextId, branchInDegree.get(nextId) - 1);
        if (branchInDegree.get(nextId) === 0) queue.push(nextId);
      }
    }
    for (const c of branchContainers) {
      if (!orderedBranchIds.includes(c.id)) orderedBranchIds.push(c.id);
    }

    let maxBranchHeight = 0;
    for (const c of branchContainers) maxBranchHeight = Math.max(maxBranchHeight, c.height || 300);

    let currentBranchX = originX;
    const tier0Y = originY + maxBranchHeight / 2;

    for (const id of orderedBranchIds) {
      const c = containerMap.get(id);
      const w = c.width || 400;
      const h = c.height || 300;
      c.width = w;
      c.height = h;
      c.x = currentBranchX + w / 2;
      c.y = tier0Y;
      c.tier = 0;
      currentBranchX += w + CONFIG.coreSpineGapX;
    }

  // Position perimeter containers (when coreContainers.length === 0)
  if (perimeterContainers.length > 0) {
    const minTierX = branchContainers.length > 0 ? Math.min(...branchContainers.map(c => c.x - (c.width || 400) / 2)) : originX;
    const maxTierX = branchContainers.length > 0 ? Math.max(...branchContainers.map(c => c.x + (c.width || 400) / 2)) : originX + 400;
    const minTierY = branchContainers.length > 0 ? Math.min(...branchContainers.map(c => c.y - (c.height || 300) / 2)) : originY;
    for (const c of perimeterContainers) {
      const w = c.width || (c.position === 'north' ? 680 : 220);
      const h = c.height || (c.position === 'north' ? 140 : 300);
      c.width = w;
      c.height = h;
      const idLower = (c.id || '').toLowerCase();
      let pos = c.position;
      if (!pos) {
        if (c.tier === -1 || idLower.includes('north') || idLower.includes('consult') || idLower.includes('ref')) pos = 'north';
        else if (idLower.includes('east') || idLower.includes('egress') || idLower.includes('outbound')) pos = 'east';
        else pos = 'west';
      }

      const connectionPointsY = [];
      const connectionPointsX = [];

      for (const edge of interContainerEdges) {
        if (!edge) continue;
        let otherCid = null;
        let perimNodeId = null;
        let otherNodeId = null;

        if (edge.end === c.id) {
          otherCid = edge.start;
          perimNodeId = edge.dstNodeId || edge.endNodeId;
          otherNodeId = edge.srcNodeId || edge.startNodeId;
        } else if (edge.start === c.id) {
          otherCid = edge.end;
          perimNodeId = edge.srcNodeId || edge.startNodeId;
          otherNodeId = edge.dstNodeId || edge.endNodeId;
        }

        if (otherCid) {
          const otherC = containerMap.get(otherCid);
          if (otherC) {
            let otherNode = null;
            if (otherNodeId) {
              const allOtherNodes = otherC.allNodes || [
                ...(otherC.processNodes || []),
                ...(otherC.domainCapNodes || []),
                ...(otherC.reuseCapNodes || []),
                ...(otherC.actorNodes || []),
                ...(otherC.externalNodes || []),
              ];
              otherNode = allOtherNodes.find(n => n.id === otherNodeId);
            }

            let perimNode = null;
            if (perimNodeId) {
              const allPerimNodes = c.allNodes || [
                ...(c.actorNodes || []),
                ...(c.externalNodes || []),
              ];
              perimNode = allPerimNodes.find(n => n.id === perimNodeId);
            }

            if (otherNode && Number.isFinite(otherNode.x) && Number.isFinite(otherNode.y) && Number.isFinite(otherC.x) && Number.isFinite(otherC.y)) {
              const otherLeft = otherC.x - (otherC.width || 400) / 2;
              const otherTop = otherC.y - (otherC.height || 300) / 2;
              const otherGlobalX = otherLeft + otherNode.x;
              const otherGlobalY = otherTop + otherNode.y;

              const deltaY = (perimNode && Number.isFinite(perimNode.y)) ? (perimNode.y - h / 2) : 0;
              const deltaX = (perimNode && Number.isFinite(perimNode.x)) ? (perimNode.x - w / 2) : 0;

              connectionPointsY.push(otherGlobalY - deltaY);
              connectionPointsX.push(otherGlobalX - deltaX);
            } else if (Number.isFinite(otherC.x) && Number.isFinite(otherC.y)) {
              connectionPointsY.push(otherC.y);
              connectionPointsX.push(otherC.x);
            }
          }
        }
      }

      if (pos === 'west') {
        c.x = minTierX - CONFIG.coreSpineGapX - w / 2;
        c.y = connectionPointsY.length > 0
          ? (connectionPointsY.reduce((sum, y) => sum + y, 0) / connectionPointsY.length)
          : tier0Y;
        c.tier = 0;
      } else if (pos === 'east') {
        c.x = maxTierX + CONFIG.coreSpineGapX + w / 2;
        c.y = connectionPointsY.length > 0
          ? (connectionPointsY.reduce((sum, y) => sum + y, 0) / connectionPointsY.length)
          : tier0Y;
        c.tier = 0;
      } else if (pos === 'north') {
        c.x = connectionPointsX.length > 0
          ? (connectionPointsX.reduce((sum, x) => sum + x, 0) / connectionPointsX.length)
          : (minTierX + maxTierX) / 2;
        const northSystemClearance = CONFIG.tierGapY + 80;
        c.y = minTierY - northSystemClearance - h / 2;
        c.tier = -1;
      }
    }
  }

    // 6. Position perimeter containers (West, East, North) barycentrically based on connected nodes
  for (const c of perimeterContainers) {
    const w = c.width || (c.position === 'north' ? 680 : 220);
    const h = c.height || (c.position === 'north' ? 140 : 300);
    c.width = w;
    c.height = h;

    const idLower = (c.id || '').toLowerCase();
    let pos = c.position;
    if (!pos) {
      if (c.tier === -1 || idLower.includes('north') || idLower.includes('consult') || idLower.includes('ref')) pos = 'north';
      else if (idLower.includes('east') || idLower.includes('egress') || idLower.includes('outbound')) pos = 'east';
      else pos = 'west';
    }

    // Collect connection points for barycentric positioning
    const connectionPointsY = [];
    const connectionPointsX = [];

    for (const edge of interContainerEdges) {
      if (!edge) continue;
      let otherCid = null;
      let perimNodeId = null;
      let otherNodeId = null;

      if (edge.end === c.id) {
        otherCid = edge.start;
        perimNodeId = edge.dstNodeId || edge.endNodeId;
        otherNodeId = edge.srcNodeId || edge.startNodeId;
      } else if (edge.start === c.id) {
        otherCid = edge.end;
        perimNodeId = edge.srcNodeId || edge.startNodeId;
        otherNodeId = edge.dstNodeId || edge.endNodeId;
      }

      if (otherCid) {
        const otherC = containerMap.get(otherCid);
        if (otherC) {
          let otherNode = null;
          if (otherNodeId) {
            const allOtherNodes = otherC.allNodes || [
              ...(otherC.processNodes || []),
              ...(otherC.domainCapNodes || []),
              ...(otherC.reuseCapNodes || []),
              ...(otherC.actorNodes || []),
              ...(otherC.externalNodes || []),
            ];
            otherNode = allOtherNodes.find(n => n.id === otherNodeId);
          }

          let perimNode = null;
          if (perimNodeId) {
            const allPerimNodes = c.allNodes || [
              ...(c.actorNodes || []),
              ...(c.externalNodes || []),
            ];
            perimNode = allPerimNodes.find(n => n.id === perimNodeId);
          }

          if (otherNode && Number.isFinite(otherNode.x) && Number.isFinite(otherNode.y) && Number.isFinite(otherC.x) && Number.isFinite(otherC.y)) {
            const otherLeft = otherC.x - (otherC.width || 400) / 2;
            const otherTop = otherC.y - (otherC.height || 300) / 2;
            const otherGlobalX = otherLeft + otherNode.x;
            const otherGlobalY = otherTop + otherNode.y;

            const deltaY = (perimNode && Number.isFinite(perimNode.y)) ? (perimNode.y - h / 2) : 0;
            const deltaX = (perimNode && Number.isFinite(perimNode.x)) ? (perimNode.x - w / 2) : 0;

            connectionPointsY.push(otherGlobalY - deltaY);
            connectionPointsX.push(otherGlobalX - deltaX);
          } else if (Number.isFinite(otherC.x) && Number.isFinite(otherC.y)) {
            connectionPointsY.push(otherC.y);
            connectionPointsX.push(otherC.x);
          }
        }
      }
    }

    if (pos === 'west') {
      const westGap = Math.max(CONFIG.coreSpineGapX, CONFIG.containerPaddingX + 96);
      c.x = minCoreX - westGap - (w / 2);
      c.y = connectionPointsY.length > 0
        ? (connectionPointsY.reduce((sum, y) => sum + y, 0) / connectionPointsY.length)
        : tier0Y;
      c.tier = 0;
    } else if (pos === 'east') {
      const eastGap = Math.max(CONFIG.coreSpineGapX, CONFIG.containerPaddingX + 96);
      c.x = maxCoreX + eastGap + (w / 2);
      c.y = connectionPointsY.length > 0
        ? (connectionPointsY.reduce((sum, y) => sum + y, 0) / connectionPointsY.length)
        : tier0Y;
      c.tier = 0;
    } else if (pos === 'north') {
      const middleCore = coreContainers.length > 0 ? coreContainers[Math.floor(coreContainers.length / 2)] : null;
      c.x = connectionPointsX.length > 0
        ? (connectionPointsX.reduce((sum, x) => sum + x, 0) / connectionPointsX.length)
        : (middleCore ? middleCore.x : coreSpineCenterX);
      const northSystemClearance = CONFIG.tierGapY + 80; // 128 + 80 = 208px, ensuring >= 48px daylight clearance above SYSTEM top
      c.y = minCoreY - northSystemClearance - (h / 2);
      c.tier = -1;
    }
  }

  return Array.from(containerMap.values());
  }

  // 2. Order Core containers via topological sort on inter-container edges
  const coreGraph = new Map(coreContainers.map(c => [c.id, []]));
  const coreInDegree = new Map(coreContainers.map(c => [c.id, 0]));

  for (const edge of interContainerEdges) {
    if (coreGraph.has(edge.start) && coreGraph.has(edge.end)) {
      coreGraph.get(edge.start).push(edge.end);
      coreInDegree.set(edge.end, (coreInDegree.get(edge.end) || 0) + 1);
    }
  }

  const queue = coreContainers.filter(c => coreInDegree.get(c.id) === 0).map(c => c.id);
  const orderedCoreIds = [];
  while (queue.length > 0) {
    const currId = queue.shift();
    orderedCoreIds.push(currId);
    for (const nextId of (coreGraph.get(currId) || [])) {
      coreInDegree.set(nextId, coreInDegree.get(nextId) - 1);
      if (coreInDegree.get(nextId) === 0) queue.push(nextId);
    }
  }
  const CANONICAL_CORE_ORDER = ['PORTAL', 'VALID', 'CMS', 'POSTDEC', 'PUBREC'];
  for (const cid of CANONICAL_CORE_ORDER) {
    if (coreContainers.some(c => c.id === cid) && !orderedCoreIds.includes(cid)) {
      orderedCoreIds.push(cid);
    }
  }
  for (const c of coreContainers) {
    if (!orderedCoreIds.includes(c.id)) orderedCoreIds.push(c.id);
  }

  // 3. Position Tier 0 (Core Spine)
  let maxCoreHeight = 0;
  for (const c of coreContainers) maxCoreHeight = Math.max(maxCoreHeight, c.height || 300);

  let currentCoreX = originX;
  const tier0Y = originY + maxCoreHeight / 2;

  // Align collapsed core containers to the active process row of any expanded core container
  const expandedCoreWithProc = coreContainers.find(c => !c.isCollapsed && c.processNodes && c.processNodes.length > 0);
  const coreProcRowY = expandedCoreWithProc ? expandedCoreWithProc.processNodes[0].y : null;

  for (const id of orderedCoreIds) {
    const c = containerMap.get(id);
    const w = c.width || 400;
    const h = c.height || 300;
    c.width = w;
    c.height = h;
    c.x = currentCoreX + w / 2;
    c.y = (c.isCollapsed && coreProcRowY !== null) ? coreProcRowY : tier0Y;
    c.tier = 0;
    currentCoreX += w + CONFIG.coreSpineGapX;
  }

  const coreSpineCenterX = originX + (currentCoreX - CONFIG.coreSpineGapX - originX) / 2;

  const minCoreX = coreContainers.length > 0
    ? Math.min(...coreContainers.map(c => c.x - (c.width || 400) / 2))
    : originX;
  const maxCoreX = coreContainers.length > 0
    ? Math.max(...coreContainers.map(c => c.x + (c.width || 400) / 2))
    : (originX + 400);
  const minCoreY = coreContainers.length > 0
    ? Math.min(...coreContainers.map(c => c.y - (c.height || 300) / 2))
    : originY;
  const maxCoreY = coreContainers.length > 0
    ? Math.max(...coreContainers.map(c => c.y + (c.height || 300) / 2))
    : (originY + 300);

  // 4. Calculate Anchors for Branch Containers
  const branchAnchors = new Map();
  for (const b of branchContainers) {
    const connectedCoreIds = new Set();
    const connectionPoints = [];

    for (const edge of interContainerEdges) {
      if (!edge) continue;
      if (edge.end === b.id) {
        if (edge.connectionX !== undefined) {
          connectionPoints.push(edge.connectionX);
        } else if (edge.srcX !== undefined) {
          connectionPoints.push(edge.srcX);
        } else {
          const core = containerMap.get(edge.start);
          if (core?.role === 'core') {
            connectedCoreIds.add(edge.start);
            const srcNodeId = edge.srcNodeId || edge.startNodeId;
            let foundNode = null;
            if (srcNodeId && core.processNodes) {
              foundNode = core.processNodes.find(n => n.id === srcNodeId) ||
                          core.domainCapNodes?.find(n => n.id === srcNodeId) ||
                          core.reuseCapNodes?.find(n => n.id === srcNodeId);
            }
            if (foundNode && Number.isFinite(foundNode.x)) {
              const coreLeft = core.x - (core.width || 400) / 2;
              connectionPoints.push(coreLeft + foundNode.x);
            }
          }
        }
      }
      if (edge.start === b.id) {
        if (edge.connectionX !== undefined) {
          connectionPoints.push(edge.connectionX);
        } else if (edge.dstX !== undefined) {
          connectionPoints.push(edge.dstX);
        } else {
          const core = containerMap.get(edge.end);
          if (core?.role === 'core') {
            connectedCoreIds.add(edge.end);
            const dstNodeId = edge.dstNodeId || edge.endNodeId;
            let foundNode = null;
            if (dstNodeId && core.processNodes) {
              foundNode = core.processNodes.find(n => n.id === dstNodeId) ||
                          core.domainCapNodes?.find(n => n.id === dstNodeId) ||
                          core.reuseCapNodes?.find(n => n.id === dstNodeId);
            }
            if (foundNode && Number.isFinite(foundNode.x)) {
              const coreLeft = core.x - (core.width || 400) / 2;
              connectionPoints.push(coreLeft + foundNode.x);
            }
          }
        }
      }
    }

    let anchorX = coreSpineCenterX; // fallback center
    if (connectionPoints.length > 0) {
      anchorX = connectionPoints.reduce((sum, x) => sum + x, 0) / connectionPoints.length;
    } else if (connectedCoreIds.size > 0) {
      // If branch connects to a single core container but has no specific node connection points
      // (e.g. parent is collapsed), distinguish upstream vs downstream branch positions:
      if (connectedCoreIds.size === 1) {
        const parentId = Array.from(connectedCoreIds)[0];
        const parent = containerMap.get(parentId);
        if (parent && Number.isFinite(parent.x)) {
          const parentW = parent.width || 160;
          const halfParentW = parentW / 2;
          const halfGap = (CONFIG.coreSpineGapX || 48) / 2;
          if (b.id === 'CONSULT') {
            // Upstream assessment branch: bias West towards intake/validation gutter
            anchorX = parent.x - halfParentW - halfGap;
          } else if (b.id === 'ENFORCE') {
            // Downstream enforcement branch: bias East towards records/publication gutter
            anchorX = parent.x + halfParentW + halfGap;
          } else {
            anchorX = parent.x;
          }
        }
      } else {
        let sumX = 0;
        for (const coreId of connectedCoreIds) {
          sumX += containerMap.get(coreId).x;
        }
        anchorX = sumX / connectedCoreIds.size;
      }
    }

    // Parent Span Clamping: If a single branch container connects exclusively to an expanded Core container
    // and fits within that parent's width, clamp anchorX so the branch container's left/right borders
    // do not protrude into the inter-container vertical gutters flanking the parent!
    if (connectedCoreIds.size === 1 && connectionPoints.length > 0) {
      const parentId = Array.from(connectedCoreIds)[0];
      const parent = containerMap.get(parentId);
      const bW = b.width || 400;
      const pW = parent ? (parent.width || 400) : 0;
      if (parent && Number.isFinite(parent.x) && bW <= pW) {
        const minValidX = (parent.x - pW / 2) + bW / 2;
        const maxValidX = (parent.x + pW / 2) - bW / 2;
        anchorX = Math.max(minValidX, Math.min(maxValidX, anchorX));
      }
    }

    branchAnchors.set(b.id, anchorX);
  }

  const sortedBranches = [...branchContainers].sort((a, b) => branchAnchors.get(a.id) - branchAnchors.get(b.id));

  // 5. Greedy 1D Interval Scheduling into Branch Tiers (Tier 1, Tier 2, etc.)
  const tierIntervals = []; // tierIndex 1 -> [{ start, end }]
  const tierMaxHeights = [maxCoreHeight];

  for (const b of sortedBranches) {
    const anchorX = branchAnchors.get(b.id);
    const w = b.width || 400;
    const h = b.height || 300;
    b.width = w;
    b.height = h;
    const halfW = w / 2;
    let desiredStart = anchorX - halfW;
    let desiredEnd = anchorX + halfW;
    let placedX = anchorX;

    let assignedTier = 1;
    let placedInTier = false;

    while (!placedInTier) {
      const intervals = tierIntervals[assignedTier] || [];
      const collisionIndex = intervals.findIndex(inv => !(desiredEnd + CONFIG.coreSpineGapX <= inv.start || desiredStart - CONFIG.coreSpineGapX >= inv.end));

      if (collisionIndex === -1) {
        if (!tierIntervals[assignedTier]) tierIntervals[assignedTier] = [];
        tierIntervals[assignedTier].push({ start: desiredStart, end: desiredEnd });
        tierMaxHeights[assignedTier] = Math.max(tierMaxHeights[assignedTier] || 0, h);
        b.tier = assignedTier;
        b.x = placedX;
        placedInTier = true;
      } else {
        const collidingInv = intervals[collisionIndex];
        const shiftRightX = collidingInv.end + CONFIG.coreSpineGapX + halfW;
        const shiftAmount = Math.abs(shiftRightX - anchorX);
        if (shiftAmount <= w * 0.75) {
          const testStart = shiftRightX - halfW;
          const testEnd = shiftRightX + halfW;
          const hasSecondary = intervals.some(inv => !(testEnd + CONFIG.coreSpineGapX <= inv.start || testStart - CONFIG.coreSpineGapX >= inv.end));
          if (!hasSecondary) {
            desiredStart = testStart;
            desiredEnd = testEnd;
            placedX = shiftRightX;
            continue;
          }
        }
        assignedTier++;
        desiredStart = anchorX - halfW;
        desiredEnd = anchorX + halfW;
        placedX = anchorX;
      }
    }
  }

  // Assign Y positions to branch tiers
  let accumulatedY = originY + maxCoreHeight;
  for (let t = 1; t < tierMaxHeights.length; t++) {
    const tierH = tierMaxHeights[t] || 300;
    accumulatedY += CONFIG.tierGapY;
    const tierCenterY = accumulatedY + tierH / 2;
    for (const b of sortedBranches) {
      if (b.tier === t) {
        b.y = tierCenterY;
      }
    }
    accumulatedY += tierH;
  }

  // 6. Position perimeter containers (West, East, North) barycentrically based on connected nodes
  for (const c of perimeterContainers) {
    const w = c.width || (c.position === 'north' ? 680 : 220);
    const h = c.height || (c.position === 'north' ? 140 : 300);
    c.width = w;
    c.height = h;

    const idLower = (c.id || '').toLowerCase();
    let pos = c.position;
    if (!pos) {
      if (c.tier === -1 || idLower.includes('north') || idLower.includes('consult') || idLower.includes('ref')) pos = 'north';
      else if (idLower.includes('east') || idLower.includes('egress') || idLower.includes('outbound')) pos = 'east';
      else pos = 'west';
    }

    // Collect connection points for barycentric positioning
    const connectionPointsY = [];
    const connectionPointsX = [];

    for (const edge of interContainerEdges) {
      if (!edge) continue;
      let otherCid = null;
      let perimNodeId = null;
      let otherNodeId = null;

      if (edge.end === c.id) {
        otherCid = edge.start;
        perimNodeId = edge.dstNodeId || edge.endNodeId;
        otherNodeId = edge.srcNodeId || edge.startNodeId;
      } else if (edge.start === c.id) {
        otherCid = edge.end;
        perimNodeId = edge.srcNodeId || edge.startNodeId;
        otherNodeId = edge.dstNodeId || edge.endNodeId;
      }

      if (otherCid) {
        const otherC = containerMap.get(otherCid);
        if (otherC) {
          let otherNode = null;
          if (otherNodeId) {
            const allOtherNodes = otherC.allNodes || [
              ...(otherC.processNodes || []),
              ...(otherC.domainCapNodes || []),
              ...(otherC.reuseCapNodes || []),
              ...(otherC.actorNodes || []),
              ...(otherC.externalNodes || []),
            ];
            otherNode = allOtherNodes.find(n => n.id === otherNodeId);
          }

          let perimNode = null;
          if (perimNodeId) {
            const allPerimNodes = c.allNodes || [
              ...(c.actorNodes || []),
              ...(c.externalNodes || []),
            ];
            perimNode = allPerimNodes.find(n => n.id === perimNodeId);
          }

          if (otherNode && Number.isFinite(otherNode.x) && Number.isFinite(otherNode.y) && Number.isFinite(otherC.x) && Number.isFinite(otherC.y)) {
            const otherLeft = otherC.x - (otherC.width || 400) / 2;
            const otherTop = otherC.y - (otherC.height || 300) / 2;
            const otherGlobalX = otherLeft + otherNode.x;
            const otherGlobalY = otherTop + otherNode.y;

            const deltaY = (perimNode && Number.isFinite(perimNode.y)) ? (perimNode.y - h / 2) : 0;
            const deltaX = (perimNode && Number.isFinite(perimNode.x)) ? (perimNode.x - w / 2) : 0;

            connectionPointsY.push(otherGlobalY - deltaY);
            connectionPointsX.push(otherGlobalX - deltaX);
          } else if (Number.isFinite(otherC.x) && Number.isFinite(otherC.y)) {
            connectionPointsY.push(otherC.y);
            connectionPointsX.push(otherC.x);
          }
        }
      }
    }

    if (pos === 'west') {
      const westGap = Math.max(CONFIG.coreSpineGapX, CONFIG.containerPaddingX + 96);
      c.x = minCoreX - westGap - (w / 2);
      c.y = connectionPointsY.length > 0
        ? (connectionPointsY.reduce((sum, y) => sum + y, 0) / connectionPointsY.length)
        : tier0Y;
      c.tier = 0;
    } else if (pos === 'east') {
      const eastGap = Math.max(CONFIG.coreSpineGapX, CONFIG.containerPaddingX + 96);
      c.x = maxCoreX + eastGap + (w / 2);
      c.y = connectionPointsY.length > 0
        ? (connectionPointsY.reduce((sum, y) => sum + y, 0) / connectionPointsY.length)
        : tier0Y;
      c.tier = 0;
    } else if (pos === 'north') {
      const middleCore = coreContainers.length > 0 ? coreContainers[Math.floor(coreContainers.length / 2)] : null;
      c.x = connectionPointsX.length > 0
        ? (connectionPointsX.reduce((sum, x) => sum + x, 0) / connectionPointsX.length)
        : (middleCore ? middleCore.x : coreSpineCenterX);
      const northSystemClearance = CONFIG.tierGapY + 80; // 128 + 80 = 208px, ensuring >= 48px daylight clearance above SYSTEM top
      c.y = minCoreY - northSystemClearance - (h / 2);
      c.tier = -1;
    }
  }

  return Array.from(containerMap.values());
}

/**
 * Helper to retrieve item from Map or Object polymorphically.
 */
function getItem(map, key) {
  if (!map || !key) return undefined;
  return map instanceof Map ? map.get(key) : map[key];
}

/**
 * Filters out consecutive duplicate points.
 */
function filterDuplicatePoints(points) {
  if (!points || points.length === 0) return [];
  const filtered = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = filtered[filtered.length - 1];
    const curr = points[i];
    if (prev.x !== curr.x || prev.y !== curr.y) {
      filtered.push(curr);
    }
  }
  return filtered;
}

/**
 * Computes spatial corridors across the diagram canvas based on container bounding boxes.
 */
function createDiagramCorridors(containers = [], allNodes = []) {
  const containerList = (Array.isArray(containers)
    ? containers
    : (containers instanceof Map ? Array.from(containers.values()) : Object.values(containers || {}))
  ).filter(c => c && typeof c === 'object');
  const nodeList = (Array.isArray(allNodes)
    ? allNodes
    : (allNodes instanceof Map ? Array.from(allNodes.values()) : Object.values(allNodes || {}))
  ).filter(n => n && typeof n === 'object');

  const positionedContainers = containerList.filter(c => Number.isFinite(c.x) && Number.isFinite(c.y));
  const tier0Containers = positionedContainers.some(c => (c.tier === 0 || c.role === 'core') && c.role !== 'perimeter')
    ? positionedContainers.filter(c => (c.tier === 0 || c.role === 'core') && c.role !== 'perimeter')
    : positionedContainers.filter(c => c.tier === 0 || c.role === 'core');
  const tier1Containers = positionedContainers.some(c => (c.tier === 1 || (c.role !== 'core' && c.tier !== 0 && c.tier !== undefined)) && c.role !== 'perimeter')
    ? positionedContainers.filter(c => (c.tier === 1 || (c.role !== 'core' && c.tier !== 0 && c.tier !== undefined)) && c.role !== 'perimeter')
    : positionedContainers.filter(c => c.tier === 1 || (c.role !== 'core' && c.tier !== 0 && c.tier !== undefined));

  const hasTiers = tier0Containers.length > 0 && tier1Containers.length > 0;
  const tier0Top = tier0Containers.length > 0
    ? Math.min(...tier0Containers.map(c => c.y - (c.height || 300) / 2))
    : (positionedContainers.length > 0 ? Math.min(...positionedContainers.map(c => c.y - (c.height || 300) / 2)) : 0);
  const tier0Bottom = tier0Containers.length > 0
    ? Math.max(...tier0Containers.map(c => c.y + (c.height || 300) / 2))
    : (positionedContainers.length > 0 ? Math.max(...positionedContainers.map(c => c.y + (c.height || 300) / 2)) : 300);
  const tier1Top = tier1Containers.length > 0
    ? Math.min(...tier1Containers.map(c => c.y - (c.height || 300) / 2))
    : tier0Bottom + 64;
  const tier1Bottom = tier1Containers.length > 0
    ? Math.max(...tier1Containers.map(c => c.y + (c.height || 300) / 2))
    : tier0Bottom + 364;

  const minContainerX = positionedContainers.length > 0
    ? Math.min(...positionedContainers.map(c => c.x - (c.width || 400) / 2))
    : 0;
  const maxContainerX = positionedContainers.length > 0
    ? Math.max(...positionedContainers.map(c => c.x + (c.width || 400) / 2))
    : 1000;

  // Horizontal corridors
  const northContainer = positionedContainers.find(c => c.role === 'perimeter' && (c.position === 'north' || c.tier === -1));
  const northHighway = new CorridorLaneManager({ direction: 'horizontal', name: 'NorthHighway' });
  const hasSystemRoot = nodeList.some(n => n && n.id === 'SYSTEM');
  const effectiveSystemTop = hasSystemRoot
    ? (tier0Top - CONFIG.containerPaddingY - CONFIG.headerHeight)
    : tier0Top;
  const northHighwayCenterY = northContainer
    ? (northContainer.y + (northContainer.height || 140) / 2 + effectiveSystemTop) / 2
    : effectiveSystemTop - 36;

  const interTierHighway = new CorridorLaneManager({ direction: 'horizontal', name: 'InterTier' });
  const interTierCenterY = (tier0Bottom + tier1Top) / 2;

  const southHighway = new CorridorLaneManager({ direction: 'horizontal', name: 'SouthHighway' });
  const southHighwayCenterY = tier1Bottom + 36;

  // Inter-Row gutters for each container
  const interRowCorridors = new Map();
  const interRowCenters = new Map();
  for (const c of containerList) {
    if (!c || !c.id) continue;
    const interRowMgr = new CorridorLaneManager({ direction: 'horizontal', name: `InterRow_${c.id}` });
    interRowCorridors.set(c.id, interRowMgr);

    const cNodes = nodeList.filter(n => n && (!n.isGroup || n.isLacSubgraph) && (n.containerId === c.id || n.parentId?.startsWith(`${c.id}_`)));
    const cProcNodes = cNodes.filter(n => n.type === 'process' || n.parentId?.includes('PROC'));
    const cCapNodes = cNodes.filter(n => n.type === 'capability' || n.type === 'reusable' || n.type === 'domain' || n.parentId?.includes('CAP') || n.parentId?.includes('DOMAIN') || n.parentId?.includes('REUSE'));

    let centerY = null;
    const cProc = nodeList.find(n => n && n.id === `${c.id}_PROC`);
    const cCap = nodeList.find(n => n && (n.id === `${c.id}_CAP` || n.id === `${c.id}_CAPS`));
    const cDom = nodeList.find(n => n && (n.id === `${c.id}_DOMAIN` || n.id === `${c.id}_CAP_DOM`));
    const cReuse = nodeList.find(n => n && (n.id === `${c.id}_REUSE` || n.id === `${c.id}_CAP_REUSE`));
    const capSubBoxes = [cCap, cDom, cReuse].filter(b => b && Number.isFinite(b.y));

    if (cProc && Number.isFinite(cProc.y) && capSubBoxes.length > 0) {
      const avgCapY = capSubBoxes.reduce((s, b) => s + b.y, 0) / capSubBoxes.length;
      if (avgCapY < cProc.y) {
        // Core inverted: capability boxes at top, cProc at bottom
        const capBottom = Math.max(...capSubBoxes.map(b => b.y + (b.height || 200) / 2));
        const procTop = cProc.y - (cProc.height || 48) / 2;
        centerY = (capBottom + procTop) / 2;
      } else {
        // Branch standard: cProc at top, capability boxes at bottom
        const procBottom = cProc.y + (cProc.height || 48) / 2;
        const capTop = Math.min(...capSubBoxes.map(b => b.y - (b.height || 200) / 2));
        centerY = (procBottom + capTop) / 2;
      }
    } else if (cProcNodes.length > 0 && cCapNodes.length > 0) {
      const minProcY = Math.min(...cProcNodes.map(n => n.y));
      const minCapY = Math.min(...cCapNodes.map(n => n.y));
      if (minCapY < minProcY) {
        const capBottom = Math.max(...cCapNodes.map(n => n.y + (n.height || 44) / 2));
        const procTop = Math.min(...cProcNodes.map(n => n.y - (n.height || 48) / 2));
        centerY = (capBottom + procTop) / 2;
      } else {
        const procBottom = Math.max(...cProcNodes.map(n => n.y + (n.height || 48) / 2));
        const capTop = Math.min(...cCapNodes.map(n => n.y - (n.height || 44) / 2));
        centerY = (procBottom + capTop) / 2;
      }
    } else if (cProcNodes.length > 0) {
      const procBottom = Math.max(...cProcNodes.map(n => n.y + (n.height || 48) / 2));
      centerY = procBottom + 28;
    } else if (Number.isFinite(c.y)) {
      centerY = c.y - (c.height || 300) / 6;
    }
    if (centerY !== null && Number.isFinite(centerY)) {
      interRowCenters.set(c.id, centerY);
    }
  }

  const systemContainers = positionedContainers.filter(c => c.role !== 'perimeter');
  const minSystemX = systemContainers.length > 0
    ? Math.min(...systemContainers.map(c => c.x - (c.width || 400) / 2))
    : minContainerX;
  const maxSystemX = systemContainers.length > 0
    ? Math.max(...systemContainers.map(c => c.x + (c.width || 400) / 2))
    : maxContainerX;
  const effectiveSystemLeft = hasSystemRoot ? (minSystemX - CONFIG.containerPaddingX) : minSystemX;
  const effectiveSystemRight = hasSystemRoot ? (maxSystemX + CONFIG.containerPaddingX) : maxSystemX;

  // Vertical corridors: West Gutter
  const westContainer = positionedContainers.find(c => c.role === 'perimeter' && (c.position === 'west' || (c.tier === 0 && c.x < effectiveSystemLeft)));
  const westGutter = new CorridorLaneManager({ direction: 'vertical', name: 'WestGutter' });
  const westGutterCenterX = westContainer
    ? ((westContainer.x + (westContainer.width || 220) / 2) + effectiveSystemLeft) / 2
    : effectiveSystemLeft - CONFIG.coreSpineGapX / 2;

  // Vertical corridors: East Gutter
  const eastContainer = positionedContainers.find(c => c.role === 'perimeter' && (c.position === 'east' || (c.tier === 0 && c.x > effectiveSystemRight)));
  const eastGutter = new CorridorLaneManager({ direction: 'vertical', name: 'EastGutter' });
  const eastGutterCenterX = eastContainer
    ? (effectiveSystemRight + (eastContainer.x - (eastContainer.width || 220) / 2)) / 2
    : effectiveSystemRight + CONFIG.coreSpineGapX / 2;

  // Vertical corridors: Inter-container gutters
  const interContainerGutters = new Map();
  const interContainerGutterCenters = new Map();

  const sortedTier0 = [...tier0Containers].sort((a, b) => a.x - b.x);
  for (let i = 0; i < sortedTier0.length - 1; i++) {
    const cLeft = sortedTier0[i];
    const cRight = sortedTier0[i + 1];
    const gutterName = `Gutter_${cLeft.id}_${cRight.id}`;
    const gutterMgr = new CorridorLaneManager({ direction: 'vertical', name: gutterName });
    interContainerGutters.set(gutterName, gutterMgr);

    const leftBoundary = cLeft.x + (cLeft.width || 400) / 2;
    const rightBoundary = cRight.x - (cRight.width || 400) / 2;
    interContainerGutterCenters.set(gutterName, (leftBoundary + rightBoundary) / 2);
  }

  // Vertical corridors: Central Aisles for capability subgraphs
  const centralAisles = new Map();
  const centralAisleCenters = new Map();
  for (const n of nodeList) {
    if (n && n.isGroup && typeof n.id === 'string' && (n.id.endsWith('_CAP_DOM') || n.id.endsWith('_CAP_REUSE'))) {
      const aisleMgr = new CorridorLaneManager({ direction: 'vertical', name: `Aisle_${n.id}` });
      centralAisles.set(n.id, aisleMgr);
      centralAisleCenters.set(n.id, n.x);
    }
  }

  return {
    hasTiers,
    tier0Top,
    tier0Bottom,
    tier1Top,
    tier1Bottom,
    minContainerX,
    maxContainerX,
    northHighway,
    northHighwayCenterY,
    interTierHighway,
    interTierCenterY,
    southHighway,
    southHighwayCenterY,
    interRowCorridors,
    interRowCenters,
    westGutter,
    westGutterCenterX,
    eastGutter,
    eastGutterCenterX,
    interContainerGutters,
    interContainerGutterCenters,
    centralAisles,
    centralAisleCenters,
  };
}

/**
 * Confluent Orthogonal Edge Routing
 * Routes intra-process collinear edges, capability uses with source-fork and dest-merge,
 * and inter-container highway corridors.
 */
function routeMatrixEdges(edges = [], nodeMap = {}, portMap = {}) {
  if (!Array.isArray(edges)) return [];

  const routedEdges = [];
  const KNOWN_ARCH_TYPES = new Set(['intra_process', 'capability_use', 'inter_container', 'external']);

  const allNodes = nodeMap instanceof Map ? Array.from(nodeMap.values()) : Object.values(nodeMap || {});
  const isSubcompartment = (id) => {
    if (!id || typeof id !== 'string') return false;
    return id.endsWith('_PROC') || id.endsWith('_CAP') || id.endsWith('_CAPS') ||
           id.endsWith('_DOM') || id.endsWith('_DOMAIN') || id.endsWith('_REUSE') ||
           id.endsWith('_ACTORS') || id.endsWith('_EXT');
  };
  const KNOWN_CONTAINER_IDS = new Set(['PORTAL', 'VALID', 'CMS', 'POSTDEC', 'PUBREC', 'CONSULT', 'ENFORCE', 'INGRESS_REF', 'CONSULT_REF', 'EGRESS_REF']);
  const containers = allNodes.filter(n => n && (n.isGroup || KNOWN_CONTAINER_IDS.has(n.id)) && n.id !== 'SYSTEM' && !isSubcompartment(n.id));
  const corridors = createDiagramCorridors(containers, allNodes);

  const hasTiers = corridors.hasTiers;
  const tier0Bottom = corridors.tier0Bottom;
  const interTierY = corridors.interTierCenterY;
  const topHighwayY = hasTiers ? corridors.northHighwayCenterY : -24;
  const minContainerX = corridors.minContainerX;
  const leftGutterX = corridors.westGutterCenterX;

  const isCoreContainer = (cid) => {
    if (!cid) return false;
    const c = containers.find(x => x && x.id === cid);
    if (c) return c.role === 'core' || c.tier === 0;
    return false;
  };

  const isContainerInverted = (cid) => {
    if (!cid) return false;
    const c = containers.find(x => x && x.id === cid);
    const cProc = allNodes.find(n => n && n.id === `${cid}_PROC`);
    const cCap = allNodes.find(n => n && (n.id === `${cid}_CAP` || n.id === `${cid}_CAPS` || n.id === `${cid}_REUSE` || n.id === `${cid}_DOMAIN`));
    if (cProc && cCap && Number.isFinite(cProc.y) && Number.isFinite(cCap.y)) {
      return cCap.y < cProc.y;
    }
    const cProcNodes = allNodes.filter(n => n && n.containerId === cid && (n.type === 'process' || !n.type));
    const cCapNodes = allNodes.filter(n => n && n.containerId === cid && (n.type === 'capability' || n.type === 'domain' || n.type === 'reusable'));
    if (cProcNodes.length > 0 && cCapNodes.length > 0) {
      const minProcY = Math.min(...cProcNodes.map(n => n.y));
      const minCapY = Math.min(...cCapNodes.map(n => n.y));
      return minCapY < minProcY;
    }
    if (c) return (c.role === 'core' || c.tier === 0);
    return false;
  };

  function getGutter(preferredX) {
    const prefX = Number.isFinite(preferredX) ? preferredX : 0;
    if (corridors.interContainerGutters.size === 0) {
      const gutterKey = `gutter_${Math.round(prefX)}`;
      let defaultMgr = corridors.interContainerGutters.get(gutterKey);
      if (!defaultMgr) {
        defaultMgr = new CorridorLaneManager({ direction: 'vertical', name: gutterKey });
        corridors.interContainerGutters.set(gutterKey, defaultMgr);
        corridors.interContainerGutterCenters.set(gutterKey, prefX);
      }
      return { mgr: defaultMgr, centerX: prefX };
    }
    let bestName = null;
    let bestDist = Infinity;
    let bestCenterX = prefX;
    for (const [name] of corridors.interContainerGutters.entries()) {
      const cx = corridors.interContainerGutterCenters.get(name) ?? prefX;
      const dist = Math.abs(cx - prefX);
      if (dist < bestDist) {
        bestDist = dist;
        bestName = name;
        bestCenterX = cx;
      }
    }
    return { mgr: corridors.interContainerGutters.get(bestName), centerX: bestCenterX };
  }

  function getNorthGutter(prefX) {
    return getGutter(prefX);
  }

  const KNOWN_PERIMETER_IDS = new Set(['INGRESS_REF', 'CONSULT_REF', 'EGRESS_REF']);
  const DEFAULT_CONTAINER_ROLES = {
    PORTAL: 'core',
    VALID: 'core',
    CMS: 'core',
    POSTDEC: 'core',
    PUBREC: 'core',
    CONSULT: 'branch',
    ENFORCE: 'branch',
    INGRESS_REF: 'perimeter',
    CONSULT_REF: 'perimeter',
    EGRESS_REF: 'perimeter',
  };
  const DEFAULT_CONTAINER_POSITIONS = {
    INGRESS_REF: 'west',
    CONSULT_REF: 'north',
    EGRESS_REF: 'east',
  };

  const isPerimeterContainer = (cid) => {
    if (!cid) return false;
    if (KNOWN_PERIMETER_IDS.has(cid) || DEFAULT_CONTAINER_ROLES[cid] === 'perimeter') return true;
    const c = containers.find(x => x && x.id === cid);
    if (c) return c.role === 'perimeter' || c.tier === -1;
    return false;
  };

  const getContainerRole = (cid) => {
    if (!cid) return null;
    const c = containers.find(x => x && x.id === cid);
    if (c?.role) return c.role;
    if (c?.tier === 0) return 'core';
    if (c?.tier > 0) return 'branch';
    if (c?.tier < 0) return 'perimeter';
    if (DEFAULT_CONTAINER_ROLES[cid]) return DEFAULT_CONTAINER_ROLES[cid];
    return null;
  };

  const getContainerPosition = (cid) => {
    if (!cid) return null;
    const c = containers.find(x => x && x.id === cid);
    if (c?.position) return c.position;
    if (DEFAULT_CONTAINER_POSITIONS[cid]) return DEFAULT_CONTAINER_POSITIONS[cid];
    if (c?.tier === -1) return 'north';
    const idLower = (cid || '').toLowerCase();
    if (idLower.includes('west') || idLower.includes('ingress') || idLower.includes('inbound')) return 'west';
    if (idLower.includes('east') || idLower.includes('egress') || idLower.includes('outbound')) return 'east';
    if (idLower.includes('north')) return 'north';
    return null;
  };

  const sortedContainerIds = containers.map(c => c.id).filter(Boolean).sort((a, b) => b.length - a.length);

  const getNodeContainerId = (node) => {
    if (!node) return null;
    if (node.containerId) return node.containerId;
    if (containers.some(c => c.id === node.id)) return node.id;
    if (KNOWN_CONTAINER_IDS.has(node.id)) return node.id;
    if (node.parentId) {
      if (containers.some(c => c.id === node.parentId)) return node.parentId;
      for (const cid of sortedContainerIds) {
        if (node.parentId === cid || node.parentId.startsWith(`${cid}_`)) return cid;
      }
    }
    if (typeof node.id === 'string') {
      for (const cid of sortedContainerIds) {
        if (node.id.startsWith(`${cid}_`)) return cid;
      }
    }
    for (const c of containers) {
      if (Array.isArray(c.componentIds) && c.componentIds.includes(node.id)) {
        return c.id;
      }
    }
    const globalDataContainers = (typeof window !== 'undefined' && (window.DIAGRAM_DATA?.containers || window.DM_DATA_PROPOSED?.containers || window.DM_DATA?.containers)) ||
                                 (typeof globalThis !== 'undefined' && (globalThis.DIAGRAM_DATA?.containers || globalThis.DM_DATA_PROPOSED?.containers || globalThis.DM_DATA?.containers));
    if (Array.isArray(globalDataContainers)) {
      for (const dc of globalDataContainers) {
        if (dc && Array.isArray(dc.componentIds) && dc.componentIds.includes(node.id)) {
          return dc.id;
        }
      }
    }
    return null;
  };

  const classifyPerimeterEdge = (srcNode, dstNode, srcCid, dstCid) => {
    const isSrcPerim = isPerimeterContainer(srcCid);
    const isDstPerim = isPerimeterContainer(dstCid);
    if ((!isSrcPerim && !isDstPerim) || (srcCid && dstCid && srcCid === dstCid)) return null;

    const srcPos = getContainerPosition(srcCid);
    const dstPos = getContainerPosition(dstCid);
    const srcRole = getContainerRole(srcCid);
    const dstRole = getContainerRole(dstCid);

    if (srcPos === 'west' || dstPos === 'west') {
      return { kind: 'perimeter_west_ingress', srcPos, dstPos };
    }
    if (srcPos === 'east' || dstPos === 'east') {
      return { kind: 'perimeter_east_egress', srcPos, dstPos };
    }
    if (srcPos === 'north' || dstPos === 'north') {
      if (srcRole === 'branch' || dstRole === 'branch') {
        return { kind: 'perimeter_north_cons', srcPos, dstPos };
      }
      return { kind: 'perimeter_north_ref', srcPos, dstPos };
    }
    return null;
  };

  function isVerticalBlocked(x, y1, y2, excludePair = new Set()) {
    const minY = Math.min(y1, y2) + 2;
    const maxY = Math.max(y1, y2) - 2;
    if (minY >= maxY) return false;
    return allNodes.some(n => {
      if (!n || excludePair.has(n.id) || (n.parentId && excludePair.has(n.parentId))) return false;
      const isSubBlocker = n.isGroup && (
        n.isLacSubgraph ||
        n.id.endsWith('_CAP') || n.id.endsWith('_CAPS') ||
        n.id.endsWith('_DOMAIN') || n.id.endsWith('_REUSE') ||
        n.id.endsWith('_CAP_DOM') || n.id.endsWith('_CAP_REUSE')
      );
      if (n.isGroup && !isSubBlocker) return false;
      const nw = n.width || 140;
      const nh = n.height || 44;
      const nLeft = n.x - nw / 2;
      const nRight = n.x + nw / 2;
      const nTop = n.y - nh / 2;
      const nBottom = n.y + nh / 2;
      if (x > nLeft + 2 && x < nRight - 2) {
        if (Math.max(minY, nTop) < Math.min(maxY, nBottom)) return true;
      }
      return false;
    });
  }

  function isHorizontalBlocked(y, x1, x2, excludePair = new Set()) {
    const minX = Math.min(x1, x2) + 2;
    const maxX = Math.max(x1, x2) - 2;
    if (minX >= maxX) return false;
    return allNodes.some(n => {
      if (!n || (n.isGroup && !n.isLacSubgraph) || excludePair.has(n.id) || (n.parentId && excludePair.has(n.parentId))) return false;
      const nw = n.width || 140;
      const nh = n.height || 44;
      const nLeft = n.x - nw / 2;
      const nRight = n.x + nw / 2;
      const nTop = n.y - nh / 2;
      const nBottom = n.y + nh / 2;
      if (y > nTop + 2 && y < nBottom - 2) {
        if (Math.max(minX, nLeft) < Math.min(maxX, nRight)) return true;
      }
      return false;
    });
  }

  function isVerticalBlockedByLeaf(x, y1, y2, excludePair = new Set()) {
    const minY = Math.min(y1, y2) + 2;
    const maxY = Math.max(y1, y2) - 2;
    if (minY >= maxY) return false;
    return allNodes.some(n => {
      if (!n || (n.isGroup && !n.isLacSubgraph) || excludePair.has(n.id) || (n.parentId && excludePair.has(n.parentId))) return false;
      const nw = n.width || 140;
      const nh = n.height || 44;
      const nLeft = n.x - nw / 2;
      const nRight = n.x + nw / 2;
      const nTop = n.y - nh / 2;
      const nBottom = n.y + nh / 2;
      if (x > nLeft + 2 && x < nRight - 2) {
        if (Math.max(minY, nTop) < Math.min(maxY, nBottom)) return true;
      }
      return false;
    });
  }

  function isVerticalCrossingSubheader(x, y1, y2) {
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    return allNodes.some(n => {
      if (!n || !n.isGroup) return false;
      const isSub = (
        n.id.endsWith('_CAP') || n.id.endsWith('_CAPS') ||
        n.id.endsWith('_DOMAIN') || n.id.endsWith('_REUSE') ||
        n.id.endsWith('_CAP_DOM') || n.id.endsWith('_CAP_REUSE') ||
        n.id.endsWith('_PROC')
      );
      if (!isSub || !Number.isFinite(n.x) || !Number.isFinite(n.y)) return false;
      const top = n.y - (n.height || 100) / 2;
      const headerBottom = top + CONFIG.subgraphHeaderHeight;
      if (maxY < top || minY > headerBottom) return false;
      return Math.abs(x - n.x) < 76;
    });
  }

  function findBestUnblockedVerticalAisle(cid, preferredX, y1, y2, excludePair = new Set()) {
    if (!isVerticalBlockedByLeaf(preferredX, y1, y2, excludePair) && !isVerticalCrossingSubheader(preferredX, y1, y2)) {
      return preferredX;
    }
    const candidates = [];
    const c = containers.find(x => x && x.id === cid);
    if (c && Number.isFinite(c.x)) {
      const cw = c.width || 400;
      candidates.push(c.x - cw / 2 + CONFIG.containerPaddingX / 2);
      candidates.push(c.x + cw / 2 - CONFIG.containerPaddingX / 2);
    }
    const domBox = allNodes.find(n => n && (n.id === `${cid}_DOMAIN` || n.id === `${cid}_CAP_DOM`));
    const reuseBox = allNodes.find(n => n && (n.id === `${cid}_REUSE` || n.id === `${cid}_CAP_REUSE`));
    if (domBox && reuseBox && Number.isFinite(domBox.x) && Number.isFinite(reuseBox.x)) {
      const domRight = domBox.x + (domBox.width || 200) / 2;
      const reuseLeft = reuseBox.x - (reuseBox.width || 200) / 2;
      candidates.push((domRight + reuseLeft) / 2);
    }
    for (const [nId, p] of Object.entries(portMap || {})) {
      if (p && Number.isFinite(p.aisleX) && excludePair.has(nId)) {
        const pNode = getItem(nodeMap, nId);
        if (!cid || (pNode && getNodeContainerId(pNode) === cid)) {
          candidates.push(p.aisleX);
        }
      }
    }
    // Also sample sibling gaps inside the container
    const cLeafs = allNodes.filter(n => n && !n.isGroup && getNodeContainerId(n) === cid && Number.isFinite(n.x)).sort((a, b) => a.x - b.x);
    for (let i = 0; i < cLeafs.length - 1; i++) {
      const r1 = cLeafs[i].x + (cLeafs[i].width || 140) / 2;
      const l2 = cLeafs[i + 1].x - (cLeafs[i + 1].width || 140) / 2;
      if (l2 - r1 >= 16) {
        candidates.push((r1 + l2) / 2);
      }
    }

    const unblocked = candidates.filter(cx =>
      Number.isFinite(cx) &&
      !isVerticalBlockedByLeaf(cx, y1, y2, excludePair) &&
      !isVerticalCrossingSubheader(cx, y1, y2)
    );
    if (unblocked.length > 0) {
      unblocked.sort((a, b) => Math.abs(a - preferredX) - Math.abs(b - preferredX));
      return unblocked[0];
    }
    return preferredX;
  }

  // Precompute deterministic port offsets for multi-edge node faces
  const getBranchNorthPortX = (node, mode, otherNode = null) => {
    const nid = node.id;
    const northOutbounds = edges.filter(e => e && e.start === nid && getItem(nodeMap, e.end)?.y < node.y);
    const northInbounds = edges.filter(e => e && e.end === nid && getItem(nodeMap, e.start)?.y < node.y);
    const hasNorthOutbound = northOutbounds.length > 0;
    if (northOutbounds.length + northInbounds.length <= 1) {
      return node.x;
    }
    const isWide = (node.width || 140) >= 160;
    if (mode === 'perim_in') {
      return isWide ? (node.x - 48) : (node.x - 28);
    }
    if (mode === 'perim_out') {
      return isWide ? (node.x - 24) : (node.x - 14);
    }
    if (mode === 'core_in') {
      return isWide ? (node.x + 8) : (hasNorthOutbound ? (node.x - 0) : (node.x + 12));
    }
    if (mode === 'core_out') {
      let outX = isWide ? (node.x + 36) : (node.x + 24);
      const clashesWithCoreStem = edges.some(e => {
        if (!e || e.start === nid) return false;
        const s = getItem(nodeMap, e.start);
        const d = getItem(nodeMap, e.end);
        if (!s || !d || s.y >= node.y) return false;
        return d.y > s.y + 20 && Math.abs(s.x - outX) < 12;
      });
      if (clashesWithCoreStem) {
        outX = isWide ? (node.x + 52) : (node.x + 40);
      }
      return outX;
    }
    return node.x;
  };

  const getCoreSouthArrivalX = (coreNode, branchSrcNode) => {
    const cid = coreNode.id;
    const hasSouthOutbound = edges.some(e => e && e.start === cid && (getItem(nodeMap, e.end)?.y > coreNode.y + 20 || (getItem(nodeMap, e.end)?.x > coreNode.x && isHorizontalBlocked(coreNode.y, coreNode.x + (coreNode.width ?? 140) / 2, corridors.eastGutterCenterX ?? (coreNode.x + 200), new Set([cid, e.end])))));
    if (hasSouthOutbound) {
      return coreNode.x - 20;
    }
    return coreNode.x;
  };

  const getCoreSouthDepartureX = (coreNode, dstNode) => {
    const cid = coreNode.id;
    const southOutbounds = edges
      .filter(e => e && e.start === cid && (getItem(nodeMap, e.end)?.y > coreNode.y + 20 || (getItem(nodeMap, e.end)?.y < tier0Bottom && Math.abs(getItem(nodeMap, e.end)?.x - coreNode.x) > 300)))
      .map(e => getItem(nodeMap, e.end))
      .filter(Boolean);
    const southInbounds = edges.filter(e => e && e.end === cid && getItem(nodeMap, e.start)?.y > coreNode.y + 20);
    if (southInbounds.length > 0 && southOutbounds.length > 0) {
      return coreNode.x + 28;
    }
    return coreNode.x;
  };

  const getWestIngressPortY = (eastNode, westNode) => {
    const inbounds = edges
      .filter(e => e && (e.end === eastNode.id || e.start === eastNode.id))
      .map(e => {
        const otherId = e.end === eastNode.id ? e.start : e.end;
        return getItem(nodeMap, otherId);
      })
      .filter(n => n && Number.isFinite(n.x) && n.x < eastNode.x - 10)
      .sort((a, b) => a.y - b.y || a.x - b.x || String(a.id).localeCompare(String(b.id)));
    if (inbounds.length <= 1) return eastNode.y;
    const idx = inbounds.findIndex(n => n.id === westNode.id);
    if (idx === -1) return eastNode.y;
    const pitch = 16;
    return eastNode.y - ((inbounds.length - 1) * pitch) / 2 + idx * pitch;
  };

  const getEastEgressPortY = (coreNode, egrNode) => {
    const outbounds = edges
      .filter(e => e && e.start === coreNode.id && getItem(nodeMap, e.end) && getItem(nodeMap, e.end).x > coreNode.x)
      .map(e => getItem(nodeMap, e.end))
      .filter(Boolean)
      .sort((a, b) => a.y - b.y || String(a.id).localeCompare(String(b.id)));
    if (outbounds.length <= 1) return coreNode.y;
    const idx = outbounds.findIndex(n => n.id === egrNode.id);
    if (idx === -1) return coreNode.y;
    const pitch = 12;
    return coreNode.y - ((outbounds.length - 1) * pitch) / 2 + idx * pitch;
  };

  const getNorthPerimeterPortX = (northNode, otherNode, edgeKey = null) => {
    const connectedEdges = edges
      .filter(e => e && (e.start === northNode.id || e.end === northNode.id))
      .sort((a, b) => {
        const otherA = a.start === northNode.id ? a.end : a.start;
        const otherB = b.start === northNode.id ? b.end : b.start;
        const nodeA = getItem(nodeMap, otherA);
        const nodeB = getItem(nodeMap, otherB);
        const diffX = (nodeA?.x ?? 0) - (nodeB?.x ?? 0);
        if (Math.abs(diffX) > 1) return diffX;
        const isOutA = a.start === northNode.id ? 1 : 0;
        const isOutB = b.start === northNode.id ? 1 : 0;
        if (isOutA !== isOutB) return isOutA - isOutB;
        return String(a.id || `${a.start}->${a.end}`).localeCompare(String(b.id || `${b.start}->${b.end}`));
      });
    if (connectedEdges.length <= 1) return northNode.x;
    let idx = -1;
    if (edgeKey) {
      idx = connectedEdges.findIndex(e => (e.id || `${e.start}->${e.end}`) === edgeKey);
    }
    if (idx === -1 && otherNode) {
      idx = connectedEdges.findIndex(e => e.start === otherNode.id || e.end === otherNode.id);
    }
    if (idx === -1) return northNode.x;
    const pitch = Math.min(24, Math.max(14, Math.floor(((northNode.width || 140) - 32) / Math.max(1, connectedEdges.length - 1))));
    return northNode.x - ((connectedEdges.length - 1) * pitch) / 2 + idx * pitch;
  };

  const getNorthRefCoreAnchorX = (coreNode, northNode) => {
    const cid = coreNode.id;
    if (coreNode.type === 'process') return coreNode.x - 24;
    if ((coreNode.row || 0) > 0 && Math.abs(northNode.x - coreNode.x) >= 2) {
      return coreNode.x - 24;
    }
    const hasCapUse = edges.some(e => e && (e.end === cid || e.start === cid) && e.start !== northNode.id && e.end !== northNode.id);
    if (hasCapUse && Math.abs(northNode.x - coreNode.x) >= 2) {
      return coreNode.x - 20;
    }
    return coreNode.x;
  };

  const getHeaderClearDropX = (edge, src, dst, port) => {
    if (!edge || !src || !dst || !port) return null;
    const dstW = dst.width || port.nodeWidth || 140;
    if (dstW < 195) return null;
    const subX = Number.isFinite(port.subgraphX) ? port.subgraphX : dst.x;
    const headerHalfW = 84;
    const nodeMinX = dst.x - dstW / 2 + 14;
    const nodeMaxX = dst.x + dstW / 2 - 14;
    const leftZone = [nodeMinX, subX - headerHalfW];
    const rightZone = [subX + headerHalfW, nodeMaxX];
    const hasLeft = leftZone[1] >= leftZone[0];
    const hasRight = rightZone[1] >= rightZone[0];
    if (!hasLeft && !hasRight) return null;

    const incoming = edges.filter(e => {
      if (!e || e.end !== dst.id) return false;
      const s = getItem(nodeMap, e.start);
      if (!s || !Number.isFinite(s.x)) return false;
      const sCid = getNodeContainerId(s);
      const dCid = getNodeContainerId(dst);
      return (e.type === 'uses' || e.type === 'capability_use' || (sCid && sCid === dCid && (s.type === 'process' || !s.type)));
    });
    if (incoming.length === 0) return null;

    const leftGroup = [];
    const rightGroup = [];
    for (const e of incoming) {
      const s = getItem(nodeMap, e.start);
      if (s.x <= subX && hasLeft) leftGroup.push({ edge: e, sx: s.x });
      else if (s.x > subX && hasRight) rightGroup.push({ edge: e, sx: s.x });
      else if (hasLeft) leftGroup.push({ edge: e, sx: s.x });
      else rightGroup.push({ edge: e, sx: s.x });
    }
    leftGroup.sort((a, b) => a.sx - b.sx);
    rightGroup.sort((a, b) => a.sx - b.sx);

    const assignInZone = (group, zone, preferRightSide) => {
      const idx = group.findIndex(g => g.edge === edge || (g.edge.id && edge.id && g.edge.id === edge.id) || (g.edge.start === edge.start && g.edge.end === edge.end));
      if (idx === -1) return null;
      const span = zone[1] - zone[0];
      if (group.length === 1) {
        return Math.max(zone[0], Math.min(zone[1], src.x));
      }
      const pitch = Math.min(20, Math.max(12, span / (group.length - 1)));
      const totalSpan = pitch * (group.length - 1);
      if (totalSpan <= span + 0.5) {
        const startX = preferRightSide ? zone[0] : (zone[1] - totalSpan);
        return Math.max(zone[0], Math.min(zone[1], startX + idx * pitch));
      }
      return zone[0] + (idx * span) / (group.length - 1);
    };

    const lRes = assignInZone(leftGroup, leftZone, false);
    if (lRes !== null) return lRes;
    return assignInZone(rightGroup, rightZone, true);
  };

  // Pre-scan core nodes with both inbound & outbound perimeter_north_ref edges for symmetric lane separation
  const coreNorthRefDirs = new Map();
  for (const edge of edges) {
    if (!edge || typeof edge !== 'object') continue;
    const s = getItem(nodeMap, edge.start);
    const d = getItem(nodeMap, edge.end);
    if (!s || !d || !Number.isFinite(s.x) || !Number.isFinite(d.x)) continue;
    const pe = classifyPerimeterEdge(s, d, getNodeContainerId(s), getNodeContainerId(d));
    if (pe && pe.kind === 'perimeter_north_ref') {
      const cNode = pe.srcPos === 'north' ? d : s;
      let entry = coreNorthRefDirs.get(cNode.id);
      if (!entry) {
        entry = { hasIn: false, hasOut: false };
        coreNorthRefDirs.set(cNode.id, entry);
      }
      if (pe.srcPos === 'north') entry.hasIn = true;
      else entry.hasOut = true;
    }
  }
  const getNorthRefLaneInfo = (perimEdge, coreNode) => {
    const dirs = coreNorthRefDirs.get(coreNode.id);
    if (!dirs || !(dirs.hasIn && dirs.hasOut)) {
      return { aisleDx: 0, anchorDx: 0, turnDy: 0 };
    }
    const sign = perimEdge.srcPos === 'north' ? -1 : 1;
    return { aisleDx: sign * 8, anchorDx: sign * 8, turnDy: sign * 6 };
  };

  // Pre-assign distinct vertical aisles & turn levels when multiple perimeter_north_ref edges in the same container converge on the same aisle
  const northRefBaseBuckets = new Map();
  for (const edge of edges) {
    if (!edge || typeof edge !== 'object') continue;
    const s = getItem(nodeMap, edge.start);
    const d = getItem(nodeMap, edge.end);
    if (!s || !d || !Number.isFinite(s.x) || !Number.isFinite(d.x)) continue;
    const sCid = getNodeContainerId(s);
    const dCid = getNodeContainerId(d);
    const pe = classifyPerimeterEdge(s, d, sCid, dCid);
    if (pe && pe.kind === 'perimeter_north_ref') {
      const northNode = pe.srcPos === 'north' ? s : d;
      const coreNode = pe.srcPos === 'north' ? d : s;
      const coreCid = (pe.srcPos === 'north' ? dCid : sCid) || coreNode.containerId;
      const coreW = coreNode.width ?? 140;
      const coreAnchorY = coreNode.y - (coreNode.height ?? 44) / 2;
      const laneInfo = getNorthRefLaneInfo(pe, coreNode);
      const baseAnchorX = getNorthRefCoreAnchorX(coreNode, northNode);
      const rawCoreAnchorX = Math.max(coreNode.x - coreW / 2 + 12, Math.min(coreNode.x + coreW / 2 - 12, baseAnchorX + laneInfo.anchorDx));
      const excl = new Set([northNode.id, coreNode.id]);
      const baseAisleX = findBestUnblockedVerticalAisle(coreCid, rawCoreAnchorX, corridors.northHighwayCenterY, coreAnchorY, excl);
      const bucketKey = `${coreCid || ''}::${Math.round(baseAisleX / 12) * 12}`;
      if (!northRefBaseBuckets.has(bucketKey)) northRefBaseBuckets.set(bucketKey, []);
      northRefBaseBuckets.get(bucketKey).push({
        edgeKey: edge.id || `${edge.start}->${edge.end}`,
        coreX: coreNode.x,
        coreY: coreNode.y,
        isIn: pe.srcPos === 'north',
        baseAisleX,
        coreAnchorY,
        excl,
      });
    }
  }
  const northRefAssignedAisle = new Map();
  for (const group of northRefBaseBuckets.values()) {
    if (group.length <= 1) continue;
    group.sort((a, b) => a.coreX - b.coreX || (a.isIn === b.isIn ? 0 : (a.isIn ? -1 : 1)) || String(a.edgeKey).localeCompare(String(b.edgeKey)));
    const pitch = group.length <= 2 ? 16 : 12;
    const mid = (group.length - 1) / 2;
    for (let i = 0; i < group.length; i++) {
      const gItem = group[i];
      const candidate = gItem.baseAisleX + (i - mid) * pitch;
      if (!isVerticalBlockedByLeaf(candidate, corridors.northHighwayCenterY, gItem.coreAnchorY, gItem.excl)) {
        northRefAssignedAisle.set(gItem.edgeKey, candidate);
      }
    }
  }

  // --- Phase 1: Determine path for each edge & register corridor segments ---
  for (const edge of edges) {
    if (!edge || typeof edge !== 'object') continue;

    const src = getItem(nodeMap, edge.start);
    const dst = getItem(nodeMap, edge.end);

    if (
      !src ||
      !dst ||
      !Number.isFinite(src.x) ||
      !Number.isFinite(src.y) ||
      !Number.isFinite(dst.x) ||
      !Number.isFinite(dst.y)
    ) {
      continue;
    }

    const isSrcContainer = KNOWN_CONTAINER_IDS.has(src.id) || (src.isGroup && !src.isLacSubgraph && !isSubcompartment(src.id) && src.id !== 'SYSTEM' && src.id !== 'DOMAIN' && src.id !== 'EXT');
    const isDstContainer = KNOWN_CONTAINER_IDS.has(dst.id) || (dst.isGroup && !dst.isLacSubgraph && !isSubcompartment(dst.id) && dst.id !== 'SYSTEM' && dst.id !== 'DOMAIN' && dst.id !== 'EXT');
    const isSrcCollapsed = isSrcContainer && (!src.processNodes || src.processNodes.length === 0);
    const isDstCollapsed = isDstContainer && (!dst.processNodes || dst.processNodes.length === 0);

    const srcW = isSrcCollapsed ? (src.width || 140) : (src.width ?? 140);
    const srcH = isSrcCollapsed ? (src.height || 120) : (src.height ?? 48);
    const dstW = isDstCollapsed ? (dst.width || 140) : (dst.width ?? 140);
    const dstH = isDstCollapsed ? (dst.height || 120) : (dst.height ?? 44);

    const srcCid = getNodeContainerId(src);
    const dstCid = getNodeContainerId(dst);
    const isInterContainer = Boolean(srcCid && dstCid && srcCid !== dstCid);
    let edgeType = KNOWN_ARCH_TYPES.has(edge.type) ? edge.type : null;
    if (isInterContainer) {
      edgeType = 'inter_container';
    } else if (edge.type === 'uses') {
      edgeType = 'capability_use';
    }
    if (!edgeType) {
      const isSrcProc = (src.type === 'process' || !src.type);
      const isDstCap = (dst.type && (dst.type === 'capability' || dst.type === 'reusable' || dst.type === 'domain' || dst.type.startsWith('capability_'))) || Boolean(portMap[dst.id]);
      if (isSrcProc && isDstCap) {
        edgeType = 'capability_use';
      } else if (
        srcCid &&
        dstCid &&
        srcCid === dstCid &&
        isSrcProc &&
        (dst.type === 'process' || !dst.type)
      ) {
        edgeType = 'intra_process';
      } else if (isInterContainer) {
        edgeType = 'inter_container';
      } else {
        edgeType = 'generic';
      }
    }

    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const perimEdge = classifyPerimeterEdge(src, dst, srcCid, dstCid);

    if (perimEdge) {
      if (perimEdge.kind === 'perimeter_west_ingress') {
        const westNode = perimEdge.srcPos === 'west' ? src : dst;
        const eastNode = perimEdge.srcPos === 'west' ? dst : src;
        const isEastCollapsed = (eastNode.isGroup || KNOWN_CONTAINER_IDS.has(eastNode.id)) && (!eastNode.processNodes || eastNode.processNodes.length === 0);
        const eastH = isEastCollapsed ? (eastNode.height || 120) : (eastNode.height ?? 48);
        const eastCid = eastNode.containerId || (eastNode.parentId ? eastNode.parentId.replace(/_(PROC|CAP|DOMAIN|REUSE|EXT|ACTORS)$/, '') : null) || (eastNode.id && eastNode.id.includes('portal_') ? 'PORTAL' : null);
        const containerProcNodes = allNodes.filter(n => n && (n.containerId === eastCid || (n.parentId && n.parentId.startsWith(eastCid + '_')) || (eastCid === 'PORTAL' && n.id && n.id.includes('portal_'))) && (n.type === 'process' || n.type === 'function' || (n.id && (n.id.includes('portal_') || n.id.includes('_fn')))));
        const minProcX = containerProcNodes.length > 0 ? Math.min(...containerProcNodes.map(n => n.x)) : eastNode.x;
        const isDownstream = eastNode.x > minProcX + 40 || (eastNode.id === 'portal_intake');
        const startY = westNode.y;
        const endY = (isDownstream && !isEastCollapsed) ? (eastNode.y - eastH / 2 - 30) : getWestIngressPortY(eastNode, westNode);
        if (Math.abs(startY - endY) >= 1 && corridors.westGutter) {
          corridors.westGutter.registerSegment({
            id: edgeKey,
            start: Math.min(startY, endY),
            end: Math.max(startY, endY),
            entryDir: -1,
            exitDir: 1,
          });
        }
      } else if (perimEdge.kind === 'perimeter_north_ref') {
        const northNode = perimEdge.srcPos === 'north' ? src : dst;
        const coreNode = perimEdge.srcPos === 'north' ? dst : src;
        const northPortX = getNorthPerimeterPortX(northNode, coreNode, edgeKey);
        const laneInfo = getNorthRefLaneInfo(perimEdge, coreNode);
        const coreW = coreNode.width ?? 140;
        const baseAnchorX = getNorthRefCoreAnchorX(coreNode, northNode);
        const rawCoreAnchorX = Math.max(coreNode.x - coreW / 2 + 12, Math.min(coreNode.x + coreW / 2 - 12, baseAnchorX + laneInfo.anchorDx));
        const coreCid = (perimEdge.srcPos === 'north' ? dstCid : srcCid) || coreNode.containerId;
        const coreAnchorY = coreNode.y - (coreNode.height ?? 44) / 2;
        const excl = new Set([northNode.id, coreNode.id]);
        let aisleX = northRefAssignedAisle.get(edgeKey);
        if (!Number.isFinite(aisleX)) {
          const baseAisleX = findBestUnblockedVerticalAisle(coreCid, rawCoreAnchorX, corridors.northHighwayCenterY, coreAnchorY, excl);
          const shiftedAisleX = baseAisleX + laneInfo.aisleDx;
          aisleX = (laneInfo.aisleDx !== 0 && !isVerticalBlockedByLeaf(shiftedAisleX, corridors.northHighwayCenterY, coreAnchorY, excl))
            ? shiftedAisleX
            : baseAisleX;
        }
        if (Math.abs(northPortX - aisleX) >= 2) {
          corridors.northHighway.registerSegment({
            id: edgeKey,
            start: northPortX,
            end: aisleX,
            entryDir: -1,
            exitDir: 1,
          });
        }
      } else if (perimEdge.kind === 'perimeter_north_cons') {
        const northNode = perimEdge.srcPos === 'north' ? src : dst;
        const branchNode = perimEdge.srcPos === 'north' ? dst : src;
        const isOutbound = perimEdge.srcPos !== 'north';
        const northPortX = getNorthPerimeterPortX(northNode, branchNode, edgeKey);
        const branchAnchorX = getBranchNorthPortX(branchNode, isOutbound ? 'perim_out' : 'perim_in', northNode);
        const gutter = getNorthGutter((northPortX + branchAnchorX) / 2);
        if (Math.abs(northPortX - gutter.centerX) > 1) {
          corridors.northHighway.registerSegment({
            id: edgeKey,
            start: northPortX,
            end: gutter.centerX,
            entryDir: -1,
            exitDir: 1,
          });
        }
        const branchArrivalY = branchNode.y - (branchNode.height ?? 48) / 2;
        gutter.mgr.registerSegment({
          id: edgeKey,
          start: corridors.northHighwayCenterY,
          end: branchArrivalY,
          entryDir: northPortX >= gutter.centerX ? 1 : -1,
          exitDir: branchAnchorX >= gutter.centerX ? 1 : -1,
        });
      } else if (perimEdge.kind === 'perimeter_east_egress') {
        const coreNode = perimEdge.srcPos === 'east' ? dst : src;
        const egrNode = perimEdge.srcPos === 'east' ? src : dst;
        const coreW = coreNode.width ?? 140;
        const coreH = coreNode.height ?? 48;
        const startX = coreNode.x + coreW / 2;
        const startY = getEastEgressPortY(coreNode, egrNode);
        const endY = getWestIngressPortY(egrNode, coreNode);
        const eastGutterCenter = corridors.eastGutterCenterX ?? ((startX + (egrNode.x - (egrNode.width ?? 140) / 2)) / 2);
        const excludePair = new Set([src.id, dst.id]);
        const isBlocked = isHorizontalBlocked(coreNode.y, startX, eastGutterCenter, excludePair);

        let entryY = startY;
        if (isBlocked) {
          const isInverted = isContainerInverted(coreNode.containerId);
          const procBox = allNodes.find(n => n && n.id === `${coreNode.containerId}_PROC`);
          const parentContainer = containers.find(c => c && c.id === coreNode.containerId);
          const procBottom = procBox ? (procBox.y + (procBox.height || 104) / 2) : (coreNode.y + coreH / 2);
          const procTop = procBox ? (procBox.y - (procBox.height || 104) / 2) : (coreNode.y - coreH / 2);
          const contBottom = parentContainer ? (parentContainer.y + (parentContainer.height || 300) / 2) : procBottom;
          const contTop = parentContainer ? (parentContainer.y - (parentContainer.height || 300) / 2) : procTop;
          entryY = isInverted
            ? (Math.max(procBottom, contBottom) + 14)
            : (Math.min(procTop, contTop) - 14);
        }

        if (corridors.eastGutter) {
          corridors.eastGutter.registerSegment({
            id: edgeKey,
            start: entryY,
            end: endY,
            entryDir: -1,
            exitDir: 1,
          });
        }
      }
      continue;
    }

    if (edgeType === 'capability_use') {
      const containerId = src.containerId || getNodeContainerId(src) || (src.parentId ? src.parentId.split('_')[0] : null) || 'default';
      const isCore = isCoreContainer(containerId);
      let interRow = corridors.interRowCorridors.get(containerId);
      if (!interRow) {
        interRow = new CorridorLaneManager({ direction: 'horizontal', name: `InterRow_${containerId}` });
        corridors.interRowCorridors.set(containerId, interRow);
      }
      const rawPort = getItem(portMap, dst.id);
      const port = (rawPort && Number.isFinite(rawPort.x) && Number.isFinite(rawPort.y))
        ? rawPort
        : { x: dst.x, y: isCore ? (dst.y + dstH / 2 + 16) : (dst.y - dstH / 2 - 16), entryType: isCore ? 'bottom' : 'top' };
      const hasAisle = port.entryType === 'aisle' && Number.isFinite(port.aisleX) && Number.isFinite(port.targetX);
      const entryAnchorX = hasAisle ? port.aisleX : dst.x;
      let targetEntryX = hasAisle ? port.aisleX : port.x;
      const directDropX = (!hasAisle && !isCore && port.headerBypass) ? getHeaderClearDropX(edge, src, dst, port) : null;
      if (port.headerBypass) {
        if (directDropX !== null) {
          targetEntryX = directDropX;
        } else {
          targetEntryX = src.x <= entryAnchorX ? (port.shoulderLeftX ?? targetEntryX) : (port.shoulderRightX ?? targetEntryX);
        }
      }
      if (interRow) {
        interRow.registerSegment({
          id: edgeKey,
          start: src.x,
          end: targetEntryX,
          srcId: src.id,
          dstId: dst.id,
          isFork: true,
          isMerge: directDropX === null,
          edgeType: 'capability_use',
        });
      }
      if (port.entryType === "aisle" && port.subgraphId) {
        const aisleKey = port.aisleKey || `${port.subgraphId}_${Math.round(port.aisleX)}`;
        let aisleMgr = corridors.centralAisles.get(aisleKey) || corridors.centralAisles.get(port.subgraphId);
        if (!aisleMgr) {
          aisleMgr = new CorridorLaneManager({ direction: "vertical", name: `Aisle_${aisleKey}` });
          corridors.centralAisles.set(aisleKey, aisleMgr);
        }
        const intraRowY = (port.intraRowGapY !== undefined && Number.isFinite(port.intraRowGapY))
          ? port.intraRowGapY
          : (isCore ? (dst.y + dstH / 2 + 12) : (dst.y - dstH / 2 - 12));
        const interRowCenter = corridors.interRowCenters.get(containerId) ?? (isCore ? (src.y - srcH / 2 - 20) : (src.y + srcH / 2 + 20));
        const targetAisleEndY = port.isSideEntry ? dst.y : intraRowY;
        const exitDir = port.exitDir !== undefined ? port.exitDir : (port.sideFace === "west" ? 1 : -1);
        aisleMgr.registerSegment({
          id: edgeKey,
          start: interRowCenter,
          end: targetAisleEndY,
          dstId: dst.id,
          exitDir,
          isMerge: true,
          edgeType: "capability_use",
        });
      }
    } else if (edgeType !== 'intra_process') {
      const isForward = src.x <= dst.x;
      const startX = isForward ? src.x + srcW / 2 : src.x - srcW / 2;
      const endX = isForward ? dst.x - dstW / 2 : dst.x + dstW / 2;
      const startY = src.y;
      const endY = dst.y;
      const excludePair = new Set([src.id, dst.id]);

      if (hasTiers && src.x >= minContainerX - 20 && dst.x >= minContainerX - 20 && src.y < tier0Bottom && dst.y < tier0Bottom && (isHorizontalBlocked(src.y, startX, endX, excludePair) || isHorizontalBlocked(dst.y, startX, endX, excludePair))) {
        // Forward process bypass on Tier 0 Core containers (e.g. cms_determ -> pubrec_register)
        const srcDepX = getCoreSouthDepartureX(src, dst);
        const isDstWestUnblocked = !isHorizontalBlocked(dst.y, dst.x - dstW / 2 - 40, dst.x - dstW / 2, excludePair);
        const gutter = isDstWestUnblocked ? getGutter(dst.x - dstW / 2 - 24) : null;
        const targetHwyEndX = (isDstWestUnblocked && gutter && gutter.centerX < dst.x - dstW / 2)
          ? gutter.centerX
          : dst.x;
        corridors.interTierHighway.registerSegment({
          id: edgeKey,
          start: srcDepX,
          end: targetHwyEndX,
          srcId: src.id,
          isFork: true,
          edgeType: 'inter_container',
          entryDir: -1,
          exitDir: -1,
        });
        if (isDstWestUnblocked && gutter?.mgr && gutter.centerX < dst.x - dstW / 2) {
          const dstPortY = src.x <= dst.x ? getWestIngressPortY(dst, src) : dst.y;
          gutter.mgr.registerSegment({
            id: edgeKey,
            start: dstPortY,
            end: corridors.interTierCenterY,
            entryDir: -1,
            exitDir: 1,
          });
        }
      } else if (startY === endY) {
        // Collinear horizontal
      } else if (hasTiers && src.x < minContainerX - 20 && dst.y > tier0Bottom - 20) {
        // External actor incoming -> Tier 1 Branch
        const dstInX = getBranchNorthPortX(dst, 'perim_in', src);
        corridors.westGutter.registerSegment({
          id: edgeKey,
          start: src.y,
          end: corridors.interTierCenterY,
          entryDir: -1,
          exitDir: 1,
        });
        corridors.interTierHighway.registerSegment({
          id: edgeKey,
          start: corridors.westGutterCenterX,
          end: dstInX,
          entryDir: -1,
          exitDir: 1,
        });
      } else if (hasTiers && src.x < minContainerX - 20) {
        // External actor incoming -> Tier 0 Core (e.g. applicant -> portal_intake, natportal -> portal_intake)
        const dstCid = dst.containerId || (dst.parentId ? dst.parentId.replace(/_(PROC|CAP|DOMAIN|REUSE|EXT|ACTORS)$/, '') : null) || (dst.id && dst.id.includes('portal_') ? 'PORTAL' : null);
        const containerProcNodes = allNodes.filter(n => n && (n.containerId === dstCid || (n.parentId && n.parentId.startsWith(dstCid + '_')) || (dstCid === 'PORTAL' && n.id && n.id.includes('portal_'))) && (n.type === 'process' || n.type === 'function' || (n.id && (n.id.includes('portal_') || n.id.includes('_fn')))));
        const minProcX = containerProcNodes.length > 0 ? Math.min(...containerProcNodes.map(n => n.x)) : dst.x;
        const isDownstream = dst.x > minProcX + 40 || (dst.id === 'portal_intake');
        const dstPortY = isDownstream ? (dst.y - dstH / 2 - 30) : getWestIngressPortY(dst, src);
        corridors.westGutter.registerSegment({
          id: edgeKey,
          start: src.y,
          end: dstPortY,
          entryDir: -1,
          exitDir: 1,
        });
      } else if (hasTiers && dst.x < minContainerX - 20 && src.x >= minContainerX - 20) {
        // Tier 0 / Tier 1 -> External system
        const isCore = src.containerId ? isCoreContainer(src.containerId) : (src.y < tier0Bottom);
        const isUpperCap = isCore && (src.type === 'capability' || src.type === 'domain' || src.type === 'reusable' || (src.id && (src.id.endsWith('_gis') || src.id.includes('_CAP'))));
        if (isUpperCap) {
          corridors.northHighway.registerSegment({
            id: edgeKey,
            start: src.x,
            end: corridors.westGutterCenterX,
            entryDir: 1,
            exitDir: 1,
          });
          corridors.westGutter.registerSegment({
            id: edgeKey,
            start: corridors.northHighwayCenterY,
            end: dst.y,
            entryDir: 1,
            exitDir: -1,
          });
        } else {
          corridors.interTierHighway.registerSegment({
            id: edgeKey,
            start: src.x,
            end: corridors.westGutterCenterX,
            entryDir: -1,
            exitDir: 1,
          });
          corridors.westGutter.registerSegment({
            id: edgeKey,
            start: corridors.interTierCenterY,
            end: dst.y,
            entryDir: 1,
            exitDir: -1,
          });
        }
      } else if (hasTiers && src.y < tier0Bottom && dst.y > tier0Bottom - 20) {
        // Tier 0 Core -> Tier 1 Branch (facing process rows across InterTierHighway)
        const srcDepX = getCoreSouthDepartureX(src, dst);
        const dstInX = getBranchNorthPortX(dst, 'core_in', src);
        corridors.interTierHighway.registerSegment({
          id: edgeKey,
          start: srcDepX,
          end: dstInX,
          srcId: src.id,
          isFork: true,
          edgeType: 'inter_container',
          entryDir: -1,
          exitDir: 1,
        });
      } else if (hasTiers && src.y > tier0Bottom - 20 && dst.y < tier0Bottom) {
        // Tier 1 Branch -> Tier 0 Core (facing process rows across InterTierHighway)
        const srcOutX = getBranchNorthPortX(src, 'core_out', dst);
        const dstArrX = getCoreSouthArrivalX(dst, src);
        corridors.interTierHighway.registerSegment({
          id: edgeKey,
          start: srcOutX,
          end: dstArrX,
          dstId: dst.id,
          isMerge: true,
          edgeType: 'inter_container',
          entryDir: 1,
          exitDir: -1,
        });
      } else if (isInterContainer && src.y < tier0Bottom && dst.y < tier0Bottom) {
        // Core-to-Core handoff across inter-container gutter when Y differs (e.g. rules_check -> cms_reg)
        const gutter = getGutter((startX + endX) / 2);
        const adjEndY = src.x <= dst.x ? getWestIngressPortY(dst, src) : endY;
        if (gutter?.mgr) {
          gutter.mgr.registerSegment({
            id: edgeKey,
            start: Math.min(startY, adjEndY),
            end: Math.max(startY, adjEndY),
            entryDir: -1,
            exitDir: 1,
          });
        }
      }
    }
  }

  // Solve tracks for all corridors
  corridors.northHighway.solveTracks({ minPitch: 14, defaultPitch: 16 });
  corridors.interTierHighway.solveTracks({ minPitch: 14, defaultPitch: 16 });
  corridors.southHighway.solveTracks({ minPitch: 14, defaultPitch: 16 });
  corridors.westGutter.solveTracks({ minPitch: 14, defaultPitch: 16 });
  if (corridors.eastGutter) {
    corridors.eastGutter.solveTracks({ minPitch: 14, defaultPitch: 16 });
  }
  for (const g of corridors.interContainerGutters.values()) {
    g.solveTracks({ minPitch: 14, defaultPitch: 16 });
  }
  for (const [cid, mgr] of corridors.interRowCorridors.entries()) {
    const cProc = allNodes.find(n => n && n.id === `${cid}_PROC`);
    const cCap = allNodes.find(n => n && (n.id === `${cid}_CAP` || n.id === `${cid}_CAPS` || n.id === `${cid}_DOMAIN` || n.id === `${cid}_REUSE`));
    let availableGap = CONFIG.interRowGapY;
    if (cProc && cCap && Number.isFinite(cProc.y) && Number.isFinite(cCap.y)) {
      availableGap = Math.abs(cProc.y - cCap.y) - (cProc.height || 48) / 2 - (cCap.height || 200) / 2;
    }
    const maxTracks = mgr.segments.size;
    const safePitch = (availableGap > 32 && maxTracks > 4)
      ? Math.max(10, Math.min(16, Math.floor((availableGap - 28) / Math.max(1, maxTracks - 1))))
      : 16;
    mgr.solveTracks({ minPitch: Math.min(14, safePitch), defaultPitch: safePitch });
  }
  for (const mgr of corridors.centralAisles.values()) {
    const aisleGap = CONFIG.capGridGapX || 64;
    const maxTracks = mgr.trackCount || mgr.segments.size;
    mgr.solveTracks({ minPitch: 8, defaultPitch: 12 });
    const kTracks = Math.max(1, mgr.getTrackCount());
    const safeAislePitch = kTracks > 1
      ? Math.max(8, Math.min(12, Math.floor((aisleGap - 32) / (kTracks - 1))))
      : 12;
    mgr.resolvedAislePitch = safeAislePitch;
    if (safeAislePitch !== mgr.resolvedPitch) {
      mgr.solveTracks({ minPitch: Math.min(8, safeAislePitch), defaultPitch: safeAislePitch });
    }
  }

  // Sort North perimeter consultation edges West-to-East by target X for clean nested turns
  const northConsEdges = edges.filter(e => {
    if (!e) return false;
    const s = getItem(nodeMap, e.start);
    const d = getItem(nodeMap, e.end);
    if (!s || !d) return false;
    const p = classifyPerimeterEdge(s, d, getNodeContainerId(s), getNodeContainerId(d));
    return p && p.kind === 'perimeter_north_cons';
  }).sort((a, b) => {
    const sa = getItem(nodeMap, a.start);
    const da = getItem(nodeMap, a.end);
    const sb = getItem(nodeMap, b.start);
    const db = getItem(nodeMap, b.end);
    const branchA = (getContainerRole(getNodeContainerId(da)) === 'branch') ? da : sa;
    const branchB = (getContainerRole(getNodeContainerId(db)) === 'branch') ? db : sb;
    const diffX = (branchA?.x ?? 0) - (branchB?.x ?? 0);
    if (Math.abs(diffX) > 1) return diffX;
    const isOutA = (getContainerRole(getNodeContainerId(sa)) === 'branch') ? 1 : 0;
    const isOutB = (getContainerRole(getNodeContainerId(sb)) === 'branch') ? 1 : 0;
    if (isOutA !== isOutB) return isOutA - isOutB;
    return String(a.id || `${a.start}->${a.end}`).localeCompare(String(b.id || `${b.start}->${b.end}`));
  });

  // --- Phase 2: Route waypoints ---
  for (const edge of edges) {
    if (!edge || typeof edge !== 'object') continue;

    const src = getItem(nodeMap, edge.start);
    const dst = getItem(nodeMap, edge.end);

    if (
      !src ||
      !dst ||
      !Number.isFinite(src.x) ||
      !Number.isFinite(src.y) ||
      !Number.isFinite(dst.x) ||
      !Number.isFinite(dst.y)
    ) {
      routedEdges.push({ ...edge, points: [] });
      continue;
    }

    const isSrcContainer = KNOWN_CONTAINER_IDS.has(src.id) || (src.isGroup && !src.isLacSubgraph && !isSubcompartment(src.id) && src.id !== 'SYSTEM' && src.id !== 'DOMAIN' && src.id !== 'EXT');
    const isDstContainer = KNOWN_CONTAINER_IDS.has(dst.id) || (dst.isGroup && !dst.isLacSubgraph && !isSubcompartment(dst.id) && dst.id !== 'SYSTEM' && dst.id !== 'DOMAIN' && dst.id !== 'EXT');
    const isSrcCollapsed = isSrcContainer && (!src.processNodes || src.processNodes.length === 0);
    const isDstCollapsed = isDstContainer && (!dst.processNodes || dst.processNodes.length === 0);

    const srcW = isSrcCollapsed ? (src.width || 140) : (src.width ?? 140);
    const srcH = isSrcCollapsed ? (src.height || 120) : (src.height ?? 48);
    const dstW = isDstCollapsed ? (dst.width || 140) : (dst.width ?? 140);
    const dstH = isDstCollapsed ? (dst.height || 120) : (dst.height ?? 44);

    const srcCid = getNodeContainerId(src);
    const dstCid = getNodeContainerId(dst);
    const isInterContainer = Boolean(srcCid && dstCid && srcCid !== dstCid);
    let edgeType = KNOWN_ARCH_TYPES.has(edge.type) ? edge.type : null;
    if (isInterContainer) {
      edgeType = 'inter_container';
    } else if (edge.type === 'uses') {
      edgeType = 'capability_use';
    }
    if (!edgeType) {
      const isSrcProc = (src.type === 'process' || !src.type);
      const isDstCap = (dst.type && (dst.type === 'capability' || dst.type === 'reusable' || dst.type === 'domain' || dst.type.startsWith('capability_'))) || Boolean(portMap[dst.id]);
      if (isSrcProc && isDstCap) {
        edgeType = 'capability_use';
      } else if (
        srcCid &&
        dstCid &&
        srcCid === dstCid &&
        isSrcProc &&
        (dst.type === 'process' || !dst.type)
      ) {
        edgeType = 'intra_process';
      } else if (isInterContainer) {
        edgeType = 'inter_container';
      } else {
        edgeType = 'generic';
      }
    }

    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const excludePair = new Set([src.id, dst.id]);

    const perimEdge = classifyPerimeterEdge(src, dst, srcCid, dstCid);

    if (perimEdge) {
      let points;
      if (perimEdge.kind === 'perimeter_west_ingress') {
        const westNode = perimEdge.srcPos === 'west' ? src : dst;
        const eastNode = perimEdge.srcPos === 'west' ? dst : src;
        const isEastCollapsed = (eastNode.isGroup || KNOWN_CONTAINER_IDS.has(eastNode.id)) && (!eastNode.processNodes || eastNode.processNodes.length === 0);
        const westW = westNode.width ?? 140;
        const eastW = isEastCollapsed ? (eastNode.width || 140) : (eastNode.width ?? 140);
        const startX = westNode.x + westW / 2;
        const startY = westNode.y;
        const endX = eastNode.x - eastW / 2;
        const endY = getWestIngressPortY(eastNode, westNode);

        const eastH = isEastCollapsed ? (eastNode.height || 120) : (eastNode.height ?? 48);
        const eastCid = eastNode.containerId || (eastNode.parentId ? eastNode.parentId.replace(/_(PROC|CAP|DOMAIN|REUSE|EXT|ACTORS)$/, '') : null) || (eastNode.id && eastNode.id.includes('portal_') ? 'PORTAL' : null);
        const containerProcNodes = allNodes.filter(n => n && (n.containerId === eastCid || (n.parentId && n.parentId.startsWith(eastCid + '_')) || (eastCid === 'PORTAL' && n.id && n.id.includes('portal_'))) && (n.type === 'process' || n.type === 'function' || (n.id && (n.id.includes('portal_') || n.id.includes('_fn')))));
        const minProcX = containerProcNodes.length > 0 ? Math.min(...containerProcNodes.map(n => n.x)) : eastNode.x;
        const isDownstream = eastNode.x > minProcX + 40 || (eastNode.id === 'portal_intake');

        const defaultMidX = (startX + endX) / 2;
        const westGutterCenter = corridors.westGutterCenterX ?? defaultMidX;
        const midX = corridors.westGutter ? corridors.westGutter.getCoordinate(edgeKey, westGutterCenter) : defaultMidX;

        let pts;
        if (isDownstream && !isEastCollapsed) {
          // Route via open inter-compartment gutter above process nodes, entering the North port (offset left of center to clear cap_use spine)
          const gutterY = eastNode.y - eastH / 2 - 30;
          const northPortX = Math.max(eastNode.x - eastW / 2 + 12, eastNode.x - 16);
          pts = [
            { x: startX, y: startY },
            { x: midX, y: startY },
            { x: midX, y: gutterY },
            { x: northPortX, y: gutterY },
            { x: northPortX, y: eastNode.y - eastH / 2 },
          ];
        } else if (Math.abs(startY - endY) < 1) {
          pts = [
            { x: startX, y: startY },
            { x: endX, y: endY },
          ];
        } else {
          pts = [
            { x: startX, y: startY },
            { x: midX, y: startY },
            { x: midX, y: endY },
            { x: endX, y: endY },
          ];
        }
        points = src === westNode ? pts : pts.slice().reverse();
      } else if (perimEdge.kind === 'perimeter_east_egress') {
        const coreNode = perimEdge.srcPos === 'east' ? dst : src;
        const egrNode = perimEdge.srcPos === 'east' ? src : dst;
        const isCoreCollapsed = (coreNode.isGroup || KNOWN_CONTAINER_IDS.has(coreNode.id)) && (!coreNode.processNodes || coreNode.processNodes.length === 0);
        const coreW = isCoreCollapsed ? (coreNode.width || 140) : (coreNode.width ?? 140);
        const coreH = isCoreCollapsed ? (coreNode.height || 120) : (coreNode.height ?? 48);
        const egrW = egrNode.width ?? 140;
        const startX = coreNode.x + coreW / 2;
        const startY = getEastEgressPortY(coreNode, egrNode);
        const endX = egrNode.x - egrW / 2;
        const endY = getWestIngressPortY(egrNode, coreNode);

        const defaultEastGutterX = (startX + endX) / 2;
        const eastGutterCenter = corridors.eastGutterCenterX ?? defaultEastGutterX;
        const eastGutterX = corridors.eastGutter ? corridors.eastGutter.getCoordinate(edgeKey, eastGutterCenter) : eastGutterCenter;

        let pts;
        const isBlocked = isHorizontalBlocked(coreNode.y, startX, eastGutterX, excludePair);

        if (!isBlocked && Math.abs(startY - endY) < 1) {
          pts = [
            { x: startX, y: startY },
            { x: endX, y: endY },
          ];
        } else if (!isBlocked) {
          pts = [
            { x: startX, y: startY },
            { x: eastGutterX, y: startY },
            { x: eastGutterX, y: endY },
            { x: endX, y: endY },
          ];
        } else {
          // General Unblocked Face Affinity:
          // When the East face of a process node is blocked by an adjacent sibling to its East,
          // depart from the exterior-facing vertical face (South face for inverted core containers,
          // North face for standard containers) with distributed ports that nest cleanly into the bypass arch!
          const isInverted = isContainerInverted(coreNode.containerId);
          const blockedOutbounds = edges.filter(e => {
            if (!e || (e.start !== coreNode.id && e.end !== coreNode.id)) return false;
            const otherId = e.start === coreNode.id ? e.end : e.start;
            const target = getItem(nodeMap, otherId);
            return target && target.x > coreNode.x && isHorizontalBlocked(coreNode.y, coreNode.x + coreW / 2, eastGutterCenter, new Set([coreNode.id, target.id]));
          }).sort((a, b) => {
            const ta = getItem(nodeMap, a.start === coreNode.id ? a.end : a.start);
            const tb = getItem(nodeMap, b.start === coreNode.id ? b.end : b.start);
            return (ta?.y ?? 0) - (tb?.y ?? 0);
          });

          const numBlocked = Math.max(1, blockedOutbounds.length);
          const bIdx = blockedOutbounds.findIndex(e => (e.id || `${e.start}->${e.end}`) === edgeKey);
          const safeBIdx = bIdx >= 0 ? bIdx : 0;
          const procBox = allNodes.find(n => n && n.id === `${coreNode.containerId}_PROC`);
          const parentContainer = containers.find(c => c && c.id === coreNode.containerId);
          const procBottom = procBox ? (procBox.y + (procBox.height || 104) / 2) : (coreNode.y + coreH / 2);
          const procTop = procBox ? (procBox.y - (procBox.height || 104) / 2) : (coreNode.y - coreH / 2);
          const contBottom = parentContainer ? (parentContainer.y + (parentContainer.height || 300) / 2) : procBottom;
          const contTop = parentContainer ? (parentContainer.y - (parentContainer.height || 300) / 2) : procTop;
          const baseClearY = isInverted
            ? (Math.max(procBottom, contBottom) + 14)
            : (Math.min(procTop, contTop) - 14);
          const isEdgeDashed = (e) => {
            if (e?.pattern === 'dotted') return true;
            if (e?.pattern === 'normal') return false;
            const t = e?.rawType || e?.type;
            return t === 'external' || t === 'uses' || t === 'data' || Boolean(e?.isNonDirectional);
          };

          // Find ALL perimeter east egress edges that use the South bypass corridor
          const allBypassEastEdges = edges.filter(e => {
            if (!e) return false;
            const s = getItem(nodeMap, e.start);
            const d = getItem(nodeMap, e.end);
            if (!s || !d) return false;
            const p = classifyPerimeterEdge(s, d, getNodeContainerId(s), getNodeContainerId(d));
            if (!p || p.kind !== 'perimeter_east_egress') return false;
            const cN = p.srcPos === 'east' ? d : s;
            const eN = p.srcPos === 'east' ? s : d;
            const cWidth = cN.width ?? 140;
            const stX = cN.x + cWidth / 2;
            const egCenter = corridors.eastGutterCenterX ?? ((stX + (eN.x - (eN.width ?? 140) / 2)) / 2);
            return isHorizontalBlocked(cN.y, stX, egCenter, new Set([s.id, d.id]));
          });

          const isCurDashed = isEdgeDashed(edge);
          const allDashedBypass = allBypassEastEdges.filter(e => isEdgeDashed(e)).sort((a, b) => {
            const ta = getItem(nodeMap, a.start === coreNode.id ? a.end : a.start);
            const tb = getItem(nodeMap, b.start === coreNode.id ? b.end : b.start);
            return (ta?.y ?? 0) - (tb?.y ?? 0);
          });
          const allSolidBypass = allBypassEastEdges.filter(e => !isEdgeDashed(e)).sort((a, b) => {
            const ta = getItem(nodeMap, a.start === coreNode.id ? a.end : a.start);
            const tb = getItem(nodeMap, b.start === coreNode.id ? b.end : b.start);
            return (ta?.y ?? 0) - (tb?.y ?? 0);
          });

          // Corridor Trunking & Concentric Nesting (Principle 4.1 & 4.2):
          // Invariant 1: Solid (primary) and Dashed (external/uses) flows never share a trunk.
          // Solid flows take outer tracks (higher offset from South corridor); dashed take inner tracks.
          const southInbounds = edges.filter(e => e && e.end === coreNode.id && (getItem(nodeMap, e.start)?.y > coreNode.y + 20 || (getItem(nodeMap, e.start)?.x < coreNode.x && isHorizontalBlocked(coreNode.y, getItem(nodeMap, e.start)?.x, coreNode.x, new Set([coreNode.id, e.start])))));
          const southPortX = southInbounds.length > 0 ? (coreNode.x + 20) : coreNode.x;

          let trackOffset = 0;
          if (isCurDashed) {
            const dIdx = allDashedBypass.findIndex(e => (e.id || `${e.start}->${e.end}`) === edgeKey);
            const safeDIdx = dIdx >= 0 ? dIdx : 0;
            const dashedOrder = (allDashedBypass.length - 1) - safeDIdx;
            trackOffset = dashedOrder * 12;
          } else {
            const sIdx = allSolidBypass.findIndex(e => (e.id || `${e.start}->${e.end}`) === edgeKey);
            const safeSIdx = sIdx >= 0 ? sIdx : 0;
            const solidOrder = (allSolidBypass.length - 1) - safeSIdx;
            const dashedBase = allDashedBypass.length > 0 ? (allDashedBypass.length * 12) : 0;
            trackOffset = dashedBase + solidOrder * 12;
          }
          const archY = isInverted
            ? (baseClearY + trackOffset)
            : (baseClearY - trackOffset);
          const depY = isInverted ? (coreNode.y + coreH / 2) : (coreNode.y - coreH / 2);

          pts = [
            { x: southPortX, y: depY },
            { x: southPortX, y: archY },
            { x: eastGutterX, y: archY },
            { x: eastGutterX, y: endY },
            { x: endX, y: endY },
          ];
        }
        points = src === coreNode ? pts : pts.slice().reverse();
      } else if (perimEdge.kind === 'perimeter_north_ref') {
        const northNode = perimEdge.srcPos === 'north' ? src : dst;
        const coreNode = perimEdge.srcPos === 'north' ? dst : src;
        const northH = northNode.height ?? 44;
        const coreH = coreNode.height ?? 44;
        const coreW = coreNode.width ?? 140;
        const northAnchorY = northNode.y + northH / 2;
        const northPortX = getNorthPerimeterPortX(northNode, coreNode, edgeKey);
        const coreAnchorY = coreNode.y - coreH / 2;
        const laneInfo = getNorthRefLaneInfo(perimEdge, coreNode);
        const baseAnchorX = getNorthRefCoreAnchorX(coreNode, northNode);
        const rawCoreAnchorX = Math.max(coreNode.x - coreW / 2 + 12, Math.min(coreNode.x + coreW / 2 - 12, baseAnchorX + laneInfo.anchorDx));
        const coreCid = (perimEdge.srcPos === 'north' ? dstCid : srcCid) || coreNode.containerId;
        const highwayY = corridors.northHighway.getCoordinate(edgeKey, corridors.northHighwayCenterY);

        let pts;
        const isCollinear = Math.abs(northPortX - rawCoreAnchorX) < 2;
        const hasSubcompartments = allNodes.some(n => n && n.isGroup && (
          n.id === `${coreCid}_PROC` || n.id === `${coreCid}_CAP` || n.id === `${coreCid}_REUSE` || n.id === `${coreCid}_DOMAIN`
        ));
        const isLeafBlocked = isVerticalBlockedByLeaf(rawCoreAnchorX, northAnchorY, coreAnchorY, excludePair);
        const isDirectBlocked = isLeafBlocked || isVerticalCrossingSubheader(rawCoreAnchorX, highwayY, coreAnchorY);

        if (isCollinear && (!isLeafBlocked || !hasSubcompartments)) {
          pts = [
            { x: northPortX, y: northAnchorY },
            { x: rawCoreAnchorX, y: coreAnchorY },
          ];
        } else if (!isDirectBlocked) {
          pts = [
            { x: northPortX, y: northAnchorY },
            { x: northPortX, y: highwayY },
            { x: rawCoreAnchorX, y: highwayY },
            { x: rawCoreAnchorX, y: coreAnchorY },
          ];
        } else {
          // Aisle-Guided Orthogonal Routing:
          // Direct vertical drop is blocked by an upper-row node or subcontainer title header.
          let aisleX = northRefAssignedAisle.get(edgeKey);
          if (!Number.isFinite(aisleX) || isVerticalBlockedByLeaf(aisleX, highwayY, coreAnchorY, excludePair)) {
            const baseAisleX = findBestUnblockedVerticalAisle(coreCid, rawCoreAnchorX, highwayY, coreAnchorY, excludePair);
            const shiftedAisleX = baseAisleX + laneInfo.aisleDx;
            aisleX = (laneInfo.aisleDx !== 0 && !isVerticalBlockedByLeaf(shiftedAisleX, highwayY, coreAnchorY, excludePair))
              ? shiftedAisleX
              : baseAisleX;
          }
          const candidateTurnY = coreAnchorY - 14 + laneInfo.turnDy;
          if (!isHorizontalBlocked(candidateTurnY, aisleX, rawCoreAnchorX, excludePair) &&
              !isVerticalBlockedByLeaf(aisleX, highwayY, candidateTurnY, excludePair)) {
            pts = [
              { x: northPortX, y: northAnchorY },
              { x: northPortX, y: highwayY },
              { x: aisleX, y: highwayY },
              { x: aisleX, y: candidateTurnY },
              { x: rawCoreAnchorX, y: candidateTurnY },
              { x: rawCoreAnchorX, y: coreAnchorY },
            ];
          } else {
            const interRowY = (corridors.interRowCenters.get(coreCid) ?? (coreNode.y + coreH / 2 + 20)) + laneInfo.turnDy;
            const southAnchorY = coreNode.y + coreH / 2;
            pts = [
              { x: northPortX, y: northAnchorY },
              { x: northPortX, y: highwayY },
              { x: aisleX, y: highwayY },
              { x: aisleX, y: interRowY },
              { x: rawCoreAnchorX, y: interRowY },
              { x: rawCoreAnchorX, y: southAnchorY },
            ];
          }
        }
        points = src === northNode ? pts : pts.slice().reverse();
      } else if (perimEdge.kind === 'perimeter_north_cons') {
        const northNode = perimEdge.srcPos === 'north' ? src : dst;
        const branchNode = perimEdge.srcPos === 'north' ? dst : src;
        const isOutbound = perimEdge.srcPos !== 'north';
        const northH = northNode.height ?? 44;
        const branchH = branchNode.height ?? 48;
        const northDepartureY = northNode.y + northH / 2;
        const northPortX = getNorthPerimeterPortX(northNode, branchNode, edgeKey);
        const branchArrivalY = branchNode.y - branchH / 2;
        const branchAnchorX = getBranchNorthPortX(branchNode, isOutbound ? 'perim_out' : 'perim_in', northNode);

        const gutter = getNorthGutter((northPortX + branchAnchorX) / 2);
        const highwayY = corridors.northHighway.getCoordinate(edgeKey, corridors.northHighwayCenterY);

        const branchCid = (perimEdge.srcPos === 'north' ? dstCid : srcCid) || branchNode.containerId || getNodeContainerId(branchNode);
        const branchContainer = containers.find(c => c.id === branchCid) || containers.find(c => c.role === 'branch') || containers.find(c => c.tier > 0);
        const branchTop = branchContainer ? (branchContainer.y - (branchContainer.height || 250) / 2) : (branchArrivalY - 40);
        const branchLeft = branchContainer ? (branchContainer.x - (branchContainer.width || 400) / 2) : null;

        // Topological Nesting Order (West-to-East target sorting):
        // consIdx = 0 is the westernmost target, consIdx = K-1 is the easternmost target.
        // To enter from the West gutter and turn East without crossing:
        // The westernmost target (consIdx = 0) must use the EASTERNMOST gutter track and LOWER turn Y,
        // OR the easternmost target (consIdx = 1) must use the EASTERNMOST gutter track and UPPER turn Y!
        // Specifically: if Track(consIdx) increases West-to-East (gutterTrackX = center - ... + consIdx * 14),
        // then at the bottom of the gutter turning East: the rightmost vertical line (consIdx = K-1) is closest to the targets
        // and must turn at the LOWER Y (closer to branchArrivalY), while the leftmost vertical line (consIdx = 0) turns at the UPPER Y?
        // Wait: if leftmost vertical line (x_0) turns East at y_0, it must cross x_1 unless y_0 > y_1 (below x_1's turn)!
        // Let's verify:
        // Line 0 is at x_0 (West), going to target X_0 (West).
        // Line 1 is at x_1 (East, x_1 > x_0), going to target X_1 (East, X_1 > X_0 > x_1).
        // If x_0 < x_1 < X_0 < X_1:
        // Line 1 drops to y_1 and turns East `[x_1, X_1]` at y_1, then drops `[y_1, arrivalY]` at X_1.
        // Line 0 drops to y_0 and turns East `[x_0, X_0]` at y_0, then drops `[y_0, arrivalY]` at X_0.
        // For Line 0 and Line 1 NOT to cross:
        // Line 0's horizontal segment `[x_0, X_0]` at y_0 passes x_1, so we need y_0 > y_1 (Line 0 goes BELOW Line 1's corner at (x_1, y_1))!
        // AND Line 1's horizontal segment `[x_1, X_1]` at y_1 passes X_0, where Line 0 drops `[y_0, arrivalY]`. Since y_1 < y_0 < arrivalY, Line 1 at y_1 passes ABOVE Line 0's vertical drop at X_0!
        // Both conditions are satisfied simultaneously when x_0 < x_1 AND y_0 > y_1!
        const numCons = Math.max(1, northConsEdges.length);
        const consIdx = Math.max(0, northConsEdges.findIndex(e => (e.id || `${e.start}->${e.end}`) === edgeKey));
        let gutterTrackX = gutter.centerX - ((numCons - 1) * 14) / 2 + consIdx * 14;
        if (branchLeft !== null && branchLeft > gutter.centerX - 24 && gutterTrackX > branchLeft - 18) {
          gutterTrackX = (branchLeft - 18) - ((numCons - 1) - consIdx) * 14;
        }
        // Topological nesting and daylight clearance:
        // When branchContainer is collapsed, turns are positioned in the Inter-Tier Highway above the container.
        // When expanded, turns are positioned in the daylight band between branchContainer top and its process compartment top.
        const isCollapsedBranch = branchContainer?.isCollapsed || branchNode.isGroup || (branchNode.id === branchCid);
        let safeTurnY;
        if (isCollapsedBranch) {
          const highwayBandY = corridors.interTierHighwayCenterY ?? (branchTop - 36);
          safeTurnY = highwayBandY + 12 + consIdx * 14;
        } else {
          const procGroup = allNodes.find(n => n && (n.id === branchNode.parentId || n.id === `${branchCid}_PROC`));
          const procTop = procGroup ? (procGroup.y - (procGroup.height || 100) / 2) : (branchArrivalY - 40);
          const maxTurnY = procTop - 18;
          safeTurnY = Math.max(branchTop + 24, maxTurnY - consIdx * 14);
        }

        const northPts = [
          { x: northPortX, y: northDepartureY },
          { x: northPortX, y: highwayY },
          { x: gutterTrackX, y: highwayY },
          { x: gutterTrackX, y: safeTurnY },
          { x: branchAnchorX, y: safeTurnY },
          { x: branchAnchorX, y: branchArrivalY },
        ];
        points = src === northNode ? northPts : northPts.slice().reverse();
      }

      routedEdges.push({
        ...edge,
        points: collapseCollinearPoints(filterDuplicatePoints(points)),
      });
      continue;
    }

    if (edgeType === 'intra_process') {
      const startX = src.x + srcW / 2;
      const startY = src.y;
      const endX = dst.x - dstW / 2;
      const endY = dst.y;
      if (isHorizontalBlocked(startY, startX, endX, excludePair)) {
        // Intermediate sibling nodes exist: arch to avoid piercing them with generous daylight padding
        const isInverted = isContainerInverted(src.containerId);
        const spanMinX = Math.min(startX, endX);
        const spanMaxX = Math.max(startX, endX);
        const interNodes = allNodes.filter(n =>
          n && n.id !== src.id && n.id !== dst.id &&
          (n.containerId === src.containerId || n.parentId?.startsWith(`${src.containerId}_`)) &&
          (n.type === 'process' || !n.type) &&
          n.x > spanMinX && n.x < spanMaxX
        );
        const maxBottom = Math.max(
          src.y + srcH / 2,
          dst.y + dstH / 2,
          ...interNodes.map(n => n.y + (n.height || 48) / 2)
        );
        const minTop = Math.min(
          src.y - srcH / 2,
          dst.y - dstH / 2,
          ...interNodes.map(n => n.y - (n.height || 48) / 2)
        );
        const archClearance = 32;
        const archY = isInverted ? (maxBottom + archClearance) : (minTop - archClearance);

        const firstInterX = interNodes.length > 0
          ? (startX <= endX
            ? Math.min(...interNodes.map(n => n.x - (n.width || 140) / 2))
            : Math.max(...interNodes.map(n => n.x + (n.width || 140) / 2)))
          : endX;
        const gapX = Math.abs(firstInterX - startX);
        const dx = startX <= endX ? Math.min(24, Math.max(16, gapX / 2)) : -Math.min(24, Math.max(16, gapX / 2));
        routedEdges.push({
          ...edge,
          points: filterDuplicatePoints([
            { x: startX, y: startY },
            { x: startX + dx, y: startY },
            { x: startX + dx, y: archY },
            { x: endX - dx, y: archY },
            { x: endX - dx, y: endY },
            { x: endX, y: endY },
          ]),
        });
      } else {
        // Direct collinear East -> West
        routedEdges.push({
          ...edge,
          points: filterDuplicatePoints([
            { x: startX, y: startY },
            { x: endX, y: endY },
          ]),
        });
      }
    } else if (edgeType === 'capability_use') {
      const containerId = src.containerId || getNodeContainerId(src) || (src.parentId ? src.parentId.split('_')[0] : null) || 'default';
      const isInverted = isContainerInverted(containerId);
      const interRow = corridors.interRowCorridors.get(containerId);
      const rawPort = getItem(portMap, dst.id);
      const port = (rawPort && Number.isFinite(rawPort.x) && Number.isFinite(rawPort.y))
        ? rawPort
        : { x: dst.x, y: isInverted ? (dst.y + dstH / 2 + 16) : (dst.y - dstH / 2 - 16), entryType: isInverted ? 'bottom' : 'top' };

      const interRowCenter = corridors.interRowCenters.get(containerId) ?? (isInverted ? (src.y - srcH / 2 - 20) : (src.y + srcH / 2 + 20));
      const interRowY = interRow ? interRow.getCoordinate(edgeKey, interRowCenter) : interRowCenter;

      const srcDepartureY = isInverted ? (src.y - srcH / 2) : (src.y + srcH / 2);
      const dstAnchorY = (port.entryType === 'bottom' || isInverted) ? (dst.y + dstH / 2) : (dst.y - dstH / 2);

      let points;
      if (port.entryType === "aisle" && Number.isFinite(port.targetX) && Number.isFinite(port.aisleX)) {
        // Multi-row capability grid: route via central aisle
        const aisleKey = port.aisleKey || `${port.subgraphId}_${Math.round(port.aisleX)}`;
        const aisleMgr = (port.subgraphId && corridors.centralAisles.get(aisleKey)) ||
                         (port.subgraphId && corridors.centralAisles.get(port.subgraphId));
        const aislePitch = aisleMgr?.resolvedAislePitch ?? 10;
        const aisleX = aisleMgr ? aisleMgr.getCoordinate(edgeKey, port.aisleX, { minPitch: Math.min(8, aislePitch), defaultPitch: aislePitch }) : port.aisleX;

        if (port.isSideEntry) {
          // Option 1: Lateral side entry directly into East or West face of node
          const dstAnchorX = (aisleX > dst.x) ? (dst.x + dstW / 2) : (dst.x - dstW / 2);
          const dstAnchorY = dst.y;
          if (!isInverted && port.headerBypass && Number.isFinite(port.shoulderLeftX) && Number.isFinite(port.shoulderRightX)) {
            const entryX = src.x <= aisleX ? port.shoulderLeftX : port.shoulderRightX;
            const clearY = (port.headerClearY !== undefined && Number.isFinite(port.headerClearY))
              ? port.headerClearY
              : (port.y + 36);
            points = [
              { x: src.x, y: srcDepartureY },
              { x: src.x, y: interRowY },
              { x: entryX, y: interRowY },
              { x: entryX, y: clearY },
              { x: aisleX, y: clearY },
              { x: aisleX, y: dstAnchorY },
              { x: dstAnchorX, y: dstAnchorY },
            ];
          } else {
            points = [
              { x: src.x, y: srcDepartureY },
              { x: src.x, y: interRowY },
              { x: aisleX, y: interRowY },
              { x: aisleX, y: dstAnchorY },
              { x: dstAnchorX, y: dstAnchorY },
            ];
          }
        } else {
          // Existing fallback for non-side-entry
          const baseIntraRowY = (port.intraRowGapY !== undefined && Number.isFinite(port.intraRowGapY))
            ? port.intraRowGapY
            : (isInverted ? (dst.y + dstH / 2 + 12) : (dst.y - dstH / 2 - 12));
          const goesRight = dst.x >= aisleX;
          const hasOpposingIntraRow = edges.some(other => {
            if (!other || other === edge) return false;
            const oDst = getItem(nodeMap, other.end);
            if (!oDst) return false;
            const oPort = getItem(portMap, oDst.id);
            if (!oPort || oPort.entryType !== "aisle" || oPort.subgraphId !== port.subgraphId) return false;
            if (Math.abs((oPort.intraRowGapY ?? -9999) - baseIntraRowY) > 1) return false;
            const oGoesRight = oDst.x >= (oPort.aisleX ?? aisleX);
            return oGoesRight !== goesRight;
          });
          const intraRowY = hasOpposingIntraRow ? (baseIntraRowY + (goesRight ? -5 : 5)) : baseIntraRowY;
          if (!isInverted && port.headerBypass && Number.isFinite(port.shoulderLeftX) && Number.isFinite(port.shoulderRightX)) {
            const entryX = src.x <= aisleX ? port.shoulderLeftX : port.shoulderRightX;
            const clearY = (port.headerClearY !== undefined && Number.isFinite(port.headerClearY))
              ? port.headerClearY
              : (port.y + 36);
            points = [
              { x: src.x, y: srcDepartureY },
              { x: src.x, y: interRowY },
              { x: entryX, y: interRowY },
              { x: entryX, y: clearY },
              { x: aisleX, y: clearY },
              { x: aisleX, y: intraRowY },
              { x: dst.x, y: intraRowY },
              { x: dst.x, y: dstAnchorY },
            ];
          } else {
            points = [
              { x: src.x, y: srcDepartureY },
              { x: src.x, y: interRowY },
              { x: aisleX, y: interRowY },
              { x: aisleX, y: intraRowY },
              { x: dst.x, y: intraRowY },
              { x: dst.x, y: dstAnchorY },
            ];
          }
        }
      } else {
        // Direct entry: route via clear-zone drop or shoulder bypass if header labels collide, else direct vertical drop
        const directDropX = (!isInverted && port.headerBypass) ? getHeaderClearDropX(edge, src, dst, port) : null;
        if (directDropX !== null) {
          points = [
            { x: src.x, y: srcDepartureY },
            { x: src.x, y: interRowY },
            { x: directDropX, y: interRowY },
            { x: directDropX, y: dstAnchorY },
          ];
        } else if (!isInverted && port.headerBypass && Number.isFinite(port.shoulderLeftX) && Number.isFinite(port.shoulderRightX)) {
          const entryX = src.x <= dst.x ? port.shoulderLeftX : port.shoulderRightX;
          const clearY = (port.headerClearY !== undefined && Number.isFinite(port.headerClearY))
            ? port.headerClearY
            : (port.y + 36);
          points = [
            { x: src.x, y: srcDepartureY },
            { x: src.x, y: interRowY },
            { x: entryX, y: interRowY },
            { x: entryX, y: clearY },
            { x: dst.x, y: clearY },
            { x: dst.x, y: dstAnchorY },
          ];
        } else {
          points = [
            { x: src.x, y: srcDepartureY },
            { x: src.x, y: interRowY },
            { x: port.x, y: interRowY },
            { x: port.x, y: port.y },
            { x: dst.x, y: dstAnchorY },
          ];
        }
      }

      routedEdges.push({
        ...edge,
        isNonDirectional: true,
        points: filterDuplicatePoints(points),
      });
    } else {
      // Inter-container or generic orthogonal routing
      const isForward = src.x <= dst.x;
      const startX = isForward ? src.x + srcW / 2 : src.x - srcW / 2;
      const endX = isForward ? dst.x - dstW / 2 : dst.x + dstW / 2;
      const startY = src.y;
      const endY = dst.y;

      let points;
      if (hasTiers && src.x >= minContainerX - 20 && dst.x >= minContainerX - 20 && src.y < tier0Bottom && dst.y < tier0Bottom && (isHorizontalBlocked(src.y, startX, endX, excludePair) || isHorizontalBlocked(dst.y, startX, endX, excludePair))) {
        // Blocked by intermediate nodes on Tier 0 (e.g. cms_determ -> pubrec_register, cms_determ -> pubrec_data)
        // General Unblocked Face Affinity: if dst's West face is unblocked (first step in target container),
        // ascend through the inter-container gutter and enter dst's West face cleanly!
        const highwayY = corridors.interTierHighway.getCoordinate(edgeKey, corridors.interTierCenterY);
        const srcDepX = getCoreSouthDepartureX(src, dst);
        const isDstWestUnblocked = !isHorizontalBlocked(dst.y, dst.x - dstW / 2 - 40, dst.x - dstW / 2, excludePair);
        const gutter = isDstWestUnblocked ? getGutter(dst.x - dstW / 2 - 24) : null;
        if (isDstWestUnblocked && gutter && gutter.centerX < dst.x - dstW / 2) {
          const gutterX = gutter.mgr ? gutter.mgr.getCoordinate(edgeKey, gutter.centerX) : gutter.centerX;
          const dstPortY = isForward ? getWestIngressPortY(dst, src) : dst.y;
          points = [
            { x: srcDepX, y: src.y + srcH / 2 },
            { x: srcDepX, y: highwayY },
            { x: gutterX, y: highwayY },
            { x: gutterX, y: dstPortY },
            { x: dst.x - dstW / 2, y: dstPortY },
          ];
        } else {
          points = [
            { x: srcDepX, y: src.y + srcH / 2 },
            { x: srcDepX, y: highwayY },
            { x: dst.x, y: highwayY },
            { x: dst.x, y: dst.y + dstH / 2 },
          ];
        }
      } else if (startY === endY) {
        if (src.containerId && dst.containerId && src.containerId === dst.containerId && isHorizontalBlocked(startY, startX, endX, excludePair)) {
          // Intermediate sibling nodes exist within container: arch to avoid piercing them
          const isInverted = isContainerInverted(src.containerId);
          const archY = isInverted ? (src.y + srcH / 2 + 16) : (src.y - srcH / 2 - 16);
          const dx = isForward ? 16 : -16;
          points = [
            { x: startX, y: startY },
            { x: startX + dx, y: startY },
            { x: startX + dx, y: archY },
            { x: endX - dx, y: archY },
            { x: endX - dx, y: endY },
            { x: endX, y: endY },
          ];
        } else {
          // Direct collinear horizontal line when on same horizontal baseline
          points = [
            { x: startX, y: startY },
            { x: endX, y: endY },
          ];
        }
      } else if (hasTiers && src.x < minContainerX - 20 && dst.y > tier0Bottom - 20) {
        // External actor on left -> Tier 1 Branch (e.g. public -> consult_public, consultees -> consult_statutory)
        const gutterX = corridors.westGutter.getCoordinate(edgeKey, corridors.westGutterCenterX);
        const highwayY = corridors.interTierHighway.getCoordinate(edgeKey, corridors.interTierCenterY);
        const dstInX = getBranchNorthPortX(dst, 'perim_in', src);
        points = [
          { x: src.x + srcW / 2, y: src.y },
          { x: gutterX, y: src.y },
          { x: gutterX, y: highwayY },
          { x: dstInX, y: highwayY },
          { x: dstInX, y: dst.y - dstH / 2 },
        ];
      } else if (hasTiers && src.x < minContainerX - 20) {
        // External actor on left -> Tier 0 Core (e.g. applicant -> portal_intake, natportal -> portal_intake)
        const gutterX = corridors.westGutter.getCoordinate(edgeKey, corridors.westGutterCenterX);
        const dstCid = dst.containerId || (dst.parentId ? dst.parentId.replace(/_(PROC|CAP|DOMAIN|REUSE|EXT|ACTORS)$/, '') : null) || (dst.id && dst.id.includes('portal_') ? 'PORTAL' : null);
        const containerProcNodes = allNodes.filter(n => n && (n.containerId === dstCid || (n.parentId && n.parentId.startsWith(dstCid + '_')) || (dstCid === 'PORTAL' && n.id && n.id.includes('portal_'))) && (n.type === 'process' || n.type === 'function' || (n.id && (n.id.includes('portal_') || n.id.includes('_fn')))));
        const minProcX = containerProcNodes.length > 0 ? Math.min(...containerProcNodes.map(n => n.x)) : dst.x;
        const isDownstream = dst.x > minProcX + 40 || (dst.id === 'portal_intake');

        if (isDownstream) {
          // Route via the open inter-compartment gutter above process nodes, entering the North port (offset left of center to clear cap_use spine)
          const gutterY = dst.y - dstH / 2 - 30;
          const northPortX = Math.max(dst.x - dstW / 2 + 12, dst.x - 16);
          points = [
            { x: src.x + srcW / 2, y: src.y },
            { x: gutterX, y: src.y },
            { x: gutterX, y: gutterY },
            { x: northPortX, y: gutterY },
            { x: northPortX, y: dst.y - dstH / 2 },
          ];
        } else {
          const dstPortY = getWestIngressPortY(dst, src);
          points = [
            { x: src.x + srcW / 2, y: src.y },
            { x: gutterX, y: src.y },
            { x: gutterX, y: dstPortY },
            { x: dst.x - dstW / 2, y: dstPortY },
          ];
        }
      } else if (hasTiers && dst.x < minContainerX - 20 && src.x >= minContainerX - 20) {
        // Tier 0 / Tier 1 -> External system on far left
        const westGutterX = corridors.westGutter.getCoordinate(edgeKey, corridors.westGutterCenterX);
        const isCore = src.containerId ? isCoreContainer(src.containerId) : (src.y < tier0Bottom);
        const isUpperCap = isCore && (src.type === 'capability' || src.type === 'domain' || src.type === 'reusable' || (src.id && (src.id.endsWith('_gis') || src.id.includes('_CAP'))));
        if (isUpperCap) {
          const highwayY = corridors.northHighway.getCoordinate(edgeKey, corridors.northHighwayCenterY);
          const egressY = src.y - srcH / 2;
          points = [
            { x: src.x, y: egressY },
            { x: src.x, y: highwayY },
            { x: westGutterX, y: highwayY },
            { x: westGutterX, y: dst.y },
            { x: dst.x + dstW / 2, y: dst.y },
          ];
        } else {
          const highwayY = corridors.interTierHighway.getCoordinate(edgeKey, corridors.interTierCenterY);
          const isInverted = isContainerInverted(src.containerId);
          const egressY = isInverted ? (src.y + srcH / 2) : (src.y - srcH / 2);
          points = [
            { x: src.x, y: egressY },
            { x: src.x, y: highwayY },
            { x: westGutterX, y: highwayY },
            { x: westGutterX, y: dst.y },
            { x: dst.x + dstW / 2, y: dst.y },
          ];
        }
      } else if (hasTiers && src.y < tier0Bottom && dst.y > tier0Bottom - 20) {
        // Tier 0 Core -> Tier 1 Branch (facing process rows across InterTierHighway)
        const highwayY = corridors.interTierHighway.getCoordinate(edgeKey, corridors.interTierCenterY);
        const srcDepX = getCoreSouthDepartureX(src, dst);
        const dstInX = getBranchNorthPortX(dst, 'core_in', src);
        points = [
          { x: srcDepX, y: src.y + srcH / 2 },
          { x: srcDepX, y: highwayY },
          { x: dstInX, y: highwayY },
          { x: dstInX, y: dst.y - dstH / 2 },
        ];
      } else if (hasTiers && src.y > tier0Bottom - 20 && dst.y < tier0Bottom) {
        // Tier 1 Branch -> Tier 0 Core (facing process rows across InterTierHighway)
        const highwayY = corridors.interTierHighway.getCoordinate(edgeKey, corridors.interTierCenterY);
        const srcOutX = getBranchNorthPortX(src, 'core_out', dst);
        const dstArrX = getCoreSouthArrivalX(dst, src);
        points = [
          { x: srcOutX, y: src.y - srcH / 2 },
          { x: srcOutX, y: highwayY },
          { x: dstArrX, y: highwayY },
          { x: dstArrX, y: dst.y + dstH / 2 },
        ];
      } else if (!isInterContainer && Math.abs(src.x - dst.x) < 20) {
        // Vertically aligned intra-container capability/component connection
        const goDown = src.y < dst.y;
        points = [
          { x: src.x, y: goDown ? (src.y + srcH / 2) : (src.y - srcH / 2) },
          { x: dst.x, y: goDown ? (dst.y - dstH / 2) : (dst.y + dstH / 2) },
        ];
      } else if (isInterContainer && src.y < tier0Bottom && dst.y < tier0Bottom) {
        // Core-to-Core handoff across managed inter-container gutter
        const gutter = getGutter((startX + endX) / 2);
        const gutterX = gutter?.mgr ? gutter.mgr.getCoordinate(edgeKey, gutter.centerX) : (startX + endX) / 2;
        const adjEndY = isForward ? getWestIngressPortY(dst, src) : endY;
        points = [
          { x: startX, y: startY },
          { x: gutterX, y: startY },
          { x: gutterX, y: adjEndY },
          { x: endX, y: adjEndY },
        ];
      } else {
        // Standard 4-point dogleg
        const midX = (startX + endX) / 2;
        points = [
          { x: startX, y: startY },
          { x: midX, y: startY },
          { x: midX, y: endY },
          { x: endX, y: endY },
        ];
      }

      routedEdges.push({
        ...edge,
        points: filterDuplicatePoints(points),
      });
    }
  }

  Object.defineProperty(routedEdges, 'corridors', { value: corridors, enumerable: false, writable: true, configurable: true });
  return routedEdges;
}

/**
 * Master layout pipeline called by Mermaid layout loader.
 * Arranges containers using micro and macro layout, then routes orthogonal edges.
 */
function runMatrixLayout(data4Layout) {
  if (!data4Layout || typeof data4Layout !== 'object') {
    return { nodes: {}, edges: [] };
  }

  const isArray = Array.isArray(data4Layout.nodes);
  const isMap = !isArray && data4Layout.nodes instanceof Map;
  const nodesObj = {};

  if (isArray) {
    for (const val of data4Layout.nodes) {
      if (val && typeof val === 'object' && val.id) {
        nodesObj[val.id] = { ...val };
      }
    }
  } else if (isMap) {
    for (const [key, val] of data4Layout.nodes.entries()) {
      if (val && typeof val === 'object') {
        const id = val.id || key;
        nodesObj[id] = { ...val, id };
      }
    }
  } else if (data4Layout.nodes && typeof data4Layout.nodes === 'object') {
    for (const [key, val] of Object.entries(data4Layout.nodes)) {
      if (val && typeof val === 'object') {
        const id = val.id || key;
        nodesObj[id] = { ...val, id };
      }
    }
  }

  const rawEdges = Array.isArray(data4Layout.edges)
    ? data4Layout.edges
    : (data4Layout.edges instanceof Map ? Array.from(data4Layout.edges.values()) : []);

  function isExcludedRoot(id) {
    if (!id) return false;
    const upper = id.toUpperCase();
    return upper === 'DOMAIN' || upper === 'SYSTEM' || upper === 'ROOT' || upper === 'EXT';
  }

  function isCompartment(id) {
    if (!id) return false;
    return (
      id.endsWith('_PROC') ||
      id.endsWith('_CAP') ||
      id.endsWith('_CAPS') ||
      id.includes('_CAP_') ||
      id.endsWith('_DOMAIN') ||
      id.endsWith('_REUSE') ||
      id.endsWith('_ACTORS') ||
      id.endsWith('_EXT')
    );
  }

  // 1. Identify container subgraphs
  const globalContainersList = (typeof window !== 'undefined' && (window.DIAGRAM_DATA?.containers || window.DM_DATA_PROPOSED?.containers || window.DM_DATA?.containers)) ||
                               (typeof globalThis !== 'undefined' && (globalThis.DIAGRAM_DATA?.containers || globalThis.DM_DATA_PROPOSED?.containers || globalThis.DM_DATA?.containers));
  const dmContainers = Array.isArray(globalContainersList)
    ? new Set(globalContainersList.map(c => c.id))
    : new Set();

  const KNOWN_CONTAINER_IDS = new Set(['PORTAL', 'VALID', 'CMS', 'POSTDEC', 'PUBREC', 'CONSULT', 'ENFORCE', 'INGRESS_REF', 'CONSULT_REF', 'EGRESS_REF']);
  const DEFAULT_CONTAINER_ROLES = {
    PORTAL: 'core',
    VALID: 'core',
    CMS: 'core',
    POSTDEC: 'core',
    PUBREC: 'core',
    CONSULT: 'branch',
    ENFORCE: 'branch',
    INGRESS_REF: 'perimeter',
    CONSULT_REF: 'perimeter',
    EGRESS_REF: 'perimeter',
  };
  for (const cid of dmContainers) KNOWN_CONTAINER_IDS.add(cid);

  const containerSubgraphs = [];
  for (const [id, node] of Object.entries(nodesObj)) {
    if (!node) continue;
    if (isExcludedRoot(id)) continue;
    if (isCompartment(id)) continue;

    const matchesParent = node.parentId === 'DOMAIN' || node.parentId === 'SYSTEM';
    const matchesKnown = KNOWN_CONTAINER_IDS.has(id);
    const matchesRole = Boolean(node.role);
    const isTopLevel = !node.parentId;
    const isStageContainerGroup = Boolean(node.isGroup && (isTopLevel || matchesParent));

    if (matchesKnown || isStageContainerGroup || (matchesParent && matchesRole)) {
      if (!node.role && DEFAULT_CONTAINER_ROLES[id]) {
        node.role = DEFAULT_CONTAINER_ROLES[id];
      }
      containerSubgraphs.push(node);
    }
  }

  if (containerSubgraphs.length === 0) {
    let emptyReturnNodes = { ...nodesObj };
    if (isMap) {
      const mapRes = new Map(Object.entries(emptyReturnNodes));
      for (const [k, v] of Object.entries(emptyReturnNodes)) {
        mapRes[k] = v;
      }
      emptyReturnNodes = mapRes;
    }
    return {
      ...data4Layout,
      nodes: emptyReturnNodes,
      edges: [...rawEdges],
    };
  }

  const containerIdSet = new Set(containerSubgraphs.map(c => c.id));
  const sortedContainerIds = Array.from(containerIdSet).sort((a, b) => b.length - a.length);

  function findContainerForNode(node) {
    if (!node) return null;
    if (typeof node.id === 'string' && containerIdSet.has(node.id)) {
      return node.id;
    }
    if (node.containerId && containerIdSet.has(node.containerId)) {
      return node.containerId;
    }
    let curr = node.parentId;
    const visited = new Set();
    while (curr && !visited.has(curr)) {
      visited.add(curr);
      if (containerIdSet.has(curr)) return curr;
      const parentNode = nodesObj[curr];
      curr = parentNode?.parentId;
    }
    // Check explicit container prefixes (uppercase container ID + '_') first
    for (const cid of sortedContainerIds) {
      if (
        node.parentId?.startsWith(`${cid}_`) ||
        node.id?.startsWith(`${cid}_`)
      ) {
        return cid;
      }
    }
    // Check componentIds in container subgraphs or global DM_DATA
    for (const c of containerSubgraphs) {
      if (Array.isArray(c.componentIds) && c.componentIds.includes(node.id)) {
        return c.id;
      }
    }
    const dmContainersList = (typeof window !== 'undefined' && (window.DIAGRAM_DATA?.containers || window.DM_DATA_PROPOSED?.containers || window.DM_DATA?.containers)) ||
                             (typeof globalThis !== 'undefined' && (globalThis.DIAGRAM_DATA?.containers || globalThis.DM_DATA_PROPOSED?.containers || globalThis.DM_DATA?.containers));
    if (Array.isArray(dmContainersList)) {
      for (const dc of dmContainersList) {
        if (dc && containerIdSet.has(dc.id) && Array.isArray(dc.componentIds) && dc.componentIds.includes(node.id)) {
          return dc.id;
        }
      }
    }
    // Fallback to lowercase prefix (e.g. portal_intake -> PORTAL, cms_reg -> CMS)
    for (const cid of sortedContainerIds) {
      if (node.id?.startsWith(`${cid.toLowerCase()}_`)) {
        return cid;
      }
    }
    return null;
  }

  function classifyNodeRole(node, containerId) {
    if (!node) return 'unknown';
    if (node.type === 'process') return 'process';
    if (node.type === 'capability_domain' || node.type === 'domain') return 'capability_domain';
    if (node.type === 'capability_reusable' || node.type === 'reusable') return 'capability_reusable';
    if (node.type === 'capability') return 'capability_domain';

    let curr = node.parentId;
    const visited = new Set();
    while (curr && !visited.has(curr)) {
      visited.add(curr);
      if (
        curr === `${containerId}_PROC` ||
        curr.endsWith('_PROC') ||
        curr.includes('PROC')
      ) {
        return 'process';
      }
      if (
        curr === `${containerId}_CAP_DOM` ||
        curr === `${containerId}_DOMAIN` ||
        curr.endsWith('_CAP_DOM') ||
        curr.endsWith('_DOMAIN') ||
        curr.includes('CAP_DOM') ||
        curr.includes('DOMAIN')
      ) {
        return 'capability_domain';
      }
      if (
        curr === `${containerId}_CAP_REUSE` ||
        curr === `${containerId}_REUSE` ||
        curr.endsWith('_CAP_REUSE') ||
        curr.endsWith('_REUSE') ||
        curr.includes('CAP_REUSE') ||
        curr.includes('REUSE')
      ) {
        return 'capability_reusable';
      }
      if (
        curr === `${containerId}_CAP` ||
        curr === `${containerId}_CAPS` ||
        curr.endsWith('_CAP') ||
        curr.endsWith('_CAPS')
      ) {
        if (node.type === 'reusable' || node.type === 'capability_reusable') return 'capability_reusable';
        return 'capability_domain';
      }
      const parentNode = nodesObj[curr];
      curr = parentNode?.parentId;
    }

    if (node.type === 'reusable') return 'capability_reusable';
    if (node.type === 'domain' || node.type?.startsWith('capability')) return 'capability_domain';
    return 'process';
  }

  // 2. Classify child nodes for each container and compute micro-layout
  const microContainers = [];
  const perimeterContainerIds = new Set(
    containerSubgraphs.filter(c => {
      if (c.role === 'perimeter') return true;
      const dataList = (typeof window !== 'undefined' && (window.DIAGRAM_DATA?.containers || window.DM_DATA_PROPOSED?.containers || window.DM_DATA?.containers)) ||
                       (typeof globalThis !== 'undefined' && (globalThis.DIAGRAM_DATA?.containers || globalThis.DM_DATA_PROPOSED?.containers || globalThis.DM_DATA?.containers));
      if (dataList) {
        const found = dataList.find(dc => dc.id === c.id);
        if (found?.role === 'perimeter') return true;
      }
      return false;
    }).map(c => c.id)
  );

  for (const cNode of containerSubgraphs) {
    let role = cNode.role;
    let position = cNode.position;
    const dataList = (typeof window !== 'undefined' && (window.DIAGRAM_DATA?.containers || window.DM_DATA_PROPOSED?.containers || window.DM_DATA?.containers)) ||
                     (typeof globalThis !== 'undefined' && (globalThis.DIAGRAM_DATA?.containers || globalThis.DM_DATA_PROPOSED?.containers || globalThis.DM_DATA?.containers));
    if (dataList) {
      const found = dataList.find(c => c.id === cNode.id);
      if (found) {
        if (!role && found.role) role = found.role;
        if (!position && found.position) position = found.position;
      }
    }
    if (!role) {
      if (perimeterContainerIds.has(cNode.id)) role = 'perimeter';
      else role = 'core';
    }
    if (role === 'perimeter' && !position) {
      const idLower = (cNode.id || '').toLowerCase();
      if (cNode.tier === -1 || idLower.includes('north') || idLower.includes('consult') || idLower.includes('ref')) position = 'north';
      else if (idLower.includes('east') || idLower.includes('egress') || idLower.includes('outbound')) position = 'east';
      else position = 'west';
    }

    if (role === 'perimeter') {
      const actorNodes = [];
      const externalNodes = [];

      for (const [nId, node] of Object.entries(nodesObj)) {
        if (node.isGroup || containerIdSet.has(node.id)) continue;
        const cId = findContainerForNode(node);
        if (cId === cNode.id) {
          const isActor = node.type === 'actor' ||
                          node.type === 'person' ||
                          node.classes?.includes('person') ||
                          node.parentId === `${cNode.id}_ACTORS` ||
                          node.parentId?.endsWith('_ACTORS');
          if (isActor) {
            actorNodes.push({ ...node, containerId: cNode.id, type: 'actor' });
          } else {
            externalNodes.push({ ...node, containerId: cNode.id, type: 'external' });
          }
        }
      }

      const micro = computeContainerMicroLayout({
        id: cNode.id,
        label: cNode.label,
        role: 'perimeter',
        position,
        actorNodes,
        externalNodes,
        processNodes: [],
        domainCapNodes: [],
        reuseCapNodes: [],
        edges: rawEdges,
      });
      microContainers.push(micro);
      continue;
    }

    const pNodes = [];
    const domNodes = [];
    const reuseNodes = [];
    const lacSubgraphMap = new Map();

    // Pass 1: Collect Compound LAC Subgraphs belonging to this container's capability compartments
    for (const [nId, node] of Object.entries(nodesObj)) {
      if (!node || !node.isGroup) continue;
      if (containerIdSet.has(node.id) || isExcludedRoot(node.id) || isCompartment(node.id)) continue;
      const cId = findContainerForNode(node);
      if (cId === cNode.id) {
        const nRole = classifyNodeRole(node, cNode.id);
        const lacObj = {
          ...node,
          containerId: cNode.id,
          type: nRole === 'capability_reusable' ? 'reusable' : 'domain',
          isLacSubgraph: true,
          ltcChildren: [],
        };
        lacSubgraphMap.set(node.id, lacObj);
        if (nRole === 'capability_reusable') {
          reuseNodes.push(lacObj);
        } else {
          domNodes.push(lacObj);
        }
      }
    }

    // Pass 2: Collect leaf nodes — attach child LTCs to their parent LAC subgraph, never to top-level grids
    for (const [nId, node] of Object.entries(nodesObj)) {
      if (!node || node.isGroup || containerIdSet.has(node.id)) continue;
      if (node.parentId && lacSubgraphMap.has(node.parentId)) {
        const parentLac = lacSubgraphMap.get(node.parentId);
        parentLac.ltcChildren.push({
          ...node,
          containerId: cNode.id,
          parentId: parentLac.id,
          type: 'ltc',
        });
        continue;
      }
      const cId = findContainerForNode(node);
      if (cId === cNode.id) {
        const nRole = classifyNodeRole(node, cNode.id);
        if (nRole === 'process') {
          pNodes.push({ ...node, containerId: cNode.id, type: 'process' });
        } else if (nRole === 'capability_domain') {
          domNodes.push({ ...node, containerId: cNode.id, type: 'capability' });
        } else if (nRole === 'capability_reusable') {
          reuseNodes.push({ ...node, containerId: cNode.id, type: 'capability' });
        }
      }
    }

    const micro = computeContainerMicroLayout({
      id: cNode.id,
      label: cNode.label,
      role,
      processNodes: pNodes,
      domainCapNodes: domNodes,
      reuseCapNodes: reuseNodes,
      edges: rawEdges,
    });
    microContainers.push(micro);
  }

  // 3. Classify edges and detect inter-container edges
  const interContainerEdges = [];
  const expandedEdges = expandArchetypeRelationships(rawEdges, Object.values(nodesObj), containerIdSet);
  const typedEdges = expandedEdges.map(edge => {
    if (!edge || typeof edge !== 'object') return edge;
    const srcNode = nodesObj[edge.start];
    const dstNode = nodesObj[edge.end];

    const srcContainer = srcNode ? findContainerForNode(srcNode) : (containerIdSet.has(edge.start) ? edge.start : null);
    const dstContainer = dstNode ? findContainerForNode(dstNode) : (containerIdSet.has(edge.end) ? edge.end : null);

    const srcRole = srcNode ? classifyNodeRole(srcNode, srcContainer) : null;
    const dstRole = dstNode ? classifyNodeRole(dstNode, dstContainer) : null;
    const isSrcProc = srcRole === 'process';
    const isDstCap = (dstRole && dstRole.startsWith('capability')) ||
                     (dstNode && (dstNode.type === 'capability' || dstNode.type === 'reusable' || dstNode.type === 'domain' || dstNode.type?.startsWith('capability_')));

    const KNOWN_ARCH_TYPES = new Set(['intra_process', 'capability_use', 'inter_container', 'external']);
    let edgeType = KNOWN_ARCH_TYPES.has(edge.type) ? edge.type : null;

    if (srcContainer && dstContainer && srcContainer !== dstContainer) {
      interContainerEdges.push({
        start: srcContainer,
        end: dstContainer,
        srcNodeId: edge.start,
        dstNodeId: edge.end,
      });
      edgeType = 'inter_container';
    } else if (srcContainer !== dstContainer && (srcContainer || dstContainer)) {
      interContainerEdges.push({
        start: srcContainer || edge.start,
        end: dstContainer || edge.end,
        srcNodeId: edge.start,
        dstNodeId: edge.end,
      });
      edgeType = 'inter_container';
    } else if (edge.type === 'uses' || (srcContainer && srcContainer === dstContainer && isSrcProc && isDstCap)) {
      edgeType = 'capability_use';
    }

    if (!edgeType || (edgeType === 'external' && srcContainer && srcContainer === dstContainer)) {
      if (isSrcProc && isDstCap) {
        edgeType = 'capability_use';
      } else if (srcContainer && dstContainer && srcContainer === dstContainer) {
        if (isSrcProc && dstRole === 'process') {
          edgeType = 'intra_process';
        } else {
          // Intra-container capability-to-capability or internal connection
          edgeType = 'generic';
        }
      } else {
        edgeType = 'generic';
      }
    }

    return { ...edge, rawType: edge.rawType || edge.type, type: edgeType };
  });

  // 4. Run Macro-Layout to place containers on tiers
  const macroContainers = computeMacroLayout(microContainers, interContainerEdges);

  // 5. Translate micro nodes and subgraphs by container macro offsets
  const allPositionedNodes = { ...nodesObj };
  const allPorts = {};

  for (const macro of macroContainers) {
    const micro = microContainers.find(m => m.id === macro.id);
    if (!micro) continue;

    const deltaX = macro.x - micro.x;
    const deltaY = macro.y - micro.y;

    // Update container node in output
    allPositionedNodes[macro.id] = {
      ...nodesObj[macro.id],
      id: macro.id,
      x: macro.x,
      y: macro.y,
      width: macro.width,
      height: macro.height,
      tier: macro.tier,
      isGroup: true,
      role: macro.role || micro.role,
      position: macro.position || micro.position,
    };

    if (micro.role === 'perimeter') {
      const actorsBox = micro.actorsBox || micro.subgraphs?.actors;
      const actorsBoxId = `${macro.id}_ACTORS`;
      if (actorsBox) {
        allPositionedNodes[actorsBoxId] = {
          ...(allPositionedNodes[actorsBoxId] || {}),
          id: actorsBoxId,
          parentId: macro.id,
          x: actorsBox.x + deltaX,
          y: actorsBox.y + deltaY,
          width: actorsBox.width,
          height: actorsBox.height,
          isGroup: true,
        };
      }

      const extBox = micro.extBox || micro.subgraphs?.ext;
      const extBoxId = `${macro.id}_EXT`;
      if (extBox) {
        allPositionedNodes[extBoxId] = {
          ...(allPositionedNodes[extBoxId] || {}),
          id: extBoxId,
          parentId: macro.id,
          x: extBox.x + deltaX,
          y: extBox.y + deltaY,
          width: extBox.width,
          height: extBox.height,
          isGroup: true,
        };
      }

      for (const a of (micro.actorNodes || [])) {
        allPositionedNodes[a.id] = {
          ...a,
          x: a.x + deltaX,
          y: a.y + deltaY,
          containerId: macro.id,
          parentId: actorsBoxId,
        };
      }

      for (const e of (micro.externalNodes || [])) {
        allPositionedNodes[e.id] = {
          ...e,
          x: e.x + deltaX,
          y: e.y + deltaY,
          containerId: macro.id,
          parentId: extBoxId,
        };
      }

      continue;
    }

    // Update process box (_PROC) with full header and padding clearance
    const procBoxId = `${macro.id}_PROC`;
    const procBox = micro.subgraphs?.proc;
    if (procBox && allPositionedNodes[procBoxId]) {
      allPositionedNodes[procBoxId] = {
        ...allPositionedNodes[procBoxId],
        x: procBox.x + deltaX,
        y: procBox.y + deltaY,
        width: procBox.width,
        height: procBox.height,
      };
    }

    // Update capability parent subgraphs (_CAP or _CAPS)
    const capBox = micro.subgraphs?.cap;
    if (capBox) {
      for (const capId of [`${macro.id}_CAP`, `${macro.id}_CAPS`]) {
        if (allPositionedNodes[capId]) {
          allPositionedNodes[capId] = {
            ...allPositionedNodes[capId],
            x: capBox.x + deltaX,
            y: capBox.y + deltaY,
            width: capBox.width,
            height: capBox.height,
          };
        }
      }
    }

    // Update domain capability subgraphs (_CAP_DOM or _DOMAIN)
    const domBox = micro.subgraphs?.dom;
    if (domBox) {
      for (const domId of [`${macro.id}_CAP_DOM`, `${macro.id}_DOMAIN`]) {
        if (allPositionedNodes[domId]) {
          allPositionedNodes[domId] = {
            ...allPositionedNodes[domId],
            x: domBox.x + deltaX,
            y: domBox.y + deltaY,
            width: domBox.width,
            height: domBox.height,
          };
        }
      }
    }

    // Update reusable capability subgraphs (_CAP_REUSE or _REUSE)
    const reuseBox = micro.subgraphs?.reuse;
    if (reuseBox) {
      for (const reuseId of [`${macro.id}_CAP_REUSE`, `${macro.id}_REUSE`]) {
        if (allPositionedNodes[reuseId]) {
          allPositionedNodes[reuseId] = {
            ...allPositionedNodes[reuseId],
            x: reuseBox.x + deltaX,
            y: reuseBox.y + deltaY,
            width: reuseBox.width,
            height: reuseBox.height,
          };
        }
      }
    }

    // Update process nodes
    for (const p of micro.processNodes) {
      allPositionedNodes[p.id] = { ...p, x: p.x + deltaX, y: p.y + deltaY };
    }
    // Update domain cap nodes (and child LTCs inside Compound LAC Subgraphs)
    for (const d of micro.domainCapNodes) {
      allPositionedNodes[d.id] = { ...d, x: d.x + deltaX, y: d.y + deltaY };
      if (d.isLacSubgraph && Array.isArray(d.ltcChildren)) {
        for (const ltc of d.ltcChildren) {
          allPositionedNodes[ltc.id] = {
            ...ltc,
            x: d.x + deltaX + (ltc.relDx || 0),
            y: d.y + deltaY + (ltc.relDy || 0),
            containerId: macro.id,
            parentId: d.id,
          };
        }
      }
    }
    // Update reuse cap nodes (and child LTCs inside Compound LAC Subgraphs)
    for (const r of micro.reuseCapNodes) {
      allPositionedNodes[r.id] = { ...r, x: r.x + deltaX, y: r.y + deltaY };
      if (r.isLacSubgraph && Array.isArray(r.ltcChildren)) {
        for (const ltc of r.ltcChildren) {
          allPositionedNodes[ltc.id] = {
            ...ltc,
            x: r.x + deltaX + (ltc.relDx || 0),
            y: r.y + deltaY + (ltc.relDy || 0),
            containerId: macro.id,
            parentId: r.id,
          };
        }
      }
    }

    // Update ports
    for (const [nodeId, port] of Object.entries(micro.ports || {})) {
      allPorts[nodeId] = {
        ...port,
        x: port.x + deltaX,
        y: port.y + deltaY,
        aisleX: port.aisleX !== undefined ? port.aisleX + deltaX : undefined,
        subgraphX: port.subgraphX !== undefined ? port.subgraphX + deltaX : undefined,
        targetX: port.targetX !== undefined ? port.targetX + deltaX : undefined,
        intraRowGapY: port.intraRowGapY !== undefined ? port.intraRowGapY + deltaY : undefined,
        shoulderLeftX: port.shoulderLeftX !== undefined ? port.shoulderLeftX + deltaX : undefined,
        shoulderRightX: port.shoulderRightX !== undefined ? port.shoulderRightX + deltaX : undefined,
        headerClearY: port.headerClearY !== undefined ? port.headerClearY + deltaY : undefined,
      };
    }
  }

  // 6. Coordinates for uncontained external systems and actors
  const minMacroX = macroContainers.length > 0
    ? Math.min(...macroContainers.map(c => c.x - c.width / 2))
    : 100;
  const tier0Containers = macroContainers.filter(c => c.tier === 0 || c.role === 'core');
  const tier0Top = tier0Containers.length > 0
    ? Math.min(...tier0Containers.map(c => c.y - c.height / 2))
    : (macroContainers.length > 0 ? macroContainers[0].y - 200 : 100);
  const tier0Y = macroContainers.length > 0
    ? macroContainers[0].y
    : 100;

  const uncontainedLeafNodes = Object.values(allPositionedNodes).filter(
    n => !n.isGroup && (n.x === undefined || n.y === undefined)
  );

  // Identify external systems group (e.g. EXT) if present
  const extGroupEntry = Object.entries(allPositionedNodes).find(([k, n]) =>
    n && n.isGroup && (n.id === 'EXT' || k === 'EXT' || (n.label && /external\s+systems/i.test(n.label)))
  );
  const extGroupId = extGroupEntry ? (extGroupEntry[1].id || extGroupEntry[0]) : 'EXT';
  const extGroupNode = extGroupEntry ? extGroupEntry[1] : null;
  const extChildIds = new Set(Array.isArray(extGroupNode?.children) ? extGroupNode.children : []);

  // Classify uncontained leaf nodes into actors and external systems
  const actorNodes = [];
  const externalNodes = [];

  for (const n of uncontainedLeafNodes) {
    const isExt = n.parentId === extGroupId ||
                  n.parentId === 'EXT' ||
                  extChildIds.has(n.id) ||
                  n.type === 'external' ||
                  n.classes?.includes('external');
    if (isExt) {
      if (extGroupEntry && !n.parentId) n.parentId = extGroupId;
      externalNodes.push(n);
    } else {
      actorNodes.push(n);
    }
  }

  // Barycentric coordinates: average position of connected positioned nodes
  function computeBarycentric(node, defaultIndex) {
    let sumY = 0;
    let sumX = 0;
    let count = 0;

    for (const edge of typedEdges) {
      if (!edge) continue;
      let neighborId = null;
      if (edge.start === node.id) {
        neighborId = edge.end;
      } else if (edge.end === node.id) {
        neighborId = edge.start;
      }
      if (!neighborId) continue;

      const neighbor = allPositionedNodes[neighborId];
      if (neighbor && Number.isFinite(neighbor.y) && Number.isFinite(neighbor.x)) {
        sumY += neighbor.y;
        sumX += neighbor.x;
        count++;
      }
    }

    if (count > 0) {
      return { y: sumY / count, x: sumX / count, connected: true };
    }
    return { y: 10000 + defaultIndex * 100, x: 0, connected: false };
  }

  function sortBarycentric(nodeList) {
    const listWithIndex = nodeList.map((node, index) => ({
      node,
      index,
      bary: computeBarycentric(node, index),
    }));

    listWithIndex.sort((a, b) => {
      if (Math.abs(a.bary.y - b.bary.y) > 0.5) {
        return a.bary.y - b.bary.y;
      }
      if (Math.abs(a.bary.x - b.bary.x) > 0.5) {
        return a.bary.x - b.bary.x;
      }
      return a.index - b.index;
    });

    return listWithIndex.map(item => item.node);
  }

  const sortedActors = sortBarycentric(actorNodes);
  const sortedExternal = sortBarycentric(externalNodes);

  const nodeGapY = 32;
  const groupGapY = 56;
  const extColX = minMacroX - CONFIG.coreSpineGapX - 100;

  if (sortedActors.length > 0 || sortedExternal.length > 0) {
    // Position actors starting from top of Tier 0 with padding clearance
    let actorCurrY = tier0Top + CONFIG.containerPaddingY + ((sortedActors[0]?.height || 44) / 2);

    for (const n of sortedActors) {
      const w = n.width || 140;
      const h = n.height || 44;
      n.width = w;
      n.height = h;
      n.x = extColX;
      n.y = actorCurrY;
      allPositionedNodes[n.id] = { ...n };
      actorCurrY += h + nodeGapY;
    }

    const lowestActorBottom = sortedActors.length > 0
      ? Math.max(...sortedActors.map(a => a.y + a.height / 2))
      : tier0Top;

    // Position external systems strictly below lowest actor + groupGapY clearance
    const extHeaderOffset = CONFIG.headerHeight + CONFIG.containerPaddingY;
    const extContainerTop = sortedActors.length > 0
      ? lowestActorBottom + groupGapY
      : tier0Top;

    const firstExtH = sortedExternal[0]?.height || 48;
    let extCurrY = extContainerTop + extHeaderOffset + (firstExtH / 2);

    for (const n of sortedExternal) {
      const w = n.width || 140;
      const h = n.height || 48;
      n.width = w;
      n.height = h;
      n.x = extColX;
      n.y = extCurrY;
      allPositionedNodes[n.id] = { ...n };
      extCurrY += h + nodeGapY;
    }

    // Position any uncontained external groups (e.g. EXT)
    for (const [key, node] of Object.entries(allPositionedNodes)) {
      if (!node || !node.isGroup) continue;
      const isExt = node.id === 'EXT' || key === 'EXT';
      const isOtherGroup = !isExcludedRoot(node.id) && !containerIdSet.has(node.id);
      if ((isExt || isOtherGroup) && (node.x === undefined || node.y === undefined)) {
        const childNodes = Object.values(allPositionedNodes).filter(
          cn => cn && !cn.isGroup && (cn.parentId === node.id || cn.parentId === key || (Array.isArray(node.children) && node.children.includes(cn.id)) || (isExt && (cn.type === 'external' || externalNodes.includes(cn)))) && cn.x !== undefined && cn.y !== undefined
        );
        if (childNodes.length > 0) {
          const minCX = Math.min(...childNodes.map(cn => cn.x - cn.width / 2));
          const maxCX = Math.max(...childNodes.map(cn => cn.x + cn.width / 2));
          const minCY = Math.min(...childNodes.map(cn => cn.y - cn.height / 2));
          const maxCY = Math.max(...childNodes.map(cn => cn.y + cn.height / 2));
          const top = minCY - CONFIG.headerHeight - CONFIG.containerPaddingY;
          const bottom = maxCY + CONFIG.containerPaddingY;
          const posGroup = {
            ...node,
            x: (minCX + maxCX) / 2,
            y: (top + bottom) / 2,
            width: maxCX - minCX + CONFIG.containerPaddingX * 2,
            height: bottom - top,
          };
          allPositionedNodes[key] = posGroup;
          if (node.id && node.id !== key) allPositionedNodes[node.id] = posGroup;
        } else {
          const posGroup = {
            ...node,
            x: extColX,
            y: tier0Y,
            width: 200,
            height: 100,
          };
          allPositionedNodes[key] = posGroup;
          if (node.id && node.id !== key) allPositionedNodes[node.id] = posGroup;
        }
      }
    }
  }

  // 7. Update root DOMAIN and SYSTEM container boxes
  for (const rootId of ['DOMAIN', 'SYSTEM']) {
    const rootEntry = Object.entries(allPositionedNodes).find(([k, n]) => n && (n.id === rootId || k === rootId));
    if (rootEntry) {
      const [rootKey, rootNode] = rootEntry;
      const placedList = Object.values(allPositionedNodes).filter(n => {
        if (!n || n.id === rootId || n.x === undefined || n.y === undefined) return false;
        if (rootId === 'SYSTEM') {
          // Strictly exclude external actors, external systems group, and perimeter containers
          if (n.id === 'EXT' || n.containerId === 'EXT' || n.parentId === 'EXT' || n.type === 'actor') return false;
          if (n.role === 'perimeter' || perimeterContainerIds.has(n.id) || perimeterContainerIds.has(n.containerId)) return false;
          // Must belong to SYSTEM: core or branch containers, or their components
          return containerIdSet.has(n.id) || n.parentId === 'SYSTEM' || containerIdSet.has(n.containerId);
        }
        return n.isGroup || !n.parentId || n.parentId === rootId;
      });

      if (placedList.length > 0) {
        const minX = Math.min(...placedList.map(n => n.x - (n.width || 140) / 2));
        const maxX = Math.max(...placedList.map(n => n.x + (n.width || 140) / 2));
        const minY = Math.min(...placedList.map(n => n.y - (n.height || 48) / 2));
        const maxY = Math.max(...placedList.map(n => n.y + (n.height || 48) / 2));

        const tier0Containers = macroContainers.filter(c => c.tier === 0 && c.role === 'core');
        const tier0Top = tier0Containers.length > 0
          ? Math.min(...tier0Containers.map(c => c.y - c.height / 2))
          : minY;
        const hasNorthPerimeter = macroContainers.some(c => c.role === 'perimeter' && (c.position === 'north' || c.tier === -1));
        const northHighwayTop = tier0Top - 72; // Legacy fallback when no North perimeter container exists

        const effectiveTop = (rootId === 'SYSTEM' && !hasNorthPerimeter) ? Math.min(minY, northHighwayTop) : minY;
        const top = effectiveTop - CONFIG.containerPaddingY - CONFIG.headerHeight;
        const bottom = maxY + CONFIG.containerPaddingY;
        const left = minX - CONFIG.containerPaddingX;
        const right = maxX + CONFIG.containerPaddingX;

        const posRoot = {
          ...rootNode,
          x: (left + right) / 2,
          y: (top + bottom) / 2,
          width: right - left,
          height: bottom - top,
        };
        allPositionedNodes[rootKey] = posRoot;
        if (rootNode.id && rootNode.id !== rootKey) allPositionedNodes[rootNode.id] = posRoot;
      }
    }
  }

  // 8. Route edges
  const routedEdges = routeMatrixEdges(typedEdges, allPositionedNodes, allPorts);

  // 9. Precompute orthogonal hop paths for all edges
  const dedupRenderPoints = deduplicateTrunksAndTaps(routedEdges);
  const dedupEdges = routedEdges.map(e => {
    const edgeKey = e.id || `${e.start}->${e.end}`;
    const pts = dedupRenderPoints.get(e.id) || dedupRenderPoints.get(edgeKey) || e.points;
    return { id: e.id, start: e.start, end: e.end, points: pts };
  });
  const allVerticalSegments = extractVerticalSegments(dedupEdges);
  for (const edge of routedEdges) {
    if (edge && edge.points) {
      const edgeKey = edge.id || `${edge.start}->${edge.end}`;
      const pts = dedupRenderPoints.get(edge.id) || dedupRenderPoints.get(edgeKey) || edge.points;
      edge.d = buildOrthogonalPathWithHops({ ...edge, points: pts }, allVerticalSegments);
    }
  }

  let returnNodes = allPositionedNodes;
  if (isArray) {
    returnNodes = Object.values(allPositionedNodes);
  } else if (isMap) {
    const nodeMap = new Map(Object.entries(allPositionedNodes));
    for (const [k, v] of Object.entries(allPositionedNodes)) {
      nodeMap[k] = v;
    }
    returnNodes = nodeMap;
  }

  const result = {
    ...data4Layout,
    nodes: returnNodes,
    edges: routedEdges,
  };

  if (typeof globalThis !== 'undefined') globalThis.__lastMatrixLayoutResult = result;
  if (typeof window !== 'undefined') window.__lastMatrixLayoutResult = result;
  const targetObj = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null);
  if (targetObj?.MatrixLayout) {
    targetObj.MatrixLayout.lastLayoutResult = result;
  }

  return result;
}

/**
 * Render matrix layout directly inside Mermaid SVG container.
 */
async function renderMatrixDiagram(data, svg, helpers, options) {
  const g = svg.select('g');

  // 1. Insert markers (arrowheads)
  if (helpers?.insertMarkers) {
    helpers.insertMarkers(g, data.markers, data.type, data.diagramId);
  }

  // 2. Create SVG sub-groups in standard Mermaid order
  const clustersG = g.append('g').attr('class', 'clusters');
  const edgePathsG = g.append('g').attr('class', 'edgePaths');
  const edgeLabelsG = g.append('g').attr('class', 'edgeLabels');
  const nodesG = g.append('g').attr('class', 'nodes');

  // 3. STAGE 2: Measure leaf nodes using helpers.insertNode (Mermaid Layout Contract)
  // Leaf sizes arrive already measured, or if not, are measured once via DOM getBBox()
  // and treated as fixed/read-only inputs by the layout engine.
  const rawNodes = Array.isArray(data.nodes)
    ? data.nodes
    : (data.nodes instanceof Map ? Array.from(data.nodes.values()) : Object.values(data.nodes || {}));

  const leafNodes = rawNodes.filter(n => !n.isGroup);
  const nodeElements = new Map();

  for (const n of leafNodes) {
    if (helpers?.insertNode) {
      try {
        const elem = await helpers.insertNode(nodesG, n, { config: data.config });
        const bbox = elem?.node?.()?.getBBox?.();
        if (bbox && bbox.width > 0 && bbox.height > 0) {
          n.width = bbox.width;
          n.height = bbox.height;
        } else {
          if (!n.width) n.width = 140;
          if (!n.height) n.height = 44;
        }
        if (elem) {
          nodeElements.set(n.id, elem);
        }
      } catch (err) {
        if (!n.width) n.width = 140;
        if (!n.height) n.height = 44;
      }
    } else {
      if (!n.width) n.width = 140;
      if (!n.height) n.height = 44;
    }
  }

  // 3b. Measure Compound LAC Subgraph cluster label heights via Mermaid's cluster renderer
  function applyWrappedClusterLabel(lblNode, maxW = 220) {
    if (!lblNode) return null;
    const fo = typeof lblNode.querySelector === 'function' ? lblNode.querySelector('foreignObject') : null;
    const div = fo && typeof fo.querySelector === 'function' ? fo.querySelector('div') : null;
    if (fo && div && div.style) {
      div.style.setProperty('max-width', `${maxW}px`, 'important');
      div.style.setProperty('width', `${maxW}px`, 'important');
      div.style.setProperty('white-space', 'normal', 'important');
      div.style.setProperty('overflow-wrap', 'break-word', 'important');
      div.style.setProperty('word-break', 'normal', 'important');
      div.style.setProperty('display', 'block', 'important');
      div.style.setProperty('line-height', '1.3', 'important');
      div.style.setProperty('text-align', 'center', 'important');
      if (typeof div.querySelectorAll === 'function') {
        const descendants = div.querySelectorAll('*');
        for (const el of descendants) {
          if (el && el.style) {
            el.style.setProperty('white-space', 'normal', 'important');
            el.style.setProperty('overflow-wrap', 'break-word', 'important');
            el.style.setProperty('word-break', 'normal', 'important');
            if (el.tagName === 'P' || el.tagName === 'p') {
              el.style.setProperty('margin', '0', 'important');
            }
          }
        }
      }
      if (typeof lblNode.querySelectorAll === 'function') {
        const innerGroups = lblNode.querySelectorAll('g');
        for (const ig of innerGroups) {
          if (ig && typeof ig.removeAttribute === 'function') ig.removeAttribute('transform');
        }
      }
      fo.setAttribute('x', '0');
      fo.setAttribute('y', '0');
      fo.setAttribute('width', String(maxW));
      const rectH = typeof div.getBoundingClientRect === 'function' ? div.getBoundingClientRect().height : 0;
      const h = Math.ceil(div.scrollHeight || rectH || 44);
      if (h > 0) fo.setAttribute('height', String(h + 4));
      return { width: maxW, height: h };
    }
    if (typeof lblNode.getBBox === 'function') {
      const lb = lblNode.getBBox();
      if (lb && lb.height > 0) return { width: Math.min(maxW, Math.ceil(lb.width)), height: Math.ceil(lb.height) };
    }
    return null;
  }

  const lacGroupNodes = rawNodes.filter(n =>
    n && n.isGroup && typeof n.parentId === 'string' &&
    (n.parentId.endsWith('_DOMAIN') || n.parentId.endsWith('_REUSE') ||
     n.parentId.endsWith('_CAP_DOM') || n.parentId.endsWith('_CAP_REUSE') ||
     n.parentId.endsWith('_CAP') || n.parentId.endsWith('_CAPS'))
  );
  if (lacGroupNodes.length > 0 && helpers?.insertCluster) {
    const measureG = g.append('g').attr('class', 'temp-cluster-measure').style('visibility', 'hidden');
    const measureDom = typeof measureG.node === 'function' ? measureG.node() : null;
    try {
      for (const n of lacGroupNodes) {
        try {
          const probe = { ...n, x: 0, y: 0, width: 248, height: 140 };
          const cElem = await helpers.insertCluster(measureG, probe);
          const lblNode = (cElem && typeof cElem.select === 'function' ? cElem.select('.cluster-label').node() : null) ||
                          (measureDom && typeof measureDom.querySelector === 'function' ? measureDom.querySelector('.cluster-label') : null) ||
                          measureG.select('.cluster-label').node();
          const metrics = applyWrappedClusterLabel(lblNode, 220);
          if (metrics && metrics.height > 0) {
            n.measuredHeaderHeight = Math.ceil(metrics.height) + 18;
            n.measuredHeaderWidth = Math.min(220, Math.ceil(metrics.width));
          }
          measureG.selectAll('*').remove();
        } catch (err) {}
      }
    } finally {
      measureG.remove();
    }
  }

  // 4. STAGE 3: Run Matrix Layout Adapter (pure geometry)
  const layoutResult = runMatrixLayout(data);

  const positionedNodes = Array.isArray(layoutResult.nodes)
    ? layoutResult.nodes
    : (layoutResult.nodes instanceof Map ? Array.from(layoutResult.nodes.values()) : Object.values(layoutResult.nodes || {}));

  const nodeMap = new Map(positionedNodes.map(n => [n.id, n]));

  // 5. Paint clusters (containers, compartments, and LAC subgraphs) in strict outer-to-inner nesting order
  function getClusterDepth(node) {
    let depth = 0;
    let curr = node?.parentId;
    const seen = new Set();
    while (curr && !seen.has(curr)) {
      seen.add(curr);
      depth++;
      curr = nodeMap.get(curr)?.parentId;
    }
    return depth;
  }
  const clusterNodesToPaint = positionedNodes
    .filter(n => n.isGroup && !nodeElements.has(n.id) && Number.isFinite(n.x) && Number.isFinite(n.y))
    .sort((a, b) => getClusterDepth(a) - getClusterDepth(b));

  for (const n of clusterNodesToPaint) {
    const origW = n.width;
    const origH = n.height;
    const origX = n.x;
    const origY = n.y;
    const cgDom = typeof clustersG.node === 'function' ? clustersG.node() : null;
    const prevChildCount = cgDom && cgDom.children ? cgDom.children.length : 0;
    try {
      const cElem = await helpers?.insertCluster?.(clustersG, n);
      // Restore packGrid/computeGridPorts geometry if Mermaid insertCluster mutated n in-place
      if (Number.isFinite(origW)) n.width = origW;
      if (Number.isFinite(origH)) n.height = origH;
      if (Number.isFinite(origX)) n.x = origX;
      if (Number.isFinite(origY)) n.y = origY;
      if (n.isLacSubgraph) {
        let cDom = (cgDom && cgDom.children && cgDom.children.length > prevChildCount)
          ? cgDom.children[cgDom.children.length - 1]
          : null;
        if (!cDom && cElem) {
          const rawElem = typeof cElem.node === 'function' ? cElem.node() : (cElem.nodeType ? cElem : null);
          cDom = (rawElem && typeof rawElem.closest === 'function' && (!rawElem.classList || !rawElem.classList.contains('cluster')))
            ? (rawElem.closest('.cluster') || rawElem)
            : rawElem;
        }
        if (!cDom && cgDom && typeof cgDom.querySelector === 'function') {
          const domIdSel = n.domId ? `[id="${n.domId}"], ` : '';
          cDom = cgDom.querySelector(`${domIdSel}[id="${n.id}"], [id$="-${n.id}"], [data-id="${n.id}"]`);
        }
        if (cDom && typeof cDom.setAttribute === 'function') {
          cDom.setAttribute('data-lac-subgraph', 'true');
        } else if (cElem && typeof cElem.attr === 'function') {
          cElem.attr('data-lac-subgraph', 'true');
        }
        const rawTransform = (cDom && typeof cDom.getAttribute === 'function' ? cDom.getAttribute('transform') : null) ||
                             (cElem && typeof cElem.attr === 'function' ? cElem.attr('transform') : '') || '';
        const hasGroupTransform = /translate\s*\(/i.test(rawTransform);
        const baseX = hasGroupTransform ? 0 : n.x;
        const baseY = hasGroupTransform ? 0 : n.y;
        const rectDoms = cDom && typeof cDom.querySelectorAll === 'function' ? Array.from(cDom.querySelectorAll('rect')) : [];
        if (rectDoms.length > 0) {
          for (const rectDom of rectDoms) {
            rectDom.setAttribute('x', String(baseX - n.width / 2));
            rectDom.setAttribute('y', String(baseY - n.height / 2));
            rectDom.setAttribute('width', String(n.width));
            rectDom.setAttribute('height', String(n.height));
          }
        } else if (cElem && typeof cElem.select === 'function') {
          const rSel = cElem.select('rect');
          if (rSel && typeof rSel.attr === 'function') {
            rSel.attr('x', baseX - n.width / 2)
                .attr('y', baseY - n.height / 2)
                .attr('width', n.width)
                .attr('height', n.height);
          }
        }
        const lblNode = (cDom && typeof cDom.querySelector === 'function' ? cDom.querySelector('.cluster-label') : null) ||
                        (cElem && typeof cElem.select === 'function' ? cElem.select('.cluster-label').node() : null) ||
                        (cgDom && typeof cgDom.querySelector === 'function' ? cgDom.querySelector(`[id="${n.domId || n.id}"] .cluster-label, [id$="-${n.id}"] .cluster-label`) : null);
        if (lblNode) {
          const maxW = Math.min(220, Math.max(180, Math.floor((n.width || 248) - 24)));
          applyWrappedClusterLabel(lblNode, maxW);
          if (typeof lblNode.setAttribute === 'function') {
            lblNode.setAttribute('transform', `translate(${baseX - maxW / 2}, ${baseY - n.height / 2 + 8})`);
          }
        }
      }
    } catch (err) {}
  }

  // 6. Paint / position leaf nodes & collapsed container nodes: translate already-inserted node elements!
  for (const n of positionedNodes) {
    if (Number.isFinite(n.x) && Number.isFinite(n.y)) {
      const elem = nodeElements.get(n.id);
      if (elem && typeof elem.attr === 'function') {
        elem.attr('transform', `translate(${n.x}, ${n.y})`);
      } else if (!n.isGroup && helpers?.insertNode) {
        try {
          const newElem = await helpers.insertNode(nodesG, n, { config: data.config });
          if (newElem && typeof newElem.attr === 'function') {
            newElem.attr('transform', `translate(${n.x}, ${n.y})`);
          }
        } catch (err) {}
      }
    }
  }

  // 7. Paint edges
  const clusterDb = new Map();
  for (const e of layoutResult.edges || []) {
    if (
      e.stroke === 'none' ||
      e.isLayoutOnly ||
      e.type === 'invisible' ||
      e.strokeType === 'invisible' ||
      e.classes?.includes('invisible')
    ) {
      continue;
    }
    if (e.points && e.points.length >= 2) {
      const srcNode = nodeMap.get(e.start);
      const dstNode = nodeMap.get(e.end);
      try {
        await helpers?.insertEdge?.(
          edgePathsG,
          e,
          clusterDb,
          data.type,
          srcNode,
          dstNode,
          data.diagramId,
          true // skipIntersect
        );
      } catch (err) {}
    }
  }

  // 8. Compute total bounding box and set viewBox
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of positionedNodes) {
    if (Number.isFinite(n.x) && Number.isFinite(n.y)) {
      const hw = (n.width || 140) / 2;
      const hh = (n.height || 44) / 2;
      minX = Math.min(minX, n.x - hw);
      minY = Math.min(minY, n.y - hh);
      maxX = Math.max(maxX, n.x + hw);
      maxY = Math.max(maxY, n.y + hh);
    }
  }

  if (minX !== Infinity) {
    const pad = 40;
    const w = maxX - minX + pad * 2;
    const h = maxY - minY + pad * 2;
    svg.attr('viewBox', `${minX - pad} ${minY - pad} ${w} ${h}`)
       .attr('width', '100%')
       .attr('height', '100%');
  }

  const svgNode = typeof svg.node === 'function' ? svg.node() : svg;
  if (svgNode) {
    applyOrthogonalHops(svgNode, layoutResult);
  }

  return layoutResult;
}

/**
 * Elastic Corridor Lane Manager
 * Packs 1D intervals onto parallel tracks using greedy interval scheduling,
 * respecting confluence groups (forks/merges) and centering tracks elastically.
 */
class CorridorLaneManager {
  constructor({ direction = 'horizontal', name = 'unnamed' } = {}) {
    this.direction = direction; // 'horizontal' (lanes along Y) or 'vertical' (lanes along X)
    this.name = name;
    this.segments = new Map(); // id -> segment
    this.trackAssignments = new Map(); // id -> trackIndex
    this.trackCount = 0;
    this.resolvedPitch = 16;
  }

  registerSegment({ id, start, end, srcId = null, dstId = null, isFork = false, isMerge = false, edgeType = null, entryDir = 0, exitDir = 0 }) {
    if (!id || !Number.isFinite(start) || !Number.isFinite(end)) return;
    const minCoord = Math.min(start, end);
    const maxCoord = Math.max(start, end);
    this.segments.set(id, {
      id,
      start,
      end,
      minCoord,
      maxCoord,
      srcId,
      dstId,
      isFork: Boolean(isFork && srcId),
      isMerge: Boolean(isMerge && dstId),
      edgeType,
      entryDir,
      exitDir,
    });
  }

  solveTracks({ minPitch = 14, defaultPitch = 16, longitudinalGap = 16 } = {}) {
    this.trackAssignments.clear();
    const segList = Array.from(this.segments.values());
    if (segList.length === 0) {
      this.trackCount = 0;
      this.resolvedPitch = Math.max(minPitch, defaultPitch);
      return;
    }

    // 1. Group segments by Confluence Keys
    // Segments that legitimately share a fork (same srcId) or merge (same dstId)
    // Cross-type confluence is strictly banned: must share identical edgeType!
    // When both isFork and isMerge are set, bundle by whichever degree is larger (preferring merge when mDeg > fDeg).
    const forkCounts = new Map();
    const mergeCounts = new Map();
    for (const seg of segList) {
      if (seg.isFork && seg.srcId) {
        const fk = `${seg.edgeType || ''}::${seg.srcId}`;
        forkCounts.set(fk, (forkCounts.get(fk) || 0) + 1);
      }
      if (seg.isMerge && seg.dstId) {
        const mk = `${seg.edgeType || ''}::${seg.dstId}`;
        mergeCounts.set(mk, (mergeCounts.get(mk) || 0) + 1);
      }
    }

    const confluenceGroups = [];
    const visited = new Set();

    for (const seg of segList) {
      if (visited.has(seg.id)) continue;
      const group = [seg];
      visited.add(seg.id);

      const fk = seg.isFork && seg.srcId ? `${seg.edgeType || ''}::${seg.srcId}` : null;
      const mk = seg.isMerge && seg.dstId ? `${seg.edgeType || ''}::${seg.dstId}` : null;
      const fDeg = fk ? (forkCounts.get(fk) || 0) : 0;
      const mDeg = mk ? (mergeCounts.get(mk) || 0) : 0;
      const useMerge = Boolean(seg.isMerge && (!seg.isFork || mDeg > fDeg));

      if (useMerge) {
        for (const other of segList) {
          if (!visited.has(other.id) && other.isMerge && other.dstId === seg.dstId && other.edgeType === seg.edgeType) {
            const oFk = other.isFork && other.srcId ? `${other.edgeType || ''}::${other.srcId}` : null;
            const oFDeg = oFk ? (forkCounts.get(oFk) || 0) : 0;
            if (!other.isFork || mDeg >= oFDeg) {
              group.push(other);
              visited.add(other.id);
            }
          }
        }
      } else if (seg.isFork) {
        for (const other of segList) {
          if (!visited.has(other.id) && other.isFork && other.srcId === seg.srcId && other.edgeType === seg.edgeType) {
            const oMk = other.isMerge && other.dstId ? `${other.edgeType || ''}::${other.dstId}` : null;
            const oMDeg = oMk ? (mergeCounts.get(oMk) || 0) : 0;
            if (!other.isMerge || fDeg >= oMDeg) {
              group.push(other);
              visited.add(other.id);
            }
          }
        }
      }
      confluenceGroups.push(group);
    }

    // Compute bounding interval and topological entry/exit class for each confluence group
    const bundleList = confluenceGroups.map(group => {
      const minCoord = Math.min(...group.map(s => s.minCoord));
      const maxCoord = Math.max(...group.map(s => s.maxCoord));
      const rep = group[0];
      const entryDir = rep.entryDir || 0;
      const exitDir = rep.exitDir || 0;
      // Classify topological shape:
      // -1: U-turn on the negative (North/West) side (entryDir === -1 && exitDir === -1)
      //  0: Z-turn / neutral (entryDir !== exitDir or unspecified)
      // +1: U-turn on the positive (South/East) side (entryDir === 1 && exitDir === 1)
      let shapeClass = 0;
      if (entryDir === -1 && exitDir === -1) shapeClass = -1;
      else if (entryDir === 1 && exitDir === 1) shapeClass = 1;
      else if (exitDir === -1) shapeClass = -1;
      else if (exitDir === 1) shapeClass = 1;
      const flowDir = Math.sign((rep.end ?? maxCoord) - (rep.start ?? minCoord));
      return { group, minCoord, maxCoord, span: maxCoord - minCoord, shapeClass, entryDir, exitDir, flowDir };
    });

    // 2. Topological Sweep-Line Nesting Sort:
    // - Negative-side U-turns first (smallest span on innermost track)
    // - Z-turns ordered so parallel step-ups/step-downs nest without crossing:
    //   When entering from negative side (-1) and exiting positive side (+1) while flowing negative (end < start),
    //   sort by maxCoord ascending (higher entry gets smaller track index on the negative/West side).
    // - Positive-side U-turns last (largest span first so smallest span sits outermost on positive side)
    bundleList.sort((a, b) => {
      if (a.shapeClass !== b.shapeClass) return a.shapeClass - b.shapeClass;
      if (a.shapeClass === -1) {
        return a.span - b.span || a.minCoord - b.minCoord;
      }
      if (a.shapeClass === 1) {
        return b.span - a.span || a.minCoord - b.minCoord;
      }
      if (a.entryDir === -1 && a.exitDir === 1 && b.entryDir === -1 && b.exitDir === 1) {
        if (a.flowDir < 0 && b.flowDir < 0) {
          return b.minCoord - a.minCoord || a.maxCoord - b.maxCoord;
        }
        if (a.flowDir > 0 && b.flowDir > 0) {
          return a.maxCoord - b.maxCoord || b.minCoord - a.minCoord;
        }
      }
      return a.minCoord - b.minCoord || a.maxCoord - b.maxCoord;
    });

    // 3. Greedy 1D Interval Packing into Tracks
    const tracks = []; // trackIndex -> [{ minCoord, maxCoord }]

    for (const bundle of bundleList) {
      let placedTrack = -1;
      for (let t = 0; t < tracks.length; t++) {
        const intervals = tracks[t];
        const collides = intervals.some(inv => {
          return !(bundle.maxCoord + longitudinalGap <= inv.minCoord || bundle.minCoord - longitudinalGap >= inv.maxCoord);
        });
        if (!collides) {
          intervals.push({ minCoord: bundle.minCoord, maxCoord: bundle.maxCoord });
          placedTrack = t;
          break;
        }
      }

      if (placedTrack === -1) {
        placedTrack = tracks.length;
        tracks.push([{ minCoord: bundle.minCoord, maxCoord: bundle.maxCoord }]);
      }

      // Assign all segments in the confluence group to this track
      for (const seg of bundle.group) {
        this.trackAssignments.set(seg.id, placedTrack);
      }
    }

    this.trackCount = tracks.length;
    this.resolvedPitch = Math.max(minPitch, defaultPitch);
  }

  getTrackCount() {
    return this.trackCount;
  }

  getTrackIndex(segmentId) {
    return this.trackAssignments.has(segmentId) ? this.trackAssignments.get(segmentId) : 0;
  }

  getCoordinate(segmentId, corridorCenter, { minPitch = 14, defaultPitch = null } = {}) {
    if (!this.trackAssignments.has(segmentId) || this.trackCount <= 1) {
      return corridorCenter;
    }

    const basePitch = defaultPitch !== null ? defaultPitch : this.resolvedPitch;
    const pitch = Math.max(minPitch, basePitch);
    const k = this.trackAssignments.get(segmentId);
    const K = this.trackCount;

    // Elastic centering formula:
    // Coord(k) = corridorCenter - ((K - 1) * pitch) / 2 + k * pitch
    return corridorCenter - ((K - 1) * pitch) / 2 + k * pitch;
  }
}

/**
 * Extracts vertical line segments from a list of routed edges.
 * Also records junction coordinates on each segment where other edges tap in.
 */
function extractVerticalSegments(edges = [], allEdges = edges) {
  const verticalSegments = [];
  const edgeList = Array.isArray(edges) ? edges : [];
  const junctionSourceEdges = Array.isArray(allEdges) && allEdges.length > 0 ? allEdges : edgeList;

  for (const edge of edgeList) {
    if (!edge || !edge.points || edge.points.length < 2) continue;
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    for (let i = 0; i < edge.points.length - 1; i++) {
      const p1 = edge.points[i];
      const p2 = edge.points[i + 1];
      if (Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p1.y - p2.y) >= 4) {
        const vs = {
          edgeId: edgeKey,
          x: p1.x,
          minY: Math.min(p1.y, p2.y),
          maxY: Math.max(p1.y, p2.y),
          junctions: new Set(),
        };
        for (const otherEdge of junctionSourceEdges) {
          if (!otherEdge || !otherEdge.points) continue;
          for (const pt of otherEdge.points) {
            if (Math.abs(pt.x - vs.x) < 1 && pt.y >= vs.minY - 1 && pt.y <= vs.maxY + 1) {
              vs.junctions.add(Math.round(pt.y));
            }
          }
        }
        verticalSegments.push(vs);
      }
    }
  }
  const cornerZones = [];
  for (const edge of edgeList) {
    if (!edge || !edge.points || edge.points.length < 3) continue;
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = edge.points;
    for (let i = 0; i < pts.length - 2; i++) {
      const pPrev = pts[i];
      const pCurr = pts[i + 1];
      const pNext = pts[i + 2];
      const lenIn = Math.hypot(pCurr.x - pPrev.x, pCurr.y - pPrev.y);
      const lenOut = Math.hypot(pNext.x - pCurr.x, pNext.y - pCurr.y);
      if (lenIn >= 4 && lenOut >= 4) {
        cornerZones.push({
          edgeId: edgeKey,
          x: pCurr.x,
          y: pCurr.y,
          maxR: Math.min(lenIn / 2, lenOut / 2),
        });
      }
    }
  }
  verticalSegments.cornerZones = cornerZones;
  return verticalSegments;
}

/**
 * Collapses consecutive collinear points along the same horizontal or vertical line.
 */
function collapseCollinearPoints(points) {
  if (!points || points.length <= 2) return points ? [...points] : [];
  const res = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = res[res.length - 1];
    const curr = points[i];
    const next = points[i + 1];
    const isVert = Math.abs(prev.x - curr.x) < 0.5 && Math.abs(curr.x - next.x) < 0.5;
    const isHoriz = Math.abs(prev.y - curr.y) < 0.5 && Math.abs(curr.y - next.y) < 0.5;
    if (!isVert && !isHoriz) {
      res.push(curr);
    }
  }
  res.push(points[points.length - 1]);
  return res;
}

/**
 * Deduplicates shared vertical departure stems, horizontal trunks, and arrival drops into a trunk-and-tap bus network.
 * Avoids stroke-dasharray collisions, duplicate bridge hops, and the optical illusion of solid black lines.
 */
function deduplicateTrunksAndTaps(edges = []) {
  const edgeList = Array.isArray(edges) ? edges : [];
  const renderPoints = new Map();
  for (const edge of edgeList) {
    if (edge && edge.points && edge.points.length >= 2) {
      const collapsed = collapseCollinearPoints(edge.points);
      if (edge.id) renderPoints.set(edge.id, collapsed.map(p => ({ ...p })));
      if (edge.start && edge.end) renderPoints.set(`${edge.start}->${edge.end}`, collapsed.map(p => ({ ...p })));
    }
  }

  const getEdgeStyleClass = (edge) => {
    if (!edge) return 'default';
    if (edge.pattern === 'dotted') return 'dashed';
    if (edge.pattern === 'normal') return 'solid';
    if (edge.isNonDirectional || edge.type === 'capability_use' || edge.type === 'uses') return 'dashed';
    if (edge.type === 'external' || edge.type === 'data') return 'dashed';
    if (edge.type === 'primary' || edge.type === 'intra_process') return 'solid';
    return edge.type || 'dir';
  };

  // 1. Group departure trunks by (startNode, roundedTrunkY, dirY, styleClass) and horizontal departure stems
  const departureGroups = new Map();
  const verticalStemGroups = new Map();
  const horizDepartureGroups = new Map();
  const horizontalStemGroups = new Map();
  for (const edge of edgeList) {
    if (!edge) continue;
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = renderPoints.get(edgeKey);
    if (!pts || pts.length < 3) continue;
    const p0 = pts[0];
    const p1 = pts[1];
    const p2 = pts[2];
    const styleClass = getEdgeStyleClass(edge);
    // Vertical departure stem (p0 -> p1) followed by horizontal trunk (p1 -> p2)
    if (Math.abs(p0.x - p1.x) < 0.5 && Math.abs(p1.y - p2.y) < 0.5 && Math.abs(p0.y - p1.y) >= 4) {
      const dirY = p1.y > p0.y ? 'down' : 'up';
      const trunkY = Math.round(p1.y);
      const key = `${edge.start}_${Math.round(p0.x)}_${trunkY}_${dirY}_${styleClass}`;
      const entry = {
        edgeKey,
        startX: p0.x,
        startY: p0.y,
        trunkY: p1.y,
        stemLen: Math.abs(p1.y - p0.y),
        targetX: p2.x,
        dirX: p2.x < p0.x ? 'left' : (p2.x > p0.x ? 'right' : 'center'),
        span: Math.abs(p2.x - p0.x),
        nextLegLen: pts.length >= 4 ? Math.hypot(pts[3].x - p2.x, pts[3].y - p2.y) : 0,
      };
      if (!departureGroups.has(key)) departureGroups.set(key, []);
      departureGroups.get(key).push(entry);

      const vKey = `${edge.start}_${Math.round(p0.x)}_${dirY}_${styleClass}`;
      if (!verticalStemGroups.has(vKey)) verticalStemGroups.set(vKey, []);
      verticalStemGroups.get(vKey).push(entry);
    } else if (Math.abs(p0.y - p1.y) < 0.5 && Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p0.x - p1.x) >= 4) {
      // Horizontal departure stem (p0 -> p1) followed by vertical trunk (p1 -> p2)
      const dirX = p1.x > p0.x ? 'right' : 'left';
      const trunkX = Math.round(p1.x);
      const hKey = `${edge.start}_${Math.round(p0.y)}_${trunkX}_${dirX}_${styleClass}`;
      const hEntry = {
        edgeKey,
        startX: p0.x,
        startY: p0.y,
        turnX: p1.x,
        stemLen: Math.abs(p1.x - p0.x),
        targetY: p2.y,
        dirY: p2.y < p0.y ? 'up' : (p2.y > p0.y ? 'down' : 'center'),
        span: Math.abs(p2.y - p0.y),
        nextLegLen: pts.length >= 4 ? Math.hypot(pts[3].x - p2.x, pts[3].y - p2.y) : 0,
      };
      if (!horizDepartureGroups.has(hKey)) horizDepartureGroups.set(hKey, []);
      horizDepartureGroups.get(hKey).push(hEntry);

      const hsKey = `${edge.start}_${Math.round(p0.y)}_${dirX}_${styleClass}`;
      if (!horizontalStemGroups.has(hsKey)) horizontalStemGroups.set(hsKey, []);
      horizontalStemGroups.get(hsKey).push(hEntry);
    }
  }

  for (const group of departureGroups.values()) {
    if (group.length <= 1) continue;
    const bySpanThenNext = (a, b) => (b.span - a.span) || ((b.nextLegLen || 0) - (a.nextLegLen || 0));
    const leftEdges = group.filter(e => e.dirX === 'left').sort(bySpanThenNext);
    const rightEdges = group.filter(e => e.dirX === 'right').sort(bySpanThenNext);
    const centerEdges = group.filter(e => e.dirX === 'center');

    // Overall carrier that keeps the vertical departure stem: edge with longest span overall
    const stemCarrier = group.slice().sort(bySpanThenNext)[0].edgeKey;

    const leftCarrierKey = leftEdges.length > 0 ? leftEdges[0].edgeKey : null;
    for (const e of leftEdges) {
      const pts = renderPoints.get(e.edgeKey);
      if (!pts || pts.length < 3) continue;
      if (e.edgeKey === stemCarrier) {
        // Master carrier: keeps stem and left trunk
        continue;
      } else if (e.edgeKey === leftCarrierKey) {
        // Left carrier (when stem carrier went right): keeps left trunk from stem junction
        pts.shift(); // remove p0 (stem), starts at p1 (junction on trunk)
      } else {
        // Crisp 90-degree T-tap directly at (p2.x, p1.y) on the straight carrier trunk (zero overlapping stroke-dasharray)
        if (pts.length >= 4) {
          pts.splice(0, 2);
        } else {
          pts.shift();
        }
      }
    }

    const rightCarrierKey = rightEdges.length > 0 ? rightEdges[0].edgeKey : null;
    for (const e of rightEdges) {
      const pts = renderPoints.get(e.edgeKey);
      if (!pts || pts.length < 3) continue;
      if (e.edgeKey === stemCarrier) {
        // Master carrier: keeps stem and right trunk
        continue;
      } else if (e.edgeKey === rightCarrierKey) {
        // Right carrier (when stem carrier went left): keeps right trunk from stem junction
        pts.shift(); // remove p0 (stem), starts at p1 (junction on trunk)
      } else {
        // Crisp 90-degree T-tap directly at (p2.x, p1.y) on the straight carrier trunk (zero overlapping stroke-dasharray)
        if (pts.length >= 4) {
          pts.splice(0, 2);
        } else {
          pts.shift();
        }
      }
    }

    for (const e of centerEdges) {
      if (e.edgeKey !== stemCarrier) {
        const pts = renderPoints.get(e.edgeKey);
        if (pts && pts.length >= 4) pts.splice(0, 2);
        else if (pts && pts.length >= 3) pts.shift();
      }
    }
  }

  // Deduplicate vertical departure stems that share (startNode, p0.x, dirY, styleClass) across different trunkY tracks
  for (const vGroup of verticalStemGroups.values()) {
    if (vGroup.length <= 1) continue;
    const sorted = vGroup.slice().sort((a, b) => b.stemLen - a.stemLen);
    const master = sorted[0];
    const minMasterY = Math.min(master.startY, master.trunkY);
    const maxMasterY = Math.max(master.startY, master.trunkY);
    for (let i = 1; i < sorted.length; i++) {
      const e = sorted[i];
      const pts = renderPoints.get(e.edgeKey);
      if (!pts || pts.length < 3) continue;
      // Only shift if p0 is still the original departure point and trunkY lies strictly along master's straight vertical stem (>= 12px from master's corner)
      if (
        Math.abs(pts[0].x - e.startX) < 0.5 &&
        Math.abs(pts[0].y - e.startY) < 0.5 &&
        e.trunkY >= minMasterY - 0.5 &&
        e.trunkY <= maxMasterY + 0.5 &&
        Math.abs(e.trunkY - master.trunkY) >= 12
      ) {
        pts.shift();
      }
    }
  }

  for (const hGroup of horizDepartureGroups.values()) {
    if (hGroup.length <= 1) continue;
    const upEdges = hGroup.filter(e => e.dirY === 'up').sort((a, b) => b.span - a.span);
    const downEdges = hGroup.filter(e => e.dirY === 'down').sort((a, b) => b.span - a.span);
    const centerEdges = hGroup.filter(e => e.dirY === 'center');
    const stemCarrier = hGroup.slice().sort((a, b) => b.span - a.span)[0].edgeKey;

    const handleSide = (sideEdges) => {
      const sideCarrierKey = sideEdges.length > 0 ? sideEdges[0].edgeKey : null;
      for (const e of sideEdges) {
        const pts = renderPoints.get(e.edgeKey);
        if (!pts || pts.length < 3) continue;
        if (e.edgeKey === stemCarrier) continue;
        if (e.edgeKey === sideCarrierKey) {
          pts.shift();
        } else if (pts.length >= 4) {
          pts.splice(0, 2);
        } else {
          pts.shift();
        }
      }
    };
    handleSide(upEdges);
    handleSide(downEdges);
    for (const e of centerEdges) {
      if (e.edgeKey !== stemCarrier) {
        const pts = renderPoints.get(e.edgeKey);
        if (pts && pts.length >= 4) pts.splice(0, 2);
        else if (pts && pts.length >= 3) pts.shift();
      }
    }
  }

  // Deduplicate horizontal departure stems that share (startNode, p0.y, dirX, styleClass) across different turnX tracks
  for (const hGroup of horizontalStemGroups.values()) {
    if (hGroup.length <= 1) continue;
    const sorted = hGroup.slice().sort((a, b) => b.stemLen - a.stemLen);
    const master = sorted[0];
    const minMasterX = Math.min(master.startX, master.turnX);
    const maxMasterX = Math.max(master.startX, master.turnX);
    for (let i = 1; i < sorted.length; i++) {
      const e = sorted[i];
      const pts = renderPoints.get(e.edgeKey);
      if (!pts || pts.length < 3) continue;
      if (
        Math.abs(pts[0].x - e.startX) < 0.5 &&
        Math.abs(pts[0].y - e.startY) < 0.5 &&
        e.turnX >= minMasterX - 0.5 &&
        e.turnX <= maxMasterX + 0.5 &&
        Math.abs(e.turnX - master.turnX) >= 12
      ) {
        pts.shift();
      }
    }
  }

  // 1c. Multi-hop shared trunk subsumption: if an edge's first segment (after earlier trunk trims) lies along a carrier's interior segment continuing >= 12px past p1, tap cleanly at p1
  for (const edge of edgeList) {
    if (!edge) continue;
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = renderPoints.get(edgeKey);
    if (!pts || pts.length < 3) continue;
    const styleClass = getEdgeStyleClass(edge);
    const p0 = pts[0], p1 = pts[1];
    const isVertFirst = Math.abs(p0.x - p1.x) < 0.5 && Math.abs(p0.y - p1.y) >= 4;
    const isHorizFirst = Math.abs(p0.y - p1.y) < 0.5 && Math.abs(p0.x - p1.x) >= 4;
    if (!isVertFirst && !isHorizFirst) continue;
    let subsumed = false;
    for (const other of edgeList) {
      if (!other || other === edge) continue;
      if (getEdgeStyleClass(other) !== styleClass) continue;
      const oKey = other.id || `${other.start}->${other.end}`;
      if (oKey === edgeKey) continue;
      const oPts = renderPoints.get(oKey);
      if (!oPts || oPts.length < 2) continue;
      for (let k = 0; k < oPts.length - 1; k++) {
        const a = oPts[k], b = oPts[k + 1];
        if (isVertFirst && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.x - p0.x) < 0.5) {
          const minY = Math.min(a.y, b.y), maxY = Math.max(a.y, b.y);
          if (p0.y >= minY - 0.5 && p0.y <= maxY + 0.5 && p1.y >= minY - 0.5 && p1.y <= maxY + 0.5) {
            const d0 = Math.abs(p0.y - p1.y);
            const pastEnd = (p1.y > p0.y ? maxY - p1.y : p1.y - minY);
            if (d0 >= 4 && pastEnd >= 12) {
              pts.shift();
              subsumed = true;
              break;
            }
          }
        } else if (isHorizFirst && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.y - p0.y) < 0.5) {
          const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
          if (p0.x >= minX - 0.5 && p0.x <= maxX + 0.5 && p1.x >= minX - 0.5 && p1.x <= maxX + 0.5) {
            const d0 = Math.abs(p0.x - p1.x);
            const pastEnd = (p1.x > p0.x ? maxX - p1.x : p1.x - minX);
            if (d0 >= 4 && pastEnd >= 12) {
              pts.shift();
              subsumed = true;
              break;
            }
          }
        }
      }
      if (subsumed) break;
    }
  }

  // 2. Group arrival merges by (endNode, pLast.x, roundedTrunkY, dirY)
  // Strictly scoped to non-directional capability buses so directed edges keep their terminal arrowheads!
  // Inside each group, leftEdges and rightEdges are evaluated separately for horizontal trunk tapping,
  // while sharing a single final vertical drop on dropCarrier (zero vertical double-stroke).
  const arrivalGroups = new Map();
  for (const edge of edgeList) {
    if (!edge) continue;
    if (!edge.isNonDirectional && edge.type !== 'capability_use' && edge.type !== 'uses') {
      continue;
    }
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = renderPoints.get(edgeKey);
    if (!pts || pts.length < 3) continue;
    const N = pts.length;
    const pLast = pts[N - 1];
    const pPrev = pts[N - 2];
    const pAnte = pts[N - 3];
    // Horizontal run (pAnte -> pPrev) followed by vertical drop (pPrev -> pLast)
    if (Math.abs(pLast.x - pPrev.x) < 0.5 && Math.abs(pPrev.y - pAnte.y) < 0.5 && Math.abs(pLast.y - pPrev.y) >= 4) {
      const dirY = pLast.y > pPrev.y ? 'down' : 'up';
      const dirX = pAnte.x < pPrev.x ? 'left' : (pAnte.x > pPrev.x ? 'right' : 'center');
      const trunkY = Math.round(pPrev.y);
      const key = `${edge.end}_${Math.round(pLast.x)}_${trunkY}_${dirY}`;
      if (!arrivalGroups.has(key)) arrivalGroups.set(key, []);

      const pPreAnte = N >= 4 ? pts[N - 4] : null;
      const hasAisleStem = Boolean(pPreAnte && Math.abs(pAnte.x - pPreAnte.x) < 0.5 && Math.abs(pAnte.y - pPreAnte.y) >= 4);
      const aisleSpan = hasAisleStem ? Math.abs(pAnte.y - pPreAnte.y) : 0;
      const horizSpan = Math.abs(pPrev.x - pAnte.x);
      const totalSpan = horizSpan + aisleSpan;

      arrivalGroups.get(key).push({
        edgeKey,
        endX: pPrev.x,
        entryX: pAnte.x,
        trunkY: pPrev.y,
        interRowY: pPreAnte ? pPreAnte.y : pAnte.y,
        dirY,
        dirX,
        span: horizSpan,
        aisleSpan,
        totalSpan,
        hasAisleStem,
      });
    }
  }

  for (const group of arrivalGroups.values()) {
    if (group.length <= 1) continue;
    const leftEdges = group.filter(e => e.dirX === 'left').sort((a, b) => b.totalSpan - a.totalSpan);
    const rightEdges = group.filter(e => e.dirX === 'right').sort((a, b) => b.totalSpan - a.totalSpan);
    const centerEdges = group.filter(e => e.dirX === 'center').sort((a, b) => b.totalSpan - a.totalSpan);
    const dropCarrierEntry = group.slice().sort((a, b) => b.totalSpan - a.totalSpan)[0];
    const dropCarrier = dropCarrierEntry.edgeKey;

    function processSideArrivals(sideEdges) {
      if (sideEdges.length === 0) return;
      const sideCarrier = sideEdges[0];
      for (const e of sideEdges) {
        const pts = renderPoints.get(e.edgeKey);
        if (!pts || pts.length < 3) continue;
        if (e.edgeKey === dropCarrier) {
          continue;
        }
        if (e.edgeKey === sideCarrier.edgeKey) {
          // Opposite-side carrier: keep horizontal trunk to junction, pop redundant final drop
          pts.pop();
          continue;
        }
        const activeCarrier = (dropCarrierEntry.dirX === e.dirX) ? dropCarrierEntry : sideCarrier;
        const sharesAisle = e.hasAisleStem && activeCarrier.hasAisleStem && Math.abs(e.entryX - activeCarrier.entryX) < 1;
        if (sharesAisle && pts.length >= 4) {
          const minStemY = Math.min(activeCarrier.interRowY, activeCarrier.trunkY);
          const maxStemY = Math.max(activeCarrier.interRowY, activeCarrier.trunkY);
          const isWithinStem = e.interRowY >= minStemY - 0.5 && e.interRowY <= maxStemY + 0.5;
          const clearsCornerFillet = Math.abs(e.interRowY - activeCarrier.trunkY) >= 12;
          if (isWithinStem && clearsCornerFillet) {
            pts.splice(pts.length - 3, 3);
          }
        } else if (activeCarrier.span >= e.span + 12) {
          pts.splice(pts.length - 2, 2);
        } else if (Math.abs(activeCarrier.span - e.span) < 1 && activeCarrier.span >= 12) {
          pts.pop();
        }
      }
    }

    processSideArrivals(leftEdges);
    processSideArrivals(rightEdges);

    for (const e of centerEdges) {
      if (e.edgeKey !== dropCarrier) {
        const pts = renderPoints.get(e.edgeKey);
        if (pts && pts.length >= 3) pts.splice(pts.length - 2, 2);
      }
    }
  }

  // 3. Direct collinear horizontal entries into same end node (only for non-directional edges)
  // Merge along the straight vertical aisle trunk (>= 12px away from dst.y corner fillet) rather than popping pLast at the rounded corner!
  const directHorizMerges = new Map();
  for (const edge of edgeList) {
    if (!edge) continue;
    if (!edge.isNonDirectional && edge.type !== 'capability_use' && edge.type !== 'uses') {
      continue;
    }
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = renderPoints.get(edgeKey);
    if (!pts || pts.length < 2) continue;
    const N = pts.length;
    const pLast = pts[N - 1];
    const pPrev = pts[N - 2];
    const pAnte = N >= 3 ? pts[N - 3] : null;
    if (Math.abs(pLast.y - pPrev.y) < 0.5 && Math.abs(pLast.x - pPrev.x) >= 4) {
      const hasVertStem = Boolean(pAnte && Math.abs(pAnte.x - pPrev.x) < 0.5 && Math.abs(pAnte.y - pPrev.y) >= 12);
      const vertSpan = hasVertStem ? Math.abs(pAnte.y - pPrev.y) : 0;
      const key = `${edge.end}_H_${Math.round(pLast.y)}_${Math.round(pPrev.x)}`;
      if (!directHorizMerges.has(key)) directHorizMerges.set(key, []);
      directHorizMerges.get(key).push({
        edgeKey,
        aisleX: pPrev.x,
        dstY: pLast.y,
        stemY: pAnte ? pAnte.y : pLast.y,
        hasVertStem,
        vertSpan,
        span: Math.abs(pLast.x - pPrev.x),
      });
    }
  }
  const splicedAisleEdges = new Set();
  for (const group of directHorizMerges.values()) {
    if (group.length <= 1) continue;
    group.sort((a, b) => b.vertSpan - a.vertSpan || b.span - a.span);
    const carrier = group[0];
    const minStemY = Math.min(carrier.stemY, carrier.dstY);
    const maxStemY = Math.max(carrier.stemY, carrier.dstY);
    for (let i = 1; i < group.length; i++) {
      const e = group[i];
      const pts = renderPoints.get(e.edgeKey);
      if (!pts) continue;
      if (
        carrier.hasVertStem &&
        e.hasVertStem &&
        pts.length >= 3 &&
        e.stemY >= minStemY - 0.5 &&
        e.stemY <= maxStemY + 0.5 &&
        Math.abs(e.stemY - carrier.dstY) >= 12
      ) {
        // Tap cleanly onto the vertical aisle stem above/below the 10px corner fillet
        pts.splice(pts.length - 2, 2);
        splicedAisleEdges.add(e.edgeKey);
      }
    }
  }

  // 3b. Horizontal aisle-approach merges for side-entry aisle edges sharing (endNode, aisleX, interRowY, dirX)
  const aisleApproachGroups = new Map();
  for (const edge of edgeList) {
    if (!edge) continue;
    if (!edge.isNonDirectional && edge.type !== 'capability_use' && edge.type !== 'uses') {
      continue;
    }
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = renderPoints.get(edgeKey);
    if (!pts || pts.length < 2) continue;
    const N = pts.length;
    let approachStart = null;
    let approachEnd = null;
    let prevPt = null;
    let removeCount = 0;

    if (splicedAisleEdges.has(edgeKey)) {
      approachStart = pts[N - 2];
      approachEnd = pts[N - 1];
      prevPt = N >= 3 ? pts[N - 3] : null;
      removeCount = 1;
    } else if (
      N >= 4 &&
      Math.abs(pts[N - 1].y - pts[N - 2].y) < 0.5 &&
      Math.abs(pts[N - 2].x - pts[N - 3].x) < 0.5 &&
      Math.abs(pts[N - 3].y - pts[N - 4].y) < 0.5 &&
      Math.abs(pts[N - 3].x - pts[N - 4].x) >= 4
    ) {
      approachStart = pts[N - 4];
      approachEnd = pts[N - 3];
      prevPt = N >= 5 ? pts[N - 5] : null;
      removeCount = 3;
    }
    if (!approachStart || !approachEnd) continue;
    if (Math.abs(approachStart.y - approachEnd.y) >= 0.5 || Math.abs(approachStart.x - approachEnd.x) < 4) continue;

    const dirX = approachEnd.x > approachStart.x ? 'right' : 'left';
    const key = `${edge.end}_AA_${Math.round(approachEnd.x)}_${Math.round(approachEnd.y)}_${dirX}`;
    const hasVertTurn = Boolean(prevPt && Math.abs(prevPt.x - approachStart.x) < 0.5 && Math.abs(prevPt.y - approachStart.y) >= 4);
    if (!aisleApproachGroups.has(key)) aisleApproachGroups.set(key, []);
    aisleApproachGroups.get(key).push({
      edgeKey,
      startX: approachStart.x,
      endX: approachEnd.x,
      horizSpan: Math.abs(approachEnd.x - approachStart.x),
      hasVertTurn,
      removeCount,
    });
  }
  for (const group of aisleApproachGroups.values()) {
    if (group.length <= 1) continue;
    group.sort((a, b) => b.horizSpan - a.horizSpan);
    const carrier = group[0];
    const minX = Math.min(carrier.startX, carrier.endX);
    const maxX = Math.max(carrier.startX, carrier.endX);
    for (let i = 1; i < group.length; i++) {
      const e = group[i];
      const pts = renderPoints.get(e.edgeKey);
      if (!pts || !e.hasVertTurn) continue;
      if (pts.length - e.removeCount < 2) continue;
      if (
        e.startX >= minX - 0.5 &&
        e.startX <= maxX + 0.5 &&
        Math.abs(e.startX - carrier.endX) >= 2 &&
        Math.abs(e.startX - carrier.startX) >= 2
      ) {
        pts.splice(pts.length - e.removeCount, e.removeCount);
      }
    }
  }

  // 4. Cross-track vertical arrival drops sharing (endNode, pLast.x, dirY) across distinct interRowY trunks
  const verticalArrivalDropGroups = new Map();
  for (const edge of edgeList) {
    if (!edge) continue;
    if (!edge.isNonDirectional && edge.type !== 'capability_use' && edge.type !== 'uses') {
      continue;
    }
    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = renderPoints.get(edgeKey);
    if (!pts || pts.length < 2) continue;
    const N = pts.length;
    const pLast = pts[N - 1];
    const pPrev = pts[N - 2];
    const pAnte = N >= 3 ? pts[N - 3] : null;
    const isVertFinal = Math.abs(pLast.x - pPrev.x) < 0.5 && Math.abs(pLast.y - pPrev.y) >= 4;
    const hasHorizApproach = N === 2 || (pAnte && Math.abs(pPrev.y - pAnte.y) < 0.5 && Math.abs(pPrev.x - pAnte.x) >= 4);
    if (isVertFinal && hasHorizApproach) {
      const dirY = pLast.y > pPrev.y ? 'down' : 'up';
      const key = `${edge.end}_V_${Math.round(pLast.x)}_${dirY}`;
      if (!verticalArrivalDropGroups.has(key)) verticalArrivalDropGroups.set(key, []);
      verticalArrivalDropGroups.get(key).push({
        edgeKey,
        trunkY: pPrev.y,
        dstX: pLast.x,
        dstY: pLast.y,
        dropLen: Math.abs(pLast.y - pPrev.y),
        horizSpan: pAnte ? Math.abs(pPrev.x - pAnte.x) : 0,
        ptCount: N,
      });
    }
  }
  for (const group of verticalArrivalDropGroups.values()) {
    if (group.length <= 1) continue;
    group.sort((a, b) => b.dropLen - a.dropLen || b.ptCount - a.ptCount || b.horizSpan - a.horizSpan);
    const master = group[0];
    const minY = Math.min(master.trunkY, master.dstY);
    const maxY = Math.max(master.trunkY, master.dstY);
    for (let i = 1; i < group.length; i++) {
      const e = group[i];
      const pts = renderPoints.get(e.edgeKey);
      if (!pts || pts.length < 2) continue;
      const tail = pts[pts.length - 1];
      if (
        Math.abs(tail.x - e.dstX) < 0.5 &&
        Math.abs(tail.y - e.dstY) < 0.5 &&
        e.trunkY >= minY - 0.5 &&
        e.trunkY <= maxY + 0.5 &&
        Math.abs(e.trunkY - master.trunkY) >= 12
      ) {
        if (pts.length >= 3) {
          pts.pop();
        } else {
          // Entire 2-point vertical segment was already trimmed at its start onto an upstream carrier and drops straight down master's drop
          pts.length = 0;
        }
      }
    }
  }

  return renderPoints;
}

/**
 * Builds an SVG path string for an edge with true orthogonal polylines
 * and semicircular bridge hops (radius R) over crossing vertical segments.
 */
function buildOrthogonalPathWithHops(edge, allEdgesOrVerticalSegments = [], options = {}) {
  const {
    hopRadius = 5,
    minCrossDist = 12,
    endMargin = 8,
    vertMargin = 4,
    cornerFillet = 0,
  } = options;

  if (!edge || !edge.points || edge.points.length < 2) return '';

  const verticalSegments = Array.isArray(allEdgesOrVerticalSegments) && allEdgesOrVerticalSegments.length > 0 && allEdgesOrVerticalSegments[0].minY !== undefined
    ? allEdgesOrVerticalSegments
    : extractVerticalSegments(allEdgesOrVerticalSegments);

  const edgeKey = edge.id || `${edge.start}->${edge.end}`;
  const points = edge.points;
  const round = (val) => Math.round(val * 10) / 10;

  // 1. Simplify collinear adjacent points
  const pts = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = pts[pts.length - 1];
    const curr = points[i];
    const next = points[i + 1];
    const isHorizCollinear = Math.abs(prev.y - curr.y) < 0.5 && Math.abs(curr.y - next.y) < 0.5;
    const isVertCollinear = Math.abs(prev.x - curr.x) < 0.5 && Math.abs(curr.x - next.x) < 0.5;
    if (!isHorizCollinear && !isVertCollinear) {
      pts.push(curr);
    }
  }
  pts.push(points[points.length - 1]);
  if (pts.length < 2) return '';

  // 2. Compute effective fillet radii at interior corners
  const numCorners = pts.length - 2;
  const cornerInfo = [];
  for (let i = 0; i < numCorners; i++) {
    const pPrev = pts[i];
    const pCurr = pts[i + 1];
    const pNext = pts[i + 2];

    const dInX = pCurr.x - pPrev.x;
    const dInY = pCurr.y - pPrev.y;
    const lenIn = Math.hypot(dInX, dInY);

    const dOutX = pNext.x - pCurr.x;
    const dOutY = pNext.y - pCurr.y;
    const lenOut = Math.hypot(dOutX, dOutY);

    const uInX = lenIn > 0 ? dInX / lenIn : 0;
    const uInY = lenIn > 0 ? dInY / lenIn : 0;

    const uOutX = lenOut > 0 ? dOutX / lenOut : 0;
    const uOutY = lenOut > 0 ? dOutY / lenOut : 0;

    const r = (cornerFillet > 0 && lenIn >= 4 && lenOut >= 4)
      ? Math.min(cornerFillet, lenIn / 2, lenOut / 2)
      : 0;

    const tIn = { x: pCurr.x - r * uInX, y: pCurr.y - r * uInY };
    const tOut = { x: pCurr.x + r * uOutX, y: pCurr.y + r * uOutY };

    cornerInfo.push({ r, p: pCurr, tIn, tOut });
  }

  // 3. Build SVG path segment by segment
  let d = `M ${round(pts[0].x)} ${round(pts[0].y)}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];

    const segStart = (i === 0) ? p1 : cornerInfo[i - 1].tOut;
    const segEnd = (i === pts.length - 2) ? p2 : cornerInfo[i].tIn;

    const isHorizontal = Math.abs(p1.y - p2.y) < 0.5;

    if (isHorizontal) {
      const y = p1.y;
      const x1 = segStart.x;
      const x2 = segEnd.x;
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const isForward = x1 <= x2;

      // Find interior crossings with vertical segments of other edges
      const crossings = [];
      const seenX = new Set();
      const roundedY = Math.round(y);
      for (const vs of verticalSegments) {
        if (vs.edgeId === edgeKey) continue;
        if (vs.junctions && (vs.junctions.has(roundedY) || vs.junctions.has(Math.floor(y)) || vs.junctions.has(Math.ceil(y)))) {
          continue;
        }
        if (vs.x > minX + endMargin && vs.x < maxX - endMargin && y > vs.minY + vertMargin && y < vs.maxY - vertMargin) {
          // Suppress bridge hop if [vs.x - hopRadius, vs.x + hopRadius] overlaps any cornerFillet (Q) zone on the same y
          const effectiveFilletR = cornerFillet > 0 ? cornerFillet : 10;
          const cornerZones = verticalSegments.cornerZones;
          const overlapsCornerFillet = Array.isArray(cornerZones) && cornerZones.some(cz => {
            if (cz.edgeId === edgeKey) return false;
            const r = Math.min(effectiveFilletR, cz.maxR || effectiveFilletR);
            return Math.abs(cz.y - y) < (r + hopRadius + 2) && Math.abs(vs.x - cz.x) < (r + hopRadius + 2);
          });
          if (overlapsCornerFillet) continue;
          const roundedX = round(vs.x);
          if (!seenX.has(roundedX)) {
            seenX.add(roundedX);
            crossings.push(roundedX);
          }
        }
      }

      // Sort crossings along the direction of travel
      if (isForward) {
        crossings.sort((a, b) => a - b);
      } else {
        crossings.sort((a, b) => b - a);
      }

      // Filter crossings that are too close to each other
      const validCrossings = [];
      for (const xc of crossings) {
        if (validCrossings.length === 0) {
          validCrossings.push(xc);
        } else {
          const prev = validCrossings[validCrossings.length - 1];
          if (Math.abs(xc - prev) >= minCrossDist) {
            validCrossings.push(xc);
          }
        }
      }

      // Generate orthogonal line with arc hops
      for (const xc of validCrossings) {
        if (isForward) {
          d += ` L ${round(xc - hopRadius)} ${round(y)} A ${hopRadius} ${hopRadius} 0 0 1 ${round(xc + hopRadius)} ${round(y)}`;
        } else {
          d += ` L ${round(xc + hopRadius)} ${round(y)} A ${hopRadius} ${hopRadius} 0 0 0 ${round(xc - hopRadius)} ${round(y)}`;
        }
      }
      d += ` L ${round(x2)} ${round(y)}`;
    } else {
      d += ` L ${round(segEnd.x)} ${round(segEnd.y)}`;
    }

    // If there is a corner at pts[i+1], append the fillet curve
    if (i < pts.length - 2) {
      const ci = cornerInfo[i];
      if (ci.r >= 1) {
        d += ` Q ${round(ci.p.x)} ${round(ci.p.y)} ${round(ci.tOut.x)} ${round(ci.tOut.y)}`;
      }
    }
  }

  return d;
}

/**
 * Post-processes rendered Mermaid SVG to replace B-spline edge paths
 * with true orthogonal paths containing semicircular bridge hops,
 * directional curved fillets at turns, and dual-coded accessibility styling.
 */
function applyOrthogonalHops(svgElem, layoutResult = null, options = {}) {
  if (!svgElem) return { updatedCount: 0, totalEdges: 0 };

  const res = layoutResult ||
    (typeof window !== 'undefined' ? window.__lastMatrixLayoutResult : null) ||
    (typeof globalThis !== 'undefined' ? globalThis.__lastMatrixLayoutResult : null);

  if (!res || !Array.isArray(res.edges) || res.edges.length === 0) {
    return { updatedCount: 0, totalEdges: 0 };
  }

  const dedupRenderPoints = deduplicateTrunksAndTaps(res.edges);
  const dedupEdges = res.edges.map(e => {
    const edgeKey = e.id || `${e.start}->${e.end}`;
    const pts = dedupRenderPoints.get(e.id) || dedupRenderPoints.get(edgeKey) || e.points;
    return { id: e.id, start: e.start, end: e.end, points: pts };
  });
  const verticalSegments = extractVerticalSegments(dedupEdges, res.edges);
  const allPaths = Array.from(svgElem.querySelectorAll('g.edgePaths path, path.flowchart-link'));
  let updatedCount = 0;

  // Ensure outward departure arrow marker exists
  let depMarkerId = null;
  const arrivalMarker = (typeof svgElem.querySelector === 'function')
    ? (svgElem.querySelector('marker[id*="pointEnd-margin"]') || svgElem.querySelector('marker[id*="pointEnd"]'))
    : null;

  if (arrivalMarker && typeof arrivalMarker.getAttribute === 'function') {
    const arrId = arrivalMarker.getAttribute('id') || arrivalMarker.id || 'marker';
    depMarkerId = `${arrId.replace(/_?flowchart-v2-pointEnd(-margin)?/, '').replace(/_?pointEnd(-margin)?/, '')}_departure_arrow_exact`;
    const parentContainer = arrivalMarker.parentElement || svgElem.querySelector('defs') || svgElem;
    let depMarker = typeof parentContainer.querySelector === 'function' ? parentContainer.querySelector(`#${depMarkerId}`) : null;
    if (!depMarker && typeof arrivalMarker.cloneNode === 'function') {
      depMarker = arrivalMarker.cloneNode(true);
      if (typeof depMarker.setAttribute === 'function') {
        depMarker.setAttribute('id', depMarkerId);
        depMarker.setAttribute('refX', '0');
      }
      depMarker.id = depMarkerId;
      if (typeof parentContainer.appendChild === 'function') {
        parentContainer.appendChild(depMarker);
      }
    }
  }

  // Synchronize collapsed container card boundaries with exact layout geometry (140px x 120px)
  const allNodesList = Array.isArray(res.nodes) ? res.nodes : Object.values(res.nodes || {});
  for (const n of allNodesList) {
    if (n && (n.isCollapsed || n.shape === 'collapsedGroup' || n.shape === 'collapsed-group')) {
      const nodeEl = (typeof svgElem.querySelector === 'function')
        ? (svgElem.querySelector(`.node[id*="${n.id}"]`) || svgElem.querySelector(`#${n.domId}`) || svgElem.querySelector(`#${n.id}`))
        : null;
      if (nodeEl) {
        const rect = nodeEl.querySelector('rect.collapsed-group') || nodeEl.querySelector('rect');
        const w = Math.max(160, n.width || 160);
        const h = Math.max(128, n.height || 128);
        if (rect && typeof rect.setAttribute === 'function') {
          rect.setAttribute('width', String(w));
          rect.setAttribute('height', String(h));
          rect.setAttribute('x', String(-w / 2));
          rect.setAttribute('y', String(-h / 2));
          rect.setAttribute('rx', '8');
          rect.setAttribute('ry', '8');
        }
        const labelG = nodeEl.querySelector('g.label');
        if (labelG && typeof labelG.setAttribute === 'function') {
          labelG.setAttribute('transform', 'translate(0, 0)');
        }
        const fo = nodeEl.querySelector('foreignObject');
        if (fo && typeof fo.setAttribute === 'function') {
          fo.setAttribute('width', String(w - 16));
          fo.setAttribute('height', '54');
          fo.setAttribute('x', String(-(w - 16) / 2));
          fo.setAttribute('y', String(-h / 2 + 12));
          const foDiv = fo.querySelector('div');
          if (foDiv && foDiv.style) {
            foDiv.style.width = `${w - 16}px`;
            foDiv.style.maxWidth = `${w - 16}px`;
            foDiv.style.display = 'flex';
            foDiv.style.flexDirection = 'column';
            foDiv.style.alignItems = 'center';
            foDiv.style.justifyContent = 'center';
            foDiv.style.textAlign = 'center';
            foDiv.style.whiteSpace = 'normal';
            foDiv.style.wordBreak = 'normal';
            foDiv.style.overflowWrap = 'break-word';
            foDiv.style.lineHeight = '1.25';
            foDiv.style.fontSize = '13px';
            foDiv.style.fontWeight = '600';
          }
          const p = fo.querySelector('p');
          if (p && p.style) {
            p.style.margin = '0';
            p.style.padding = '0';
            p.style.lineHeight = '1.25';
          }
        }
        const sep = nodeEl.querySelector('line.collapsed-separator');
        if (sep && typeof sep.setAttribute === 'function') {
          sep.setAttribute('x1', String(-w / 2 + 16));
          sep.setAttribute('x2', String(w / 2 - 16));
          sep.setAttribute('y1', String(h * 0.12));
          sep.setAttribute('y2', String(h * 0.12));
        }
        const circles = (typeof nodeEl.querySelectorAll === 'function') ? nodeEl.querySelectorAll('circle.collapsed-indicator') : [];
        if (circles && circles.length >= 3) {
          const spacing = 12;
          circles[0].setAttribute('cx', String(-spacing));
          circles[0].setAttribute('cy', String(h * 0.28));
          circles[1].setAttribute('cx', '0');
          circles[1].setAttribute('cy', String(h * 0.28));
          circles[2].setAttribute('cx', String(spacing));
          circles[2].setAttribute('cy', String(h * 0.28));
        }
      }
    }
  }

  for (let idx = 0; idx < res.edges.length; idx++) {
    const edge = res.edges[idx];
    if (!edge || !edge.points || edge.points.length < 2) continue;

    const edgeKey = edge.id || `${edge.start}->${edge.end}`;
    const pts = dedupRenderPoints.get(edge.id) || dedupRenderPoints.get(edgeKey) || edge.points;
    const pathD = buildOrthogonalPathWithHops({ ...edge, points: pts }, verticalSegments, options);
    edge.d = pathD;

    // Find matching path element in SVG
    let pathElem = null;
    if (edge.id) {
      pathElem = svgElem.querySelector(`path#${edge.id}`);
    }
    if (!pathElem && edge.start && edge.end) {
      const pattern = `-L_${edge.start}_${edge.end}_`;
      pathElem = allPaths.find(p => p.id && p.id.includes(pattern));
      if (!pathElem) {
        pathElem = allPaths.find(p => p.id && p.id.includes(`${edge.start}_${edge.end}`));
      }
    }
    if (!pathElem && idx < allPaths.length) {
      pathElem = allPaths[idx];
    }

    if (pathElem && typeof pathElem.setAttribute === 'function') {
      pathElem.setAttribute('d', pathD);
      pathElem.setAttribute('stroke-linejoin', 'round');
      pathElem.setAttribute('stroke-linecap', 'round');

      // Dual-coded accessibility styling
      const isCapUse = Boolean(edge.isNonDirectional || edge.type === 'capability_use' || edge.type === 'uses');
      const isExternal = Boolean(!isCapUse && (edge.rawType === 'external' || edge.type === 'external' || edge.pattern === 'dotted' || edge.strokeType === 'dashed'));
      const isTap = Boolean(
        edge.points &&
        edge.points.length > 0 &&
        pts &&
        pts.length > 0 &&
        (Math.abs(pts[0].x - edge.points[0].x) > 1 || Math.abs(pts[0].y - edge.points[0].y) > 1)
      );

      const KNOWN_CONTAINER_ID_SET = new Set(['PORTAL', 'VALID', 'CMS', 'POSTDEC', 'PUBREC', 'CONSULT', 'ENFORCE', 'INGRESS_REF', 'CONSULT_REF', 'EGRESS_REF']);
      const isContainerEdge = Boolean(
        KNOWN_CONTAINER_ID_SET.has(edge.start) ||
        KNOWN_CONTAINER_ID_SET.has(edge.end) ||
        edge.isInterContainer ||
        edge.type === 'inter_container' ||
        (edge.id && (edge.id.includes('PORTAL') || edge.id.includes('VALID') || edge.id.includes('CMS') || edge.id.includes('POSTDEC') || edge.id.includes('PUBREC') || edge.id.includes('CONSULT') || edge.id.includes('ENFORCE')))
      );
      const isCarrier = Boolean(
        edge.isCarrier ||
        edge.id === 'e_carrier' ||
        (edge.id && edge.id.includes('carrier'))
      );
      const shouldHaveDepartureArrow = Boolean(depMarkerId && !isTap && !isContainerEdge && isCarrier);

      if (isCapUse) {
        pathElem.setAttribute('class', ((pathElem.getAttribute && pathElem.getAttribute('class')) || '') + ' edge-capability-use');
        if (pathElem.style) {
          pathElem.style.stroke = '#505a5f';
          pathElem.style.strokeWidth = '1.5px';
          pathElem.style.strokeDasharray = '4 3';
        }
        if (typeof pathElem.removeAttribute === 'function') {
          pathElem.removeAttribute('marker-end');
          pathElem.removeAttribute('marker-start');
        }
        const parentGroup = (typeof pathElem.closest === 'function' ? pathElem.closest('g.edgePath') : null) || pathElem.parentElement;
        if (parentGroup && typeof parentGroup.removeAttribute === 'function') {
          parentGroup.removeAttribute('marker-end');
          parentGroup.removeAttribute('marker-start');
        }
      } else if (isExternal) {
        pathElem.setAttribute('class', ((pathElem.getAttribute && pathElem.getAttribute('class')) || '') + ' edge-external');
        if (pathElem.style) {
          pathElem.style.stroke = '#505a5f';
          pathElem.style.strokeWidth = '1.5px';
          pathElem.style.strokeDasharray = '4 3';
        }
        if (shouldHaveDepartureArrow && typeof pathElem.setAttribute === 'function') {
          pathElem.setAttribute('marker-start', `url(#${depMarkerId})`);
        } else if (typeof pathElem.removeAttribute === 'function') {
          pathElem.removeAttribute('marker-start');
        }
        const parentGroup = (typeof pathElem.closest === 'function' ? pathElem.closest('g.edgePath') : null) || pathElem.parentElement;
        if (parentGroup && !shouldHaveDepartureArrow && typeof parentGroup.removeAttribute === 'function') {
          parentGroup.removeAttribute('marker-start');
        }
      } else {
        pathElem.setAttribute('class', ((pathElem.getAttribute && pathElem.getAttribute('class')) || '') + ' edge-workflow-step');
        if (pathElem.style) {
          pathElem.style.stroke = '#0b0c0c';
          pathElem.style.strokeWidth = '2px';
          pathElem.style.strokeDasharray = 'none';
        }
        if (shouldHaveDepartureArrow && typeof pathElem.setAttribute === 'function') {
          pathElem.setAttribute('marker-start', `url(#${depMarkerId})`);
        } else if (typeof pathElem.removeAttribute === 'function') {
          pathElem.removeAttribute('marker-start');
        }
        const parentGroup = (typeof pathElem.closest === 'function' ? pathElem.closest('g.edgePath') : null) || pathElem.parentElement;
        if (parentGroup && !shouldHaveDepartureArrow && typeof parentGroup.removeAttribute === 'function') {
          parentGroup.removeAttribute('marker-start');
        }
      }

      updatedCount++;
    }
  }

  return { updatedCount, totalEdges: res.edges.length };
}

/**
 * Register adapter with Mermaid instance.
 */
function registerMatrixLayout(mermaid) {
  if (!mermaid || typeof mermaid.registerLayoutLoaders !== 'function') {
    console.warn('registerMatrixLayout: Mermaid does not support registerLayoutLoaders');
    return;
  }
  const loaderFn = async () => ({
    render: async (data, svg, helpers, options) => renderMatrixDiagram(data, svg, helpers, options),
    layout: (data4Layout) => runMatrixLayout(data4Layout),
  });

  const loadersArray = [{ name: 'matrix', loader: loaderFn }];
  loadersArray.matrix = loaderFn;

  try {
    mermaid.registerLayoutLoaders(loadersArray);
  } catch (err) {
    mermaid.registerLayoutLoaders({
      matrix: loaderFn,
    });
  }
}

/**
 * Expands archetype-level relationships across all active/expanded containers,
 * while preserving container-specific contextual relationships.
 *
 * @param {Array} relationships - Array of raw relationship objects ({ from, to, type, ... } or { start, end, ... })
 * @param {Array} components - Array of component definitions ({ id, containers: [...] })
 * @param {Array|Set} activeContainers - Optional active container IDs
 * @returns {Array} Expanded relationships array
 */
function expandArchetypeRelationships(relationships = [], components = [], activeContainers = null) {
  if (!Array.isArray(relationships)) return [];
  const compMap = new Map();
  if (Array.isArray(components)) {
    for (const c of components) {
      if (c && c.id) compMap.set(c.id, c);
    }
  }

  const activeSet = activeContainers ? new Set(activeContainers) : null;
  const sortedActive = activeSet ? Array.from(activeSet).sort((a, b) => b.length - a.length) : null;

  // Helper to determine container ID for a node identifier
  const resolveContainerForNode = (nodeId) => {
    if (!nodeId) return null;
    const comp = compMap.get(nodeId);
    if (comp) {
      if (Array.isArray(comp.containers) && comp.containers.length === 1) {
        return comp.containers[0];
      }
      if (comp.containerId) return comp.containerId;
    }
    // Check if prefixed with container ID (e.g. "CMS_gis" or "INGRESS_REF_applicant")
    if (sortedActive) {
      for (const cid of sortedActive) {
        if (nodeId.startsWith(`${cid}_`)) {
          return cid;
        }
      }
    }
    let lastIdx = nodeId.lastIndexOf('_');
    while (lastIdx > 0) {
      const prefix = nodeId.substring(0, lastIdx);
      if (!activeSet || activeSet.has(prefix)) {
        return prefix;
      }
      lastIdx = nodeId.lastIndexOf('_', lastIdx - 1);
    }
    return null;
  };

  const expanded = [];

  for (const rel of relationships) {
    if (!rel || typeof rel !== 'object') continue;

    // 1. Archetype Source Block: { source: 'gis', edges: [...], containers: { CMS: [...] } }
    const sourceId = rel.source || (rel.edges || (rel.containers && !rel.to && !rel.end) ? rel.from : null);
    if (sourceId && (Array.isArray(rel.edges) || (rel.containers && typeof rel.containers === 'object'))) {
      const fromComp = compMap.get(sourceId);
      const isArchetype = Boolean(
        fromComp &&
        Array.isArray(fromComp.containers) &&
        fromComp.containers.length > 1
      );
      const targetContainers = (isArchetype && fromComp)
        ? fromComp.containers.filter(cId => !activeSet || activeSet.has(cId))
        : (resolveContainerForNode(sourceId) ? [resolveContainerForNode(sourceId)] : (activeSet ? Array.from(activeSet) : []));

      // Universal top-level edges (apply to all active instances of the archetype)
      if (Array.isArray(rel.edges)) {
        for (const subEdge of rel.edges) {
          if (!subEdge || typeof subEdge !== 'object') continue;
          const rawTo = subEdge.to || subEdge.end;
          const toComp = compMap.get(rawTo);
          for (const cId of targetContainers) {
            const instFrom = isArchetype ? `${cId}_${sourceId}` : sourceId;
            let instTo = rawTo;
            if (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.includes(cId)) {
              instTo = `${cId}_${rawTo}`;
            }
            expanded.push({
              ...subEdge,
              from: instFrom,
              to: instTo,
              start: instFrom,
              end: instTo,
              archetypeId: sourceId,
              ...(subEdge.id ? { id: `${subEdge.id}_${cId}` } : {}),
            });
          }
        }
      }

      // Context-specific additive edges for particular containers
      if (rel.containers && typeof rel.containers === 'object') {
        for (const [cId, cEdges] of Object.entries(rel.containers)) {
          if (activeSet && !activeSet.has(cId)) continue;
          if (!Array.isArray(cEdges)) continue;
          for (const subEdge of cEdges) {
            if (!subEdge || typeof subEdge !== 'object') continue;
            const instFrom = isArchetype ? `${cId}_${sourceId}` : sourceId;
            const rawTo = subEdge.to || subEdge.end;
            const toComp = compMap.get(rawTo);
            let instTo = rawTo;
            if (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.includes(cId)) {
              instTo = `${cId}_${rawTo}`;
            }
            expanded.push({
              ...subEdge,
              from: instFrom,
              to: instTo,
              start: instFrom,
              end: instTo,
              containerId: cId,
              archetypeId: sourceId,
            });
          }
        }
      }
      continue;
    }

    // 2. Direct edge with optional additive container contexts: { from: 'gis', to: 'mapping', containers: { CMS: [...] } }
    if (rel.containers && typeof rel.containers === 'object' && (rel.to || rel.end)) {
      const rawFrom = rel.from || rel.start;
      const rawTo = rel.to || rel.end;
      const fromComp = compMap.get(rawFrom);
      const isFromArchetype = Boolean(
        fromComp &&
        Array.isArray(fromComp.containers) &&
        fromComp.containers.length > 1 &&
        !fromComp.containers.some(cId => rawFrom.startsWith(cId + '_'))
      );

      const { containers: containerContexts, ...edgeProps } = rel;
      if (isFromArchetype) {
        const targetContainers = fromComp.containers.filter(cId => !activeSet || activeSet.has(cId));
        for (const cId of targetContainers) {
          const instFrom = `${cId}_${rawFrom}`;
          let instTo = rawTo;
          const toComp = compMap.get(rawTo);
          if (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.includes(cId)) {
            instTo = `${cId}_${rawTo}`;
          }
          expanded.push({
            ...edgeProps,
            from: instFrom,
            to: instTo,
            start: instFrom,
            end: instTo,
            archetypeId: rawFrom,
            ...(rel.id ? { id: `${rel.id}_${cId}` } : {}),
          });
        }
      } else {
        expanded.push({
          ...edgeProps,
          from: rawFrom,
          to: rawTo,
          start: rawFrom,
          end: rawTo,
        });
      }

      // Context-specific additive edges
      for (const [cId, cEdges] of Object.entries(containerContexts)) {
        if (activeSet && !activeSet.has(cId)) continue;
        if (!Array.isArray(cEdges)) continue;
        for (const subEdge of cEdges) {
          if (!subEdge || typeof subEdge !== 'object') continue;
          const instFrom = isFromArchetype ? `${cId}_${rawFrom}` : rawFrom;
          const rawSubTo = subEdge.to || subEdge.end;
          const toComp = compMap.get(rawSubTo);
          let instTo = rawSubTo;
          if (toComp && Array.isArray(toComp.containers) && toComp.containers.length > 1 && toComp.containers.includes(cId)) {
            instTo = `${cId}_${rawSubTo}`;
          }
          expanded.push({
            ...subEdge,
            from: instFrom,
            to: instTo,
            start: instFrom,
            end: instTo,
            containerId: cId,
            archetypeId: rawFrom,
          });
        }
      }
      continue;
    }

    // 3. Standard direct relationship
    const rawFrom = rel.from || rel.start;
    const rawTo = rel.to || rel.end;

    const fromComp = compMap.get(rawFrom);
    const toComp = compMap.get(rawTo);

    // Is 'from' an archetype component with multiple containers?
    const isFromArchetype = Boolean(
      fromComp &&
      Array.isArray(fromComp.containers) &&
      fromComp.containers.length > 1 &&
      !fromComp.containers.some(cId => rawFrom.startsWith(cId + '_'))
    );

    if (isFromArchetype) {
      // Universal archetype source: expand to all active instances
      const targetContainers = fromComp.containers.filter(cId => !activeSet || activeSet.has(cId));
      for (const cId of targetContainers) {
        const instFrom = `${cId}_${rawFrom}`;
        let instTo = rawTo;
        if (toComp && Array.isArray(toComp.containers) && toComp.containers.includes(cId)) {
          instTo = `${cId}_${rawTo}`;
        }
        expanded.push({
          ...rel,
          from: instFrom,
          to: instTo,
          start: instFrom,
          end: instTo,
          archetypeId: rawFrom,
          ...(rel.id ? { id: `${rel.id}_${cId}` } : {}),
        });
      }
    } else {
      // Not an archetype source. Check if destination is an archetype target
      let instFrom = rawFrom;
      let instTo = rawTo;

      const isToArchetype = Boolean(
        toComp &&
        Array.isArray(toComp.containers) &&
        toComp.containers.length > 1 &&
        !toComp.containers.some(cId => rawTo.startsWith(cId + '_'))
      );

      if (isToArchetype) {
        const srcContainer = resolveContainerForNode(instFrom);
        if (srcContainer && toComp.containers.includes(srcContainer)) {
          instTo = `${srcContainer}_${rawTo}`;
        }
      }

      expanded.push({
        ...rel,
        from: instFrom,
        to: instTo,
        start: instFrom,
        end: instTo,
      });
    }
  }

  return expanded;
}

// Universal environment attachment (window in browser, globalThis in worker/Node)
const globalObj = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null);
if (globalObj) {
  globalObj.MatrixLayout = {
    runMatrixLayout,
    renderMatrixDiagram,
    registerMatrixLayout,
    computeContainerMicroLayout,
    computeBalancedCols,
    computeMacroLayout,
    routeMatrixEdges,
    createDiagramCorridors,
    CorridorLaneManager,
    extractVerticalSegments,
    collapseCollinearPoints,
    deduplicateTrunksAndTaps,
    buildOrthogonalPathWithHops,
    applyOrthogonalHops,
    expandArchetypeRelationships,
    CONFIG,
  };
}




})();
