// =====================================================================
//  ПЯТЕРОЧКА: ПРОБУЖДЕНИЕ — ЧАСТЬ 1/4
//  Настройки, звук, сцена, город, предметы, игрок, сохранения
// =====================================================================

// ---------- НАСТРОЙКИ ----------
const SETTINGS = { sens: 1.0, volume: 0.5, showFps: true, invertMouse: false, musicVolume: 0.3 };
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem("game_settings") || "{}")); } catch(e){}
function saveSettings(){ localStorage.setItem("game_settings", JSON.stringify(SETTINGS)); }
function updateSens(){
  SETTINGS.sens = parseFloat(document.getElementById("sens").value);
  document.getElementById("sens-val").textContent = SETTINGS.sens.toFixed(1);
  saveSettings();
}
function updateVol(){
  SETTINGS.volume = parseFloat(document.getElementById("vol").value);
  document.getElementById("vol-val").textContent = Math.round(SETTINGS.volume * 100) + "%";
  if(audioCtx) masterGain.gain.value = SETTINGS.volume;
  saveSettings();
}
function updateMusicVol(){
  SETTINGS.musicVolume = parseFloat(document.getElementById("music-vol").value);
  document.getElementById("music-vol-val").textContent = Math.round(SETTINGS.musicVolume * 100) + "%";
  if(musicGain) musicGain.gain.value = SETTINGS.musicVolume;
  saveSettings();
}
function applySettingsToUI(){
  document.getElementById("sens").value = SETTINGS.sens;
  document.getElementById("sens-val").textContent = SETTINGS.sens.toFixed(1);
  document.getElementById("vol").value = SETTINGS.volume;
  document.getElementById("vol-val").textContent = Math.round(SETTINGS.volume * 100) + "%";
  const mv = document.getElementById("music-vol");
  if(mv){ mv.value = SETTINGS.musicVolume; document.getElementById("music-vol-val").textContent = Math.round(SETTINGS.musicVolume * 100) + "%"; }
  document.getElementById("show-fps").checked = SETTINGS.showFps;
  document.getElementById("invert-mouse").checked = SETTINGS.invertMouse;
}

// ---------- ЗВУК ----------
let audioCtx = null, masterGain = null;
function initAudio(){
  if(audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = SETTINGS.volume;
    masterGain.connect(audioCtx.destination);
  } catch(e){}
}
function beep(freq, dur, type = "square", vol = 0.3){
  if(!audioCtx) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq; g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.connect(g); g.connect(masterGain);
  o.start(); o.stop(audioCtx.currentTime + dur);
}
const SFX = {
  hit:    () => {},
  pickup: () => { beep(660, 0.06, "sine", 0.3); setTimeout(() => beep(880, 0.08, "sine", 0.3), 50); },
  drink:  () => { beep(440, 0.1, "sine", 0.25); setTimeout(() => beep(550, 0.1, "sine", 0.25), 80); },
  eat:    () => { beep(300, 0.08, "sine", 0.3); setTimeout(() => beep(380, 0.1, "sine", 0.3), 80); },
  craft:  () => { beep(523, 0.08); setTimeout(() => beep(659, 0.08), 80); setTimeout(() => beep(784, 0.12), 160); },
  hurt:   () => {},
  zombie: () => {},
  step:   () => {},
  door:   () => { beep(300, 0.1, "sine", 0.25); setTimeout(() => beep(400, 0.1, "sine", 0.25), 60); },
  save:   () => { beep(523, 0.1); setTimeout(() => beep(784, 0.15), 100); }
};

// ---------- ЭКРАНЫ ----------
function showScreen(id){
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("show"));
  const el = document.getElementById(id);
  if(el) el.classList.add("show");
}

// ---------- THREE.JS ----------
const W = window.innerWidth, H = window.innerHeight;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a22);
scene.fog = new THREE.Fog(0x1a1a22, 40, 180);

const camera = new THREE.PerspectiveCamera(75, W / H, 0.1, 400);
camera.position.set(0, 1.7, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// ---------- СВЕТ ----------
scene.add(new THREE.AmbientLight(0x556677, 0.6));
const moon = new THREE.DirectionalLight(0xaabbff, 0.7);
moon.position.set(40, 80, 30);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.camera.left = -150; moon.shadow.camera.right = 150;
moon.shadow.camera.top = 150; moon.shadow.camera.bottom = -150;
scene.add(moon);
const warm = new THREE.PointLight(0xffaa66, 0.5, 50);
warm.position.set(0, 8, -8);
scene.add(warm);

// ---------- ЗЕМЛЯ ----------
const groundGeo = new THREE.PlaneGeometry(400, 400, 80, 80);
const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0x2b2f26, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
const gpos = groundGeo.attributes.position;
for(let i = 0; i < gpos.count; i++){
  const x = gpos.getX(i), y = gpos.getY(i);
  gpos.setZ(i, (Math.sin(x*0.15) + Math.cos(y*0.15)) * 0.25);
}
groundGeo.computeVertexNormals();
scene.add(ground);

// ---------- МАТЕРИАЛЫ ----------
const matConcrete = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: .95 });
const matBrick    = new THREE.MeshStandardMaterial({ color: 0xa66a4a, roughness: .9 });
const matSchool   = new THREE.MeshStandardMaterial({ color: 0xc4a878, roughness: .9 });
const matLab      = new THREE.MeshStandardMaterial({ color: 0x5a6a7a, roughness: .85, metalness: .3 });
const matGlass    = new THREE.MeshStandardMaterial({ color: 0x88ccff, emissive: 0x224466, transparent: true, opacity: 0.7, roughness: 0.3 });
const matRoof     = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 1 });
const matRoad     = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 1 });

// ---------- ГОРОД ----------
const buildings = [];
function makeBuilding(x, z, w, h, d, mat, hasDoor = false, isSchool = false, isLab = false){
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  b.position.set(x, h/2, z);
  b.castShadow = b.receiveShadow = true;
  scene.add(b);
  for(let wy = 1.8; wy < h - 1.2; wy += 2.6){
    for(let wx = -w/2 + 1.2; wx < w/2 - 0.8; wx += 2){
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), matGlass);
      win.position.set(wx, wy - h/2, d/2 + 0.02);
      b.add(win);
      const win2 = win.clone();
      win2.position.z = -d/2 - 0.02;
      win2.rotation.y = Math.PI;
      b.add(win2);
    }
  }
  let door = null;
  if(hasDoor){
    door = new THREE.Mesh(new THREE.BoxGeometry(2, 2.8, 0.2),
      new THREE.MeshStandardMaterial({ color: isLab ? 0x3a4a5a : (isSchool ? 0x8a6a3a : 0x3a2a1a) }));
    door.position.set(0, 1.4 - h/2, d/2 + 0.05);
    b.add(door);
  }
  const entry = { mesh: b, w, h, d, x, z, hasDoor, door, isSchool, isLab };
  buildings.push(entry);
  return entry;
}

// Центр — высокие здания
makeBuilding(-40, -60, 18, 55, 18, matConcrete);
makeBuilding( 45, -65, 20, 65, 20, matConcrete);
makeBuilding( 65,  30, 16, 40, 16, matConcrete);
makeBuilding(-65,  35, 16, 45, 16, matConcrete);
makeBuilding(  0, -90, 24, 75, 24, matConcrete);

// «Золотой город» — двухэтажные дома
function makeHouse(x, z, hasDoor = true){ return makeBuilding(x, z, 8, 7, 8, matBrick, hasDoor); }
[[-25,15],[-25,28],[-25,41],[-10,15],[-10,28],[-10,41],[15,15],[15,28],[15,41],[30,15],[30,28],[30,41],[-25,-18],[-10,-18],[15,-18],[30,-18]].forEach(([x,z]) => makeHouse(x,z));
buildings.forEach(b => {
  if(b.h <= 8 && b.hasDoor && !b.isSchool && !b.isLab){
    const roof = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.75, 2.5, 4), matRoof);
    roof.position.set(b.x, b.h + 1.25, b.z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    scene.add(roof);
  }
});

// Школа №65
const school = makeBuilding(-55, -30, 24, 12, 18, matSchool, true, true);
const schoolRoof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 18), matRoof);
schoolRoof.position.set(-55, 12.25, -30);
schoolRoof.castShadow = true;
scene.add(schoolRoof);
const schoolSign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5),
  new THREE.MeshStandardMaterial({ color: 0x4a6a3a, emissive: 0x2a4a1a }));
schoolSign.position.set(-55, 10, -30 + 9.02);
scene.add(schoolSign);

// Лаборатория
const lab = makeBuilding(55, -30, 20, 10, 16, matLab, true, false, true);
const labSign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5),
  new THREE.MeshStandardMaterial({ color: 0x2266aa, emissive: 0x114488 }));
labSign.position.set(55, 8, -30 + 8.02);
scene.add(labSign);

// «Пятёрочка»
const pyat = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 14), new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: .9 }));
pyat.position.set(0, 3.5, -22);
pyat.castShadow = pyat.receiveShadow = true;
scene.add(pyat);
const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2), new THREE.MeshStandardMaterial({ color: 0x66bb6a, emissive: 0x2e7d32 }));
sign.position.set(0, 5, -22 + 7.02);
scene.add(sign);
const pyatDoor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x1b5e20 }));
pyatDoor.position.set(0, 1.5, -22 + 7.05);
scene.add(pyatDoor);
buildings.push({ mesh: pyat, w: 18, h: 7, d: 14, x: 0, z: -22, hasDoor: true, door: pyatDoor });

// Собор
const sobor = new THREE.Mesh(new THREE.BoxGeometry(16, 28, 16), matBrick);
sobor.position.set(0, 14, -90);
sobor.castShadow = sobor.receiveShadow = true;
scene.add(sobor);
buildings.push({ mesh: sobor, w: 16, h: 28, d: 16, x: 0, z: -90, hasDoor: false });
function makeDome(x, z, r, color){
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12, 0, Math.PI*2, 0, Math.PI/2), new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.6 }));
  dome.position.set(x, 28 + r, z); dome.castShadow = true; scene.add(dome);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.2), new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 1 }));
  cross.position.set(x, 28 + r*2 + 1, z); scene.add(cross);
}
makeDome(0, -90, 4.5, 0xffd700);
makeDome(-5, -90, 2.8, 0x66bb6a);
makeDome( 5, -90, 2.8, 0x66bb6a);

// Дороги
function makeRoad(x, z, w, d){
  const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matRoad);
  r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z); r.receiveShadow = true;
  scene.add(r);
}
makeRoad(0, 0, 10, 260);
makeRoad(0, -22, 160, 10);
makeRoad(0, 35, 160, 10);

// Деревья
const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3a2a });
const treeLeavesMat = new THREE.MeshStandardMaterial({ color: 0x2e5a2e });
function makeTree(x, z){
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), treeTrunkMat);
  trunk.position.y = 1.5; trunk.castShadow = true; g.add(trunk);
  const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4, 8), treeLeavesMat);
  leaves.position.y = 4.5; leaves.castShadow = true; g.add(leaves);
  g.position.set(x, 0, z); scene.add(g);
  buildings.push({ mesh: g, w: 1, h: 3, d: 1, x, z, hasDoor: false, isTree: true });
}
for(let i = 0; i < 60; i++){
  const angle = Math.random() * Math.PI * 2, dist = 75 + Math.random() * 80;
  makeTree(Math.cos(angle) * dist, Math.sin(angle) * dist);
}

// Мост
const bridge = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 40), matConcrete);
bridge.position.set(0, 6, 60);
bridge.castShadow = bridge.receiveShadow = true;
scene.add(bridge);
for(let i = -1; i <= 1; i += 2){
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(1, 6, 1), matConcrete);
  pillar.position.set(i * 2.5, 3, 60);
  pillar.castShadow = true;
  scene.add(pillar);
}
buildings.push({ mesh: bridge, w: 6, h: 0.5, d: 40, x: 0, z: 60, hasDoor: false, isBridge: true });

// ---------- ПРЕДМЕТЫ ----------
const lootItems = [];
const ITEM_DEFS = {
  stone:    { name: "Камень",         icon: "🪨" },
  rebar:    { name: "Арматура",       icon: "🔩" },
  line:     { name: "Леска",          icon: "🧵" },
  water:    { name: "Бутылка воды",   icon: "💧" },
  bandage:  { name: "Бинт",           icon: "🩹" },
  medkit:   { name: "Аптечка",        icon: "💉" },
  canned:   { name: "Тушёнка",        icon: "🥫" },
  battery:  { name: "Батарейка",      icon: "🔋" },
  keycard:  { name: "Ключ-карта",     icon: "🔑" },
  note:     { name: "Записка",        icon: "📜" },
  stick:    { name: "Палка",          icon: "🪵" },
  cloth:    { name: "Ткань",          icon: "🧻" },
  lighter:  { name: "Зажигалка",      icon: "🔥" },
  emptyBottle: { name: "Пустая бутылка", icon: "🍾" },
  arrow:    { name: "Стрела",         icon: "🏹" }
};

