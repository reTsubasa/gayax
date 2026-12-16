function normalizeZoneId(value) {
  const normalized = String(value ?? '').trim();
  return normalized || null;
}

function edgeBetween(overview, fromId, toId) {
  return (overview?.edges ?? []).find((edge) => (
    (edge.from === fromId && edge.to === toId)
    || (edge.from === toId && edge.to === fromId)
  )) ?? null;
}

function directionBetween(edge, fromId, toId) {
  return (edge?.directions ?? []).find(
    (direction) => direction.from === fromId && direction.to === toId,
  ) ?? (edge?.directions ?? []).find(
    (direction) => direction.id === `${fromId}->${toId}`,
  ) ?? null;
}

function emptyRoute(from, to) {
  return {
    reachable: false,
    from,
    to,
    path: [],
    nodes: [],
    hops: [],
    hopCount: 0,
    zoningPointHopCount: 0,
    combinedZoneMappingHopCount: 0,
    webDerivedHopCount: 0,
    ticketRequiredHopCount: 0,
    direct: false,
  };
}

export function findTravelRoute(overview, fromZoneId, toZoneId) {
  const from = normalizeZoneId(fromZoneId);
  const to = normalizeZoneId(toZoneId);
  const nodes = Array.isArray(overview?.nodes) ? overview.nodes : [];
  const nodeById = new Map(nodes.map((node) => [String(node.id), node]));
  if (!from || !to || !nodeById.has(from) || !nodeById.has(to)) {
    return emptyRoute(from, to);
  }
  if (from === to) {
    const node = nodeById.get(from);
    return {
      reachable: true,
      from,
      to,
      path: [from],
      nodes: [node],
      hops: [],
      hopCount: 0,
      zoningPointHopCount: 0,
      combinedZoneMappingHopCount: 0,
      webDerivedHopCount: 0,
      ticketRequiredHopCount: 0,
      direct: true,
    };
  }

  const previous = new Map([[from, null]]);
  const queue = [from];
  let head = 0;
  while (head < queue.length && !previous.has(to)) {
    const current = queue[head];
    head += 1;
    const neighbors = overview?.adjacency?.[current] ?? [];
    for (const neighbor of neighbors) {
      const next = String(neighbor.zoneId);
      if (previous.has(next) || !nodeById.has(next)) continue;
      previous.set(next, current);
      queue.push(next);
    }
  }
  if (!previous.has(to)) {
    return emptyRoute(from, to);
  }

  const path = [to];
  let cursor = to;
  while (cursor !== from) {
    cursor = previous.get(cursor);
    path.push(cursor);
  }
  path.reverse();
  const hops = path.slice(1).map((destinationId, index) => {
    const sourceId = path[index];
    const edge = edgeBetween(overview, sourceId, destinationId);
    const direction = directionBetween(edge, sourceId, destinationId);
    return {
      from: sourceId,
      to: destinationId,
      destination: nodeById.get(destinationId),
      edgeId: edge?.id ?? null,
      kind: edge?.kind ?? null,
      source: edge?.source ?? null,
      webDerived: edge?.webDerived ?? null,
      directZoningPoint: edge?.directZoningPoint ?? null,
      combinedZoneMapping: edge?.combinedZoneMapping ?? null,
      directionId: direction?.id ?? null,
      zpid: direction?.zpid ?? null,
      ticketRequired: Boolean(direction?.ticket?.required),
      ticket: direction?.ticket ?? null,
      runtimePolicy: direction?.ticket?.runtimePolicy ?? null,
    };
  });
  return {
    reachable: true,
    from,
    to,
    path,
    nodes: path.map((id) => nodeById.get(id)),
    hops,
    hopCount: hops.length,
    zoningPointHopCount: hops.filter((hop) => hop.directZoningPoint).length,
    combinedZoneMappingHopCount: hops.filter(
      (hop) => hop.combinedZoneMapping,
    ).length,
    webDerivedHopCount: hops.filter((hop) => hop.webDerived).length,
    ticketRequiredHopCount: hops.filter((hop) => hop.ticketRequired).length,
    direct: hops.length === 1,
  };
}
