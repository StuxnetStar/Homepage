import * as THREE from 'three';

// ═══════════════════════════════════════════════════════════
// 2D KNOWLEDGE GRAPH - THREE.JS
// ═══════════════════════════════════════════════════════════

const canvas = document.getElementById('graph-canvas');
const terminalPanel = document.getElementById('terminal-panel');
const terminalTitle = document.getElementById('terminal-title');
const terminalContent = document.getElementById('terminal-content');
const terminalClose = document.getElementById('terminal-close');

// Update stats
document.getElementById('node-count').textContent = graphData.nodes.length;
document.getElementById('link-count').textContent = graphData.links.length;

// ═══════════════════════════════════════════════════════════
// THREE.JS SETUP
// ═══════════════════════════════════════════════════════════

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

// Orthographic camera for 2D
const frustumSize = 500;
const aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.OrthographicCamera(
  -frustumSize * aspect / 2,
  frustumSize * aspect / 2,
  frustumSize / 2,
  -frustumSize / 2,
  0.1,
  1000
);
camera.position.z = 100;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// Raycaster for click detection
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// ═══════════════════════════════════════════════════════════
// CREATE NODES
// ═══════════════════════════════════════════════════════════

const nodeMeshes = [];
const nodeGeometry = new THREE.CircleGeometry(1, 32);

// Initialize node positions
let topicIndex = 0;
const topicCount = graphData.nodes.filter(n => n.type === 'topic').length;

graphData.nodes.forEach((node, i) => {
  // Center node starts at origin
  if (node.isCenter) {
    node.x = 0;
    node.y = 0;
    node.fixed = true;
  } else if (node.type === 'topic') {
    // Topics are fixed evenly around center
    const angle = (topicIndex / topicCount) * Math.PI * 2;
    node.x = Math.cos(angle) * 350;
    node.y = Math.sin(angle) * 350;
    node.fixed = true; // Topics don't move
    topicIndex++;
  } else {
    node.x = (Math.random() - 0.5) * 800;
    node.y = (Math.random() - 0.5) * 800;
  }
  node.vx = 0;
  node.vy = 0;

  // Use node's color
  const material = new THREE.MeshBasicMaterial({ color: node.color });

  const mesh = new THREE.Mesh(nodeGeometry, material);
  mesh.scale.setScalar(node.size * 2);
  mesh.position.set(node.x, node.y, 0);
  mesh.userData = node;

  scene.add(mesh);
  nodeMeshes.push(mesh);
});

// ═══════════════════════════════════════════════════════════
// CREATE LINKS
// ═══════════════════════════════════════════════════════════

// Build node lookup
const nodeById = {};
graphData.nodes.forEach(n => nodeById[n.id] = n);

// Resolve links to node references
graphData.links.forEach(link => {
  link.sourceNode = nodeById[link.source];
  link.targetNode = nodeById[link.target];
});

// Create line geometry with vertex colors
const linkPositions = new Float32Array(graphData.links.length * 6); // 2 points * 3 coords
const linkColors = new Float32Array(graphData.links.length * 6);    // 2 points * 3 RGB

// Set link colors
graphData.links.forEach((link, i) => {
  const color = new THREE.Color(link.color);
  const idx = i * 6;
  // Both vertices of line get same color
  linkColors[idx] = color.r;
  linkColors[idx + 1] = color.g;
  linkColors[idx + 2] = color.b;
  linkColors[idx + 3] = color.r;
  linkColors[idx + 4] = color.g;
  linkColors[idx + 5] = color.b;
});

const linkGeometry = new THREE.BufferGeometry();
linkGeometry.setAttribute('position', new THREE.BufferAttribute(linkPositions, 3));
linkGeometry.setAttribute('color', new THREE.BufferAttribute(linkColors, 3));

const linkMaterial = new THREE.LineBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.6
});

const linkLines = new THREE.LineSegments(linkGeometry, linkMaterial);
scene.add(linkLines);

// ═══════════════════════════════════════════════════════════
// SIMPLE FORCE SIMULATION
// ═══════════════════════════════════════════════════════════

// Simulation "temperature" - starts hot, cools down
let alpha = 1.0;
const alphaDecay = 0.995;  // How fast it cools (closer to 1 = slower)
const alphaMin = 0.001;    // When to stop completely