function makeItemMesh(type){
  const g = new THREE.Group();
  if(type === "stone"){
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0x9e9e9e, roughness: 0.9, flatShading: true }));
    m.castShadow = true; g.add(m);
  } else if(type === "rebar"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x8d6e63, metalness: 0.7, roughness: 0.5 }));
    m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
  } else if(type === "line"){
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 16), new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.4 }));
    m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m);
  } else if(type === "water"){
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.75, roughness: 0.1 }));
    body.position.y = 0.3; body.castShadow = true; g.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0x1976d2 }));
    cap.position.y = 0.65; g.add(cap);
  } else if(type === "emptyBottle"){
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0xaaddff, transparent: true, opacity: 0.4, roughness: 0.2 }));
    body.position.y = 0.3; body.castShadow = true; g.add(body);
  } else if(type === "bandage"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
    m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), new THREE.MeshStandardMaterial({ color: 0xe53935 }));
    cross.position.z = 0.07; g.add(cross);
  } else if(type === "medkit"){
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
    box.position.y = 0.18; box.castShadow = true; g.add(box);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0xe53935 }));
    cross.position.set(0, 0.18, 0.16); g.add(cross);
    const cross2 = cross.clone(); cross2.rotation.z = Math.PI/2; g.add(cross2);
  } else if(type === "canned"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x888, metalness: 0.7, roughness: 0.4 }));
    m.rotation.z = Math.PI/2; m.position.y = 0.2; m.castShadow = true; g.add(m);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.15, 12), new THREE.MeshStandardMaterial({ color: 0xd84315 }));
    label.rotation.z = Math.PI/2; label.position.y = 0.2; g.add(label);
  } else if(type === "battery"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x333, metalness: 0.6 }));
    m.position.y = 0.15; m.castShadow = true; g.add(m);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 1 }));
    top.position.y = 0.32; g.add(top);
  } else if(type === "keycard"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.3), new THREE.MeshStandardMaterial({ color: 0x2266aa, emissive: 0x114488 }));
    m.position.y = 0.1; m.castShadow = true; g.add(m);
  } else if(type === "note"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 0.45), new THREE.MeshStandardMaterial({ color: 0xf5e6c8 }));
    m.position.y = 0.1; m.castShadow = true; g.add(m);
  } else if(type === "stick"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0x6d4c41 }));
    m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
  } else if(type === "cloth"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.35), new THREE.MeshStandardMaterial({ color: 0x8a7a6a }));
    m.position.y = 0.1; m.castShadow = true; g.add(m);
  } else if(type === "lighter"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 0.1), new THREE.MeshStandardMaterial({ color: 0x111 }));
    m.position.y = 0.15; m.castShadow = true; g.add(m);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 6), new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff6600 }));
    flame.position.y = 0.35; g.add(flame);
  } else if(type === "arrow"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x8d6e63 }));
    m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0x9e9e9e, metalness: 0.8 }));
    tip.rotation.z = -Math.PI/2; tip.position.x = 0.4; g.add(tip);
  }
  return g;
}

function spawnLoot(type, x, z){
  const group = makeItemMesh(type);
  group.position.set(x, 0.4, z);
  scene.add(group);
  lootItems.push({ group, type, x, z, name: ITEM_DEFS[type].name, icon: ITEM_DEFS[type].icon });
}

// Стартовый лут
spawnLoot("stone", 4, -18); spawnLoot("stone", 6, -17); spawnLoot("rebar", -3, -19);
spawnLoot("line", 8, -15); spawnLoot("water", -6, -14); spawnLoot("water", 12, -12);
spawnLoot("rebar", 15, -8); spawnLoot("stone", -12, -6); spawnLoot("bandage", 0, -12);
spawnLoot("water", -25, 12); spawnLoot("stone", -10, 26); spawnLoot("rebar", 15, 26);
spawnLoot("line", 30, 12); spawnLoot("water", 30, 26); spawnLoot("stick", -25, 40);
spawnLoot("stick", 15, 40); spawnLoot("cloth", 20, -15); spawnLoot("lighter", -15, -15);
spawnLoot("canned", -35, -25); spawnLoot("battery", 35, -25);
spawnLoot("medkit", 50, -25); spawnLoot("keycard", -50, -25);

// ---------- ИГРОК ----------
const player = {
  pos: new THREE.Vector3(0, 1.7, -14),
  yaw: 0, pitch: 0,
  hp: 100, maxHp: 100,
  stamina: 100, maxStamina: 100,
  water: 2, sips: 12, maxSips: 12,
  inventory: [],
  hotbar: [null, null, null, null, null, null, null, null, null],
  hotbarIndex: 0,
  armor: { helmet: null, chest: null, legs: null, boots: null },
  spear: false, axe: false, bow: false,
  attackCooldown: 0,
  stepTimer: 0,
  alive: true,
  staminaRegenDelay: 0,
  exhausted: false,
  velY: 0, onGround: true,
  gravity: -22, jumpForce: 7.5,
  hasKeycard: false,
  quests: { seenNote: false, metVitya: false, metMax: false, metLyuda: false, bossKilled: false }
};
camera.position.copy(player.pos);

// ---------- СОХРАНЕНИЯ ----------
function saveGame(){
  const data = {
    player: {
      pos: { x: player.pos.x, y: player.pos.y, z: player.pos.z },
      yaw: player.yaw, pitch: player.pitch,
      hp: player.hp, stamina: player.stamina,
      water: player.water, sips: player.sips,
      inventory: player.inventory,
      hotbar: player.hotbar,
      hotbarIndex: player.hotbarIndex,
      armor: player.armor,
      spear: player.spear, axe: player.axe, bow: player.bow,
      hasKeycard: player.hasKeycard,
      quests: player.quests
    },
    timestamp: Date.now()
  };
  localStorage.setItem("game_save", JSON.stringify(data));
  SFX.save();
  showToast("Игра сохранена!", "💾", "#4caf50");
}
function loadGame(){
  try {
    const raw = localStorage.getItem("game_save");
    if(!raw) return false;
    const data = JSON.parse(raw);
    if(!data || !data.player) return false;
    const p = data.player;
    player.pos.set(p.pos.x, p.pos.y, p.pos.z);
    player.yaw = p.yaw; player.pitch = p.pitch;
    player.hp = p.hp; player.stamina = p.stamina;
    player.water = p.water; player.sips = p.sips;
    player.inventory = p.inventory || [];
    player.hotbar = p.hotbar || [null,null,null,null,null,null,null,null,null];
    player.hotbarIndex = p.hotbarIndex || 0;
    player.armor = p.armor || { helmet: null, chest: null, legs: null, boots: null };
    player.spear = !!p.spear; player.axe = !!p.axe; player.bow = !!p.bow;
    player.hasKeycard = !!p.hasKeycard;
    if(p.quests) player.quests = p.quests;
    return true;
  } catch(e){ return false; }
}
function hasSave(){
  return !!localStorage.getItem("game_save");
}
// =====================================================================
//  ЧАСТЬ 2/4: зомби, интерьеры, оружие в руке, хотбар, крафт 3×3
// =====================================================================

// ---------- ЗОМБИ ----------
const zombies = [];
const matZBody = new THREE.MeshStandardMaterial({ color: 0x6a8f4a, roughness: 1 });
const matZFast = new THREE.MeshStandardMaterial({ color: 0x8f4a4a, roughness: 1 });
const matZSkin = new THREE.MeshStandardMaterial({ color: 0x8fb86a, roughness: 1 });
const matZDark = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 1 });

function makeZombie(fast){
  const mat = fast ? matZFast : matZBody;
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.35), mat);
  torso.position.y = 1.05; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), matZSkin);
  head.position.y = 1.7; head.castShadow = true; g.add(head);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 1.5 });
  const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeMat);
  eye1.position.set(-0.1, 1.75, 0.22); g.add(eye1);
  const eye2 = eye1.clone(); eye2.position.x = 0.1; g.add(eye2);
  const armL = new THREE.Group();
  const armLm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), matZSkin);
  armLm.position.y = -0.35; armLm.castShadow = true; armL.add(armLm);
  armL.position.set(-0.38, 1.45, 0.15); armL.rotation.x = -0.8; g.add(armL);
  const armR = new THREE.Group();
  armR.add(armLm.clone()); armR.position.set(0.38, 1.45, 0.15); armR.rotation.x = -0.8; g.add(armR);
  const legL = new THREE.Group();
  const legLm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.2), matZDark);
  legLm.position.y = -0.375; legLm.castShadow = true; legL.add(legLm);
  legL.position.set(-0.16, 0.75, 0); g.add(legL);
  const legR = new THREE.Group();
  legR.add(legLm.clone()); legR.position.set(0.16, 0.75, 0); g.add(legR);
  return { group: g, armL, armR, legL, legR };
}

function spawnZombie(x, z, type = "normal"){
  const isFast = type === "fast" || type === "screamer";
  const parts = makeZombie(isFast);
  if(type === "screamer"){
    parts.group.traverse(o => { if(o.isMesh) o.material = new THREE.MeshStandardMaterial({ color: 0xaa44aa, emissive: 0x440044 }); });
  } else if(type === "fat"){
    parts.group.scale.set(1.6, 1.3, 1.6);
  } else if(type === "crawler"){
    parts.group.scale.set(0.8, 0.4, 0.8);
  }
  parts.group.position.set(x, 0, z);
  scene.add(parts.group);
  const stats = {
    normal: { hp: 100, speed: 1.8, damage: 8 },
    fast: { hp: 60, speed: 3.5, damage: 12 },
    fat: { hp: 200, speed: 1.2, damage: 15, explode: true },
    crawler: { hp: 50, speed: 3.0, damage: 6 },
    screamer: { hp: 80, speed: 2.0, damage: 5, callsReinforcements: true }
  }[type] || { hp: 100, speed: 1.8, damage: 8 };
  zombies.push({ ...parts, type, fast: isFast, ...stats,
    attackCooldown: 0, alive: true,
    walkPhase: Math.random() * Math.PI * 2, groanTimer: Math.random() * 3 });
}

// Стартовый спавн зомби
spawnZombie(-4, -30, "normal"); spawnZombie(4, -30, "normal"); spawnZombie(-8, -38, "normal");
spawnZombie(10, -40, "normal"); spawnZombie(20, 0, "normal"); spawnZombie(-20, 0, "normal");
spawnZombie(30, -10, "fast"); spawnZombie(-30, -10, "fast"); spawnZombie(0, 40, "fast");
spawnZombie(-50, -25, "fast"); spawnZombie(-50, -35, "crawler"); spawnZombie(-55, -30, "screamer");
spawnZombie(50, -25, "fat"); spawnZombie(50, -35, "crawler"); spawnZombie(55, -30, "fast");
spawnZombie(35, -60, "fast"); spawnZombie(-35, -60, "fast");

// ---------- ИНТЕРЬЕРЫ ----------
let inInterior = false;
let currentInterior = null;
const interiors = {};

function buildInterior(key, w, d, hasWorkbench, type = "house"){
  const g = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ color: type === "school" ? 0x8a7a5a : (type === "lab" ? 0x4a5a6a : 0x6b5a4a), roughness: 0.9 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), floorMat);
  floor.position.y = 0; floor.receiveShadow = true; g.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({ color: type === "school" ? 0xc4a878 : (type === "lab" ? 0x6a7a8a : 0x8a7a6a), roughness: 0.95 });
  const wallH = 3.5;
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.2), wallMat);
  wallBack.position.set(0, wallH/2, -d/2); wallBack.castShadow = wallBack.receiveShadow = true; g.add(wallBack);
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, d), wallMat);
  wallL.position.set(-w/2, wallH/2, 0); wallL.castShadow = wallL.receiveShadow = true; g.add(wallL);
  const wallR = wallL.clone(); wallR.position.x = w/2; g.add(wallR);
  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.2), wallMat);
  wallFront.position.set(0, wallH/2, d/2); wallFront.castShadow = wallFront.receiveShadow = true; g.add(wallFront);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), new THREE.MeshStandardMaterial({ color: 0x3a2a1a }));
  ceil.position.y = wallH; g.add(ceil);
  const lamp = new THREE.PointLight(type === "lab" ? 0xaaccff : 0xffcc88, 0.9, 18);
  lamp.position.set(0, wallH - 0.4, 0); g.add(lamp);

  const tableMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(2, 0.15, 1), tableMat);
  table.position.set(-w/2 + 2, 1, -d/2 + 2); table.castShadow = true; g.add(table);
  for(let i = -1; i <= 1; i += 2){
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 0.15), tableMat);
    leg.position.set(-w/2 + 2 + i * 0.8, 0.5, -d/2 + 2); g.add(leg);
  }

  let workbench = null;
  if(hasWorkbench){
    workbench = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.15, 1.1), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
    top.position.y = 1; top.castShadow = true; workbench.add(top);
    for(let i = -1; i <= 1; i += 2){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 0.15), new THREE.MeshStandardMaterial({ color: 0x3e2723 }));
      leg.position.set(i * 0.9, 0.5, 0); workbench.add(leg);
    }
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x888 }));
    hammer.position.set(-0.4, 1.1, 0); workbench.add(hammer);
    const saw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.15), new THREE.MeshStandardMaterial({ color: 0xaaa }));
    saw.position.set(0.3, 1.1, 0.2); workbench.add(saw);
    workbench.position.set(w/2 - 2, 0, -d/2 + 1.5);
    g.add(workbench);
    workbench.userData.isWorkbench = true;
  }

  g.visible = false;
  scene.add(g);
  interiors[key] = { group: g, workbench, loot: [], type };
  return interiors[key];
}

