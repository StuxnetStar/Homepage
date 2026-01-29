import * as THREE from 'three';

// ═══════════════════════════════════════════════════════════
// BITCOINOLOGY v2 - 16-BIT MAGIC ORB
// Shatter + Dissolve/Heal + Brownian
// ═══════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────
// CONFIGURATION
// ─────────────────────────────────────────────────────────────

const CONFIG = {
  // 16-bit style (no filter - actual pixel art)
  pixelSize: 6,                // Base pixel unit size for the art style

  // Colors - Magic orb palette (updated for better contrast with #1a1a2e background)
  orbCoreColor: 0xff8c00,      // Bright pixel orange (matches design system)
  orbGlowColor: 0xffaa00,      // Lighter orange glow
  crackColor: 0x66ccff,        // Blue/cyan crack light
  crackGlowColor: 0xffffff,    // White hot center of cracks
  nodeColor: 0xff8c00,         // Bright pixel orange (matches design system)
  backgroundColor: 0x1a1a2e,   // Match CSS background exactly

  // Sizing (in pixel units)
  orbSize: 50,
  nodeMinPixels: 1,            // Minimum node size in pixel units
  nodeMaxPixels: 3,            // Maximum node size in pixel units
  minOpacity: 0.4,
  maxOpacity: 1.0,
  minHitRadius: 18,

  // Animation timing
  crackDuration: 1200,         // Cracks form
  shatterDuration: 600,        // Orb breaks apart
  scatterDuration: 1200,       // Nodes fly out
  dissolveDuration: 1500,
  healDuration: 1000,
  idleTimeout: 20000,

  // Brownian motion
  brownianStrength: 0.12,
  brownianDamping: 0.98,

  // Layout
  spreadRadius: 260,
};

// ─────────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────────

let state = 'collapsed';
let animationStartTime = 0;
let lastInteractionTime = Date.now();
let time = 0;

// ─────────────────────────────────────────────────────────────
// THREE.JS SETUP (Low-res for 16-bit look)
// ─────────────────────────────────────────────────────────────

const container = document.getElementById('viz-container');
const canvas = document.getElementById('graph-canvas');

function getContainerSize() {
  const rect = container.getBoundingClientRect();
  return Math.min(rect.width, rect.height);
}

let containerSize = getContainerSize();
const frustumSize = 600;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

const camera = new THREE.OrthographicCamera(
  -frustumSize / 2, frustumSize / 2,
  frustumSize / 2, -frustumSize / 2,
  0.1, 1000
);
camera.position.z = 100;

// Full resolution rendering - pixel art is done with geometry, not filter
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setSize(containerSize, containerSize);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// ─────────────────────────────────────────────────────────────
// PIXEL ART GEOMETRIES
// ─────────────────────────────────────────────────────────────

// Square geometry for pixel nodes
const pixelGeometry = new THREE.PlaneGeometry(1, 1);

// Orb made of concentric squares (chunky circle approximation)
function createPixelCircle(radius, segments, isGlow = false) {
  const group = new THREE.Group();
  const pixelSize = radius / segments;

  for (let y = -segments; y <= segments; y++) {
    for (let x = -segments; x <= segments; x++) {
      const dist = Math.sqrt(x * x + y * y);
      if (dist <= segments) {
        const pixel = new THREE.Mesh(
          pixelGeometry,
          new THREE.MeshBasicMaterial({
            color: CONFIG.orbCoreColor,
            transparent: true
          })
        );
        pixel.scale.setScalar(pixelSize);
        const posX = x * pixelSize;
        const posY = y * pixelSize;
        pixel.position.set(posX, posY, 0);

        // Store original position for reset
        pixel.userData.originalX = posX;
        pixel.userData.originalY = posY;
        pixel.userData.originalScale = pixelSize;

        // Color gradient - brighter in center
        const brightness = 1 - (dist / segments) * 0.4;
        if (isGlow) {
          pixel.material.color.set(CONFIG.orbGlowColor);
          pixel.material.opacity = 0.4;
          pixel.userData.originalOpacity = 0.4;
        } else {
          // Use bright orange from design system with gradient
          const orangeR = 1.0;
          const orangeG = 0.55 * brightness;  // Varies from ~0.33 to 0.55
          const orangeB = 0.0;
          pixel.material.color.setRGB(orangeR, orangeG, orangeB);
          pixel.userData.originalColor = { r: orangeR, g: orangeG, b: orangeB };
          pixel.userData.originalOpacity = 1;
        }

        group.add(pixel);
      }
    }
  }
  return group;
}

