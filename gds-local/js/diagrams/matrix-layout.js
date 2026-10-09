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
