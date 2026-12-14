
import * as THREE from "three";

// DASI BATTLEGROUND - 3D CITY PROTOTYPE

const game = document.getElementById("game");
game.innerHTML = "";

game.style.position = "relative";
game.style.display = "block";
game.style.padding = "0";
game.style.overflow = "hidden";
game.style.background = "#91b9d0";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b9d0);
scene.fog = new THREE.Fog(0x91b9d0, 90, 260);

const camera = new THREE.PerspectiveCamera(
  65, game.clientWidth / game.clientHeight, 0.1, 500
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(game.clientWidth, game.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
game.appendChild(renderer.domElement);

// LIGHTS
scene.add(new THREE.HemisphereLight(0xffffff, 0x53634b, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(40, 80, 30);
sunlight.castShadow = true;
scene.add(sunlight);

// MATERIALS
const grassMat = new THREE.MeshStandardMaterial({ color: 0x648d50 });
const roadMat = new THREE.MeshStandardMaterial({ color: 0x34383c });
const lineMat = new THREE.MeshStandardMaterial({ color: 0xf4d46b });
const buildingColors = [0xc9bba5, 0xd7d0c3, 0xb9c6c8, 0xd4b9a5];

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  grassMat
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ROADS
function road(x, z, width, depth) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.12, depth),
    roadMat
  );
  mesh.position.set(x, 0.07, z);
  scene.add(mesh);
}

road(0, 0, 300, 13);
road(0, 0, 13, 300);
road(0, 55, 300, 10);
road(55, 0, 10, 300);
road(-55, 0, 10, 300);

// ROAD LINES
for (let i = -140; i < 145; i += 12) {
  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(5, 0.03, 0.25),
    lineMat
  );
  dash.position.set(i, 0.15, 0);
  scene.add(dash);
}

// BUILDINGS
function building(x, z, w, h, d) {
  const material = new THREE.MeshStandardMaterial({
    color: buildingColors[
      Math.floor(Math.random() * buildingColors.length)
    ]
  });

  const house = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );

  house.position.set(x, h / 2, z);
  house.castShadow = true;
  house.receiveShadow = true;
  scene.add(house);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.5, 0.5, d + 0.5),
    new THREE.MeshStandardMaterial({ color: 0x77716a })
  );
  roof.position.set(x, h + 0.25, z);
  scene.add(roof);
}

// CITY BLOCKS
for (let x = -120; x <= 120; x += 24) {
  for (let z = -120; z <= 120; z += 24) {
    if (Math.abs(x) < 13 || Math.abs(z) < 13 ||
        Math.abs(x - 55) < 10 || Math.abs(z - 55) < 10 ||
        Math.abs(x + 55) < 10 || Math.abs(z + 55) < 10) {
      continue;
    }

    const height = 7 + Math.random() * 16;
    building(x, z, 12, height, 12);
  }
}

// TREES
function tree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.4, 3),
    new THREE.MeshStandardMaterial({ color: 0x79502e })
  );
  trunk.position.set(x, 1.5, z);
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x286b37 })
  );
  leaves.position.set(x, 4, z);
  scene.add(leaves);
}

for (let i = 0; i < 45; i++) {
  const x = Math.random() * 260 - 130;
  const z = Math.random() * 260 - 130;
  if (Math.abs(x) > 12 && Math.abs(z) > 12) tree(x, z);
}

// PLAYER
const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.BoxGeometry(1.1, 1.8, 0.65),
  new THREE.MeshStandardMaterial({ color: 0x2458b0 })
);
body.position.y = 1.4;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.48, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xd6a078 })
);
head.position.y = 2.65;
player.add(head);

scene.add(player);
player.position.set(3, 0, 5);

// CAMERA
let angle = 0;
let cameraDistance = 11;
let cameraHeight = 6;
let dragging = false;
let lastX = 0;
let lastY = 0;

function updateCamera() {
  camera.position.set(
    player.position.x + Math.sin(angle) * cameraDistance,
    player.position.y + cameraHeight,
    player.position.z + Math.cos(angle) * cameraDistance
  );
  camera.lookAt(
    player.position.x,
    player.position.y + 1.2,
    player.position.z
  );
}

renderer.domElement.addEventListener("pointerdown", e => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});

window.addEventListener("pointerup", () => dragging = false);

window.addEventListener("pointermove", e => {
  if (!dragging) return;
  angle -= (e.clientX - lastX) * 0.008;
  cameraHeight = Math.max(2, Math.min(14,
    cameraHeight + (e.clientY - lastY) * 0.04
  ));
  lastX = e.clientX;
  lastY = e.clientY;
});

// MOVEMENT
const keys = {};
window.addEventListener("keydown", e => keys[e.key.toLowerCase()] = true);
window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

const controls = document.createElement("div");
controls.style.cssText = `
 position:absolute;bottom:12px;left:12px;
 display:grid;grid-template-columns:48px 48px 48px;
 gap:5px;z-index:5;
`;

function controlButton(label, key) {
  const b = document.createElement("button");
  b.textContent = label;
  b.style.cssText = `
    width:48px;height:48px;border:0;border-radius:12px;
    background:#182832dd;color:white;font-size:20px;
  `;
  b.addEventListener("pointerdown", e => {
    e.preventDefault(); keys[key] = true;
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(event => {
    b.addEventListener(event, () => keys[key] = false);
  });
  controls.appendChild(b);
}

controlButton("↑", "w");
controlButton("←", "a");
controlButton("↓", "s");
controlButton("→", "d");
game.appendChild(controls);

// GAME LABEL
const label = document.createElement("div");
label.textContent = "CHANDIGARH • 3D WORLD";
label.style.cssText = `
 position:absolute;top:10px;left:10px;
 background:#101820cc;color:#ffd36a;
 padding:9px 12px;border-radius:8px;
 font-size:12px;font-weight:bold;
`;
game.appendChild(label);

// GAME LOOP
function animate() {
  requestAnimationFrame(animate);

  const speed = 0.16;
  const forward = new THREE.Vector3(
    -Math.sin(angle), 0, -Math.cos(angle)
  );
  const right = new THREE.Vector3(
    Math.cos(angle), 0, -Math.sin(angle)
  );

  let moving = false;

  if (keys.w || keys.arrowup) {
    player.position.addScaledVector(forward, speed);
    moving = true;
  }
  if (keys.s || keys.arrowdown) {
    player.position.addScaledVector(forward, -speed);
    moving = true;
  }
  if (keys.a || keys.arrowleft) {
    player.position.addScaledVector(right, -speed);
    moving = true;
  }
  if (keys.d || keys.arrowright) {
    player.position.addScaledVector(right, speed);
    moving = true;
  }

  if (moving) {
    player.rotation.y = Math.atan2(-forward.x, -forward.z);
  }

  updateCamera();
  renderer.render(scene, camera);
}

updateCamera();
animate();

// RESIZE
window.addEventListener("resize", () => {
  camera.aspect = game.clientWidth / game.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(game.clientWidth, game.clientHeight);
});