const interiorKeys = [];
buildings.forEach((b, idx) => {
  if(b.hasDoor && b.h <= 8 && !b.isSchool && !b.isLab){
    const key = "house_" + idx;
    buildInterior(key, 10, 10, true, "house");
    interiorKeys.push({ key, building: b });
    const int = interiors[key];
    [[-3,-3],[3,-3],[-3,3],[3,3]].forEach(([lx, lz]) => {
      if(Math.random() < 0.6){
        const type = ["stone","rebar","line","water","stick","cloth","canned","battery"][Math.floor(Math.random() * 8)];
        int.loot.push({ type, x: lx, z: lz, taken: false });
      }
    });
  }
});

// Интерьер Пятёрочки
buildInterior("pyat", 16, 12, false, "house");
["water","water","bandage","stone","canned","battery","medkit"].forEach((type, i) => {
  interiors["pyat"].loot.push({ type, x: -5 + i * 1.6, z: (i % 2 === 0 ? 3 : -3), taken: false });
});

// Интерьер школы
buildInterior("school", 22, 18, true, "school");
interiors["school"].loot.push({ type: "keycard", x: 8, z: 6, taken: false });
interiors["school"].loot.push({ type: "medkit", x: -8, z: -6, taken: false });
interiors["school"].loot.push({ type: "note", x: 5, z: -5, taken: false });
interiors["school"].loot.push({ type: "canned", x: -5, z: 5, taken: false });
interiors["school"].loot.push({ type: "battery", x: 0, z: 7, taken: false });

// Интерьер лаборатории
buildInterior("lab", 20, 16, true, "lab");
interiors["lab"].loot.push({ type: "note", x: -6, z: 5, taken: false });
interiors["lab"].loot.push({ type: "medkit", x: 6, z: 5, taken: false });
interiors["lab"].loot.push({ type: "note", x: 0, z: -5, taken: false });
interiors["lab"].loot.push({ type: "medkit", x: -6, z: -5, taken: false });

function enterInterior(key){
  if(inInterior) return;
  const int = interiors[key];
  if(!int) return;
  if(key === "lab" && !player.hasKeycard){
    showToast("Дверь заперта. Нужна ключ-карта (ищи в школе).", "🔒", "#ef5350");
    return;
  }
  inInterior = true;
  currentInterior = key;
  player.outsidePos = player.pos.clone();
  const enterPos = { x: 0, y: 1.7, z: int.type === "school" ? 7 : (int.type === "lab" ? 6 : 4) };
  player.pos.set(enterPos.x, enterPos.y, enterPos.z);
  scene.traverse(obj => {
    if(obj.isMesh && obj.parent === scene && obj !== ground && !obj.userData._isInterior){
      obj.userData._wasVisible = obj.visible;
      obj.visible = false;
    }
  });
  int.group.visible = true;
  int.loot.forEach(l => {
    if(!l.taken){
      const m = makeItemMesh(l.type);
      m.position.set(l.x, 0.4, l.z);
      m.userData.isInteriorLoot = true;
      m.userData.lootRef = l;
      scene.add(m);
      lootItems.push({ group: m, type: l.type, x: l.x, z: l.z, name: ITEM_DEFS[l.type].name, icon: ITEM_DEFS[l.type].icon, isInterior: true });
    }
  });
  SFX.door();
}

function exitInterior(){
  if(!inInterior) return;
  inInterior = false;
  const int = interiors[currentInterior];
  if(int) int.group.visible = false;
  lootItems.filter(l => l.isInterior).forEach(l => scene.remove(l.group));
  for(let i = lootItems.length - 1; i >= 0; i--) if(lootItems[i].isInterior) lootItems.splice(i, 1);
  scene.traverse(obj => {
    if(obj.isMesh && obj.userData._wasVisible !== undefined){
      obj.visible = obj.userData._wasVisible;
      delete obj.userData._wasVisible;
    }
  });
  player.pos.copy(player.outsidePos || new THREE.Vector3(0, 1.7, -14));
  currentInterior = null;
  zombies.forEach(z => {
    if(!z.alive) return;
    const dx = z.group.position.x - player.outsidePos.x;
    const dz = z.group.position.z - player.outsidePos.z;
    const d = Math.hypot(dx, dz);
    if(d < 5 && d > 0.01){
      z.group.position.x += (dx / d) * 3;
      z.group.position.z += (dz / d) * 3;
    }
  });
  SFX.door();
}

// ---------- ОРУЖИЕ В РУКЕ ----------
let weaponHand = null;
function buildWeaponHand(){
  const g = new THREE.Group();
  const handMat = new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.8 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 1 });
  const fist = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), handMat);
  fist.position.set(0, -0.1, 0); g.add(fist);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.4), sleeveMat);
  sleeve.position.set(0, -0.1, -0.28); g.add(sleeve);
  const knifeGroup = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.1), new THREE.MeshStandardMaterial({ color: 0x5a3a2a }));
  handle.position.set(0, 0.02, -0.1); knifeGroup.add(handle);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.04), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8, roughness: 0.3 }));
  blade.position.set(0, 0.18, -0.1); knifeGroup.add(blade);
  knifeGroup.userData.weaponType = "knife";
  g.add(knifeGroup);
  g.userData.knife = knifeGroup;
  return g;
}

function updateWeaponHand(){
  if(!weaponHand) return;
  weaponHand.userData.knife.visible = false;
  if(weaponHand.userData.spear) weaponHand.userData.spear.visible = false;
  if(weaponHand.userData.axe) weaponHand.userData.axe.visible = false;
  if(weaponHand.userData.bow) weaponHand.userData.bow.visible = false;

  if(player.bow && player.hotbar[player.hotbarIndex] === "bow"){
    if(!weaponHand.userData.bow){
      const bow = new THREE.Group();
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x6d4c41 }));
      arc.rotation.z = Math.PI / 2; bow.add(arc);
      const string = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.6, 0.005), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      string.position.set(0.3, 0, 0); bow.add(string);
      bow.position.set(0, 0.15, -0.15);
      weaponHand.add(bow);
      weaponHand.userData.bow = bow;
    }
    weaponHand.userData.bow.visible = true;
  } else if(player.spear && player.hotbar[player.hotbarIndex] === "spear"){
    if(!weaponHand.userData.spear){
      const spear = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x6d4c41 }));
      shaft.rotation.x = Math.PI / 2; spear.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8 }));
      tip.rotation.x = -Math.PI / 2; tip.position.z = -0.8; spear.add(tip);
      spear.position.set(0, 0.05, -0.4);
      weaponHand.add(spear);
      weaponHand.userData.spear = spear;
    }
    weaponHand.userData.spear.visible = true;
  } else if(player.axe && player.hotbar[player.hotbarIndex] === "axe"){
    if(!weaponHand.userData.axe){
      const axe = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a2a }));
      axe.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.08), new THREE.MeshStandardMaterial({ color: 0x888, metalness: 0.7 }));
      head.position.y = 0.4; axe.add(head);
      axe.position.set(0, 0.1, -0.15);
      axe.rotation.z = -0.3;
      weaponHand.add(axe);
      weaponHand.userData.axe = axe;
    }
    weaponHand.userData.axe.visible = true;
  } else {
    weaponHand.userData.knife.visible = true;
  }
}

function initWeaponView(){
  const wv = document.getElementById("weapon-view");
  if(wv) wv.style.display = "block";
  weaponHand = buildWeaponHand();
  weaponHand.position.set(0.6, -0.5, -1.2);
  camera.add(weaponHand);
  scene.add(camera);
  updateWeaponHand();
}

// ---------- ХОТБАР ----------
function renderHotbar(){
  const slots = document.querySelectorAll(".hotbar-slot");
  slots.forEach((slot, i) => {
    const item = player.hotbar[i];
    if(item && ITEM_DEFS[item]){
      slot.innerHTML = `${ITEM_DEFS[item].icon}<span class="hb-name">${ITEM_DEFS[item].name}</span>`;
      slot.title = ITEM_DEFS[item].name;
    } else {
      slot.innerHTML = "";
      slot.title = "";
    }
    slot.classList.toggle("active", i === player.hotbarIndex);
  });
}

function selectHotbarSlot(i){
  player.hotbarIndex = i;
  renderHotbar();
  updateWeaponHand();
}

function addToHotbar(type){
  if(player.hotbar.includes(type)) return true;
  const free = player.hotbar.indexOf(null);
  if(free >= 0){ player.hotbar[free] = type; return true; }
  return false;
}

// ---------- ИНВЕНТАРЬ ----------
const INV_SLOTS = 30;
function addToInventory(type, count = 1){
  for(let i = 0; i < count; i++) player.inventory.push(type);
  const autoHotbar = ["water", "medkit", "bandage", "canned", "spear", "axe", "bow"];
  if(autoHotbar.includes(type)) addToHotbar(type);
  renderInventory(); updateInvHint(); renderHotbar();
}
function removeFromInventory(type, count = 1){
  for(let i = 0; i < count; i++){
    const idx = player.inventory.indexOf(type);
    if(idx >= 0) player.inventory.splice(idx, 1);
  }
  const stillHas = player.inventory.includes(type);
  if(!stillHas){
    const hi = player.hotbar.indexOf(type);
    if(hi >= 0) player.hotbar[hi] = null;
  }
  renderInventory(); updateInvHint(); renderHotbar(); updateWeaponHand();
}
function renderInventory(){
  const grid = document.getElementById("inv-grid");
  if(!grid) return;
  const counts = {};
  player.inventory.forEach(t => counts[t] = (counts[t] || 0) + 1);
  const entries = Object.entries(counts);
  let html = "";
  for(let i = 0; i < INV_SLOTS; i++){
    if(entries[i]){
      const [type, n] = entries[i];
      const def = ITEM_DEFS[type];
      html += `<div class="inv-slot" onclick="inventoryClick('${type}')"><span class="name">${def.name}</span>${def.icon}<span class="count">×${n}</span></div>`;
    } else {
      html += `<div class="inv-slot"></div>`;
    }
  }
  grid.innerHTML = html;
  document.querySelectorAll(".armor-slot").forEach(s => {
    const slot = s.dataset.armor;
    if(player.armor[slot]){
      s.textContent = ITEM_DEFS[player.armor[slot]]?.icon || "?";
      s.classList.add("filled");
    } else {
      s.textContent = { helmet: "🪖", chest: "🦺", legs: "👖", boots: "🥾" }[slot];
      s.classList.remove("filled");
    }
  });
}
function inventoryClick(type){
  if(addToHotbar(type)){
    renderHotbar();
    SFX.pickup();
  } else {
    showToast("Хотбар полон", "🎒", "#ffd54f");
  }
}
function updateInvHint(){
  const counts = {};
  player.inventory.forEach(t => counts[t] = (counts[t] || 0) + 1);
  const txt = Object.entries(counts).map(([k, v]) => ITEM_DEFS[k].icon + ITEM_DEFS[k].name + "×" + v).join(", ");
  const el = document.getElementById("inv-list");
  if(el) el.textContent = txt || "пусто";
}
function toggleInventory(){
  const el = document.getElementById("inventory-screen");
  el.classList.toggle("show");
  if(el.classList.contains("show")){ document.exitPointerLock(); renderInventory(); }
  else if(!gamePaused && gameStarted){ renderer.domElement.requestPointerLock(); }
}