// ─────────────────────────────────────────────────────────────
// MAGIC ORB
// ─────────────────────────────────────────────────────────────

const orbGroup = new THREE.Group();
scene.add(orbGroup);

// Core orb pixels
const orbCore = createPixelCircle(CONFIG.orbSize, 8, false);
orbGroup.add(orbCore);

// Glow layer (slightly larger, transparent)
const orbGlow = createPixelCircle(CONFIG.orbSize * 1.2, 6, true);
orbGlow.position.z = -0.1;
orbGroup.add(orbGlow);

orbGroup.userData = { isOrb: true };
orbGroup.visible = true;  // Ensure orb is visible on load

// ─────────────────────────────────────────────────────────────
// CRACKS (pixel art style)
// ─────────────────────────────────────────────────────────────

const cracks = [];
const numCracks = 6;

for (let i = 0; i < numCracks; i++) {
  const crack = new THREE.Group();
  const angle = (i / numCracks) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
  const length = CONFIG.orbSize * (0.7 + Math.random() * 0.5);
  const segments = Math.floor(length / 6);

  // Build crack as chain of pixel squares
  let x = 0, y = 0;
  for (let j = 0; j < segments; j++) {
    const pixel = new THREE.Mesh(
      pixelGeometry,
      new THREE.MeshBasicMaterial({
        color: CONFIG.crackColor,
        transparent: true,
        opacity: 0
      })
    );

    // Move outward with some jitter
    const stepAngle = angle + (Math.random() - 0.5) * 0.5;
    x += Math.cos(stepAngle) * 6;
    y += Math.sin(stepAngle) * 6;

    pixel.position.set(x, y, 0.5);
    pixel.scale.setScalar(4 + Math.random() * 2);

    // Inner pixels are brighter (white hot)
    if (j < segments * 0.3) {
      pixel.material.color.set(CONFIG.crackGlowColor);
    }

    crack.add(pixel);
  }

  crack.userData = { angle, length, segments };
  crack.visible = false;
  orbGroup.add(crack);
  cracks.push(crack);
}

// ─────────────────────────────────────────────────────────────
// PARTICLE SPARKS (for magic effect)
// ─────────────────────────────────────────────────────────────

const sparks = [];
const numSparks = 30;

for (let i = 0; i < numSparks; i++) {
  const spark = new THREE.Mesh(
    pixelGeometry,
    new THREE.MeshBasicMaterial({
      color: Math.random() > 0.5 ? CONFIG.crackColor : CONFIG.crackGlowColor,
      transparent: true,
      opacity: 0
    })
  );
  spark.scale.setScalar(2 + Math.random() * 3);
  spark.visible = false;
  spark.userData = {
    vx: 0, vy: 0,
    life: 0
  };
  scene.add(spark);
  sparks.push(spark);
}

let orbPulse = 0;

// ─────────────────────────────────────────────────────────────
// PEOPLE NODES (squares or profile pictures)
// ─────────────────────────────────────────────────────────────

const nodeMeshes = [];
const hitMeshes = [];
const nodeData = [];
const hitGeometry = new THREE.CircleGeometry(1, 16);
const textureLoader = new THREE.TextureLoader();

// Geometry for profile picture nodes (circular)
const profileGeometry = new THREE.CircleGeometry(1, 32);