function applyForces() {
  const nodes = graphData.nodes;
  const links = graphData.links;

  // Cool down over time
  alpha *= alphaDecay;

  // Stop simulation when cooled
  if (alpha < alphaMin) {
    return;
  }

  // Repulsion between nodes (skip if too far apart)
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      // Skip topic-to-topic repulsion (let them be independent)
      if (nodes[i].type === 'topic' && nodes[j].type === 'topic') continue;

      const dx = nodes[j].x - nodes[i].x;
      const dy = nodes[j].y - nodes[i].y;
      const distSq = dx * dx + dy * dy;

      // Skip if too far (optimization)
      if (distSq > 40000) continue;

      const dist = Math.sqrt(distSq) || 1;
      const force = (400 * alpha) / (dist * dist);

      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      nodes[i].vx -= fx;
      nodes[i].vy -= fy;
      nodes[j].vx += fx;
      nodes[j].vy += fy;
    }
  }

  // Attraction along links (very soft for topic connections)
  links.forEach(link => {
    if (!link.sourceNode || !link.targetNode) return;

    const dx = link.targetNode.x - link.sourceNode.x;
    const dy = link.targetNode.y - link.sourceNode.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    // Softer force for topic-person links, stronger for person-person
    const isTopic = link.sourceNode.type === 'topic' || link.targetNode.type === 'topic';
    const strength = isTopic ? 0.002 : 0.006;
    const targetDist = isTopic ? 100 : 60;

    const force = (dist - targetDist) * strength * alpha;

    const fx = (dx / dist) * force;
    const fy = (dy / dist) * force;

    // If dragging a topic, pull connected people along
    if (link.targetNode.dragging && link.targetNode.type === 'topic') {
      link.sourceNode.vx += fx * 3;
      link.sourceNode.vy += fy * 3;
    } else if (link.sourceNode.dragging && link.sourceNode.type === 'topic') {
      link.targetNode.vx -= fx * 3;
      link.targetNode.vy -= fy * 3;
    } else {
      link.sourceNode.vx += fx;
      link.sourceNode.vy += fy;
      link.targetNode.vx -= fx;
      link.targetNode.vy -= fy;
    }
  });


  // Apply velocity with strong damping
  nodes.forEach(node => {
    if (node.dragging) return;

    // Fixed nodes don't move (center and topics)
    if (node.fixed) {
      node.vx = 0;
      node.vy = 0;
      return;
    }

    node.vx *= 0.8;
    node.vy *= 0.8;

    // Only move if velocity is significant
    if (Math.abs(node.vx) > 0.01) node.x += node.vx;
    if (Math.abs(node.vy) > 0.01) node.y += node.vy;
  });
}

// ═══════════════════════════════════════════════════════════
// UPDATE VISUALS
// ═══════════════════════════════════════════════════════════

function updateVisuals() {
  // Update node positions
  nodeMeshes.forEach((mesh, i) => {
    const node = graphData.nodes[i];
    mesh.position.set(node.x, node.y, 0);
  });

  // Update link positions
  const positions = linkLines.geometry.attributes.position.array;
  graphData.links.forEach((link, i) => {
    if (!link.sourceNode || !link.targetNode) return;

    const idx = i * 6;
    positions[idx] = link.sourceNode.x;
    positions[idx + 1] = link.sourceNode.y;
    positions[idx + 2] = 0;
    positions[idx + 3] = link.targetNode.x;
    positions[idx + 4] = link.targetNode.y;
    positions[idx + 5] = 0;
  });
  linkLines.geometry.attributes.position.needsUpdate = true;
}

// ═══════════════════════════════════════════════════════════
// ANIMATION LOOP
// ═══════════════════════════════════════════════════════════

function animate() {
  requestAnimationFrame(animate);

  applyForces();
  updateVisuals();

  renderer.render(scene, camera);
}

animate();

// ═══════════════════════════════════════════════════════════
// INTERACTION - CLICK
// ═══════════════════════════════════════════════════════════

canvas.addEventListener('click', (event) => {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(nodeMeshes);

  if (intersects.length > 0) {
    const node = intersects[0].object.userData;
    openTerminal(node);
  }
});

// ═══════════════════════════════════════════════════════════
// INTERACTION - DRAG NODES / PAN / ZOOM
// ═══════════════════════════════════════════════════════════

let isDragging = false;
let draggedNode = null;
let isPanning = false;
let panStart = { x: 0, y: 0 };

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    // Check if clicking a node
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(nodeMeshes);

    if (intersects.length > 0) {
      const node = intersects[0].object.userData;
      // Only allow dragging non-fixed nodes (people only)
      if (!node.fixed) {
        isDragging = true;
        draggedNode = node;
        draggedNode.dragging = true;
        // Reheat simulation when dragging
        alpha = Math.max(alpha, 0.3);
      }
    } else {
      // Pan if not clicking a node
      isPanning = true;
      panStart.x = e.clientX;
      panStart.y = e.clientY;
    }
  }
});