// ---------- КРАФТ 3×3 ----------
const craftGrid = [null,null,null,null,null,null,null,null,null];
function openCraft(){
  const el = document.getElementById("craft-screen");
  el.classList.add("show");
  document.exitPointerLock();
  let hint = document.getElementById("craft-hint");
  if(!hint){
    hint = document.createElement("div");
    hint.id = "craft-hint";
    hint.style.cssText = "background:rgba(255,213,79,.1);border:1px solid #ffd54f;border-radius:10px;padding:12px;margin-bottom:14px;font-size:.85rem;line-height:1.6;text-align:left;color:#ffd54f;";
    hint.innerHTML = "<b>📖 Рецепты:</b><br>" +
      "🔪 Копьё: 🪨Камень + 🔩Арматура + 🧵Леска<br>" +
      "🪓 Топор: 🪨Камень + 🪵Палка + 🧻Ткань<br>" +
      "🏹 Лук: 🪵Палка ×2 + 🧵Леска<br>" +
      "🏹 Стрела ×3: 🪨Камень + 🪵Палка<br>" +
      "🩹 Бинт: 🧻Ткань или 🧵Леска<br>" +
      "💧 Вода: 🪨Камень<br>" +
      "<i style='color:#aaa;'>Кликай по предметам внизу, чтобы положить их в сетку 3×3.</i>";
    const box = el.querySelector(".inv-box");
    const grid = el.querySelector(".craft-wrap");
    box.insertBefore(hint, grid);
  }
  renderCraftUI();
}
function closeCraft(){
  craftGrid.forEach((t, i) => { if(t) addToInventory(t); });
  craftGrid.fill(null);
  document.getElementById("craft-screen").classList.remove("show");
  if(!gamePaused && gameStarted) renderer.domElement.requestPointerLock();
}
function renderCraftUI(){
  const grid = document.getElementById("craft-grid");
  if(grid){
    const cells = grid.querySelectorAll(".craft-cell");
    cells.forEach((c, i) => {
      if(craftGrid[i]){
        c.innerHTML = `${ITEM_DEFS[craftGrid[i]].icon}<span class="count">×1</span>`;
        c.title = ITEM_DEFS[craftGrid[i]].name;
      } else {
        c.innerHTML = "";
        c.title = "";
      }
    });
  }
  const inv = document.getElementById("craft-inv");
  if(inv){
    const counts = {};
    player.inventory.forEach(t => counts[t] = (counts[t] || 0) + 1);
    inv.innerHTML = Object.entries(counts).map(([type, n]) =>
      `<div class="inv-slot" onclick="addToCraft('${type}')">${ITEM_DEFS[type].icon}<span class="count">×${n}</span></div>`
    ).join("");
  }
  updateCraftResult();
}
function addToCraft(type){
  const idx = craftGrid.indexOf(null);
  if(idx < 0) return;
  if(!player.inventory.includes(type)) return;
  removeFromInventory(type);
  craftGrid[idx] = type;
  renderCraftUI();
}
function updateCraftResult(){
  const result = document.getElementById("craft-result");
  if(!result) return;
  const counts = {};
  craftGrid.forEach(t => { if(t) counts[t] = (counts[t] || 0) + 1; });
  const total = craftGrid.filter(Boolean).length;

  let crafted = null, name = "";
  if(total === 3 && counts.stone === 1 && counts.rebar === 1 && counts.line === 1){ crafted = "spear"; name = "Копьё"; }
  else if(total === 3 && counts.stone === 1 && counts.stick === 1 && counts.cloth === 1){ crafted = "axe"; name = "Топор"; }
  else if(total === 3 && counts.stick === 2 && counts.line === 1){ crafted = "bow"; name = "Лук"; }
  else if(total === 2 && counts.stick === 1 && counts.stone === 1){ crafted = "arrow"; name = "Стрела ×3"; }
  else if(total === 1 && counts.line === 1){ crafted = "bandage"; name = "Бинт"; }
  else if(total === 1 && counts.stone === 1 && player.sips < player.maxSips){ crafted = "water"; name = "Вода"; }
  else if(total === 1 && counts.cloth === 1){ crafted = "bandage"; name = "Бинт"; }

  if(crafted){
    result.innerHTML = `${ITEM_DEFS[crafted]?.icon || "?"}<span class="count">${name}</span>`;
    result.dataset.recipe = crafted;
    result.style.opacity = "1";
  } else {
    result.innerHTML = "";
    result.dataset.recipe = "";
  }
}
document.getElementById("craft-result")?.addEventListener("click", () => {
  const r = document.getElementById("craft-result").dataset.recipe;
  if(!r) return;
  const counts = {};
  craftGrid.forEach(t => { if(t) counts[t] = (counts[t] || 0) + 1; });
  if(r === "spear" && counts.stone === 1 && counts.rebar === 1 && counts.line === 1){ player.spear = true; }
  else if(r === "axe" && counts.stone === 1 && counts.stick === 1 && counts.cloth === 1){ player.axe = true; }
  else if(r === "bow" && counts.stick === 2 && counts.line === 1){ player.bow = true; }
  else if(r === "arrow"){ addToInventory("arrow", 3); }
  else if(r === "bandage"){ addToInventory("bandage"); }
  else if(r === "water"){ player.sips = Math.min(player.maxSips, player.sips + 6); }
  craftGrid.fill(null);
  SFX.craft();
  renderCraftUI();
  renderHotbar();
  updateWeaponHand();
});

// ---------- ПКМ / КОЛЕСО ----------
function useItem(){
  const item = player.hotbar[player.hotbarIndex];
  if(!item){ return; }
  if(item === "water"){
    if(player.sips > 0){ player.sips--; player.hp = Math.min(player.maxHp, player.hp + 5); SFX.drink(); updateUI(); }
    else showToast("Вода закончилась", "💧", "#29b6f6");
  } else if(item === "medkit"){
    if(player.inventory.includes("medkit")){ removeFromInventory("medkit"); player.hp = Math.min(player.maxHp, player.hp + 50); SFX.drink(); updateUI(); }
  } else if(item === "bandage"){
    if(player.inventory.includes("bandage")){ removeFromInventory("bandage"); player.hp = Math.min(player.maxHp, player.hp + 25); SFX.drink(); updateUI(); }
  } else if(item === "canned"){
    if(player.inventory.includes("canned")){ removeFromInventory("canned"); player.stamina = Math.min(player.maxStamina, player.stamina + 40); SFX.eat(); updateUI(); }
  }
}

// ---------- ИНИЦИАЛИЗАЦИЯ ----------
function initPart2(){
  initWeaponView();
  renderHotbar();
}
// =====================================================================
//  ЧАСТЬ 3/4: управление, коллизии, миникарта, босс, animate, старт
// =====================================================================

// ---------- УПРАВЛЕНИЕ ----------
let gamePaused = false, gameStarted = false;
const keys = {};

window.addEventListener("keydown", e => {
  keys[e.code] = true;
  if(!gameStarted || !player.alive || gamePaused) return;
  if(e.code === "KeyE") tryPickup();
  if(e.code === "KeyI") toggleInventory();
  if(e.code === "Space" && player.onGround){ player.velY = player.jumpForce; player.onGround = false; beep(300, 0.08, "sine", 0.2); }
  if(e.code === "Escape"){
    if(document.getElementById("inventory-screen").classList.contains("show")) toggleInventory();
    else if(document.getElementById("craft-screen").classList.contains("show")) closeCraft();
    else pauseGame();
  }
  if(e.code.startsWith("Digit")){
    const n = parseInt(e.code.replace("Digit", ""));
    if(n >= 1 && n <= 9){ selectHotbarSlot(n - 1); }
  }
});
window.addEventListener("keyup", e => { keys[e.code] = false; });

renderer.domElement.addEventListener("click", () => {
  if(!document.pointerLockElement && !gamePaused && player.alive && gameStarted &&
     !document.getElementById("inventory-screen").classList.contains("show") &&
     !document.getElementById("craft-screen").classList.contains("show")){
    renderer.domElement.requestPointerLock();
  }
});
document.addEventListener("mousemove", e => {
  if(document.pointerLockElement === renderer.domElement){
    const mult = 0.002 * SETTINGS.sens * (SETTINGS.invertMouse ? -1 : 1);
    player.yaw   -= e.movementX * mult;
    player.pitch -= e.movementY * mult;
    player.pitch = Math.max(-Math.PI/2 + 0.01, Math.min(Math.PI/2 - 0.01, player.pitch));
  }
});
renderer.domElement.addEventListener("mousedown", e => {
  if(document.pointerLockElement === renderer.domElement && !gamePaused && gameStarted && player.alive){
    if(e.button === 0) attack();
    else if(e.button === 2) useItem();
  }
});
renderer.domElement.addEventListener("contextmenu", e => e.preventDefault());
renderer.domElement.addEventListener("wheel", e => {
  if(!gameStarted || gamePaused) return;
  e.preventDefault();
  let ni = player.hotbarIndex + (e.deltaY > 0 ? 1 : -1);
  if(ni < 0) ni = 8;
  if(ni > 8) ni = 0;
  selectHotbarSlot(ni);
}, { passive: false });

// ---------- ДЕЙСТВИЯ ----------
function tryPickup(){
  if(inInterior){
    const int = interiors[currentInterior];
    const exitZ = int ? (int.type === "school" ? 7 : (int.type === "lab" ? 6 : 4)) + 1.5 : 5.5;
    if(Math.hypot(player.pos.x, player.pos.z - exitZ) < 2){ exitInterior(); return; }
    if(int && int.workbench){
      const dist = Math.hypot(player.pos.x - int.workbench.position.x, player.pos.z - int.workbench.position.z);
      if(dist < 2.5){ openCraft(); return; }
    }
  }
  if(nearDoor && !inInterior){
    if(nearDoor.isSchool){ enterInterior("school"); return; }
    if(nearDoor.isLab){ enterInterior("lab"); return; }
    if(nearDoor === pyat) { enterInterior("pyat"); return; }
    const idx = buildings.indexOf(nearDoor);
    const key = "house_" + idx;
    if(interiors[key]){ enterInterior(key); return; }
  }
  let closest = null, minD = 2.5;
  for(const it of lootItems){
    const d = Math.hypot(it.x - player.pos.x, it.z - player.pos.z);
    if(d < minD){ minD = d; closest = it; }
  }
  if(!closest) return;
  if(closest.type === "keycard"){ player.hasKeycard = true; showToast("Ключ-карта получена! Лаборатория открыта.", "🔑", "#ffd700"); }
  if(closest.type === "note"){ showToast("Записка: «Они пришли из лаборатории. Мы не успели закрыть портал...»", "📜", "#f5e6c8"); }
  if(closest.type === "water"){ player.water++; player.sips = Math.min(player.maxSips, player.sips + 6); addToHotbar("water"); }
  else if(closest.type === "medkit"){ addToInventory("medkit"); }
  else if(closest.type === "canned"){ addToInventory("canned"); }
  else if(closest.type === "bandage"){ addToInventory("bandage"); }
  else { addToInventory(closest.type); }
  if(closest.isInterior && closest.group.userData.lootRef){ closest.group.userData.lootRef.taken = true; }
  scene.remove(closest.group);
  lootItems.splice(lootItems.indexOf(closest), 1);
  SFX.pickup(); updateUI();
}

function attack(){
  if(player.attackCooldown > 0) return;
  player.attackCooldown = 0.45;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  if(boss && boss.alive){
    const toB = boss.group.position.clone().add(new THREE.Vector3(0, 2.5, 0)).sub(player.pos);
    if(toB.length() < 5 && toB.normalize().dot(dir) > 0.5){
      boss.hp -= getAttackDamage();
      SFX.hit();
      if(boss.hp <= 0) killBoss();
      return;
    }
  }
  let hit = null, minD = 3.5;
  for(const z of zombies){
    if(!z.alive) continue;
    const toZ = z.group.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(player.pos);
    const dist = toZ.length();
    if(dist > minD) continue;
    toZ.normalize();
    if(toZ.dot(dir) > 0.55){ hit = z; minD = dist; }
  }
  if(hit){
    hit.hp -= getAttackDamage();
    SFX.hit();
    if(hit.hp <= 0){
      hit.alive = false;
      scene.remove(hit.group);
      if(hit.type === "fat"){
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 4, 32),
          new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI/2; ring.position.copy(hit.group.position).setY(0.1);
        scene.add(ring); setTimeout(() => scene.remove(ring), 400);
        if(player.pos.distanceTo(hit.group.position) < 4) takeDamage(20);
      }
      if(hit.type === "screamer"){
        for(let i = 0; i < 3; i++){
          const a = Math.random() * Math.PI * 2;
          spawnZombie(hit.group.position.x + Math.cos(a) * 8, hit.group.position.z + Math.sin(a) * 8, "fast");
        }
      }
      if(Math.random() < 0.5) spawnLoot("stone", hit.group.position.x + 1, hit.group.position.z);
      if(Math.random() < 0.3) spawnLoot("water", hit.group.position.x - 1, hit.group.position.z);
      if(Math.random() < 0.2) spawnLoot("bandage", hit.group.position.x, hit.group.position.z + 1);
      if(Math.random() < 0.15) spawnLoot("cloth", hit.group.position.x, hit.group.position.z - 1);
    }
  }
}

function getAttackDamage(){
  if(player.hotbar[player.hotbarIndex] === "spear" && player.spear) return 60;
  if(player.hotbar[player.hotbarIndex] === "axe" && player.axe) return 45;
  if(player.hotbar[player.hotbarIndex] === "bow" && player.bow) return 30;
  return 25;
}

function takeDamage(dmg){
  if(!player.alive) return;
  let armorBonus = 0;
  if(player.armor.helmet) armorBonus += 5;
  if(player.armor.chest) armorBonus += 10;
  if(player.armor.legs) armorBonus += 8;
  if(player.armor.boots) armorBonus += 4;
  const finalDmg = Math.max(1, dmg - armorBonus);
  player.hp -= finalDmg;
  SFX.hurt();
  const flash = document.getElementById("damage-flash");
  flash.classList.add("hit");
  setTimeout(() => flash.classList.remove("hit"), 120);
  if(player.hp <= 0){
    player.hp = 0; player.alive = false;
    document.getElementById("death-screen").classList.add("show");
    document.exitPointerLock();
  }
  updateUI();
}

// ---------- HUD ----------
function updateUI(){
  const hpPct = player.hp / player.maxHp * 100;
  const stPct = player.stamina / player.maxStamina * 100;
  const wPct = player.maxSips > 0 ? (player.sips / player.maxSips) * 100 : 0;
  const hpFill = document.getElementById("hp-fill");
  const stFill = document.getElementById("stamina-fill");
  const wFill = document.getElementById("water-fill");
  if(hpFill) hpFill.style.width = hpPct + "%";
  if(stFill) stFill.style.width = stPct + "%";
  if(wFill) wFill.style.width = wPct + "%";
  const hpText = document.getElementById("hp-text");
  const stText = document.getElementById("stamina-text");
  const wText = document.getElementById("water-text");
  if(hpText) hpText.textContent = Math.max(0, Math.ceil(player.hp));
  if(stText) stText.textContent = Math.max(0, Math.ceil(player.stamina));
  if(wText) wText.textContent = player.sips;
  const stBar = document.querySelector(".stat-bar.stamina");
  if(stBar) stBar.classList.toggle("low", player.stamina < 25);
}

