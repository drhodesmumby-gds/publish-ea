/**
 * Matrix Layout Adapter for Local Government Architecture Diagrams
 * Pure geometric layout resolving hierarchical compound mixed graphs.
 */

export const CONFIG = {
  containerPaddingX: 24,
  containerPaddingY: 28,
  headerHeight: 40,
  subgraphHeaderHeight: 32,
  subgraphPaddingX: 16,
  subgraphPaddingY: 16,
  processGapX: 32,
  capGridGapX: 16,
  capGridGapY: 12,
  interRowGapY: 48,
  capSubgraphsGapX: 32,
  coreSpineGapX: 48,
  tierGapY: 64,
};

/**
 * Computes micro-layout for a single functional container.
 * Arranges Row 1 (collinear process steps) and Row 2 (domain & reusable capability grids).
 */
export function computeContainerMicroLayout(container, { originX = 0, originY = 0 } = {}) {
  const pNodes = container.processNodes || [];
  const domNodes = container.domainCapNodes || [];
  const reuseNodes = container.reuseCapNodes || [];

  const hasRow1 = pNodes.length > 0;
  const hasDom = domNodes.length > 0;
  const hasReuse = reuseNodes.length > 0;
  const hasRow2 = hasDom || hasReuse;

  // --- Row 1: Process Steps (Collinear horizontal) ---
  const row1StartY = originY + CONFIG.headerHeight + CONFIG.containerPaddingY;
  let currX = originX + CONFIG.containerPaddingX;
  const positionedProcNodes = [];
  let maxProcHeight = 0;

  for (const node of pNodes) {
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

  const procCenterY = row1StartY + maxProcHeight / 2;
  for (const node of positionedProcNodes) {
    node.y = procCenterY;
  }
  const row1Width = hasRow1 ? (currX - CONFIG.processGapX) - (originX + CONFIG.containerPaddingX) : 0;
  const row1Bottom = row1StartY + maxProcHeight;

  // --- Row 2: Capabilities Compartment (Domain on Left, Reusable on Right) ---
  const row2StartY = hasRow1 ? row1Bottom + CONFIG.interRowGapY : row1StartY;

  function packGrid(nodes, startX, startY) {
    if (nodes.length === 0) {
      return { nodes: [], width: 0, height: 0 };
    }

    const cols = 2;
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
      const nodeY = cellTop + rowHeights[row] / 2;

      positioned.push({ ...node, width: w, height: h, x: nodeX, y: nodeY });
    }

    return { nodes: positioned, width: gridW, height: gridH };
  }

  const domBoxStartX = originX + CONFIG.containerPaddingX;
  const domGrid = packGrid(domNodes, domBoxStartX, row2StartY);

  const reuseBoxStartX = hasDom
    ? domBoxStartX + domGrid.width + CONFIG.capSubgraphsGapX
    : domBoxStartX;
  const reuseGrid = packGrid(reuseNodes, reuseBoxStartX, row2StartY);

  const row2Width = (hasDom ? domGrid.width : 0) +
                    (hasReuse ? reuseGrid.width : 0) +
                    (hasDom && hasReuse ? CONFIG.capSubgraphsGapX : 0);
  const row2MaxHeight = Math.max(domGrid.height, reuseGrid.height);

  const domainSubgraphBox = {
    id: `${container.id}_CAP_DOM`,
    x: domBoxStartX + domGrid.width / 2,
    y: row2StartY + domGrid.height / 2,
    width: domGrid.width,
    height: domGrid.height,
  };

  const reuseSubgraphBox = {
    id: `${container.id}_CAP_REUSE`,
    x: reuseBoxStartX + reuseGrid.width / 2,
    y: row2StartY + reuseGrid.height / 2,
    width: reuseGrid.width,
    height: reuseGrid.height,
  };

  const capabilitiesSubgraphBox = {
    id: `${container.id}_CAP`,
    x: domBoxStartX + row2Width / 2,
    y: row2StartY + row2MaxHeight / 2,
    width: row2Width,
    height: row2MaxHeight,
  };

  const contentWidth = Math.max(row1Width, row2Width);
  const containerWidth = contentWidth + 2 * CONFIG.containerPaddingX;

  let containerHeight = CONFIG.headerHeight + 2 * CONFIG.containerPaddingY;
  if (hasRow1 && hasRow2) {
    containerHeight += maxProcHeight + CONFIG.interRowGapY + row2MaxHeight;
  } else if (hasRow1) {
    containerHeight += maxProcHeight;
  } else if (hasRow2) {
    containerHeight += row2MaxHeight;
  }

  const ports = {};
  for (const node of domGrid.nodes) {
    ports[node.id] = {
      x: node.x,
      y: row2StartY,
      subgraphId: domainSubgraphBox.id,
      nodeId: node.id,
    };
  }
  for (const node of reuseGrid.nodes) {
    ports[node.id] = {
      x: node.x,
      y: row2StartY,
      subgraphId: reuseSubgraphBox.id,
      nodeId: node.id,
    };
  }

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
export function computeMacroLayout(containers, interContainerEdges = [], { originX = 0, originY = 0 } = {}) {
  const containerMap = new Map(containers.map(c => [
    c.id,
    {
      ...c,
      width: c.width || 400,
      height: c.height || 300,
    }
  ]));

  // 1. Separate Core and Branch/Satellite
  const coreContainers = Array.from(containerMap.values()).filter(c => c.role === 'core');
  const branchContainers = Array.from(containerMap.values()).filter(c => c.role !== 'core');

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
  for (const c of coreContainers) {
    if (!orderedCoreIds.includes(c.id)) orderedCoreIds.push(c.id);
  }

  // 3. Position Tier 0 (Core Spine)
  let maxCoreHeight = 0;
  for (const c of coreContainers) maxCoreHeight = Math.max(maxCoreHeight, c.height || 300);

  let currentCoreX = originX;
  const tier0Y = originY + maxCoreHeight / 2;

  for (const id of orderedCoreIds) {
    const c = containerMap.get(id);
    const w = c.width || 400;
    const h = c.height || 300;
    c.width = w;
    c.height = h;
    c.x = currentCoreX + w / 2;
    c.y = tier0Y;
    c.tier = 0;
    currentCoreX += w + CONFIG.coreSpineGapX;
  }

  const coreSpineCenterX = originX + (currentCoreX - CONFIG.coreSpineGapX - originX) / 2;

  // 4. Calculate Anchors for Branch Containers
  const branchAnchors = new Map();
  for (const b of branchContainers) {
    const connectedCoreIds = new Set();
    for (const edge of interContainerEdges) {
      if (edge.start === b.id && containerMap.get(edge.end)?.role === 'core') connectedCoreIds.add(edge.end);
      if (edge.end === b.id && containerMap.get(edge.start)?.role === 'core') connectedCoreIds.add(edge.start);
    }

    let anchorX = coreSpineCenterX; // fallback center
    if (connectedCoreIds.size > 0) {
      let sumX = 0;
      for (const coreId of connectedCoreIds) {
        sumX += containerMap.get(coreId).x;
      }
      anchorX = sumX / connectedCoreIds.size;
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
    const desiredStart = anchorX - halfW;
    const desiredEnd = anchorX + halfW;

    let assignedTier = 1;
    let placedInTier = false;

    while (!placedInTier) {
      const intervals = tierIntervals[assignedTier] || [];
      const hasCollision = intervals.some(inv => !(desiredEnd + CONFIG.coreSpineGapX <= inv.start || desiredStart - CONFIG.coreSpineGapX >= inv.end));

      if (!hasCollision) {
        if (!tierIntervals[assignedTier]) tierIntervals[assignedTier] = [];
        tierIntervals[assignedTier].push({ start: desiredStart, end: desiredEnd });
        tierMaxHeights[assignedTier] = Math.max(tierMaxHeights[assignedTier] || 0, h);
        b.tier = assignedTier;
        b.x = anchorX;
        placedInTier = true;
      } else {
        assignedTier++;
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
 * Confluent Orthogonal Edge Routing
 * Routes intra-process collinear edges, capability uses with source-fork and dest-merge,
 * and inter-container highway corridors.
 */
export function routeMatrixEdges(edges = [], nodeMap = {}, portMap = {}) {
  if (!Array.isArray(edges)) return [];

  const routedEdges = [];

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

    const srcW = src.width ?? 140;
    const srcH = src.height ?? 48;
    const dstW = dst.width ?? 140;
    const dstH = dst.height ?? 44;

    // Classify edge type if not explicitly provided
    let edgeType = edge.type;
    if (!edgeType) {
      if (dst.type && (dst.type === 'capability' || dst.type.startsWith('capability_'))) {
        edgeType = 'capability_use';
      } else if (
        src.containerId &&
        dst.containerId &&
        src.containerId === dst.containerId &&
        (src.type === 'process' || !src.type) &&
        (dst.type === 'process' || !dst.type)
      ) {
        edgeType = 'intra_process';
      } else {
        edgeType = 'inter_container';
      }
    }

    if (edgeType === 'intra_process') {
      // Direct collinear East -> West
      const startX = src.x + srcW / 2;
      const startY = src.y;
      const endX = dst.x - dstW / 2;
      const endY = dst.y;
      routedEdges.push({
        ...edge,
        points: filterDuplicatePoints([
          { x: startX, y: startY },
          { x: endX, y: endY },
        ]),
      });
    } else if (edgeType === 'capability_use') {
      // South port of source process step
      const srcSouthX = src.x;
      const srcSouthY = src.y + srcH / 2;

      // Destination boundary port and top port of capability node
      const rawPort = getItem(portMap, dst.id);
      const port = (rawPort && Number.isFinite(rawPort.x) && Number.isFinite(rawPort.y))
        ? rawPort
        : { x: dst.x, y: dst.y - dstH / 2 - 16 };
      const dstNorthX = dst.x;
      const dstNorthY = dst.y - dstH / 2;

      // Inter-row gutter Y channel
      const baseChannelY = (srcSouthY + port.y) / 2;
      // Stagger channels slightly by source X to prevent false confluence across distinct sources
      const channelOffset = (Math.abs(Math.round(src.x)) % 3) * 6;
      const channelY = baseChannelY + channelOffset;

      const points = [
        { x: srcSouthX, y: srcSouthY },             // 1. Exit process node bottom
        { x: srcSouthX, y: channelY },              // 2. Descend to gutter channel (shared source stem)
        { x: port.x, y: channelY },                 // 3. Horizontal bus to boundary port X
        { x: port.x, y: port.y },                   // 4. Enter capability subgraph boundary port
        { x: dstNorthX, y: dstNorthY },             // 5. Connect to capability node top
      ];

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
      if (startY === endY) {
        // Direct collinear horizontal line when on same horizontal baseline
        points = [
          { x: startX, y: startY },
          { x: endX, y: endY },
        ];
      } else {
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

  return routedEdges;
}