canvas.addEventListener('mousemove', (e) => {
  if (isDragging && draggedNode) {
    // Convert screen to world coordinates
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    // Unproject to world space
    const vector = new THREE.Vector3(x, y, 0);
    vector.unproject(camera);

    draggedNode.x = vector.x;
    draggedNode.y = vector.y;
    draggedNode.vx = 0;
    draggedNode.vy = 0;
  } else if (isPanning) {
    const dx = e.clientX - panStart.x;
    const dy = e.clientY - panStart.y;

    camera.position.x -= dx * (frustumSize / window.innerWidth);
    camera.position.y += dy * (frustumSize / window.innerHeight);

    panStart.x = e.clientX;
    panStart.y = e.clientY;
  }
});

canvas.addEventListener('mouseup', () => {
  if (draggedNode) {
    draggedNode.dragging = false;
    draggedNode = null;
  }
  isDragging = false;
  isPanning = false;
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();

  const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;

  camera.left *= zoomFactor;
  camera.right *= zoomFactor;
  camera.top *= zoomFactor;
  camera.bottom *= zoomFactor;
  camera.updateProjectionMatrix();
});

// ═══════════════════════════════════════════════════════════
// RESIZE
// ═══════════════════════════════════════════════════════════

window.addEventListener('resize', () => {
  const aspect = window.innerWidth / window.innerHeight;

  camera.left = -frustumSize * aspect / 2;
  camera.right = frustumSize * aspect / 2;
  camera.top = frustumSize / 2;
  camera.bottom = -frustumSize / 2;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ═══════════════════════════════════════════════════════════
// TERMINAL PANEL
// ═══════════════════════════════════════════════════════════

function openTerminal(node) {
  const typeLabel = node.type === 'topic' ? 'TOPIC' : node.type === 'center' ? 'DOMAIN' : 'PERSON';
  const colorHex = '#' + node.color.toString(16).padStart(6, '0');

  terminalTitle.textContent = `${node.name}.exe`;

  terminalContent.innerHTML = `
    <div class="path">C:\\BITCOINOLOGY\\${typeLabel}\\${node.id.toUpperCase()}></div>
    <div class="entity-name" style="color: ${colorHex}">◉ ${node.name}</div>
    <div style="color: #666; margin-bottom: 12px;">[${typeLabel}]</div>
    ${node.beliefs ? `
    <div class="influence-bar">
      <span class="bar">${'█'.repeat(node.beliefs)}${'░'.repeat(10 - node.beliefs)}</span>
      <span style="color: #666"> beliefs: ${node.beliefs}</span>
    </div>
    ` : ''}
    <div class="section-header">┌─ INFO ─────────────────────────┐</div>
    <div style="padding-left: 16px; color: #ccc;">
      id: ${node.id}<br>
      type: ${node.type}<br>
      size: ${node.size.toFixed(1)}
    </div>
    <div style="color: #333">└────────────────────────────────┘</div>
  `;

  terminalPanel.classList.remove('hidden');
}

function closeTerminal() {
  terminalPanel.classList.add('hidden');
}

terminalClose.addEventListener('click', closeTerminal);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeTerminal();
});

// ═══════════════════════════════════════════════════════════
// TOPIC LEGEND
// ═══════════════════════════════════════════════════════════

const legendItems = document.getElementById('legend-items');
const topicStates = {}; // Track state: 'normal', 'highlighted', 'disabled'

// Initialize topic states and build legend
graphData.TOPICS.forEach(topic => {
  topicStates[topic.id] = 'normal';

  const item = document.createElement('div');
  item.className = 'legend-item';
  item.dataset.topicId = topic.id;

  const colorBox = document.createElement('div');
  colorBox.className = 'legend-color';
  colorBox.style.background = '#' + topic.color.toString(16).padStart(6, '0');

  const label = document.createElement('span');
  label.className = 'legend-label';
  label.textContent = topic.name;

  item.appendChild(colorBox);
  item.appendChild(label);
  legendItems.appendChild(item);

  // Click handler: cycle through normal -> highlighted -> disabled -> normal
  item.addEventListener('click', () => {
    const currentState = topicStates[topic.id];

    // Clear other highlights when highlighting a new topic
    if (currentState === 'normal') {
      // Clear any existing highlight
      Object.keys(topicStates).forEach(id => {
        if (topicStates[id] === 'highlighted') {
          topicStates[id] = 'normal';
        }
      });
      topicStates[topic.id] = 'highlighted';
    } else if (currentState === 'highlighted') {
      topicStates[topic.id] = 'disabled';
    } else {
      topicStates[topic.id] = 'normal';
    }

    updateLegendUI();
    updateGraphVisibility();
  });
});