// ---------- КОЛЛИЗИИ ----------
function collideWithBuildings(pos){
  for(const b of buildings){
    if(b.isTree || b.isBridge) continue;
    const hw = b.w/2 + 0.4, hd = b.d/2 + 0.4;
    if(pos.x > b.x - hw && pos.x < b.x + hw && pos.z > b.z - hd && pos.z < b.z + hd){
      const dx1 = Math.abs(pos.x - (b.x - hw)), dx2 = Math.abs(pos.x - (b.x + hw));
      const dz1 = Math.abs(pos.z - (b.z - hd)), dz2 = Math.abs(pos.z - (b.z + hd));
      const m = Math.min(dx1, dx2, dz1, dz2);
      if(m === dx1) pos.x = b.x - hw;
      else if(m === dx2) pos.x = b.x + hw;
      else if(m === dz1) pos.z = b.z - hd;
      else pos.z = b.z + hd;
    }
  }
  pos.x = Math.max(-180, Math.min(180, pos.x));
  pos.z = Math.max(-180, Math.min(180, pos.z));
}

function zombieCollide(pos){
  for(const b of buildings){
    if(b.isTree || b.isBridge) continue;
    const hw = b.w/2 + 0.5, hd = b.d/2 + 0.5;
    if(pos.x > b.x - hw && pos.x < b.x + hw && pos.z > b.z - hd && pos.z < b.z + hd){
      const dx1 = Math.abs(pos.x - (b.x - hw)), dx2 = Math.abs(pos.x - (b.x + hw));
      const dz1 = Math.abs(pos.z - (b.z - hd)), dz2 = Math.abs(pos.z - (b.z + hd));
      const m = Math.min(dx1, dx2, dz1, dz2);
      if(m === dx1) pos.x = b.x - hw;
      else if(m === dx2) pos.x = b.x + hw;
      else if(m === dz1) pos.z = b.z - hd;
      else pos.z = b.z + hd;
    }
  }
}

// ---------- ДВЕРИ ----------
let nearDoor = null;
function checkDoors(){
  nearDoor = null;
  for(const b of buildings){
    if(!b.hasDoor || !b.door) continue;
    const dw = new THREE.Vector3();
    b.door.getWorldPosition(dw);
    const d = Math.hypot(dw.x - player.pos.x, dw.z - player.pos.z);
    if(d < 2.5){ nearDoor = b; break; }
  }
  const hint = document.getElementById("hint");
  if(!hint) return;
  if(inInterior){
    hint.textContent = "E — у верстака крафт · E у выхода — выйти";
    hint.style.color = "#66bb6a";
  } else if(nearDoor){
    hint.textContent = "🚪 E — войти";
    hint.style.color = "#66bb6a";
  } else {
    hint.textContent = "WASD — ходить · Shift — бег · ЛКМ — удар · ПКМ — использовать · E — подобрать · I — инвентарь";
    hint.style.color = "#ffd54f";
  }
}

// ---------- МИНИ-КАРТА ----------
const mmCanvas = document.getElementById("minimap-canvas");
const mmCtx = mmCanvas ? mmCanvas.getContext("2d") : null;
function drawMinimap(){
  if(!mmCtx) return;
  const S = 160, R = 80;
  mmCtx.clearRect(0, 0, S, S);
  mmCtx.fillStyle = "rgba(10,10,20,0.85)";
  mmCtx.beginPath(); mmCtx.arc(R, R, R, 0, Math.PI*2); mmCtx.fill();
  mmCtx.save();
  mmCtx.beginPath(); mmCtx.arc(R, R, R-4, 0, Math.PI*2); mmCtx.clip();
  const scale = 0.5, cx = player.pos.x, cz = player.pos.z;
  for(const b of buildings){
    const dx = (b.x - cx) * scale + R, dz = (b.z - cz) * scale + R;
    if(Math.hypot(dx - R, dz - R) > R) continue;
    mmCtx.fillStyle = b.isTree ? "#2e5a2e" : (b.isSchool ? "#c4a878" : (b.isLab ? "#5a6a7a" : (b.h > 10 ? "#555" : "#7a5a3a")));
    const bw = Math.max(2, b.w * scale), bd = Math.max(2, b.d * scale);
    mmCtx.fillRect(dx - bw/2, dz - bd/2, bw, bd);
  }
  for(const it of lootItems){
    const dx = (it.x - cx) * scale + R, dz = (it.z - cz) * scale + R;
    if(Math.hypot(dx - R, dz - R) > R) continue;
    mmCtx.fillStyle = it.type === "water" ? "#29b6f6" : it.type === "keycard" ? "#ffd700" : it.type === "medkit" ? "#e53935" : "#bbb";
    mmCtx.beginPath(); mmCtx.arc(dx, dz, 2, 0, Math.PI*2); mmCtx.fill();
  }
  for(const z of zombies){
    if(!z.alive) continue;
    const dx = (z.group.position.x - cx) * scale + R, dz = (z.group.position.z - cz) * scale + R;
    if(Math.hypot(dx - R, dz - R) > R) continue;
    mmCtx.fillStyle = z.type === "fat" ? "#8b0000" : (z.type === "screamer" ? "#aa44aa" : (z.fast ? "#ff5252" : "#8f4a4a"));
    mmCtx.beginPath(); mmCtx.arc(dx, dz, 3, 0, Math.PI*2); mmCtx.fill();
  }
  if(boss && boss.alive){
    const dx = (boss.group.position.x - cx) * scale + R, dz = (boss.group.position.z - cz) * scale + R;
    if(Math.hypot(dx - R, dz - R) <= R){
      mmCtx.fillStyle = "#ff00ff";
      mmCtx.beginPath(); mmCtx.arc(dx, dz, 5, 0, Math.PI*2); mmCtx.fill();
    }
  }
  mmCtx.save();
  mmCtx.translate(R, R); mmCtx.rotate(-player.yaw);
  mmCtx.fillStyle = "#ffd54f";
  mmCtx.beginPath(); mmCtx.moveTo(0, -6); mmCtx.lineTo(-4, 5); mmCtx.lineTo(4, 5); mmCtx.closePath(); mmCtx.fill();
  mmCtx.restore();
  mmCtx.restore();
}

// ---------- АНИМАЦИЯ ЗОМБИ ----------
function animateZombie(z, dt, moving){
  const t = performance.now() * 0.005;
  if(moving){
    z.walkPhase += dt * (z.fast ? 10 : 6);
    const swing = Math.sin(z.walkPhase) * 0.5;
    z.legL.rotation.x = swing; z.legR.rotation.x = -swing;
    z.armL.rotation.x = -0.8 + Math.sin(z.walkPhase) * 0.15;
    z.armR.rotation.x = -0.8 - Math.sin(z.walkPhase) * 0.15;
  } else {
    z.legL.rotation.x *= 0.9; z.legR.rotation.x *= 0.9;
    z.armL.rotation.x = -0.8 + Math.sin(t) * 0.08;
    z.armR.rotation.x = -0.8 + Math.sin(t + 1) * 0.08;
  }
  z.group.children[1] && (z.group.children[1].rotation.z = Math.sin(t * 0.7) * 0.1);
  z.groanTimer -= dt;
  if(z.groanTimer <= 0){
    z.groanTimer = 4 + Math.random() * 5;
    if(Math.hypot(player.pos.x - z.group.position.x, player.pos.z - z.group.position.z) < 25) SFX.zombie();
  }
}

// ---------- СПАВН ----------
let spawnTimer = 5;
const MAX_ZOMBIES = 30;
function spawnZombieNearby(){
  const aliveCount = zombies.filter(z => z.alive).length;
  if(aliveCount >= MAX_ZOMBIES) return;
  for(let tries = 0; tries < 10; tries++){
    const a = Math.random() * Math.PI * 2, d = 25 + Math.random() * 30;
    const x = player.pos.x + Math.cos(a) * d, z = player.pos.z + Math.sin(a) * d;
    if(Math.abs(x) > 170 || Math.abs(z) > 170) continue;
    let inside = false;
    for(const b of buildings){
      if(b.isTree) continue;
      if(Math.abs(x - b.x) < b.w/2 + 1 && Math.abs(z - b.z) < b.d/2 + 1){ inside = true; break; }
    }
    if(inside) continue;
    const r = Math.random();
    const type = r < 0.55 ? "normal" : r < 0.75 ? "fast" : r < 0.85 ? "crawler" : r < 0.95 ? "screamer" : "fat";
    spawnZombie(x, z, type);
    return;
  }
}

// ---------- БОСС-УЧЁНЫЙ ----------
let boss = null;
function spawnBoss(){
  if(boss && boss.alive) return;
  const g = new THREE.Group();
  const matBoss = new THREE.MeshStandardMaterial({ color: 0x2a4a3a, roughness: 0.7, emissive: 0x002200 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 1.2), matBoss);
  torso.position.y = 2.5; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), matBoss);
  head.position.y = 5; head.castShadow = true; g.add(head);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00ff00, emissiveIntensity: 3 });
  const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), eyeMat);
  eye1.position.set(-0.3, 5.2, 0.62); g.add(eye1);
  const eye2 = eye1.clone(); eye2.position.x = 0.3; g.add(eye2);
  const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00aa00, transparent: true, opacity: 0.8 }));
  flask.position.set(1.2, 3.5, 0.5); g.add(flask);
  const armL = new THREE.Group();
  const armLm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 0.5), matBoss);
  armLm.position.y = -1.1; armL.add(armLm); armL.position.set(-1.4, 4, 0); g.add(armL);
  const armR = new THREE.Group();
  armR.add(armLm.clone()); armR.position.set(1.4, 4, 0); g.add(armR);
  const legL = new THREE.Group();
  const legLm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, 0.6), matBoss);
  legLm.position.y = -1.2; legL.add(legLm); legL.position.set(-0.5, 2.4, 0); g.add(legL);
  const legR = new THREE.Group();
  legR.add(legLm.clone()); legR.position.set(0.5, 2.4, 0); g.add(legR);
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  g.position.set(player.pos.x + fwd.x * 18, 0, player.pos.z + fwd.z * 18);
  scene.add(g);
  boss = {
    group: g, armL, armR, legL, legR,
    hp: 1500, maxHp: 1500, speed: 2.5, damage: 30,
    attackCooldown: 0, abilityCooldown: 2.5,
    alive: true, walkPhase: 0, phase: 1
  };
  showToast("БОСС-УЧЁНЫЙ! Он кидает колбы с кислотой и призывает зомби!", "⚠️", "#e53935");
  SFX.zombie(); SFX.hurt();
}

function bossAbility(type){
  if(!boss || !boss.alive) return;
  if(type === "acid"){
    const flask = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00aa00, transparent: true, opacity: 0.8 }));
    flask.position.copy(boss.group.position).setY(3.5);
    scene.add(flask);
    const target = player.pos.clone();
    const start = flask.position.clone();
    let t = 0;
    const fly = setInterval(() => {
      t += 0.02;
      if(t >= 1){
        clearInterval(fly);
        scene.remove(flask);
        const splash = new THREE.Mesh(new THREE.CircleGeometry(3, 32),
          new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
        splash.rotation.x = -Math.PI/2; splash.position.set(target.x, 0.05, target.z);
        scene.add(splash); setTimeout(() => scene.remove(splash), 500);
        if(target.distanceTo(player.pos) < 4) takeDamage(25);
        return;
      }
      flask.position.set(
        start.x + (target.x - start.x) * t,
        start.y + (target.y - start.y) * t + Math.sin(t * Math.PI) * 5,
        start.z + (target.z - start.z) * t
      );
    }, 16);
  } else if(type === "summon"){
    for(let i = 0; i < 4; i++){
      const a = Math.random() * Math.PI * 2;
      spawnZombie(boss.group.position.x + Math.cos(a) * 6, boss.group.position.z + Math.sin(a) * 6, "fast");
    }
    showToast("Босс призвал зомби!", "⚠️", "#e53935");
  }
}

function killBoss(){
  boss.alive = false;
  scene.remove(boss.group);
  player.quests.bossKilled = true;
  showToast("БОСС-УЧЁНЫЙ ПОБЕЖДЁН! Портал открыт.", "🏆", "#ffd700");
  for(let i = 0; i < 8; i++) spawnLoot("medkit", boss.group.position.x + i, boss.group.position.z);
  for(let i = 0; i < 5; i++) spawnLoot("water", boss.group.position.x - i, boss.group.position.z);
}

// ---------- ИГРОВОЙ ЦИКЛ ----------
const clock = new THREE.Clock();
let lastFpsUpdate = 0, frameCount = 0, fpsValue = 0;
let bossTimer = 0;