graphData.people.forEach((person, i) => {
  const normalizedConfidence = person.confidence / 100;
  const pixelUnits = CONFIG.nodeMinPixels + Math.floor(normalizedConfidence * (CONFIG.nodeMaxPixels - CONFIG.nodeMinPixels + 1));
  const size = pixelUnits * CONFIG.pixelSize;
  const opacity = CONFIG.minOpacity + normalizedConfidence * (CONFIG.maxOpacity - CONFIG.minOpacity);

  let mesh;
  let material;

  // Check if person has a profile image
  if (person.image) {
    // Create circular node with profile picture
    material = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });

    // Load texture asynchronously
    textureLoader.load(
      person.image,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        material.map = texture;
        material.needsUpdate = true;
      },
      undefined,
      (error) => {
        // Fallback to color if image fails to load
        console.warn(`Failed to load image for ${person.name}`);
        material.color = new THREE.Color(CONFIG.nodeColor);
      }
    );

    mesh = new THREE.Mesh(profileGeometry, material);
  } else {
    // Pixel square node (no image)
    material = new THREE.MeshBasicMaterial({
      color: CONFIG.nodeColor,
      transparent: true,
      opacity: 0
    });
    mesh = new THREE.Mesh(pixelGeometry, material);
  }

  mesh.scale.set(size, size, 1);
  mesh.position.set(0, 0, 0);
  mesh.visible = false;

  // Hit mesh (invisible, for clicking)
  const hitSize = Math.max(size, CONFIG.minHitRadius);
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  const hitMesh = new THREE.Mesh(hitGeometry, hitMaterial);
  hitMesh.scale.setScalar(hitSize);
  hitMesh.position.set(0, 0, 0.1);
  hitMesh.visible = false;

  const angle = (i / graphData.people.length) * Math.PI * 2 + Math.random() * 0.5;
  const radius = CONFIG.spreadRadius * (0.3 + Math.random() * 0.7);

  const userData = {
    person, index: i, size, pixelUnits, hitSize, targetOpacity: opacity,
    hasImage: !!person.image,
    x: 0, y: 0, vx: 0, vy: 0,
    shatterAngle: angle + (Math.random() - 0.5) * 0.6,
    shatterVelocity: 6 + Math.random() * 5,
    targetX: Math.cos(angle) * radius + (Math.random() - 0.5) * 50,
    targetY: Math.sin(angle) * radius + (Math.random() - 0.5) * 50,
    visualMesh: mesh,
    hitMesh: hitMesh
  };

  mesh.userData = userData;
  hitMesh.userData = userData;

  scene.add(mesh);
  scene.add(hitMesh);
  nodeMeshes.push(mesh);
  hitMeshes.push(hitMesh);
  nodeData.push(userData);
});

document.getElementById('node-count').textContent = graphData.people.length;

// ─────────────────────────────────────────────────────────────
// ANIMATION: CRACKING
// ─────────────────────────────────────────────────────────────

function startExplosion() {
  if (state !== 'collapsed') return;

  state = 'cracking';
  animationStartTime = Date.now();
  lastInteractionTime = Date.now();

  cracks.forEach(crack => {
    crack.visible = true;
  });
}

function updateCracking() {
  const elapsed = Date.now() - animationStartTime;
  const progress = Math.min(elapsed / CONFIG.crackDuration, 1);

  // Cracks grow outward
  cracks.forEach(crack => {
    const numVisible = Math.floor(progress * crack.userData.segments);
    crack.children.forEach((pixel, idx) => {
      if (idx < numVisible) {
        pixel.material.opacity = 0.8 + Math.sin(time * 0.1 + idx) * 0.2;
      } else {
        pixel.material.opacity = 0;
      }
    });
  });

  // Orb flickers and shakes
  const shake = Math.sin(progress * Math.PI * 12) * progress * 3;
  orbGroup.position.x = shake;
  orbGroup.position.y = shake * 0.7;

  // Light bleeds through - orb gets brighter
  orbCore.children.forEach(pixel => {
    const flicker = 1 + progress * 0.5 + Math.sin(time * 0.2) * 0.1;
    pixel.material.color.setRGB(flicker, flicker * 0.5, progress * 0.3);
  });

  if (progress >= 1) {
    state = 'shattering';
    animationStartTime = Date.now();
  }
}

