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
  const row1Width = pNodes.length > 0 ? (currX - CONFIG.processGapX) - (originX + CONFIG.containerPaddingX) : 0;
  const row1Bottom = row1StartY + maxProcHeight;

  // --- Row 2: Capabilities Compartment (Domain on Left, Reusable on Right) ---
  const row2StartY = (pNodes.length > 0 ? row1Bottom + CONFIG.interRowGapY : row1StartY);

  function packGrid(nodes, startX, startY) {
    const cols = 2;
    const positioned = [];
    let gridW = 0;
    let gridH = 0;

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const w = node.width || 140;
      const h = node.height || 44;
      const nodeX = startX + CONFIG.subgraphPaddingX + col * (w + CONFIG.capGridGapX) + w / 2;
      const nodeY = startY + CONFIG.subgraphHeaderHeight + CONFIG.subgraphPaddingY + row * (h + CONFIG.capGridGapY) + h / 2;

      positioned.push({ ...node, width: w, height: h, x: nodeX, y: nodeY });
      const rightEdge = CONFIG.subgraphPaddingX + (col + 1) * w + col * CONFIG.capGridGapX + CONFIG.subgraphPaddingX;
      const bottomEdge = CONFIG.subgraphHeaderHeight + CONFIG.subgraphPaddingY + (row + 1) * h + row * CONFIG.capGridGapY + CONFIG.subgraphPaddingY;
      gridW = Math.max(gridW, rightEdge);
      gridH = Math.max(gridH, bottomEdge);
    }
    return { nodes: positioned, width: gridW, height: gridH };
  }

  const domBoxStartX = originX + CONFIG.containerPaddingX;
  const domGrid = packGrid(domNodes, domBoxStartX, row2StartY);

  const reuseBoxStartX = domBoxStartX + domGrid.width + CONFIG.capSubgraphsGapX;
  const reuseGrid = packGrid(reuseNodes, reuseBoxStartX, row2StartY);

  const row2Width = (domNodes.length > 0 ? domGrid.width : 0) +
                    (reuseNodes.length > 0 ? reuseGrid.width : 0) +
                    (domNodes.length > 0 && reuseNodes.length > 0 ? CONFIG.capSubgraphsGapX : 0);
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
  const containerHeight = (pNodes.length > 0 ? (row1Bottom - originY) + CONFIG.interRowGapY : CONFIG.headerHeight) +
                          row2MaxHeight + CONFIG.containerPaddingY;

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