function animate(){
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if(!gameStarted){ renderer.render(scene, camera); return; }

  if(!gamePaused && player.alive){
    if(!player.onGround){
      player.velY += player.gravity * dt;
      player.pos.y += player.velY * dt;
      if(player.pos.y <= 1.7){ player.pos.y = 1.7; player.velY = 0; player.onGround = true; }
    }

    const wantRun = (keys["ShiftLeft"] || keys["ShiftRight"]) && player.stamina > 0 && !player.exhausted;
    const speed = wantRun ? 7.5 : 4.5;
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right   = new THREE.Vector3( Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const move = new THREE.Vector3();
    if(keys["KeyW"]) move.add(forward);
    if(keys["KeyS"]) move.sub(forward);
    if(keys["KeyD"]) move.add(right);
    if(keys["KeyA"]) move.sub(right);
    const moving = move.lengthSq() > 0;
    if(moving){
      move.normalize().multiplyScalar(speed * dt);
      player.pos.x += move.x;
      player.pos.z += move.z;
      player.stepTimer += dt * (wantRun ? 2 : 1.4);
      if(player.stepTimer > 0.45){ player.stepTimer = 0; SFX.step(); }
    }

    if(wantRun && moving){
      player.stamina = Math.max(0, player.stamina - 18 * dt);
      player.staminaRegenDelay = 1.0;
      if(player.stamina <= 0) player.exhausted = true;
    } else {
      if(player.staminaRegenDelay > 0) player.staminaRegenDelay -= dt;
      else {
        player.stamina = Math.min(player.maxStamina, player.stamina + 14 * dt);
        if(player.stamina >= 30) player.exhausted = false;
      }
    }

    if(!inInterior){ collideWithBuildings(player.pos); checkDoors(); }
    else {
      const int = interiors[currentInterior];
      const hw = (int.type === "school" ? 10 : (int.type === "lab" ? 9 : 4.5));
      const hd = (int.type === "school" ? 8 : (int.type === "lab" ? 7 : 4.5));
      player.pos.x = Math.max(-hw, Math.min(hw, player.pos.x));
      player.pos.z = Math.max(-hd, Math.min(hd, player.pos.z));
    }

    camera.position.copy(player.pos);
    const lookDir = new THREE.Vector3(
      -Math.sin(player.yaw) * Math.cos(player.pitch),
       Math.sin(player.pitch),
      -Math.cos(player.yaw) * Math.cos(player.pitch)
    );
    camera.lookAt(camera.position.clone().add(lookDir));

    if(weaponHand){
      const atkPulse = player.attackCooldown > 0 ? Math.sin((0.45 - player.attackCooldown) / 0.45 * Math.PI) : 0;
      weaponHand.position.z = -1.2 + atkPulse * 0.3;
      weaponHand.rotation.x = atkPulse * 0.5;
    }

    if(player.attackCooldown > 0) player.attackCooldown -= dt;

    for(const z of zombies){
      if(!z.alive) continue;
      if(inInterior) continue;
      const dx = player.pos.x - z.group.position.x;
      const dz = player.pos.z - z.group.position.z;
      const dist = Math.hypot(dx, dz);
      z.group.lookAt(player.pos.x, z.group.position.y, player.pos.z);
      let zmoving = false;
      if(dist > 1.3){
        const nx = dx / dist, nz = dz / dist;
        const oldX = z.group.position.x, oldZ = z.group.position.z;
        z.group.position.x += nx * z.speed * dt;
        z.group.position.z += nz * z.speed * dt;
        if(!inInterior) zombieCollide(z.group.position);
        if(Math.abs(z.group.position.x - oldX) < 0.001 && Math.abs(z.group.position.z - oldZ) < 0.001){
          z.group.position.x = oldX + nz * z.speed * dt;
          z.group.position.z = oldZ - nx * z.speed * dt;
          if(!inInterior) zombieCollide(z.group.position);
        }
        zmoving = true;
      } else {
        z.attackCooldown -= dt;
        if(z.attackCooldown <= 0){ z.attackCooldown = 1.2; takeDamage(z.damage); }
      }
      animateZombie(z, dt, zmoving);
    }

    spawnTimer -= dt;
    if(spawnTimer <= 0){ spawnTimer = 5; if(!inInterior) spawnZombieNearby(); }

    if(boss && boss.alive){
      const dx = player.pos.x - boss.group.position.x;
      const dz = player.pos.z - boss.group.position.z;
      const dist = Math.hypot(dx, dz);
      boss.group.lookAt(player.pos.x, boss.group.position.y, player.pos.z);
      if(dist > 3.5){
        const nx = dx / dist, nz = dz / dist;
        boss.group.position.x += nx * boss.speed * dt;
        boss.group.position.z += nz * boss.speed * dt;
        boss.walkPhase += dt * 4;
        boss.legL.rotation.x = Math.sin(boss.walkPhase) * 0.4;
        boss.legR.rotation.x = -Math.sin(boss.walkPhase) * 0.4;
        boss.armL.rotation.x = Math.sin(boss.walkPhase) * 0.3;
        boss.armR.rotation.x = -Math.sin(boss.walkPhase) * 0.3;
      } else {
        boss.attackCooldown -= dt;
        if(boss.attackCooldown <= 0){ boss.attackCooldown = 1.5; takeDamage(boss.damage); }
      }
      boss.abilityCooldown -= dt;
      if(boss.abilityCooldown <= 0){
        boss.abilityCooldown = 3 + Math.random() * 2;
        bossAbility(Math.random() < 0.6 ? "acid" : "summon");
      }
      if(boss.hp < boss.maxHp * 0.5 && boss.phase === 1){
        boss.phase = 2; boss.speed *= 1.4; boss.damage = 40;
        showToast("БОСС В ЯРОСТИ!", "⚠️", "#e53935");
      }
    }

    const lt = performance.now() * 0.003;
    for(const it of lootItems){
      it.group.rotation.y = lt;
      it.group.position.y = 0.4 + Math.sin(lt + it.x) * 0.12;
    }

    updateUI();
  }

  renderer.render(scene, camera);
  drawMinimap();

  frameCount++;
  const now = performance.now();
  if(now - lastFpsUpdate > 500){
    fpsValue = Math.round(frameCount * 1000 / (now - lastFpsUpdate));
    frameCount = 0; lastFpsUpdate = now;
    const fpsEl = document.getElementById("fps-counter");
    if(fpsEl) fpsEl.textContent = SETTINGS.showFps ? "FPS: " + fpsValue : "";
  }
}

// ---------- ПАУЗА / СТАРТ ----------
function pauseGame(){
  gamePaused = true;
  document.getElementById("pause-screen").classList.add("show");
  document.exitPointerLock();
}
function resumeGame(){
  gamePaused = false;
  document.getElementById("pause-screen").classList.remove("show");
  renderer.domElement.requestPointerLock();
}
function backToMenu(){
  gamePaused = false; gameStarted = false;
  document.getElementById("pause-screen").classList.remove("show");
  document.getElementById("game-ui").style.display = "none";
  document.getElementById("crosshair").style.display = "none";
  document.getElementById("hotbar").style.display = "none";
  document.getElementById("weapon-view").style.display = "none";
  document.exitPointerLock();
  showScreen("main-menu");
}

function startGame(){
  initAudio();
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  gameStarted = true; gamePaused = false;
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("show"));
  document.getElementById("game-ui").style.display = "block";
  document.getElementById("crosshair").style.display = "block";
  document.getElementById("hotbar").style.display = "flex";
  document.getElementById("fps-counter").style.display = SETTINGS.showFps ? "block" : "none";
  updateUI(); updateInvHint(); renderInventory(); renderHotbar();
  initPart2();
  renderer.domElement.requestPointerLock();
  bossTimer = 0;
  setTimeout(() => { if(gameStarted && player.alive && !boss) spawnBoss(); }, 120000);
}
window.startGame = startGame;

function continueGame(){
  if(!hasSave()){ showToast("Нет сохранения", "💾", "#ef5350"); return; }
  loadGame();
  startGame();
}
window.continueGame = continueGame;

// ---------- РЕСАЙЗ ----------
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- СТАРТ ----------
applySettingsToUI();
const fpsChk = document.getElementById("show-fps");
if(fpsChk) fpsChk.addEventListener("change", e => {
  SETTINGS.showFps = e.target.checked;
  document.getElementById("fps-counter").style.display = e.target.checked ? "block" : "none";
  saveSettings();
});
const invChk = document.getElementById("invert-mouse");
if(invChk) invChk.addEventListener("change", e => { SETTINGS.invertMouse = e.target.checked; saveSettings(); });

animate();
// =====================================================================
//  ЧАСТЬ 4/4: тосты, музыка, машины, гараж, новые атаки босса, кат-сцены
// =====================================================================

// ---------- СИСТЕМА УВЕДОМЛЕНИЙ (вместо alert) ----------
let toastQueue = [];
let toastActive = false;

function showToast(text, icon = "ℹ️", color = "#4caf50"){
  toastQueue.push({ text, icon, color });
  if(!toastActive) processToastQueue();
}

function processToastQueue(){
  if(toastQueue.length === 0){ toastActive = false; return; }
  toastActive = true;
  const { text, icon, color } = toastQueue.shift();
  let el = document.getElementById("toast-container");
  if(!el){
    el = document.createElement("div");
    el.id = "toast-container";
    el.style.cssText = "position:fixed;top:80px;right:20px;z-index:999;display:flex;flex-direction:column;gap:8px;pointer-events:none;";
    document.body.appendChild(el);
  }
  const toast = document.createElement("div");
  toast.style.cssText = `background:rgba(0,0,0,.85);border-left:4px solid ${color};color:#fff;padding:10px 16px;border-radius:8px;font-size:.9rem;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,.5);display:flex;align-items:center;gap:8px;opacity:0;transform:translateX(20px);transition:.3s;max-width:300px;`;
  toast.innerHTML = `<span style="font-size:1.2rem;">${icon}</span><span>${text}</span>`;
  el.appendChild(toast);
  requestAnimationFrame(() => { toast.style.opacity = "1"; toast.style.transform = "translateX(0)"; });
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(20px)";
    setTimeout(() => { toast.remove(); processToastQueue(); }, 300);
  }, 2500);
}

// ---------- МУЗЫКА ----------
let musicGain = null;
let musicPlaying = false;
let menuMusicTimer = null;
let gameMusicTimer = null;

function initMusicGain(){
  if(!audioCtx) return;
  if(!musicGain){
    musicGain = audioCtx.createGain();
    musicGain.gain.value = SETTINGS.musicVolume;
    musicGain.connect(audioCtx.destination);
  }
}
function playMenuMusic(){
  if(!audioCtx || musicPlaying) return;
  initMusicGain();
  musicPlaying = true;
  menuMusicTimer = setInterval(() => {
    if(!audioCtx || audioCtx.state !== "running") return;
    const notes = [110, 130.8, 146.8, 164.8, 196, 220, 196, 164.8];
    const n = notes[Math.floor(Math.random() * notes.length)];
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.value = n; g.gain.value = 0.15;
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.8);
    o.connect(g); g.connect(musicGain);
    o.start(); o.stop(audioCtx.currentTime + 1.8);
  }, 900);
}
function stopMenuMusic(){
  if(menuMusicTimer){ clearInterval(menuMusicTimer); menuMusicTimer = null; }
  musicPlaying = false;
}
function playGameMusic(){
  if(!audioCtx) return;
  initMusicGain();
  if(gameMusicTimer) clearInterval(gameMusicTimer);
  gameMusicTimer = setInterval(() => {
    if(!audioCtx || audioCtx.state !== "running") return;
    const bassNotes = [55, 55, 65.4, 55, 73.4, 55, 65.4, 55];
    const bn = bassNotes[Math.floor(Math.random() * bassNotes.length)];
    const bo = audioCtx.createOscillator(), bg = audioCtx.createGain();
    bo.type = "sawtooth"; bo.frequency.value = bn; bg.gain.value = 0.2;
    bg.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
    bo.connect(bg); bg.connect(musicGain);
    bo.start(); bo.stop(audioCtx.currentTime + 0.35);
    if(Math.random() < 0.6){
      const hi = [220, 261.6, 293.7, 329.6][Math.floor(Math.random() * 4)];
      const ho = audioCtx.createOscillator(), hg = audioCtx.createGain();
      ho.type = "square"; ho.frequency.value = hi; hg.gain.value = 0.06;
      hg.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
      ho.connect(hg); hg.connect(musicGain);
      ho.start(); ho.stop(audioCtx.currentTime + 0.15);
    }
  }, 350);
}
function stopGameMusic(){
  if(gameMusicTimer){ clearInterval(gameMusicTimer); gameMusicTimer = null; }
}

document.addEventListener("click", function firstClick(){
  initAudio();
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  initMusicGain();
  if(!gameStarted) playMenuMusic();
  document.removeEventListener("click", firstClick);
}, { once: true });

// ---------- МАШИНЫ И ГАРАЖ ----------
const CAR_DEFS = {
  sedan:  { name: "Седан",       icon: "🚗", speed: 12, accel: 8,  hp: 100, color: 0x2266aa },
  truck:  { name: "Грузовик",    icon: "🚚", speed: 9,  accel: 5,  hp: 180, color: 0xaa4422 },
  sport:  { name: "Спорткар",    icon: "🏎️", speed: 18, accel: 14, hp: 70,  color: 0xaa2222 },
  police: { name: "Полицейская", icon: "🚓", speed: 14, accel: 10, hp: 120, color: 0x222266 }
};
const cars = [];
const garages = [];