function updateShattering() {
  const elapsed = Date.now() - animationStartTime;
  const progress = Math.min(elapsed / CONFIG.shatterDuration, 1);

  // Orb breaks apart - pixels fly outward
  const explodeForce = Math.pow(progress, 0.5) * 80;
  orbCore.children.forEach((pixel, idx) => {
    const angle = (idx / orbCore.children.length) * Math.PI * 2;
    pixel.position.x += Math.cos(angle) * explodeForce * 0.1;
    pixel.position.y += Math.sin(angle) * explodeForce * 0.1;
    pixel.material.opacity = 1 - progress;
  });

  orbGlow.children.forEach((pixel, idx) => {
    const angle = (idx / orbGlow.children.length) * Math.PI * 2;
    pixel.position.x += Math.cos(angle) * explodeForce * 0.15;
    pixel.position.y += Math.sin(angle) * explodeForce * 0.15;
    pixel.material.opacity = 0.3 * (1 - progress);
  });

  // Cracks flash bright then fade
  cracks.forEach(crack => {
    crack.children.forEach(pixel => {
      pixel.material.opacity = (1 - progress) * 1.2;
    });
  });

  // Spawn sparks
  if (Math.random() < 0.5) {
    const spark = sparks.find(s => s.userData.life <= 0);
    if (spark) {
      spark.visible = true;
      spark.position.set(
        orbGroup.position.x + (Math.random() - 0.5) * 40,
        orbGroup.position.y + (Math.random() - 0.5) * 40,
        0.5
      );
      spark.userData.vx = (Math.random() - 0.5) * 8;
      spark.userData.vy = (Math.random() - 0.5) * 8;
      spark.userData.life = 30;
      spark.material.opacity = 1;
    }
  }

  if (progress >= 1) {
    state = 'scattering';
    animationStartTime = Date.now();

    orbGroup.visible = false;
    cracks.forEach(c => c.visible = false);

    // Show nodes at center
    nodeData.forEach(data => {
      data.visualMesh.visible = true;
      data.hitMesh.visible = true;
      data.x = 0;
      data.y = 0;
      data.vx = Math.cos(data.shatterAngle) * data.shatterVelocity;
      data.vy = Math.sin(data.shatterAngle) * data.shatterVelocity;
      data.visualMesh.material.opacity = data.targetOpacity;
    });
  }
}

function updateScattering() {
  const elapsed = Date.now() - animationStartTime;
  const progress = Math.min(elapsed / CONFIG.scatterDuration, 1);

  const decel = 0.94;

  nodeData.forEach(data => {
    data.vx *= decel;
    data.vy *= decel;
    data.x += data.vx;
    data.y += data.vy;

    if (progress > 0.4) {
      const settleProgress = (progress - 0.4) / 0.6;
      const ease = settleProgress * settleProgress;
      data.x += (data.targetX - data.x) * ease * 0.08;
      data.y += (data.targetY - data.y) * ease * 0.08;
    }

    data.visualMesh.position.set(data.x, data.y, 0);
    data.hitMesh.position.set(data.x, data.y, 0.1);
  });

  if (progress >= 1) {
    state = 'expanded';
    nodeData.forEach(data => {
      data.x = data.targetX;
      data.y = data.targetY;
      data.vx = 0;
      data.vy = 0;
    });
  }
}

// ─────────────────────────────────────────────────────────────
// ANIMATION: DISSOLVE + HEAL
// ─────────────────────────────────────────────────────────────

function startCollapse() {
  if (state !== 'expanded') return;

  state = 'dissolving';
  animationStartTime = Date.now();

  nodeData.forEach(data => {
    data.collapseStartX = data.x;
    data.collapseStartY = data.y;
  });
}

