// ═══════════════════════════════════════════════════════════
// BITCOINOLOGY - TOPICS + PEOPLE
// ═══════════════════════════════════════════════════════════

const PEOPLE_COUNT = 200;

// Topic definitions with colors
const TOPICS = [
  { id: 'economics', name: 'ECONOMICS', color: 0x44ff88, size: 14 },
  { id: 'technology', name: 'TECHNOLOGY', color: 0xff4444, size: 14 },
  { id: 'philosophy', name: 'PHILOSOPHY', color: 0x4488ff, size: 14 },
  { id: 'governance', name: 'GOVERNANCE', color: 0xffff44, size: 14 },
  { id: 'culture', name: 'CULTURE', color: 0xff44ff, size: 14 }
];

const names = [
  'SATOSHI', 'SAYLOR', 'FINNEY', 'SZABO', 'BACK', 'ANDREAS', 'DORSEY',
  'POMP', 'KEISER', 'WOOD', 'NOVOGRATZ', 'WINKLEVOSS', 'DRAPER', 'MCCALEB',
  'HOSKINSON', 'BUTERIN', 'LEE', 'VOORHEES', 'SILBERT', 'ZHAO', 'ARMSTRONG'
];

// Build nodes
const nodes = [];

// Center node
nodes.push({
  id: 'bitcoin',
  name: 'BITCOIN',
  size: 20,
  color: 0x00ffff,
  type: 'center',
  isCenter: true
});

// Topic nodes
TOPICS.forEach(topic => {
  nodes.push({
    id: topic.id,
    name: topic.name,
    size: topic.size,
    color: topic.color,
    type: 'topic'
  });
});

// People nodes
for (let i = 0; i < PEOPLE_COUNT; i++) {
  const baseName = names[i % names.length];
  const suffix = i < names.length ? '' : `_${Math.floor(i / names.length)}`;

  nodes.push({
    id: `person_${i}`,
    name: `${baseName}${suffix}`,
    size: Math.random() * 4 + 2,  // 2-6 (smaller than topics)
    color: 0xff8800,  // Orange for all people
    type: 'person',
    beliefs: Math.floor(Math.random() * 8) + 1
  });
}

// Build links
const links = [];

// Connect topics to center
TOPICS.forEach(topic => {
  links.push({
    source: topic.id,
    target: 'bitcoin',
    color: topic.color
  });
});

// Connect people to 1-2 random topics
for (let i = 0; i < PEOPLE_COUNT; i++) {
  const numTopics = Math.random() < 0.3 ? 2 : 1;
  const shuffledTopics = [...TOPICS].sort(() => Math.random() - 0.5);

  for (let t = 0; t < numTopics; t++) {
    const topic = shuffledTopics[t];
    links.push({
      source: `person_${i}`,
      target: topic.id,
      color: topic.color  // Link takes topic's color
    });
  }
}

// Some person-to-person connections (orange)
for (let i = 0; i < PEOPLE_COUNT; i++) {
  if (Math.random() < 0.2) {
    const target = Math.floor(Math.random() * PEOPLE_COUNT);
    if (target !== i) {
      links.push({
        source: `person_${i}`,
        target: `person_${target}`,
        color: 0x663300  // Dim orange for person-to-person
      });
    }
  }
}

const graphData = { nodes, links, TOPICS };

console.log(`Generated ${nodes.length} nodes, ${links.length} links`);