function makeCarModel(type){
  const def = CAR_DEFS[type];
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 4.5),
    new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5, metalness: 0.4 }));
  body.position.y = 0.7; body.castShadow = true; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 2),
    new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5, metalness: 0.4 }));
  cabin.position.set(0, 1.4, -0.3); cabin.castShadow = true; g.add(cabin);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x88ccff, transparent: true, opacity: 0.6 });
  const wFront = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.05), winMat);
  wFront.position.set(0, 1.4, 0.72); g.add(wFront);
  const wBack = wFront.clone(); wBack.position.z = -1.32; g.add(wBack);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111 });
  const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12);
  [[-1.1, 0.4, 1.5], [1.1, 0.4, 1.5], [-1.1, 0.4, -1.5], [1.1, 0.4, -1.5]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2; w.position.set(x, y, z); g.add(w);
  });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0xffff88 });
  [-0.7, 0.7].forEach(x => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), lightMat);
    l.position.set(x, 0.7, 2.25); g.add(l);
  });
  return g;
}

function spawnGarage(x, z){
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6a6a7a, roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 0.3), wallMat);
  back.position.set(0, 2.5, -5); g.add(back);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 10), wallMat);
  left.position.set(-5, 2.5, 0); g.add(left);
  const right = left.clone(); right.position.x = 5; g.add(right);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.3, 10.3),
    new THREE.MeshStandardMaterial({ color: 0x4a4a5a }));
  roof.position.y = 5; g.add(roof);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1),
    new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xaa6600 }));
  sign.position.set(0, 4.2, 5.01); g.add(sign);
  g.position.set(x, 0, z);
  scene.add(g);
  garages.push({ group: g, x, z, w: 10, d: 10 });
  buildings.push({ mesh: g, w: 10, h: 5, d: 10, x, z, hasDoor: false, isGarage: true });
}

const garagePositions = [[-80, 60], [80, 60], [0, 100]];
garagePositions.forEach(([gx, gz]) => {
  spawnGarage(gx, gz);
  for(let i = 0; i < 2; i++){
    const types = Object.keys(CAR_DEFS);
    const type = types[Math.floor(Math.random() * types.length)];
    const model = makeCarModel(type);
    const cx = gx + (i === 0 ? -3 : 3);
    const cz = gz - 1;
    model.position.set(cx, 0, cz);
    scene.add(model);
    cars.push({
      group: model, type, def: CAR_DEFS[type],
      x: cx, z: cz,
      hp: CAR_DEFS[type].hp, maxHp: CAR_DEFS[type].hp,
      occupied: false, angle: 0, speed: 0
    });
  }
});

let drivingCar = null;
let nearCar = null;

function enterCar(car){
  if(drivingCar) return;
  drivingCar = car;
  car.occupied = true;
  document.getElementById("car-hud").style.display = "flex";
  updateCarHud();
  document.getElementById("hotbar").style.display = "none";
  document.getElementById("weapon-view").style.display = "none";
  beep(300, 0.15, "sine", 0.3);
}
function exitCar(){
  if(!drivingCar) return;
  drivingCar.occupied = false;
  player.pos.set(drivingCar.x + 2, 1.7, drivingCar.z);
  drivingCar.speed = 0;
  drivingCar = null;
  document.getElementById("car-hud").style.display = "none";
  document.getElementById("hotbar").style.display = "flex";
  document.getElementById("weapon-view").style.display = "block";
  beep(220, 0.12, "sine", 0.3);
}
function updateCarHud(){
  if(!drivingCar) return;
  const pct = drivingCar.hp / drivingCar.maxHp * 100;
  document.getElementById("car-fill").style.width = pct + "%";
  document.getElementById("car-text").textContent = Math.ceil(drivingCar.hp);
}
function updateCarPhysics(dt){
  if(!drivingCar) return;
  const car = drivingCar;
  const accel = car.def.accel;
  const maxSpeed = car.def.speed;
  const wantRun = keys["ShiftLeft"] || keys["ShiftRight"];
  if(keys["KeyW"]) car.speed = Math.min(maxSpeed * (wantRun ? 1.3 : 1), car.speed + accel * dt);
  else if(keys["KeyS"]) car.speed = Math.max(-maxSpeed * 0.5, car.speed - accel * dt);
  else car.speed *= (1 - dt * 2);
  if(Math.abs(car.speed) > 0.5){
    if(keys["KeyA"]) car.angle += dt * 2 * (car.speed > 0 ? 1 : -1);
    if(keys["KeyD"]) car.angle -= dt * 2 * (car.speed > 0 ? 1 : -1);
  }
  car.x += Math.sin(car.angle) * car.speed * dt;
  car.z += Math.cos(car.angle) * car.speed * dt;
  car.x = Math.max(-180, Math.min(180, car.x));
  car.z = Math.max(-180, Math.min(180, car.z));
  for(const b of buildings){
    if(b.isTree || b.isBridge || b.isGarage) continue;
    const hw = b.w/2 + 1.5, hd = b.d/2 + 1.5;
    if(car.x > b.x - hw && car.x < b.x + hw && car.z > b.z - hd && car.z < b.z + hd){
      car.speed *= -0.3; takeCarDamage(15); break;
    }
  }
  for(const z of zombies){
    if(!z.alive) continue;
    const d = Math.hypot(car.x - z.group.position.x, car.z - z.group.position.z);
    if(d < 2.5 && Math.abs(car.speed) > 4){
      z.hp -= Math.abs(car.speed) * 8;
      car.speed *= 0.85;
      if(z.hp <= 0){
        z.alive = false;
        scene.remove(z.group);
        SFX.hit();
        showToast("Зомби сбит!", "💥", "#ff9800");
        if(Math.random() < 0.4) spawnLoot("cloth", z.group.position.x, z.group.position.z);
        if(Math.random() < 0.3) spawnLoot("water", z.group.position.x, z.group.position.z);
      }
    }
  }
  player.pos.set(car.x, 1.7, car.z);
  car.group.position.set(car.x, 0, car.z);
  car.group.rotation.y = car.angle;
  updateCarHud();
}
function takeCarDamage(dmg){
  if(!drivingCar) return;
  drivingCar.hp -= dmg;
  if(drivingCar.hp <= 0){ showToast("Машина сломалась!", "💥", "#ef5350"); exitCar(); }
  updateCarHud();
}
function openGarage(){
  const list = document.getElementById("garage-list");
  if(!list) return;
  list.innerHTML = cars.map((car, i) =>
    `<div class="garage-card" onclick="chooseCar(${i})">
      <div class="car-icon">${car.def.icon}</div>
      <div class="car-name">${car.def.name}</div>
      <div class="car-stats">⚡ ${car.def.speed} · ❤ ${car.hp}/${car.maxHp}</div>
    </div>`).join("");
  document.getElementById("garage-screen").classList.add("show");
  document.exitPointerLock();
}
function closeGarage(){
  document.getElementById("garage-screen").classList.remove("show");
  if(!gamePaused && gameStarted) renderer.domElement.requestPointerLock();
}
function chooseCar(i){
  const car = cars[i];
  if(!car) return;
  player.pos.set(car.x + 2, 1.7, car.z);
  closeGarage();
  setTimeout(() => enterCar(car), 200);
}
function checkNearCar(){
  nearCar = null;
  if(drivingCar) return;
  let minD = 3.5;
  for(const car of cars){
    const d = Math.hypot(car.x - player.pos.x, car.z - player.pos.z);
    if(d < minD){ minD = d; nearCar = car; }
  }
}

// ---------- БОСС: НОВЫЕ АТАКИ ----------
spawnBoss = function(){
  if(boss && boss.alive) return;
  const g = new THREE.Group();
  const matBoss = new THREE.MeshStandardMaterial({ color: 0x2a4a3a, roughness: 0.7, emissive: 0x002200 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 1.2), matBoss);
  torso.position.y = 2.5; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), matBoss);
  head.position.y = 5; head.castShadow = true; g.add(head);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00ff00, emissiveIntensity: 3 });
  const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), eyeMat);
  eye1.position.set(-0.3, 5.2, 0.62); g.add(eye1);
  const eye2 = eye1.clone(); eye2.position.x = 0.3; g.add(eye2);
  const armL = new THREE.Group();
  const armLm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 0.5), matBoss);
  armLm.position.y = -1.1; armL.add(armLm);
  const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), matBoss);
  fistL.position.y = -2.3; armL.add(fistL);
  armL.position.set(-1.4, 4, 0); g.add(armL);
  const armR = new THREE.Group();
  armR.add(armLm.clone()); armR.add(fistL.clone());
  armR.position.set(1.4, 4, 0); g.add(armR);
  const legL = new THREE.Group();
  const legLm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, 0.6), matBoss);
  legLm.position.y = -1.2; legL.add(legLm);
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 1.2), matBoss);
  footL.position.y = -2.5; legL.add(footL);
  legL.position.set(-0.5, 2.4, 0); g.add(legL);
  const legR = new THREE.Group();
  legR.add(legLm.clone()); legR.add(footL.clone());
  legR.position.set(0.5, 2.4, 0); g.add(legR);
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  g.position.set(player.pos.x + fwd.x * 18, 0, player.pos.z + fwd.z * 18);
  scene.add(g);
  boss = {
    group: g, armL, armR, legL, legR,
    hp: 1500, maxHp: 1500, speed: 2.5, damage: 30,
    attackCooldown: 0, abilityCooldown: 2.5,
    alive: true, walkPhase: 0, phase: 1,
    punchAnim: 0, kickAnim: 0, digAnim: 0
  };
  showToast("БОСС-УЧЁНЫЙ! Бьёт руками, ногами и вырывает землю!", "⚠️", "#e53935");
  SFX.zombie(); SFX.hurt();
};

function bossPunch(){
  if(!boss || !boss.alive) return;
  boss.punchAnim = 1;
  const dist = Math.hypot(player.pos.x - boss.group.position.x, player.pos.z - boss.group.position.z);
  if(dist < 4) takeDamage(20);
  beep(90, 0.15, "sawtooth", 0.6);
}
function bossKick(){
  if(!boss || !boss.alive) return;
  boss.kickAnim = 1;
  const dist = Math.hypot(player.pos.x - boss.group.position.x, player.pos.z - boss.group.position.z);
  if(dist < 5) takeDamage(28);
  beep(70, 0.25, "sawtooth", 0.7);
}
function bossDigAndThrow(){
  if(!boss || !boss.alive) return;
  boss.digAnim = 1;
  showToast("Босс вырывает землю!", "🪨", "#8d6e63");
  setTimeout(() => {
    if(!boss || !boss.alive) return;
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0),
      new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1, flatShading: true }));
    rock.position.copy(boss.group.position).setY(3);
    rock.castShadow = true;
    scene.add(rock);
    const target = player.pos.clone();
    const start = rock.position.clone();
    let t = 0;
    const fly = setInterval(() => {
      t += 0.018;
      if(t >= 1){
        clearInterval(fly);
        scene.remove(rock);
        const impact = new THREE.Mesh(new THREE.CircleGeometry(3, 32),
          new THREE.MeshBasicMaterial({ color: 0x5a4a3a, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
        impact.rotation.x = -Math.PI/2; impact.position.set(target.x, 0.05, target.z);
        scene.add(impact); setTimeout(() => scene.remove(impact), 500);
        if(target.distanceTo(player.pos) < 4) takeDamage(35);
        beep(80, 0.3, "sawtooth", 0.6);
        return;
      }
      rock.position.set(
        start.x + (target.x - start.x) * t,
        start.y + (target.y - start.y) * t + Math.sin(t * Math.PI) * 7,
        start.z + (target.z - start.z) * t
      );
      rock.rotation.x += 0.2; rock.rotation.z += 0.15;
    }, 16);
  }, 600);
}

bossAbility = function(){
  if(!boss || !boss.alive) return;
  const r = Math.random();
  if(r < 0.33) bossPunch();
  else if(r < 0.66) bossKick();
  else bossDigAndThrow();
};

function bossCollide(pos){
  for(const b of buildings){
    if(b.isTree || b.isBridge) continue;
    const hw = b.w/2 + 1.5, hd = b.d/2 + 1.5;
    if(pos.x > b.x - hw && pos.x < b.x + hw && pos.z > b.z - hd && pos.z < b.z + hd){
      const dx1 = Math.abs(pos.x - (b.x - hw)), dx2 = Math.abs(pos.x - (b.x + hw));
      const dz1 = Math.abs(pos.z - (b.z - hd)), dz2 = Math.abs(pos.z - (b.z + hd));
      const m = Math.min(dx1, dx2, dz1, dz2);
      if(m === dx1) pos.x = b.x - hw;
      else if(m === dx2) pos.x = b.x + hw;
      else if(m === dz1) pos.z = b.z - hd;
      else pos.z = b.z + hd;
    }
  }
}