function updateDissolve() {
  const elapsed = Date.now() - animationStartTime;
  const progress = Math.min(elapsed / CONFIG.dissolveDuration, 1);

  const eased = Math.pow(progress, 1.5);

  nodeData.forEach(data => {
    data.x = data.collapseStartX * (1 - eased);
    data.y = data.collapseStartY * (1 - eased);

    // Flicker as dissolving
    const flicker = 1 - Math.random() * 0.15 * progress;
    data.visualMesh.material.opacity = data.targetOpacity * (1 - eased) * flicker;

    data.visualMesh.position.set(data.x, data.y, 0);
    data.hitMesh.position.set(data.x, data.y, 0.1);
  });

  // Spawn return sparks
  if (progress > 0.3 && Math.random() < 0.3) {
    const spark = sparks.find(s => s.userData.life <= 0);
    if (spark) {
      const randomNode = nodeData[Math.floor(Math.random() * nodeData.length)];
      spark.visible = true;
      spark.position.set(randomNode.x, randomNode.y, 0.5);
      spark.userData.vx = -randomNode.x * 0.05;
      spark.userData.vy = -randomNode.y * 0.05;
      spark.userData.life = 20;
      spark.material.opacity = 0.8;
    }
  }

  if (progress >= 1) {
    state = 'healing';
    animationStartTime = Date.now();

    nodeData.forEach(data => {
      data.visualMesh.visible = false;
      data.hitMesh.visible = false;
    });

    // Reset and show orb with cracks
    resetOrb();
    orbGroup.visible = true;
    orbGroup.position.set(0, 0, 0);

    // Start with cracks visible
    cracks.forEach(crack => {
      crack.visible = true;
      crack.children.forEach(pixel => {
        pixel.material.opacity = 0.7;
      });
    });

    // Orb starts dim
    orbCore.children.forEach(pixel => {
      pixel.material.opacity = 0.4;
    });
    orbGlow.children.forEach(pixel => {
      pixel.material.opacity = 0.1;
    });
  }
}

function updateHeal() {
  const elapsed = Date.now() - animationStartTime;
  const progress = Math.min(elapsed / CONFIG.healDuration, 1);

  const eased = 1 - Math.pow(1 - progress, 2);

  // Cracks glow bright then seal
  cracks.forEach(crack => {
    crack.children.forEach((pixel, idx) => {
      // Glow intensifies then fades
      const glowPeak = Math.sin(progress * Math.PI);
      const sealProgress = Math.max(0, (progress - 0.3) / 0.7);

      pixel.material.opacity = (0.7 + glowPeak * 0.5) * (1 - sealProgress);

      // Color shifts from blue to orange as it heals
      const r = 0.4 + sealProgress * 0.6;
      const g = 0.8 - sealProgress * 0.3;
      const b = 1 - sealProgress * 0.7;
      pixel.material.color.setRGB(r, g, b);
    });
  });

  // Orb brightens
  orbCore.children.forEach(pixel => {
    pixel.material.opacity = 0.4 + eased * 0.6;
  });
  orbGlow.children.forEach(pixel => {
    pixel.material.opacity = 0.1 + eased * 0.2;
  });

  if (progress >= 1) {
    state = 'collapsed';
    cracks.forEach(crack => {
      crack.visible = false;
    });
    nodeData.forEach(data => {
      data.collapseStartX = null;
      data.collapseStartY = null;
    });
  }
}

function resetOrb() {
  // Reset orb pixels to original stored positions
  orbCore.children.forEach(pixel => {
    pixel.position.set(pixel.userData.originalX, pixel.userData.originalY, 0);
    pixel.scale.setScalar(pixel.userData.originalScale);
    pixel.material.opacity = pixel.userData.originalOpacity;
    if (pixel.userData.originalColor) {
      pixel.material.color.setRGB(
        pixel.userData.originalColor.r,
        pixel.userData.originalColor.g,
        pixel.userData.originalColor.b
      );
    }
  });

  orbGlow.children.forEach(pixel => {
    pixel.position.set(pixel.userData.originalX, pixel.userData.originalY, 0);
    pixel.scale.setScalar(pixel.userData.originalScale);
    pixel.material.opacity = pixel.userData.originalOpacity;
    pixel.material.color.set(CONFIG.orbGlowColor);
  });
}

// ─────────────────────────────────────────────────────────────
// BROWNIAN MOTION
// ─────────────────────────────────────────────────────────────

