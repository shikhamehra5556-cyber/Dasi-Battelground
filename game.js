
import * as THREE from "three";

// DASI BATTLEGROUND — Chandigarh 3D map prototype
// Map data © OpenStreetMap contributors (ODbL).

const game = document.getElementById("game");
const status = document.getElementById("status");

if (!game) throw new Error("Game container #game not found");

game.innerHTML = "";
Object.assign(game.style, {
  position: "relative",
  display: "block",
  padding: "0",
  overflow: "hidden",
  background: "#9fc5d8"
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc5d8);
scene.fog = new THREE.Fog(0x9fc5d8, 450, 4200);

const camera = new THREE.PerspectiveCamera(
  65,
  game.clientWidth / game.clientHeight,
  0.1,
  10000
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(game.clientWidth, game.clientHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
renderer.shadowMap.enabled = true;
game.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x65735a, 2));

const sun = new THREE.DirectionalLight(0xfff1d5, 2);
sun.position.set(-500, 900, 400);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const mat = {
  grass: new THREE.MeshStandardMaterial({ color: 0x78975b }),
  road: new THREE.MeshStandardMaterial({
    color: 0x343a3d,
    roughness: 0.95
  }),
  mainRoad: new THREE.MeshStandardMaterial({
    color: 0x292f33,
    roughness: 0.9
  }),
  park: new THREE.MeshStandardMaterial({ color: 0x548b4e }),
  buildings: [
    0xc9c0ae,
    0xd6d0c2,
    0xb7c6c8,
    0xd0b9a6,
    0xb9b8ad
  ].map(color => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88
  }))
};

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(12000, 12000),
  mat.grass
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.12;
ground.receiveShadow = true;
scene.add(ground);

const city = new THREE.Group();
scene.add(city);

function localPoint(lon, lat, originLon, originLat) {
  return new THREE.Vector3(
    (lon - originLon) * 111320 *
      Math.cos(originLat * Math.PI / 180),
    0,
    -(lat - originLat) * 111320
  );
}

function addRoad(points, width, material) {
  if (points.length < 2) return;

  const vertices = [];
  const indices = [];

  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];

    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;

    const ox = -dz / len * width / 2;
    const oz = dx / len * width / 2;

    vertices.push(
      points[i].x + ox, 0.04, points[i].z + oz,
      points[i].x - ox, 0.04, points[i].z - oz
    );

    if (i < points.length - 1) {
      const n = i * 2;
      indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  city.add(mesh);
}

function footprint(coords, originLon, originLat) {
  const shape = new THREE.Shape();

  const first = localPoint(
    coords[0].lon,
    coords[0].lat,
    originLon,
    originLat
  );

  shape.moveTo(first.x, -first.z);

  for (let i = 1; i < coords.length; i++) {
    const p = localPoint(
      coords[i].lon,
      coords[i].lat,
      originLon,
      originLat
    );
    shape.lineTo(p.x, -p.z);
  }

  shape.closePath();
  return shape;
}

function addBuilding(coords, tags, originLon, originLat) {
  if (!coords || coords.length < 4) return;

  const shape = footprint(coords, originLon, originLat);
  const levels = Number(tags["building:levels"] || 0);
  const taggedHeight = parseFloat(
    tags.height || tags["building:height"] || 0
  );

  const height = Math.max(
    4,
    Math.min(
      85,
      taggedHeight || (levels ? levels * 3.1 : 7 + Math.random() * 8)
    )
  );

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false
  });

  geo.rotateX(-Math.PI / 2);

  const building = new THREE.Mesh(
    geo,
    mat.buildings[
      Math.floor(Math.random() * mat.buildings.length)
    ]
  );

  building.position.y = 0.12;
  building.castShadow = true;
  building.receiveShadow = true;
  city.add(building);
}

function addPark(coords, originLon, originLat) {
  if (!coords || coords.length < 4) return;

  const geo = new THREE.ShapeGeometry(
    footprint(coords, originLon, originLat)
  );

  geo.rotateX(-Math.PI / 2);

  const park = new THREE.Mesh(geo, mat.park);
  park.position.y = 0.02;
  park.receiveShadow = true;
  city.add(park);
}

const label = document.createElement("div");
label.textContent = "CHANDIGARH • LOADING OPEN MAP DATA";
label.style.cssText =
  "position:absolute;top:10px;left:10px;" +
  "background:#101820dd;color:#ffd36a;" +
  "padding:9px 12px;border-radius:8px;" +
  "font-size:12px;font-weight:bold;z-index:4;max-width:78%;";
game.appendChild(label);

const credit = document.createElement("div");
credit.textContent = "Map data © OpenStreetMap contributors";
credit.style.cssText =
  "position:absolute;right:8px;bottom:8px;" +
  "background:#101820cc;color:white;" +
  "padding:5px 7px;border-radius:5px;" +
  "font-size:10px;z-index:4;";
game.appendChild(credit);

function fallbackCity() {
  for (let p = -2400; p <= 2400; p += 420) {
    addRoad(
      [new THREE.Vector3(-3000, 0, p), new THREE.Vector3(3000, 0, p)],
      18,
      mat.road
    );

    addRoad(
      [new THREE.Vector3(p, 0, -3000), new THREE.Vector3(p, 0, 3000)],
      18,
      mat.road
    );
  }

  for (let x = -2700; x < 2700; x += 130) {
    for (let z = -2700; z < 2700; z += 130) {
      if (Math.random() < 0.35) continue;

      const h = 8 + Math.random() * 18;

      const b = new THREE.Mesh(
        new THREE.BoxGeometry(65, h, 65),
        mat.buildings[
          Math.floor(Math.random() * mat.buildings.length)
        ]
      );

      b.position.set(x, h / 2, z);
      b.castShadow = true;
      city.add(b);
    }
  }

  label.textContent =
    "CHANDIGARH • DEMO MAP (REAL DATA UNAVAILABLE)";
}