// ---------- КАТ-СЦЕНЫ ----------
// ---------- КАТ-СЦЕНЫ ----------
const cutsceneScene = new THREE.Scene();
cutsceneScene.background = new THREE.Color(0x0a0a0f);
cutsceneScene.fog = new THREE.Fog(0x0a0a0f, 8, 30);
const cutsceneCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
cutsceneScene.add(new THREE.AmbientLight(0x334466, 0.5));
const cLamp1 = new THREE.PointLight(0xaaccff, 0.8, 20); cLamp1.position.set(0, 4.5, 0); cutsceneScene.add(cLamp1);
const cLamp2 = new THREE.PointLight(0xffcc88, 0.4, 15); cLamp2.position.set(-4, 3, -3); cutsceneScene.add(cLamp2);
const cLamp3 = new THREE.PointLight(0xffcc88, 0.4, 15); cLamp3.position.set(4, 3, 3); cutsceneScene.add(cLamp3);

const cFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.9 }));
cFloor.position.y = 0; cFloor.receiveShadow = true; cutsceneScene.add(cFloor);
const cCeil = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x2a2a2a }));
cCeil.position.y = 5; cutsceneScene.add(cCeil);
const cWallMat = new THREE.MeshStandardMaterial({ color: 0x4a4a5a, roughness: 0.95 });
const cWallBack = new THREE.Mesh(new THREE.BoxGeometry(20, 5, 0.3), cWallMat);
cWallBack.position.set(0, 2.5, -12); cutsceneScene.add(cWallBack);
const cWallL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 24), cWallMat);
cWallL.position.set(-10, 2.5, 0); cutsceneScene.add(cWallL);
const cWallR = cWallL.clone(); cWallR.position.x = 10; cutsceneScene.add(cWallR);
const cWallFront = new THREE.Mesh(new THREE.BoxGeometry(20, 5, 0.3), cWallMat);
cWallFront.position.set(0, 2.5, 12); cutsceneScene.add(cWallFront);

const shelfMat = new THREE.MeshStandardMaterial({ color: 0x6a6a7a, metalness: 0.3, roughness: 0.7 });
const productColors = [0xe53935, 0x43a047, 0x1e88e5, 0xfdd835, 0xfb8c00, 0x8e24aa, 0x00acc1];
function makeShelf(x, z, rotY = 0){
  const g = new THREE.Group();
  for(let level = 0; level < 3; level++){
    const board = new THREE.Mesh(new THREE.BoxGeometry(6, 0.15, 1.2), shelfMat);
    board.position.y = 0.5 + level * 1.4; board.castShadow = board.receiveShadow = true; g.add(board);
    for(let i = 0; i < 8; i++){
      if(Math.random() < 0.2) continue;
      const color = productColors[Math.floor(Math.random() * productColors.length)];
      const product = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
      product.position.set(-2.7 + i * 0.75, 0.5 + level * 1.4 + 0.4, 0);
      product.rotation.y = (Math.random() - 0.5) * 0.3;
      product.castShadow = true; g.add(product);
    }
  }
  for(let side = -1; side <= 1; side += 2){
    const sideBoard = new THREE.Mesh(new THREE.BoxGeometry(0.15, 4.2, 1.2), shelfMat);
    sideBoard.position.set(side * 3, 2.1, 0); g.add(sideBoard);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY; cutsceneScene.add(g);
  return g;
}
makeShelf(-7, -8, Math.PI/2); makeShelf(-7, 0, Math.PI/2); makeShelf(-7, 8, Math.PI/2);
makeShelf(7, -8, -Math.PI/2); makeShelf(7, 0, -Math.PI/2); makeShelf(7, 8, -Math.PI/2);
makeShelf(-2, -4, 0); makeShelf(2, -4, 0); makeShelf(-2, 4, Math.PI); makeShelf(2, 4, Math.PI);

const cashGroup = new THREE.Group();
const cashBase = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 1.5), new THREE.MeshStandardMaterial({ color: 0x555566, roughness: 0.7 }));
cashBase.position.y = 0.6; cashBase.castShadow = cashBase.receiveShadow = true; cashGroup.add(cashBase);
const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.1), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x224466, emissiveIntensity: 0.5 }));
monitor.position.set(0, 1.5, -0.4); cashGroup.add(monitor);
const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 12), new THREE.MeshStandardMaterial({ color: 0x3a2a1a }));
stool.position.set(0, 0.8, 0.8); stool.castShadow = true; cashGroup.add(stool);
const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
stoolLeg.position.set(0, 0.4, 0.8); cashGroup.add(stoolLeg);
cashGroup.position.set(0, 0, -6); cutsceneScene.add(cashGroup);

const heroGroup = new THREE.Group();
const heroBody = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.4), new THREE.MeshStandardMaterial({ color: 0x2e7d32 }));
heroBody.position.y = 1.05; heroBody.castShadow = true; heroGroup.add(heroBody);
const heroHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshStandardMaterial({ color: 0xdeb887 }));
heroHead.position.y = 1.55; heroHead.position.z = 0.25; heroHead.rotation.x = 0.6; heroHead.castShadow = true; heroGroup.add(heroHead);
heroGroup.position.set(0, 0, -5.2); heroGroup.rotation.y = Math.PI; cutsceneScene.add(heroGroup);

let renderingCutscene = false;
let currentCutscene = null;
let cutsceneStartTime = 0;
let cutsceneLineIndex = 0;
let cutsceneLineTyping = false;
let cutsceneLineTyped = 0;
let cutsceneLineTimer = null;
let cutsceneLineText = "";
let cutsceneSkipRequested = false;
let cutsceneActive = false;

const cutsceneEl = document.getElementById("cutscene");
const cutsceneTextEl = document.getElementById("cutscene-text");

function playCutscene(opts){
  if(!opts || !opts.lines || opts.lines.length === 0) return;
  cutsceneSkipRequested = false;
  currentCutscene = opts;
  cutsceneActive = true;
  cutsceneStartTime = performance.now();
  cutsceneLineIndex = 0;
  renderingCutscene = true;
  cutsceneEl.classList.add("show");
  cutsceneEl.classList.remove("skip");
  const start = opts.cameraPath[0];
  cutsceneCamera.position.copy(start.pos);
  cutsceneCamera.lookAt(start.lookAt);
  showCutsceneLine(0);
  animateCutsceneCamera();
}

function animateCutsceneCamera(){
  if(!currentCutscene || cutsceneSkipRequested){ if(cutsceneSkipRequested) finishCutscene(); return; }
  const path = currentCutscene.cameraPath;
  const elapsed = performance.now() - cutsceneStartTime;
  let acc = 0, from = path[0], to = path[0];
  for(let i = 0; i < path.length - 1; i++){
    if(elapsed < acc + path[i].dur){ from = path[i]; to = path[i+1]; break; }
    acc += path[i].dur; from = path[i]; to = path[i+1] || path[i];
  }
  const localT = Math.min(1, (elapsed - acc) / (to.dur || 1));
  const t = localT * localT * (3 - 2 * localT);
  const pos = new THREE.Vector3().lerpVectors(from.pos, to.pos, t);
  const look = new THREE.Vector3().lerpVectors(from.lookAt, to.lookAt, t);
  cutsceneCamera.position.copy(pos);
  cutsceneCamera.lookAt(look);
  requestAnimationFrame(animateCutsceneCamera);
}

function showCutsceneLine(i){
  if(!currentCutscene || i >= currentCutscene.lines.length){ finishCutscene(); return; }
  cutsceneLineIndex = i;
  const line = currentCutscene.lines[i];
  cutsceneLineText = line.text;
  cutsceneLineTyped = 0;
  cutsceneLineTyping = true;
  let html = "";
  if(line.speaker) html += `<div class="speaker">${line.speaker}</div>`;
  html += `<div class="line" id="cutscene-line"></div><span class="cursor" id="cutscene-cursor"></span>`;
  cutsceneTextEl.innerHTML = html;
  const lineEl = document.getElementById("cutscene-line");
  if(cutsceneLineTimer) clearInterval(cutsceneLineTimer);
  cutsceneLineTimer = setInterval(() => {
    if(!cutsceneLineTyping) return;
    cutsceneLineTyped++;
    lineEl.textContent = cutsceneLineText.slice(0, cutsceneLineTyped);
    if(cutsceneLineTyped >= cutsceneLineText.length){
      cutsceneLineTyping = false;
      clearInterval(cutsceneLineTimer);
    }
  }, 35);
}

function nextCutsceneLine(){
  if(!currentCutscene) return;
  if(cutsceneLineTyping){
    cutsceneLineTyping = false;
    if(cutsceneLineTimer) clearInterval(cutsceneLineTimer);
    const lineEl = document.getElementById("cutscene-line");
    if(lineEl) lineEl.textContent = cutsceneLineText;
    return;
  }
  if(cutsceneLineIndex + 1 >= currentCutscene.lines.length){ finishCutscene(); return; }
  showCutsceneLine(cutsceneLineIndex + 1);
}

function finishCutscene(){
  if(!currentCutscene) return;
  const cb = currentCutscene.onEnd;
  currentCutscene = null;
  cutsceneActive = false;
  cutsceneSkipRequested = false;
  if(cutsceneLineTimer) clearInterval(cutsceneLineTimer);
  cutsceneEl.classList.add("skip");
  renderingCutscene = false;
  setTimeout(() => {
    cutsceneEl.classList.remove("show", "skip");
    cutsceneTextEl.innerHTML = "";
    if(typeof cb === "function") cb();
  }, 500);
}

window.addEventListener("keydown", e => {
  if(!currentCutscene) return;
  if(e.code === "KeyJ"){ e.preventDefault(); nextCutsceneLine(); }
  if(e.code === "KeyH"){ e.preventDefault(); cutsceneSkipRequested = true; finishCutscene(); }
});

function cutsceneStart(){
  const path = [
    { pos: new THREE.Vector3(0, 4, 2), lookAt: new THREE.Vector3(0, 1.5, -5), dur: 2000 },
    { pos: new THREE.Vector3(0, 2.5, 0), lookAt: new THREE.Vector3(0, 1.5, -5), dur: 2500 },
    { pos: new THREE.Vector3(3, 2, -2), lookAt: new THREE.Vector3(0, 1.5, -5), dur: 2500 },
    { pos: new THREE.Vector3(1, 1.8, -2.5), lookAt: new THREE.Vector3(0, 1.5, -5), dur: 2000 }
  ];
  const lines = [
    { speaker: "", text: "…темнота. Где я?" },
    { speaker: "", text: "Последнее, что помню — ночная смена в Пятёрочке. Я уснул за кассой." },
    { speaker: "", text: "Голова гудит. Пахнет пылью и чем-то горелым." },
    { speaker: "Продавец", text: "Открываю глаза. Свет мигает. Полки перевёрнуты." },
    { speaker: "Продавец", text: "За окном — тишина. Слишком тихо для города, в котором я живу." },
    { speaker: "Продавец", text: "В руках — ржавый мультитул. В кармане — две бутылки воды." },
    { speaker: "Продавец", text: "Надо выйти. Надо понять, что случилось." },
    { speaker: "Радио", text: "…внимание… город… карантин… не выходите…" },
    { speaker: "Радио", text: "…лаборатория… прорыв… повторяю… не выходите из…" },
    { speaker: "Продавец", text: "Радио замолкло. Помехи." },
    { speaker: "Продавец", text: "Выходя на улицу, я вижу их. Много. Они ходят медленно, но идут." },
    { speaker: "Продавец", text: "Один оборачивается. Глаза — красные. Он идёт ко мне." },
    { speaker: "Продавец", text: "Я не знаю, что происходит. Но я знаю одно — надо выжить." },
    { speaker: "", text: "…и найти ответы. Пока город не забрал и меня." }
  ];
  playCutscene({ cameraPath: path, lines, onEnd: () => {
    _origStartGameFinal();
  }});
}
const _origStartGameFinal = window.startGame;
window._afterCutscene = function(){ _origStartGameFinal(); };
window.startGame = function(){
  cutsceneStart();
};

const _origBackToMenuFinal = backToMenu;
backToMenu = function(){
  stopGameMusic();
  if(drivingCar) exitCar();
  _origBackToMenuFinal();
  playMenuMusic();
};

const _origPauseGameFinal = pauseGame;
pauseGame = function(){
  _origPauseGameFinal();
  if(musicGain) musicGain.gain.value = SETTINGS.musicVolume * 0.3;
};
const _origResumeGameFinal = resumeGame;
resumeGame = function(){
  _origResumeGameFinal();
  if(musicGain) musicGain.gain.value = SETTINGS.musicVolume;
};

const _origStartMusic = window.startGame;
window.startGame = function(){
  initAudio();
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  stopMenuMusic();
  playGameMusic();
  _origStartMusic();
};

// ---------- ФИКС: МУЗЫКА В МЕНЮ ----------
window.addEventListener("load", () => {
  setTimeout(() => {
    if(!gameStarted && audioCtx && audioCtx.state === "running"){
      playMenuMusic();
    }
  }, 1000);
});

// ---------- ФИНАЛЬНЫЙ ЗАПУСК ----------
window.resetCutscene = function(){
  localStorage.removeItem("cutscene_seen");
  showToast("Кат-сцена сброшена. Перезапусти игру.", "🔄", "#4caf50");
};

animate();