function updateBrownianMotion() {
  nodeData.forEach(data => {
    data.vx += (Math.random() - 0.5) * CONFIG.brownianStrength;
    data.vy += (Math.random() - 0.5) * CONFIG.brownianStrength;

    data.vx *= CONFIG.brownianDamping;
    data.vy *= CONFIG.brownianDamping;

    data.x += data.vx;
    data.y += data.vy;

    const dist = Math.sqrt(data.x * data.x + data.y * data.y);
    if (dist > CONFIG.spreadRadius * 1.2) {
      data.vx -= data.x * 0.01;
      data.vy -= data.y * 0.01;
    }

    data.visualMesh.position.set(data.x, data.y, 0);
    data.hitMesh.position.set(data.x, data.y, 0.1);
  });
}

// ─────────────────────────────────────────────────────────────
// ORB PULSE
// ─────────────────────────────────────────────────────────────

function updateOrbPulse() {
  orbPulse += 0.03;

  // Gentle pulse
  const pulse = 1 + Math.sin(orbPulse) * 0.08;
  orbGroup.scale.setScalar(pulse);

  // Glow flickers
  orbGlow.children.forEach((pixel, idx) => {
    pixel.material.opacity = 0.35 + Math.sin(orbPulse + idx * 0.2) * 0.15;
  });
}

// ─────────────────────────────────────────────────────────────
// SPARKS UPDATE
// ─────────────────────────────────────────────────────────────

function updateSparks() {
  sparks.forEach(spark => {
    if (spark.userData.life > 0) {
      spark.userData.life--;
      spark.position.x += spark.userData.vx;
      spark.position.y += spark.userData.vy;
      spark.userData.vx *= 0.95;
      spark.userData.vy *= 0.95;
      spark.material.opacity = spark.userData.life / 30;

      if (spark.userData.life <= 0) {
        spark.visible = false;
      }
    }
  });
}

// ─────────────────────────────────────────────────────────────
// IDLE TIMEOUT
// ─────────────────────────────────────────────────────────────

// Idle timeout disabled - graph only resets on page refresh
// function checkIdleTimeout() {
//   if (state === 'expanded') {
//     if (Date.now() - lastInteractionTime > CONFIG.idleTimeout) {
//       startCollapse();
//     }
//   }
// }

// ─────────────────────────────────────────────────────────────
// TERMINAL PANEL
// ─────────────────────────────────────────────────────────────

const terminalPanel = document.getElementById('terminal-panel');
const terminalTitle = document.getElementById('terminal-title');
const terminalContent = document.getElementById('terminal-content');
const terminalClose = document.getElementById('terminal-close');

function openTerminal(person) {
  const confidenceLevel = Math.round(person.confidence);

  terminalTitle.textContent = 'BELIEF ENGINES // CONTRIBUTOR LICENSE';

  // Generate placeholder data (replace with real data)
  const beliefs = person.beliefs?.length || Math.floor(Math.random() * 20) + 1;
  const posts = Math.floor(Math.random() * 150) + 1;
  const links = Math.floor(Math.random() * 80) + 5;

  // Photo
  const photoContent = person.image
    ? `<img src="${person.image}" alt="${person.name}">`
    : `<div class="id-photo-placeholder">?</div>`;

  // Fields - add these to your data
  const occupation = person.occupation || 'CONTRIBUTOR';
  const licenseClass = person.class || 'STANDARD';
  const idNumber = person.id.toUpperCase().replace('PERSON_', 'BE-');
  const issueDate = person.issueDate || '2026';

  terminalContent.innerHTML = `
    <div class="id-card">
      <div class="id-card-main">
        <div class="id-photo-section">
          <div class="id-photo">
            ${photoContent}
          </div>
          <div class="id-class-badge">CLASS ${licenseClass}</div>
        </div>
        <div class="id-info-section">
          <div class="id-field">
            <span class="id-label">Name</span>
            <span class="id-value name">${person.name}</span>
          </div>
          <div class="id-field">
            <span class="id-label">Occupation</span>
            <span class="id-value">${occupation}</span>
          </div>
          <div class="id-fields-row">
            <div class="id-field">
              <span class="id-label">License No.</span>
              <span class="id-value">${idNumber}</span>
            </div>
            <div class="id-field">
              <span class="id-label">Since</span>
              <span class="id-value">${issueDate}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="id-confidence-section">
        <div class="confidence-row">
          <span class="confidence-label">Confidence</span>
          <div class="confidence-meter">
            <div class="confidence-fill" style="width: ${confidenceLevel}%"></div>
          </div>
          <span class="confidence-value">${confidenceLevel}%</span>
        </div>
      </div>

      <div class="id-stats-bar">
        <div class="id-stat">
          <div class="stat-value">${beliefs}</div>
          <div class="stat-label">Beliefs</div>
        </div>
        <div class="id-stat">
          <div class="stat-value">${posts}</div>
          <div class="stat-label">Posts</div>
        </div>
        <div class="id-stat">
          <div class="stat-value">${links}</div>
          <div class="stat-label">Links</div>
        </div>
      </div>

      <div class="id-action">
        <button class="view-profile-btn">VIEW FULL PROFILE</button>
      </div>
    </div>
  `;

  terminalPanel.classList.remove('hidden');
  lastInteractionTime = Date.now();
}