// Player character
const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.65, 1, 4, 8),
  new THREE.MeshStandardMaterial({ color: 0x2458b0 })
);

body.position.y = 1.25;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.42, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xd6a078 })
);

head.position.y = 2.25;
player.add(head);
scene.add(player);

let angle = 0;
let cameraHeight = 8;
let cameraDistance = 16;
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

window.addEventListener("pointerup", () => {
  dragging = false;
});

window.addEventListener("pointermove", e => {
  if (!dragging) return;

  angle -= (e.clientX - lastX) * 0.006;

  cameraHeight = THREE.MathUtils.clamp(
    cameraHeight + (e.clientY - lastY) * 0.05,
    3,
    80
  );

  lastX = e.clientX;
  lastY = e.clientY;
});

const keys = {};

window.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
});

window.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

// Mobile movement controls
const controls = document.createElement("div");

controls.style.cssText =
  "position:absolute;bottom:14px;left:14px;" +
  "display:grid;grid-template-columns:48px 48px 48px;" +
  "gap:5px;z-index:5;";

function addButton(symbol, key) {
  const button = document.createElement("button");

  button.textContent = symbol;
  button.style.cssText =
    "width:48px;height:48px;border:0;border-radius:12px;" +
    "background:#182832dd;color:white;font-size:20px;padding:0;margin:0;";

  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    keys[key] = true;
  });

  ["pointerup", "pointerleave", "pointercancel"].forEach(name => {
    button.addEventListener(name, () => {
      keys[key] = false;
    });
  });

  controls.appendChild(button);
}

addButton("↑", "w");
addButton("←", "a");
addButton("↓", "s");
addButton("→", "d");
game.appendChild(controls);

async function loadChandigarh() {
  const bbox = "30.65,76.70,30.79,76.88";

  const query =
    '[out:json][timeout:35];(' +
    'way["highway"~"motorway|trunk|primary|secondary|tertiary|residential|unclassified|service"](' +
    bbox + ');' +
    'way["building"](' + bbox + ');' +
    'way["leisure"="park"](' + bbox + ');' +
    'way["landuse"~"grass|recreation_ground"](' + bbox + ');' +
    ');out body geom;';

  const servers = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter"
  ];

  let data = null;

  for (const server of servers) {
    try {
      const response = await fetch(server, {
        method: "POST",
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: "data=" + encodeURIComponent(query)
      });

      if (!response.ok) {
        throw new Error("Map server: " + response.status);
      }

      data = await response.json();
      break;
    } catch (error) {
      console.warn("OSM server unavailable:", error);
    }
  }

  if (!data || !Array.isArray(data.elements)) {
    throw new Error("No map data");
  }

  const originLat = 30.72;
  const originLon = 76.78;

  let roads = 0;
  let buildings = 0;
  let parks = 0;

  for (const item of data.elements) {
    if (!item.geometry || item.geometry.length < 2) continue;

    const tags = item.tags || {};

    const points = item.geometry.map(p =>
      localPoint(p.lon, p.lat, originLon, originLat)
    );

    if (tags.highway) {
      const type = tags.highway;

      const width =
        /motorway|trunk/.test(type) ? 22 :
        /primary|secondary/.test(type) ? 15 :
        /tertiary/.test(type) ? 10 : 6;

      addRoad(
        points,
        width,
        /motorway|trunk|primary|secondary/.test(type)
          ? mat.mainRoad
          : mat.road
      );

      roads++;
    } else if (tags.building) {
      addBuilding(item.geometry, tags, originLon, originLat);
      buildings++;
    } else if (
      tags.leisure === "park" ||
      tags.landuse === "grass" ||
      tags.landuse === "recreation_ground"
    ) {
      addPark(item.geometry, originLon, originLat);
      parks++;
    }
  }

  label.textContent = "CHANDIGARH • OPENSTREETMAP 3D";

  if (status) {
    status.textContent =
      "Loaded " + roads + " road sections, " +
      buildings + " buildings and " +
      parks + " green spaces from OpenStreetMap.";
  }
}

loadChandigarh().catch(error => {
  console.error(error);
  fallbackCity();

  if (status) {
    status.textContent =
      "Real map data could not load. Showing demo city; reload later to try again.";
  }
});

function animate() {
  requestAnimationFrame(animate);

  const speed = 1.15;

  const forward = new THREE.Vector3(
    -Math.sin(angle), 0, -Math.cos(angle)
  );

  const right = new THREE.Vector3(
    Math.cos(angle), 0, -Math.sin(angle)
  );

  if (keys.w || keys.arrowup) {
    player.position.addScaledVector(forward, speed);
  }

  if (keys.s || keys.arrowdown) {
    player.position.addScaledVector(forward, -speed);
  }

  if (keys.a || keys.arrowleft) {
    player.position.addScaledVector(right, -speed);
  }

  if (keys.d || keys.arrowright) {
    player.position.addScaledVector(right, speed);
  }

  player.position.x = THREE.MathUtils.clamp(
    player.position.x, -6500, 6500
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z, -6500, 6500
  );

  updateCamera();
  renderer.render(scene, camera);
}

updateCamera();
animate();

window.addEventListener("resize", () => {
  camera.aspect = game.clientWidth / game.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(game.clientWidth, game.clientHeight);
});