function updateLegendUI() {
  document.querySelectorAll('.legend-item').forEach(item => {
    const topicId = item.dataset.topicId;
    const state = topicStates[topicId];

    item.classList.remove('highlighted', 'disabled');
    if (state === 'highlighted') {
      item.classList.add('highlighted');
    } else if (state === 'disabled') {
      item.classList.add('disabled');
    }
  });
}

function updateGraphVisibility() {
  const hasHighlight = Object.values(topicStates).includes('highlighted');
  const highlightedTopic = Object.keys(topicStates).find(id => topicStates[id] === 'highlighted');
  const disabledTopics = Object.keys(topicStates).filter(id => topicStates[id] === 'disabled');

  // Get all people connected to each topic
  const peopleByTopic = {};
  graphData.TOPICS.forEach(t => peopleByTopic[t.id] = new Set());

  graphData.links.forEach(link => {
    const sourceNode = link.sourceNode;
    const targetNode = link.targetNode;
    if (!sourceNode || !targetNode) return;

    // Person -> Topic link
    if (sourceNode.type === 'person' && targetNode.type === 'topic') {
      peopleByTopic[targetNode.id].add(sourceNode.id);
    }
    // Topic -> Person link (in case links go both ways)
    if (sourceNode.type === 'topic' && targetNode.type === 'person') {
      peopleByTopic[sourceNode.id].add(targetNode.id);
    }
  });

  // Update node visibility
  nodeMeshes.forEach(mesh => {
    const node = mesh.userData;
    let visible = true;
    let dimmed = false;

    if (node.type === 'topic') {
      // Hide disabled topics
      if (disabledTopics.includes(node.id)) {
        visible = false;
      }
      // Dim non-highlighted topics when one is highlighted
      if (hasHighlight && topicStates[node.id] !== 'highlighted') {
        dimmed = true;
      }
    } else if (node.type === 'person') {
      // Check which topics this person is connected to
      const connectedTopics = Object.keys(peopleByTopic).filter(tid => peopleByTopic[tid].has(node.id));

      // Hide if all connected topics are disabled
      const allDisabled = connectedTopics.every(tid => disabledTopics.includes(tid));
      if (connectedTopics.length > 0 && allDisabled) {
        visible = false;
      }

      // Dim if not connected to highlighted topic
      if (hasHighlight) {
        const connectedToHighlighted = connectedTopics.includes(highlightedTopic);
        if (!connectedToHighlighted) {
          dimmed = true;
        }
      }
    } else if (node.isCenter) {
      // Center always visible
      visible = true;
    }

    mesh.visible = visible;
    mesh.material.opacity = dimmed ? 0.15 : 1;
    mesh.material.transparent = true;
  });

  // Update link visibility
  const linkColors = linkLines.geometry.attributes.color.array;
  graphData.links.forEach((link, i) => {
    const sourceNode = link.sourceNode;
    const targetNode = link.targetNode;
    if (!sourceNode || !targetNode) return;

    let visible = true;
    let dimmed = false;

    // Get the topic involved in this link (if any)
    const topicNode = sourceNode.type === 'topic' ? sourceNode : (targetNode.type === 'topic' ? targetNode : null);

    if (topicNode) {
      // Hide links to disabled topics
      if (disabledTopics.includes(topicNode.id)) {
        visible = false;
      }
      // Dim links not connected to highlighted topic
      if (hasHighlight && topicStates[topicNode.id] !== 'highlighted') {
        dimmed = true;
      }
    } else {
      // Person-to-person link
      if (hasHighlight) {
        // Dim unless both people are connected to highlighted topic
        const sourceConnected = Object.keys(peopleByTopic).some(tid => tid === highlightedTopic && peopleByTopic[tid].has(sourceNode.id));
        const targetConnected = Object.keys(peopleByTopic).some(tid => tid === highlightedTopic && peopleByTopic[tid].has(targetNode.id));
        if (!sourceConnected || !targetConnected) {
          dimmed = true;
        }
      }
    }

    // Update link color - multiply by factor for dimming/hiding
    const idx = i * 6;
    const originalColor = new THREE.Color(link.color);
    const factor = !visible ? 0 : (dimmed ? 0.15 : 1);

    linkColors[idx] = originalColor.r * factor;
    linkColors[idx + 1] = originalColor.g * factor;
    linkColors[idx + 2] = originalColor.b * factor;
    linkColors[idx + 3] = originalColor.r * factor;
    linkColors[idx + 4] = originalColor.g * factor;
    linkColors[idx + 5] = originalColor.b * factor;
  });

  linkLines.geometry.attributes.color.needsUpdate = true;
}

console.log('Three.js 2D Graph loaded:', graphData.nodes.length, 'nodes');