function closeTerminal() {
  terminalPanel.classList.add('hidden');
}

terminalClose.addEventListener('click', closeTerminal);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeTerminal();
});

// ─────────────────────────────────────────────────────────────
// INTERACTION
// ─────────────────────────────────────────────────────────────

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function handleInteraction(clientX, clientY) {
  lastInteractionTime = Date.now();

  const rect = canvas.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  if (state === 'collapsed') {
    // Check orb click (use a simple distance check since orb is a group)
    const worldPoint = new THREE.Vector3(pointer.x, pointer.y, 0).unproject(camera);
    const dist = Math.sqrt(worldPoint.x * worldPoint.x + worldPoint.y * worldPoint.y);
    if (dist < CONFIG.orbSize * 1.5) {
      startExplosion();
    }
  } else if (state === 'expanded') {
    const intersects = raycaster.intersectObjects(hitMeshes);
    if (intersects.length > 0) {
      openTerminal(intersects[0].object.userData.person);
    } else {
      closeTerminal();
    }
  }
}

canvas.addEventListener('click', e => handleInteraction(e.clientX, e.clientY));
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (e.touches.length === 1) {
    handleInteraction(e.touches[0].clientX, e.touches[0].clientY);
  }
}, { passive: false });

canvas.addEventListener('mousemove', () => {
  if (state === 'expanded') lastInteractionTime = Date.now();
});
canvas.addEventListener('touchmove', () => {
  if (state === 'expanded') lastInteractionTime = Date.now();
});

// ─────────────────────────────────────────────────────────────
// RESIZE
// ─────────────────────────────────────────────────────────────

function handleResize() {
  containerSize = getContainerSize();
  renderer.setSize(containerSize, containerSize);
}

window.addEventListener('resize', handleResize);

// ─────────────────────────────────────────────────────────────
// ANIMATION LOOP
// ─────────────────────────────────────────────────────────────

function animate() {
  requestAnimationFrame(animate);
  time++;

  updateSparks();

  switch (state) {
    case 'collapsed':
      updateOrbPulse();
      break;
    case 'cracking':
      updateCracking();
      break;
    case 'shattering':
      updateShattering();
      break;
    case 'scattering':
      updateScattering();
      break;
    case 'expanded':
      updateBrownianMotion();
      // checkIdleTimeout(); // Disabled - only reset on page refresh
      break;
    case 'dissolving':
      updateDissolve();
      break;
    case 'healing':
      updateHeal();
      break;
  }

  renderer.render(scene, camera);
}

animate();

console.log('BITCOINOLOGY v2 loaded - 16-bit Magic Orb');
console.log('Orb core children:', orbCore.children.length);
console.log('Orb visible:', orbGroup.visible);
console.log('Background color:', scene.background.getHexString());
console.log('Sample orb pixel color:', orbCore.children[0]?.material.color.getHexString());

// ─────────────────────────────────────────────────────────────
// AUTO-EXPANDING SEARCH BAR
// ─────────────────────────────────────────────────────────────

const searchInput = document.querySelector('.search-input');

if (searchInput) {
  // Auto-expand textarea as user types
  searchInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = this.scrollHeight + 'px';
  });

  // Don't set initial height - let CSS handle it
}
