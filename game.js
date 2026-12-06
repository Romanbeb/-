// =====================================================================
//  ПЯТЕРОЧКА: ПРОБУЖДЕНИЕ — ЧАСТЬ 1/6 (Ядро и Игрок)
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

// Система уведомлений (вынесена в начало, чтобы работала везде)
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
    toast.style.opacity = "0"; toast.style.transform = "translateX(20px)";
    setTimeout(() => { toast.remove(); processToastQueue(); }, 300);
  }, 2500);
}

function showScreen(id){
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("show"));
  const el = document.getElementById(id);
  if(el) el.classList.add("show");
}

// ---------- THREE.JS ИНИЦИАЛИЗАЦИЯ (ОПТИМИЗАЦИЯ) ----------
const W = window.innerWidth, H = window.innerHeight;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a0f);
// Туман для чанков (скрывает дальние объекты, повышает FPS)
scene.fog = new THREE.Fog(0x0a0a0f, 25, 80); 

const camera = new THREE.PerspectiveCamera(75, W / H, 0.1, 150);
camera.position.set(0, 1.7, 0);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap; // Самые быстрые тени
document.body.appendChild(renderer.domElement);

// ---------- СВЕТ ----------
scene.add(new THREE.AmbientLight(0x556677, 0.8));
const moon = new THREE.DirectionalLight(0xaabbff, 0.6);
moon.position.set(40, 60, 30);
moon.castShadow = true;
// Тени рисуются только в радиусе 50 метров
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -50; moon.shadow.camera.right = 50;
moon.shadow.camera.top = 50; moon.shadow.camera.bottom = -50;
scene.add(moon);
const warm = new THREE.PointLight(0xffaa66, 0.5, 30);
warm.position.set(0, 8, -20);
scene.add(warm);

// ---------- МАТЕРИАЛЫ ----------
const matConcrete = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: .95 });
const matBrick    = new THREE.MeshStandardMaterial({ color: 0xa66a4a, roughness: .9 });
const matWood     = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: .9 });
const matGold     = new THREE.MeshStandardMaterial({ color: 0xd4b58c, roughness: .9 });
const matSchool   = new THREE.MeshStandardMaterial({ color: 0xc4a878, roughness: .9 });
const matLab      = new THREE.MeshStandardMaterial({ color: 0x5a6a7a, roughness: .85, metalness: .3 });
const matGlass    = new THREE.MeshStandardMaterial({ color: 0x88ccff, emissive: 0x224466, transparent: true, opacity: 0.7, roughness: 0.3 });
const matRoof     = new THREE.MeshStandardMaterial({ color: 0x3a2a2a, roughness: 1 });
const matGarage   = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.9 });
const matGarageRoof = new THREE.MeshStandardMaterial({ color: 0x444444 });
const matRoad     = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 1 });

// ---------- ГЛОБАЛЬНЫЕ МАССИВЫ ----------
const buildings = []; // Для коллизий
const worldChunks = []; // Для оптимизации прорисовки (Minecraft-style)
const lootItems = [];
const zombies = [];
const interiors = {};
const cars = [];

let gameStarted = false;
let gamePaused = false;
let inInterior = false;
let currentInterior = null;
let drivingCar = null;
let nearCar = null;
let nearDoor = null;
let boss = null;

const keys = {};

// ---------- ПРЕДМЕТЫ (БАЗА) ----------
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
  arrow:    { name: "Стрела",         icon: "🏹" }
};

// ---------- ИГРОК ----------
const player = {
  pos: new THREE.Vector3(0, 1.7, 35), // Старт перед Пятёрочкой
  yaw: Math.PI, pitch: 0, // Смотрим прямо на неё
  hp: 100, maxHp: 100, stamina: 100, maxStamina: 100,
  water: 2, sips: 12, maxSips: 12,
  inventory: [], hotbar: [null, null, null, null, null, null, null, null, null], hotbarIndex: 0,
  armor: { helmet: null, chest: null, legs: null, boots: null },
  spear: false, axe: false, bow: false,
  attackCooldown: 0, stepTimer: 0, alive: true,
  staminaRegenDelay: 0, exhausted: false,
  velY: 0, onGround: true, gravity: -22, jumpForce: 7.5,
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
      hp: player.hp, stamina: player.stamina, water: player.water, sips: player.sips,
      inventory: player.inventory, hotbar: player.hotbar, hotbarIndex: player.hotbarIndex,
      armor: player.armor, spear: player.spear, axe: player.axe, bow: player.bow,
      hasKeycard: player.hasKeycard, quests: player.quests
    }, timestamp: Date.now()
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
    player.hp = p.hp; player.stamina = p.stamina; player.water = p.water; player.sips = p.sips;
    player.inventory = p.inventory || []; player.hotbar = p.hotbar || [null,null,null,null,null,null,null,null,null];
    player.hotbarIndex = p.hotbarIndex || 0;
    player.armor = p.armor || { helmet: null, chest: null, legs: null, boots: null };
    player.spear = !!p.spear; player.axe = !!p.axe; player.bow = !!p.bow;
    player.hasKeycard = !!p.hasKeycard;
    if(p.quests) player.quests = p.quests;
    return true;
  } catch(e){ return false; }
}
function hasSave(){ return !!localStorage.getItem("game_save"); }

// =====================================================================
// СЮДА ВСТАВЬ ЧАСТЬ 2/6 (Карта, Дома, Дороги, Лут на карте)
// =====================================================================
// =====================================================================
//  ЧАСТЬ 2/6: Карта, Дома, Вывески, Лут
// =====================================================================

// ---------- ФУНКЦИЯ ДЛЯ СОЗДАНИЯ КРАСИВЫХ ВЫВЕСОК (ЧЕРЕЗ CANVAS) ----------
function createSignTexture(text, bgColor, textColor, subtext = "") {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Фон вывески
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Рамка
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);

  // Текст
  ctx.fillStyle = textColor;
  ctx.font = "bold 70px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 - (subtext ? 15 : 0));

  if (subtext) {
    ctx.font = "bold 30px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(subtext, canvas.width / 2, canvas.height / 2 + 40);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter; // Убирает размытие
  return texture;
}

// ---------- ФУНКЦИЯ СОЗДАНИЯ ЗДАНИЙ ----------
function makeBuilding(x, z, w, h, d, mat, hasDoor = false, isSchool = false, isLab = false, name = "", isLocked = false, isTwoStory = false){
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  b.position.set(x, h/2, z);
  b.castShadow = true; 
  b.receiveShadow = true;
  scene.add(b);
  worldChunks.push({ mesh: b, x: x, z: z }); // Оптимизация
  
  // Окна
  for(let wy = 1.8; wy < h - 1.2; wy += 3){
    for(let wx = -w/2 + 1.5; wx < w/2 - 1; wx += 3){
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), matGlass);
      win.position.set(wx, wy - h/2, d/2 + 0.02);
      b.add(win);
      const win2 = win.clone(); win2.position.z = -d/2 - 0.02; win2.rotation.y = Math.PI; b.add(win2);
    }
  }
  
  // Дверь
  let door = null;
  if(hasDoor && !isLocked){
    door = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3, 0.2), new THREE.MeshStandardMaterial({ color: isLab ? 0x3a4a5a : (isSchool ? 0x8a6a3a : 0x3a2a1a) }));
    door.position.set(0, 1.5 - h/2, d/2 + 0.05);
    b.add(door);
  }
  
  // Вывески магазинов (иконки)
  if(name !== ""){
    let bgCol = "#444";
    let txtCol = "#fff";
    let sub = "";
    
    if(name === "Пятёрочка") { bgCol = "#005b28"; txtCol = "#fff"; sub = "ПРОДУКТЫ"; }
    else if(name === "Магнит") { bgCol = "#e30613"; txtCol = "#fff"; sub = "СУПЕРМАРКЕТ"; }
    else if(name === "Патрик и Мари") { bgCol = "#8e24aa"; txtCol = "#fff"; sub = "ЗООТОВАРЫ"; }
    else if(name === "Школа №65") { bgCol = "#2b5797"; txtCol = "#fff"; sub = "ОБРАЗОВАНИЕ"; }
    else if(name === "Лаборатория") { bgCol = "#3a4a5a"; txtCol = "#00ff00"; sub = "ОПАСНО"; }

    const signTex = createSignTexture(name, bgCol, txtCol, sub);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
    
    // Вешаем вывеску на крышу спереди
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, 2.5), signMat);
    sign.position.set(0, h/2 + 0.5, d/2 + 0.1); 
    b.add(sign);
    
    // Дублируем сзади для красоты
    const signBack = sign.clone();
    signBack.position.z = -d/2 - 0.1;
    signBack.rotation.y = Math.PI;
    b.add(signBack);
  }

  // Крыши
  if(name !== "" || isSchool || isLab){
    // Плоская крыша для магазинов
    const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.4, d + 0.4), matRoof);
    flatRoof.position.set(x, h + 0.2, z);
    flatRoof.castShadow = true;
    scene.add(flatRoof);
    worldChunks.push({ mesh: flatRoof, x: x, z: z });
  } else if(!isTwoStory) {
    // Двускатная крыша для жилых домов
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 2.5, 4), matRoof);
    roof.position.set(x, h + 1.25, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    scene.add(roof);
    worldChunks.push({ mesh: roof, x: x, z: z });
  }

  const entry = { mesh: b, w, h, d, x, z, hasDoor, door, isSchool, isLab, name, isLocked, isTwoStory };
  buildings.push(entry);
  return entry;
}

// ---------- ДОРОГИ ----------
function makeRoad(x, z, w, d){
  const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matRoad);
  r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z); r.receiveShadow = false;
  scene.add(r);
  worldChunks.push({ mesh: r, x: x, z: z });
}
// Главная улица (Пригородная)
makeRoad(0, -20, 400, 14); 
// Вертикальные улицы
makeRoad(-100, -50, 12, 100); // Улица у школы
makeRoad(60, 0, 12, 200);     // Боголюбская

// ---------- ЗЕМЛЯ ----------
const groundGeo = new THREE.PlaneGeometry(400, 400, 1, 1);
const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0x2b2f26, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ---------- РАССТАНОВКА ЗДАНИЙ ----------
// Пятёрочка (Нормальная, 7 метров в высоту, плоская крыша)
const pyat = makeBuilding(0, 15, 30, 7, 18, new THREE.MeshStandardMaterial({ color: 0x005b28 }), true, false, false, "Пятёрочка");

// Школа №65
const school = makeBuilding(-100, 15, 35, 15, 25, matSchool, true, true, false, "Школа №65");

// Магнит и Патрик и Мари
makeBuilding(70, 15, 18, 8, 16, matConcrete, false, false, false, "Магнит");
makeBuilding(95, 15, 14, 9, 14, matBrick, false, false, false, "Патрик и Мари");

// Золотой город (Квартал светлых домов)
for(let i = 0; i < 3; i++) {
  for(let j = 0; j < 2; j++) {
    makeBuilding(30 + i * 16, 50 + j * 16, 10, 8, 10, matGold, true);
  }
}

// Жилые дома (Обычные и двухэтажные)
makeBuilding(-120, -40, 10, 7, 10, matWood, true, false, false, "", true); // Заперт
makeBuilding(-120, -20, 10, 11, 10, matWood, true, false, false, "", false, true); // 2-этажный
makeBuilding(-120, 0, 10, 7, 10, matBrick, true);
makeBuilding(-50, -40, 10, 7, 10, matWood, true);
makeBuilding(-50, -20, 10, 11, 10, matWood, true, false, false, "", false, true);
makeBuilding(-50, 0, 10, 7, 10, matBrick, true);
makeBuilding(30, -40, 10, 7, 10, matWood, true);
makeBuilding(30, -20, 10, 7, 10, matBrick, true);
makeBuilding(50, -40, 10, 11, 10, matWood, true, false, false, "", false, true);
makeBuilding(50, -20, 10, 7, 10, matWood, true);

// Гаражи
function makeNiceGarage(x, z, rot = 0){
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(8, 3.5, 10), matGarage);
  box.position.y = 1.75; box.castShadow = true; g.add(box);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.3, 10.4), matGarageRoof);
  roof.position.y = 3.65; roof.castShadow = true; g.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 0.2), new THREE.MeshStandardMaterial({ color: 0x333333 }));
  door.position.set(0, 1.3, 5.05); g.add(door);
  g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  worldChunks.push({ mesh: g, x: x, z: z });
  buildings.push({ mesh: g, w: 8, h: 3.5, d: 10, x, z, hasDoor: false, isGarage: true });
}
for(let i = 0; i < 4; i++) makeNiceGarage(-40 + i * 10, -70);
for(let i = 0; i < 4; i++) makeNiceGarage(100 + i * 10, -50);

// Лаборатория
const lab = makeBuilding(140, -100, 25, 12, 20, matLab, true, false, true, "Лаборатория");

// ---------- ДЕРЕВЬЯ ----------
const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3a2a });
const treeLeavesMat = new THREE.MeshStandardMaterial({ color: 0x2e5a2e });
function makeTree(x, z){
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 5), treeTrunkMat);
  trunk.position.y = 1.5; trunk.castShadow = true; g.add(trunk);
  const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4, 6), treeLeavesMat);
  leaves.position.y = 4.5; leaves.castShadow = true; g.add(leaves);
  g.position.set(x, 0, z); scene.add(g);
  worldChunks.push({ mesh: g, x: x, z: z });
  buildings.push({ mesh: g, w: 1, h: 3, d: 1, x, z, hasDoor: false, isTree: true });
}
// Лес по краям
for(let i = -200; i <= 200; i += 25) { makeTree(i, -180); makeTree(i, 150); makeTree(-200, i); makeTree(200, i); }
for(let i = 0; i < 5; i++) { makeTree(10 + i * 5, -60); makeTree(10 + i * 5, -50); }

// ---------- ПРЕДМЕТЫ (МОДЕЛЬКИ) ----------
function makeItemMesh(type){
  const g = new THREE.Group();
  if(type === "stone"){
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0x9e9e9e, roughness: 0.9, flatShading: true }));
    m.castShadow = true; g.add(m);
  } else if(type === "rebar"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 5), new THREE.MeshStandardMaterial({ color: 0x8d6e63, metalness: 0.7 }));
    m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
  } else if(type === "line"){
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 12), new THREE.MeshStandardMaterial({ color: 0xe0e0e0 }));
    m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m);
  } else if(type === "water"){
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.75 }));
    body.position.y = 0.3; body.castShadow = true; g.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0x1976d2 }));
    cap.position.y = 0.65; g.add(cap);
  } else if(type === "bandage"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m);
  } else if(type === "medkit"){
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.3), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    box.position.y = 0.18; box.castShadow = true; g.add(box);
  } else if(type === "canned"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x888, metalness: 0.7 }));
    m.rotation.z = Math.PI/2; m.position.y = 0.2; m.castShadow = true; g.add(m);
  } else if(type === "battery"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x333, metalness: 0.6 }));
    m.position.y = 0.15; m.castShadow = true; g.add(m);
  } else if(type === "keycard"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.3), new THREE.MeshStandardMaterial({ color: 0x2266aa, emissive: 0x114488 }));
    m.position.y = 0.1; m.castShadow = true; g.add(m);
  } else if(type === "note"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 0.45), new THREE.MeshStandardMaterial({ color: 0xf5e6c8 }));
    m.position.y = 0.1; m.castShadow = true; g.add(m);
  } else if(type === "stick"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 5), new THREE.MeshStandardMaterial({ color: 0x6d4c41 }));
    m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
  } else if(type === "cloth"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.35), new THREE.MeshStandardMaterial({ color: 0x8a7a6a }));
    m.position.y = 0.1; m.castShadow = true; g.add(m);
  } else if(type === "lighter"){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 0.1), new THREE.MeshStandardMaterial({ color: 0x111 }));
    m.position.y = 0.15; m.castShadow = true; g.add(m);
  } else if(type === "arrow"){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), new THREE.MeshStandardMaterial({ color: 0x8d6e63 }));
    m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
  }
  return g;
}

function spawnLoot(type, x, z){
  const group = makeItemMesh(type);
  group.position.set(x, 0.4, z);
  scene.add(group);
  worldChunks.push({ mesh: group, x: x, z: z }); 
  lootItems.push({ group, type, x, z, name: ITEM_DEFS[type].name, icon: ITEM_DEFS[type].icon });
}

// Стартовый лут на улице
spawnLoot("stone", 5, 5); spawnLoot("stone", 6, 6); spawnLoot("rebar", -5, 5);
spawnLoot("line", 8, 8); spawnLoot("water", -10, 10); spawnLoot("water", 15, 15);
spawnLoot("bandage", 0, 10); spawnLoot("stick", -20, 20); spawnLoot("cloth", 25, 20);
spawnLoot("lighter", -30, -10); spawnLoot("canned", 40, -10); spawnLoot("battery", 50, -10);
spawnLoot("keycard", -80, -10); // Ключ-карта у школы

// =====================================================================
// СЮДА ВСТАВЬ ЧАСТЬ 3/6 (Зомби, Босс, Интерьеры)
// =====================================================================
// =====================================================================
//  ЧАСТЬ 3/6: Зомби, Босс, Интерьеры
// =====================================================================

// ---------- ЗОМБИ ----------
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
  const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 5), eyeMat);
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
    normal: { hp: 100, maxHp: 100, speed: 1.8, damage: 8 },
    fast: { hp: 60, maxHp: 60, speed: 3.5, damage: 12 },
    fat: { hp: 200, maxHp: 200, speed: 1.2, damage: 15 },
    crawler: { hp: 50, maxHp: 50, speed: 3.0, damage: 6 },
    screamer: { hp: 80, maxHp: 80, speed: 2.0, damage: 5 }
  }[type] || { hp: 100, maxHp: 100, speed: 1.8, damage: 8 };
  
  // Создаем HTML-полоску ХП над зомби
  const hpBar = document.getElementById("zombie-hp-template").cloneNode(true);
  hpBar.id = "";
  hpBar.style.display = "block";
  document.body.appendChild(hpBar);

  zombies.push({ ...parts, type, fast: isFast, ...stats,
    attackCooldown: 0, alive: true,
    walkPhase: Math.random() * Math.PI * 2, hpBarElement: hpBar });
}

// Стартовый спавн зомби
spawnZombie(-20, -20, "normal"); spawnZombie(-15, -15, "normal"); spawnZombie(20, -20, "normal");
spawnZombie(30, -10, "fast"); spawnZombie(-40, 10, "fast"); spawnZombie(50, 10, "fast");
spawnZombie(-80, -20, "crawler"); spawnZombie(-90, -20, "screamer"); spawnZombie(70, -30, "fat");

// Физика зомби (чтобы не проходили сквозь стены)
function zombieCollide(pos){
  for(const b of buildings){
    if(b.isTree || b.isBridge || b.isGarage) continue;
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

// Анимация зомби (движение рук и ног)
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
  if(z.group.children[1]) z.group.children[1].rotation.z = Math.sin(t * 0.7) * 0.1;
}

// ---------- БОСС ----------
function spawnBoss(){
  if(boss && boss.alive) return;
  const g = new THREE.Group();
  const matBoss = new THREE.MeshStandardMaterial({ color: 0x2a4a3a, roughness: 0.7, emissive: 0x002200 });
  
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 1.2), matBoss);
  torso.position.y = 2.5; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), matBoss);
  head.position.y = 5; head.castShadow = true; g.add(head);
  
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00ff00, emissiveIntensity: 3 });
  const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), eyeMat);
  eye1.position.set(-0.3, 5.2, 0.62); g.add(eye1);
  const eye2 = eye1.clone(); eye2.position.x = 0.3; g.add(eye2);
  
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
  
  g.position.set(0, 0, -100); // Спавн у собора
  scene.add(g);
  
  boss = {
    group: g, armL, armR, legL, legR,
    hp: 1500, maxHp: 1500, 
    speed: 1.25, // ЗАМЕДЛЕН В 2 РАЗА (было 2.5)
    damage: 30, attackCooldown: 0, abilityCooldown: 2.5,
    alive: true, walkPhase: 0, phase: 1
  };
  
  document.getElementById("boss-hud").style.display = "block";
  showToast("БОСС-УЧЁНЫЙ ПОЯВИЛСЯ! Иди к собору!", "⚠️", "#e53935");
}

function bossCollide(pos){
  // Босс не проходит сквозь здания
  for(const b of buildings){
    if(b.isTree || b.isBridge || b.isGarage) continue;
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

function bossAbility(type){
  if(!boss || !boss.alive) return;
  // Если игрок в доме, босс не может в него попасть
  if(inInterior) return;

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
        const splash = new THREE.Mesh(new THREE.CircleGeometry(3, 16), new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
        splash.rotation.x = -Math.PI/2; splash.position.set(target.x, 0.05, target.z);
        scene.add(splash); setTimeout(() => scene.remove(splash), 500);
        if(target.distanceTo(player.pos) < 4 && !inInterior) takeDamage(25);
        return;
      }
      flask.position.set(start.x + (target.x - start.x) * t, start.y + (target.y - start.y) * t + Math.sin(t * Math.PI) * 5, start.z + (target.z - start.z) * t);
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
  document.getElementById("boss-hud").style.display = "none";
  player.quests.bossKilled = true;
  showToast("БОСС ПОБЕЖДЁН!", "🏆", "#ffd700");
  for(let i = 0; i < 8; i++) spawnLoot("medkit", boss.group.position.x + i, boss.group.position.z);
}

// ---------- ИНТЕРЬЕРЫ ----------
function buildInterior(key, w, d, hasWorkbench, type = "house", isTwoStory = false){
  const g = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.9 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), floorMat);
  floor.position.y = 0; floor.receiveShadow = true; g.add(floor);
  
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.95 });
  const wallH = 3.5;
  
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.2), wallMat);
  wallBack.position.set(0, wallH/2, -d/2); g.add(wallBack);
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, d), wallMat);
  wallL.position.set(-w/2, wallH/2, 0); g.add(wallL);
  const wallR = wallL.clone(); wallR.position.x = w/2; g.add(wallR);
  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.2), wallMat);
  wallFront.position.set(0, wallH/2, d/2); g.add(wallFront);
  
  const lamp = new THREE.PointLight(0xffcc88, 1.2, 25);
  lamp.position.set(0, wallH - 0.4, 0); g.add(lamp);

  let hasStairs = false;
  let floor2Y = 0;

  // Лестница и 2 этаж
  if (isTwoStory) {
    hasStairs = true;
    floor2Y = 4.0;
    const floor2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d/2), floorMat);
    floor2.position.set(0, floor2Y, -d/4); floor2.receiveShadow = true; g.add(floor2);
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 1), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
      step.position.set(-w/2 + 2, i * 0.7, -d/4 + i * 0.8); step.receiveShadow = true; g.add(step);
    }
  }

  // Верстак (всегда есть в домах)
  let workbench = null;
  if (hasWorkbench) {
    workbench = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.15, 1.1), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
    top.position.y = 1; top.castShadow = true; workbench.add(top);
    for(let i = -1; i <= 1; i += 2){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 0.15), new THREE.MeshStandardMaterial({ color: 0x3e2723 }));
      leg.position.set(i * 0.9, 0.5, 0); workbench.add(leg);
    }
    workbench.position.set(w/2 - 1.5, 0, -d/2 + 1.5);
    g.add(workbench);
  }

  // Случайная мебель (Диван/Кровать/Шкаф)
  const layout = Math.floor(Math.random() * 3); 
  if (layout === 0) {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0x4a6a9a }));
    sofa.position.set(-w/4, 0.4, 0); g.add(sofa);
    const tv = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 0.1), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    tv.position.set(-w/4, 1.5, d/2 - 0.5); g.add(tv);
  } else if (layout === 1) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 3), new THREE.MeshStandardMaterial({ color: 0x8a4a4a }));
    bed.position.set(-w/2 + 2, 0.25, 0); g.add(bed);
  } else {
    const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 1), new THREE.MeshStandardMaterial({ color: 0x6d4c41 }));
    wardrobe.position.set(-w/2 + 1.5, 1.25, -d/2 + 1.5); g.add(wardrobe);
  }

  g.visible = false;
  scene.add(g);
  interiors[key] = { group: g, workbench, loot: [], type, hasStairs, floor2Y, w, d };
}

// Генерация интерьеров для всех домов с дверями
buildings.forEach((b, idx) => {
  if(b.hasDoor && !b.isSchool && !b.isLab && !b.isGarage && !b.isLocked){
    const key = "house_" + idx;
    buildInterior(key, 12, 12, true, "house", b.isTwoStory);
    
    // Лут внутри домов
    const int = interiors[key];
    const lootPositions = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
    lootPositions.forEach(([lx, lz]) => {
      if(Math.random() < 0.5) {
        const types = ["stone", "rebar", "water", "stick", "cloth", "canned", "battery"];
        const type = types[Math.floor(Math.random() * types.length)];
        int.loot.push({ type, x: lx, z: lz, taken: false });
      }
    });
  }
});

// Интерьеры для магазинов и школы
buildInterior("pyat", 20, 16, false, "house", false);
["water","water","bandage","stone","canned","battery","medkit"].forEach((type, i) => {
  interiors["pyat"].loot.push({ type, x: -5 + i * 1.6, z: (i % 2 === 0 ? 3 : -3), taken: false });
});
buildInterior("school", 24, 20, true, "school", false);
buildInterior("lab", 24, 20, true, "lab", false);

function enterInterior(key){
  if(inInterior) return;
  const int = interiors[key];
  if(!int) return;
  inInterior = true;
  currentInterior = key;
  player.outsidePos = player.pos.clone();
  player.pos.set(0, 1.7, int.type === "school" ? 7 : (int.type === "lab" ? 6 : 4));
  
  scene.traverse(obj => {
    if(obj.isMesh && obj.parent === scene && obj !== ground && !obj.userData._isInterior){
      obj.userData._wasVisible = obj.visible; obj.visible = false;
    }
  });
  int.group.visible = true;
  
  // Спавн лута в доме
  int.loot.forEach(l => {
    if(!l.taken){
      const m = makeItemMesh(l.type);
      m.position.set(l.x, 0.4, l.z);
      m.userData.isInteriorLoot = true; m.userData.lootRef = l;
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
      obj.visible = obj.userData._wasVisible; delete obj.userData._wasVisible;
    }
  });
  player.pos.copy(player.outsidePos || new THREE.Vector3(0, 1.7, 35));
  currentInterior = null;
  SFX.door();
}

// =====================================================================
// СЮДА ВСТАВЬ ЧАСТЬ 4/6 (Оружие, Инвентарь, Крафт)
// =====================================================================
// =====================================================================
//  ЧАСТЬ 4/6: Оружие в руке, Хотбар, Инвентарь, Крафт 3х3
// =====================================================================

let weaponHand = null;

// ---------- МОДЕЛЬ РУКИ И ОРУЖИЯ ----------
function buildWeaponHand(){
  const g = new THREE.Group();
  
  // 1. Рукав (предплечье)
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 1 });
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.6, 8), sleeveMat);
  sleeve.rotation.x = Math.PI / 2;
  sleeve.position.set(0, -0.15, 0.2);
  g.add(sleeve);

  // 2. Ладонь
  const handMat = new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.8 });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.15), handMat);
  palm.position.set(0, -0.05, -0.1);
  g.add(palm);

  // 3. Пальцы (сжимают рукоять)
  const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.08), handMat);
  fingers.position.set(0, 0.02, -0.18);
  g.add(fingers);

  // 4. Нож (дефолтное оружие)
  const knifeGroup = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 6), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  handle.rotation.x = Math.PI / 2; 
  handle.position.set(0, 0.02, -0.2);
  knifeGroup.add(handle);
  
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.25), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8, roughness: 0.3 }));
  blade.position.set(0, 0.02, -0.4); 
  knifeGroup.add(blade);
  
  knifeGroup.visible = true;
  g.add(knifeGroup); 
  g.userData.knife = knifeGroup;
  
  return g;
}

function updateWeaponHand(){
  if(!weaponHand) return;
  
  // Прячем всё оружие по умолчанию
  weaponHand.userData.knife.visible = false;
  if(weaponHand.userData.spear) weaponHand.userData.spear.visible = false;
  if(weaponHand.userData.axe) weaponHand.userData.axe.visible = false;

  const activeItem = player.hotbar[player.hotbarIndex];

  // Показываем нужное оружие (если оно есть в инвентаре и выбрано в хотбаре)
  if(player.spear && activeItem === "spear"){
    if(!weaponHand.userData.spear){
      const spear = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x6d4c41 }));
      shaft.rotation.x = Math.PI / 2; 
      shaft.position.set(0, 0.02, -0.6);
      spear.add(shaft);
      
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8 }));
      tip.rotation.x = -Math.PI / 2; 
      tip.position.set(0, 0.02, -1.5); 
      spear.add(tip);
      
      weaponHand.add(spear);
      weaponHand.userData.spear = spear;
    }
    weaponHand.userData.spear.visible = true;
  } 
  else if(player.axe && activeItem === "axe"){
    if(!weaponHand.userData.axe){
      const axe = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a2a }));
      handle.rotation.x = Math.PI / 2;
      handle.position.set(0, 0.02, -0.3);
      axe.add(handle);
      
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 0.06), new THREE.MeshStandardMaterial({ color: 0x888, metalness: 0.7 }));
      head.position.set(0, 0.1, -0.6); 
      axe.add(head);
      
      weaponHand.add(axe); 
      weaponHand.userData.axe = axe;
    }
    weaponHand.userData.axe.visible = true;
  } 
  else {
    weaponHand.userData.knife.visible = true; // По умолчанию нож
  }
}

function initWeaponView(){
  const wv = document.getElementById("weapon-view");
  if(wv) wv.style.display = "block";
  weaponHand = buildWeaponHand();
  // Позиция руки: справа снизу
  weaponHand.position.set(0.6, -0.5, -1.2); 
  camera.add(weaponHand); 
  scene.add(camera);
  updateWeaponHand();
}

// ---------- ХОТБАР (ПАНЕЛЬ БЫСТРОГО ДОСТУПА) ----------
function renderHotbar(){
  const slots = document.querySelectorAll(".hotbar-slot");
  slots.forEach((slot, i) => {
    const item = player.hotbar[i];
    if(item && ITEM_DEFS[item]){
      slot.innerHTML = `${ITEM_DEFS[item].icon}<span class="hb-name">${ITEM_DEFS[item].name}</span>`;
      slot.title = ITEM_DEFS[item].name;
    } else { 
      slot.innerHTML = ""; slot.title = ""; 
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
  const auto = ["water", "medkit", "bandage", "canned", "spear", "axe"];
  if(auto.includes(type)) addToHotbar(type);
  renderInventory(); updateInvHint(); renderHotbar();
}

function removeFromInventory(type, count = 1){
  for(let i = 0; i < count; i++){
    const idx = player.inventory.indexOf(type);
    if(idx >= 0) player.inventory.splice(idx, 1);
  }
  if(!player.inventory.includes(type)){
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
}

function inventoryClick(type){
  if(addToHotbar(type)){ 
    renderHotbar(); SFX.pickup(); 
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
  if(el.classList.contains("show")){ 
    document.exitPointerLock(); renderInventory(); 
  } else if(!gamePaused && gameStarted){ 
    renderer.domElement.requestPointerLock(); 
  }
}

// ---------- КРАФТ (ВЕРСТАК 3x3) ----------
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
    hint.innerHTML = "<b>📖 Рецепты:</b><br>🔪 Копьё: 🪨Камень + 🔩Арматура + 🧵Леска<br>🪓 Топор: 🪨Камень + 🪵Палка + 🧻Ткань<br>🩹 Бинт: 🧻Ткань или 🧵Леска<br>💧 Вода: 🪨Камень";
    const box = el.querySelector(".inv-box"); 
    const grid = el.querySelector(".craft-wrap");
    box.insertBefore(hint, grid);
  }
  renderCraftUI();
}

function closeCraft(){
  craftGrid.forEach(t => { if(t) addToInventory(t); });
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
      } else { 
        c.innerHTML = ""; 
      }
    });
  }
  
  const inv = document.getElementById("craft-inv");
  if(inv){
    const counts = {};
    player.inventory.forEach(t => counts[t] = (counts[t] || 0) + 1);
    inv.innerHTML = Object.entries(counts).map(([type, n]) => `<div class="inv-slot" onclick="addToCraft('${type}')">${ITEM_DEFS[type].icon}<span class="count">×${n}</span></div>`).join("");
  }
  updateCraftResult();
}

function addToCraft(type){
  const idx = craftGrid.indexOf(null);
  if(idx < 0 || !player.inventory.includes(type)) return;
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
  else if(total === 1 && counts.line === 1){ crafted = "bandage"; name = "Бинт"; }
  else if(total === 1 && counts.stone === 1){ crafted = "water"; name = "Вода"; }
  else if(total === 1 && counts.cloth === 1){ crafted = "bandage"; name = "Бинт"; }

  if(crafted){ 
    result.innerHTML = `${ITEM_DEFS[crafted]?.icon || "?"}<span class="count">${name}</span>`; 
    result.dataset.recipe = crafted; 
  } else { 
    result.innerHTML = ""; 
    result.dataset.recipe = ""; 
  }
}

document.getElementById("craft-result")?.addEventListener("click", () => {
  const r = document.getElementById("craft-result").dataset.recipe;
  if(!r) return;
  
  if(r === "spear") player.spear = true;
  else if(r === "axe") player.axe = true;
  else if(r === "bandage") addToInventory("bandage");
  else if(r === "water") player.sips = Math.min(player.maxSips, player.sips + 6);
  
  craftGrid.fill(null); 
  SFX.craft(); 
  renderCraftUI(); 
  renderHotbar(); 
  updateWeaponHand();
});

// ---------- ИСПОЛЬЗОВАНИЕ ПРЕДМЕТОВ (ПКМ) ----------
function useItem(){
  const item = player.hotbar[player.hotbarIndex];
  if(!item) return;
  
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

// =====================================================================
// СЮДА ВСТАВЬ ЧАСТЬ 5/6 (Управление, Физика, Коллизии, Игровой цикл)
// =====================================================================
// =====================================================================
//  ЧАСТЬ 5/6: Управление, Физика, Игровой цикл, Админ-панель
// =====================================================================

// ---------- ПЕРЕМЕННЫЕ ЧИТОВ (АДМИНКА) ----------
let cheatGodMode = false;
let cheatFly = false;
let cheatMaxDamage = false;
let cheatSpeed = 1;

// ---------- СОЗДАНИЕ АДМИН-ПАНЕЛИ (HTML ИНЖЕКТ) ----------
const adminHTML = `
<div id="admin-panel" style="display:none; position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); background:rgba(10,10,15,0.95); border:2px solid #e53935; border-radius:12px; padding:24px; z-index:10000; color:#fff; text-align:center; box-shadow:0 0 30px rgba(229,57,53,0.5); font-family:Arial,sans-serif; width:320px;">
  <h2 style="color:#e53935; margin-bottom:15px; font-size:1.5rem;">🛡️ АДМИН-ПАНЕЛЬ</h2>
  
  <div id="admin-login">
    <input type="password" id="admin-code" placeholder="Введите код доступа" style="width:100%; padding:10px; margin-bottom:10px; border-radius:6px; border:1px solid #555; background:#222; color:#fff; text-align:center; font-size:1.2rem;">
    <button onclick="checkAdminCode()" style="width:100%; padding:10px; background:#e53935; color:#fff; border:none; border-radius:6px; font-weight:bold; cursor:pointer;">ВОЙТИ</button>
    <p id="admin-err" style="color:#ef5350; font-size:0.8rem; margin-top:10px;"></p>
  </div>

  <div id="admin-tools" style="display:none;">
    <button onclick="toggleCheat('god')" id="btn-god" style="width:100%; padding:10px; margin-bottom:8px; background:#444; color:#fff; border:1px solid #777; border-radius:6px; cursor:pointer;">❤️ Бессмертие: ВЫКЛ</button>
    <button onclick="toggleCheat('fly')" id="btn-fly" style="width:100%; padding:10px; margin-bottom:8px; background:#444; color:#fff; border:1px solid #777; border-radius:6px; cursor:pointer;">🕊️ Полет (Space/Ctrl): ВЫКЛ</button>
    <button onclick="toggleCheat('damage')" id="btn-damage" style="width:100%; padding:10px; margin-bottom:8px; background:#444; color:#fff; border:1px solid #777; border-radius:6px; cursor:pointer;">💥 Ваншот: ВЫКЛ</button>
    <button onclick="toggleCheat('speed')" id="btn-speed" style="width:100%; padding:10px; margin-bottom:8px; background:#444; color:#fff; border:1px solid #777; border-radius:6px; cursor:pointer;">⚡ Супер-скорость: ВЫКЛ</button>
    
    <hr style="border-color:#444; margin:15px 0;">
    <button onclick="adminSpawnBoss()" style="width:100%; padding:10px; margin-bottom:8px; background:#8e24aa; color:#fff; border:none; border-radius:6px; cursor:pointer;">👾 Заспавнить Босса</button>
    <button onclick="adminFullInventory()" style="width:100%; padding:10px; margin-bottom:8px; background:#2e7d32; color:#fff; border:none; border-radius:6px; cursor:pointer;">🎒 Выдать всё (х10)</button>
    <button onclick="closeAdmin()" style="width:100%; padding:10px; margin-top:10px; background:#333; color:#fff; border:1px solid #555; border-radius:6px; cursor:pointer;">Закрыть (M)</button>
  </div>
</div>`;
document.body.insertAdjacentHTML('beforeend', adminHTML);

function checkAdminCode() {
  const code = document.getElementById("admin-code").value;
  if (code === "92486") {
    document.getElementById("admin-login").style.display = "none";
    document.getElementById("admin-tools").style.display = "block";
    showToast("Доступ разрешен. Добро пожаловать, Админ.", "🛡️", "#4caf50");
  } else {
    document.getElementById("admin-err").textContent = "Неверный код!";
  }
}

function closeAdmin() {
  document.getElementById("admin-panel").style.display = "none";
  if (gameStarted && !gamePaused && player.alive) {
    renderer.domElement.requestPointerLock();
  }
}

function toggleCheat(type) {
  if (type === 'god') {
    cheatGodMode = !cheatGodMode;
    const btn = document.getElementById("btn-god");
    btn.textContent = `❤️ Бессмертие: ${cheatGodMode ? "ВКЛ" : "ВЫКЛ"}`;
    btn.style.background = cheatGodMode ? "#2e7d32" : "#444";
  } else if (type === 'fly') {
    cheatFly = !cheatFly;
    const btn = document.getElementById("btn-fly");
    btn.textContent = `🕊️ Полет (Space/Ctrl): ${cheatFly ? "ВКЛ" : "ВЫКЛ"}`;
    btn.style.background = cheatFly ? "#2e7d32" : "#444";
  } else if (type === 'damage') {
    cheatMaxDamage = !cheatMaxDamage;
    const btn = document.getElementById("btn-damage");
    btn.textContent = `💥 Ваншот: ${cheatMaxDamage ? "ВКЛ" : "ВЫКЛ"}`;
    btn.style.background = cheatMaxDamage ? "#2e7d32" : "#444";
  } else if (type === 'speed') {
    cheatSpeed = cheatSpeed === 1 ? 4 : 1;
    const btn = document.getElementById("btn-speed");
    btn.textContent = `⚡ Супер-скорость: ${cheatSpeed > 1 ? "ВКЛ" : "ВЫКЛ"}`;
    btn.style.background = cheatSpeed > 1 ? "#2e7d32" : "#444";
  }
}

function adminSpawnBoss() {
  spawnBoss();
  showToast("Босс заспавнен!", "👾", "#8e24aa");
}

function adminFullInventory() {
  for(let i = 0; i < 10; i++) {
    addToInventory("stone"); addToInventory("rebar"); addToInventory("line");
    addToInventory("water"); addToInventory("bandage"); addToInventory("medkit");
  }
  showToast("Инвентарь заполнен!", "🎒", "#2e7d32");
}

// ---------- УПРАВЛЕНИЕ ----------
window.addEventListener("keydown", e => {
  keys[e.code] = true;

  // Открытие админки на M
  if (e.code === "KeyM" && gameStarted) {
    const adminPanel = document.getElementById("admin-panel");
    if (adminPanel.style.display === "none" || adminPanel.style.display === "") {
      adminPanel.style.display = "block";
      document.exitPointerLock();
    } else {
      closeAdmin();
    }
    return;
  }

  if(!gameStarted || !player.alive || gamePaused) return;
  if(e.code === "KeyE") tryPickup();
  if(e.code === "KeyI") toggleInventory();
  if(e.code === "Space" && player.onGround && !cheatFly){ player.velY = player.jumpForce; player.onGround = false; }
  if(e.code === "Escape"){
    if(document.getElementById("inventory-screen").classList.contains("show")) toggleInventory();
    else if(document.getElementById("craft-screen").classList.contains("show")) closeCraft();
    else pauseGame();
  }
  if(e.code.startsWith("Digit")){
    const n = parseInt(e.code.replace("Digit", ""));
    if(n >= 1 && n <= 9){ selectHotbarSlot(n - 1); }
  }
  if(e.code === "KeyF" && drivingCar && gameStarted && !gamePaused) exitCar();
});
window.addEventListener("keyup", e => { keys[e.code] = false; });

renderer.domElement.addEventListener("click", () => {
  if(!document.pointerLockElement && !gamePaused && player.alive && gameStarted &&
     document.getElementById("admin-panel").style.display !== "block" &&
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
  if(ni < 0) ni = 8; if(ni > 8) ni = 0;
  selectHotbarSlot(ni);
}, { passive: false });

// ---------- ДЕЙСТВИЯ ----------
function tryPickup(){
  if(drivingCar) return;
  
  // Машины
  nearCar = null; let minD = 3.5;
  for(const car of cars){
    const d = Math.hypot(car.x - player.pos.x, car.z - player.pos.z);
    if(d < minD){ minD = d; nearCar = car; }
  }
  if(nearCar) { enterCar(nearCar); return; }
  
  // NPC
  for(const npc of [npcVitya, npcMax, npcLyuda]){
    if(Math.hypot(player.pos.x - npc.x, player.pos.z - npc.z) < 3.5) {
      const lines = DIALOGUES[npc.name];
      lines.forEach((text, i) => setTimeout(() => showToast(text, "💬", "#ffd54f"), i * 2500));
      if(npc.name === "Макс" && !npc.talked) {
        npc.talked = true; player.hasKeycard = true;
        setTimeout(() => showToast("Ключ-карта получена!", "🔑", "#ffd700"), 5000);
      }
      return;
    }
  }

  // В интерьере
  if(inInterior){
    const int = interiors[currentInterior];
    const exitZ = int ? (int.type === "school" ? 7 : (int.type === "lab" ? 6 : 4)) + 1.5 : 5.5;
    if(Math.hypot(player.pos.x, player.pos.z - exitZ) < 2.5){ exitInterior(); return; }
    if(int && int.workbench){
      const dist = Math.hypot(player.pos.x - int.workbench.position.x, player.pos.z - int.workbench.position.z);
      if(dist < 2.5){ openCraft(); return; }
    }
  }
  
  // Вход в здание
  if(nearDoor && !inInterior){
    if(nearDoor.isLocked){ showToast("Дверь заперта на замок", "🔒", "#ef5350"); return; }
    if(nearDoor.isSchool){ enterInterior("school"); return; }
    if(nearDoor.isLab){ 
      if(!player.hasKeycard){ showToast("Нужна ключ-карта", "🔒", "#ef5350"); return; }
      enterInterior("lab"); return; 
    }
    if(nearDoor.name === "Пятёрочка") { enterInterior("pyat"); return; }
    const idx = buildings.indexOf(nearDoor);
    if(interiors["house_" + idx]){ enterInterior("house_" + idx); return; }
  }

  // Лут
  let closest = null; minD = 3;
  for(const it of lootItems){
    const d = Math.hypot(it.x - player.pos.x, it.z - player.pos.z);
    if(d < minD){ minD = d; closest = it; }
  }
  if(closest){
    if(closest.type === "keycard"){ player.hasKeycard = true; showToast("Ключ-карта получена", "🔑", "#ffd700"); }
    else if(closest.type === "water"){ player.water++; player.sips = Math.min(player.maxSips, player.sips + 6); addToHotbar("water"); }
    else addToInventory(closest.type);
    if(closest.isInterior && closest.group.userData.lootRef){ closest.group.userData.lootRef.taken = true; }
    scene.remove(closest.group); lootItems.splice(lootItems.indexOf(closest), 1);
    SFX.pickup(); updateUI();
  }
}

function getAttackDamage(){
  if(cheatMaxDamage) return 99999; // Чит на ваншот
  if(player.hotbar[player.hotbarIndex] === "spear" && player.spear) return 60;
  if(player.hotbar[player.hotbarIndex] === "axe" && player.axe) return 45;
  return 25;
}

function attack(){
  if(player.attackCooldown > 0) return;
  player.attackCooldown = 0.45;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  
  if(boss && boss.alive){
    const toB = boss.group.position.clone().add(new THREE.Vector3(0, 2.5, 0)).sub(player.pos);
    if(toB.length() < 6 && toB.normalize().dot(dir) > 0.5){
      boss.hp -= getAttackDamage(); SFX.hit();
      if(boss.hp <= 0) killBoss(); return;
    }
  }
  let hit = null, minD = 4;
  for(const z of zombies){
    if(!z.alive) continue;
    const toZ = z.group.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(player.pos);
    const dist = toZ.length();
    if(dist > minD) continue;
    toZ.normalize();
    if(toZ.dot(dir) > 0.55){ hit = z; minD = dist; }
  }
  if(hit){
    hit.hp -= getAttackDamage(); SFX.hit();
    if(hit.hp <= 0){
      hit.alive = false; scene.remove(hit.group);
      if(hit.hpBarElement) hit.hpBarElement.remove();
      if(Math.random() < 0.5) spawnLoot("stone", hit.group.position.x + 1, hit.group.position.z);
      if(Math.random() < 0.3) spawnLoot("water", hit.group.position.x - 1, hit.group.position.z);
      if(Math.random() < 0.2) spawnLoot("bandage", hit.group.position.x, hit.group.position.z + 1);
    }
  }
}

function takeDamage(dmg){
  if(cheatGodMode || !player.alive || inInterior) return; // Чит на бессмертие
  let armorBonus = 0;
  if(player.armor.helmet) armorBonus += 5;
  if(player.armor.chest) armorBonus += 10;
  if(player.armor.legs) armorBonus += 8;
  if(player.armor.boots) armorBonus += 4;
  player.hp -= Math.max(1, dmg - armorBonus);
  SFX.hurt();
  document.getElementById("damage-flash").classList.add("hit");
  setTimeout(() => document.getElementById("damage-flash").classList.remove("hit"), 120);
  if(player.hp <= 0){
    player.hp = 0; player.alive = false;
    document.getElementById("death-screen").classList.add("show");
    document.exitPointerLock();
  }
  updateUI();
}

function updateUI(){
  document.getElementById("hp-fill").style.width = (player.hp / player.maxHp * 100) + "%";
  document.getElementById("stamina-fill").style.width = (player.stamina / player.maxStamina * 100) + "%";
  document.getElementById("water-fill").style.width = (player.maxSips > 0 ? (player.sips / player.maxSips * 100) : 0) + "%";
  document.getElementById("hp-text").textContent = Math.max(0, Math.ceil(player.hp));
  document.getElementById("stamina-text").textContent = Math.max(0, Math.ceil(player.stamina));
  document.getElementById("water-text").textContent = player.sips;
  if(boss && boss.alive){
    document.getElementById("boss-fill").style.width = Math.max(0, (boss.hp / boss.maxHp * 100)) + "%";
  }
}

function collideWithBuildings(pos){
  for(const b of buildings){
    if(b.isTree || b.isBridge || b.isGarage) continue;
    const hw = b.w/2 + 0.4, hd = b.d/2 + 0.4;
    if(pos.x > b.x - hw && pos.x < b.x + hw && pos.z > b.z - hd && pos.z < b.z + hd){
      const dx1 = Math.abs(pos.x - (b.x - hw)), dx2 = Math.abs(pos.x - (b.x + hw));
      const dz1 = Math.abs(pos.z - (b.z - hd)), dz2 = Math.abs(pos.z - (b.z + hd));
      const m = Math.min(dx1, dx2, dz1, dz2);
      if(m === dx1) pos.x = b.x - hw; else if(m === dx2) pos.x = b.x + hw;
      else if(m === dz1) pos.z = b.z - hd; else pos.z = b.z + hd;
    }
  }
  pos.x = Math.max(-180, Math.min(180, pos.x));
  pos.z = Math.max(-180, Math.min(180, pos.z));
}

function checkDoors(){
  nearDoor = null;
  for(const b of buildings){
    if(!b.hasDoor || !b.door) continue;
    const dw = new THREE.Vector3(); b.door.getWorldPosition(dw);
    if(Math.hypot(dw.x - player.pos.x, dw.z - player.pos.z) < 3.5){ nearDoor = b; break; }
  }
}

const mmCanvas = document.getElementById("minimap-canvas");
const mmCtx = mmCanvas ? mmCanvas.getContext("2d") : null;
function drawMinimap(){
  if(!mmCtx) return;
  const S = 160, R = 80;
  mmCtx.clearRect(0, 0, S, S);
  mmCtx.fillStyle = "rgba(10,10,20,0.85)";
  mmCtx.beginPath(); mmCtx.arc(R, R, R, 0, Math.PI*2); mmCtx.fill();
  mmCtx.save(); mmCtx.beginPath(); mmCtx.arc(R, R, R-4, 0, Math.PI*2); mmCtx.clip();
  const scale = 0.4, cx = player.pos.x, cz = player.pos.z;
  for(const b of buildings){
    const dx = (b.x - cx) * scale + R, dz = (b.z - cz) * scale + R;
    if(Math.hypot(dx - R, dz - R) > R) continue;
    mmCtx.fillStyle = b.isTree ? "#2e5a2e" : (b.isSchool ? "#c4a878" : (b.isLab ? "#5a6a7a" : (b.h > 10 ? "#555" : "#7a5a3a")));
    const bw = Math.max(2, b.w * scale), bd = Math.max(2, b.d * scale);
    mmCtx.fillRect(dx - bw/2, dz - bd/2, bw, bd);
  }
  for(const z of zombies){
    if(!z.alive) continue;
    const dx = (z.group.position.x - cx) * scale + R, dz = (z.group.position.z - cz) * scale + R;
    if(Math.hypot(dx - R, dz - R) > R) continue;
    mmCtx.fillStyle = "#ff5252"; mmCtx.beginPath(); mmCtx.arc(dx, dz, 3, 0, Math.PI*2); mmCtx.fill();
  }
  mmCtx.save(); mmCtx.translate(R, R); mmCtx.rotate(-player.yaw);
  mmCtx.fillStyle = "#ffd54f"; mmCtx.beginPath(); mmCtx.moveTo(0, -6); mmCtx.lineTo(-4, 5); mmCtx.lineTo(4, 5); mmCtx.closePath(); mmCtx.fill();
  mmCtx.restore(); mmCtx.restore();
}

let spawnTimer = 5;
function spawnZombieNearby(){
  const aliveCount = zombies.filter(z => z.alive).length;
  if(aliveCount >= 20) return;
  for(let tries = 0; tries < 10; tries++){
    const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 30;
    const x = player.pos.x + Math.cos(a) * d, z = player.pos.z + Math.sin(a) * d;
    if(Math.abs(x) > 180 || Math.abs(z) > 180) continue;
    let inside = false;
    for(const b of buildings){
      if(b.isTree) continue;
      if(Math.abs(x - b.x) < b.w/2 + 1 && Math.abs(z - b.z) < b.d/2 + 1){ inside = true; break; }
    }
    if(inside) continue;
    spawnZombie(x, z, Math.random() < 0.7 ? "normal" : "fast");
    return;
  }
}

// ---------- ИГРОВОЙ ЦИКЛ (С ОПТИМИЗАЦИЕЙ ЧАНКОВ) ----------
const clock = new THREE.Clock();
let lastFpsUpdate = 0, frameCount = 0, fpsValue = 0;

function animate(){
  requestAnimationFrame(animate);
  
  // Если идет кат-сцена, рендерим только её и останавливаем игровую логику
  if (typeof renderingCutscene !== 'undefined' && renderingCutscene) {
    renderer.render(cutsceneScene, cutsceneCamera);
    clock.getDelta(); // Сбрасываем таймер, чтобы физика не сломалась после сцены
    return;
  }

  const dt = Math.min(clock.getDelta(), 0.1);

  if(!gameStarted){ renderer.render(scene, camera); return; }

  if(!gamePaused && player.alive){
    
    // --- ЧИТ: ПОЛЕТ ---
    if (cheatFly) {
      const flySpeed = 15 * dt;
      if (keys["Space"]) player.pos.y += flySpeed;
      if (keys["ControlLeft"] || keys["KeyC"]) player.pos.y -= flySpeed;
      player.velY = 0;
      player.onGround = false;
    } else {
      if(!player.onGround){
        player.velY += player.gravity * dt; player.pos.y += player.velY * dt;
        if(player.pos.y <= 1.7){ player.pos.y = 1.7; player.velY = 0; player.onGround = true; }
      }
    }

    const wantRun = (keys["ShiftLeft"] || keys["ShiftRight"]) && player.stamina > 0 && !player.exhausted;
    const speed = (wantRun ? 7.5 : 4.5) * cheatSpeed; // Чит на скорость
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right   = new THREE.Vector3( Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const move = new THREE.Vector3();
    if(keys["KeyW"]) move.add(forward); if(keys["KeyS"]) move.sub(forward);
    if(keys["KeyD"]) move.add(right); if(keys["KeyA"]) move.sub(right);
    
    if(move.lengthSq() > 0){
      move.normalize().multiplyScalar(speed * dt);
      player.pos.x += move.x; player.pos.z += move.z;
    }

    if(wantRun && move.lengthSq() > 0 && !cheatGodMode){
      player.stamina = Math.max(0, player.stamina - 18 * dt);
      if(player.stamina <= 0) player.exhausted = true;
    } else {
      player.stamina = Math.min(player.maxStamina, player.stamina + 14 * dt);
      if(player.stamina >= 30) player.exhausted = false;
    }

    if(!inInterior){ collideWithBuildings(player.pos); checkDoors(); }
    else {
      const int = interiors[currentInterior];
      const hw = int.w / 2 - 0.5, hd = int.d / 2 - 0.5;
      player.pos.x = Math.max(-hw, Math.min(hw, player.pos.x));
      player.pos.z = Math.max(-hd, Math.min(hd, player.pos.z));
      if (int.hasStairs) {
        const onStairs = (player.pos.x > -4.5 && player.pos.x < -1 && player.pos.z > -4.5 && player.pos.z < 1.5);
        if (onStairs) {
          const progress = (player.pos.z - (-4.5)) / 5.5; 
          player.pos.y = 1.7 + Math.max(0, Math.min(1, progress)) * int.floor2Y;
        } else if (player.pos.y > 3) {
          player.pos.y = 1.7 + int.floor2Y;
          if (player.pos.z > 0) player.pos.z = 0;
        } else { player.pos.y = 1.7; }
      } else { player.pos.y = 1.7; }
    }

    camera.position.copy(player.pos);
    const lookDir = new THREE.Vector3(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch));
    camera.lookAt(camera.position.clone().add(lookDir));

    if(weaponHand){
      const atkPulse = player.attackCooldown > 0 ? Math.sin((0.45 - player.attackCooldown) / 0.45 * Math.PI) : 0;
      weaponHand.position.z = -1.2 + atkPulse * 0.3;
      weaponHand.rotation.x = atkPulse * 0.5;
    }
    if(player.attackCooldown > 0) player.attackCooldown -= dt;

    const vector = new THREE.Vector3();
    for(const z of zombies){
      if(!z.alive) continue;
      if(!inInterior){
        const dx = player.pos.x - z.group.position.x, dz = player.pos.z - z.group.position.z;
        const dist = Math.hypot(dx, dz); z.group.lookAt(player.pos.x, z.group.position.y, player.pos.z);
        let zmoving = false;
        if(dist > 1.3){
          const nx = dx / dist, nz = dz / dist;
          z.group.position.x += nx * z.speed * dt; z.group.position.z += nz * z.speed * dt;
          zombieCollide(z.group.position); zmoving = true;
        } else {
          z.attackCooldown -= dt;
          if(z.attackCooldown <= 0){ z.attackCooldown = 1.2; takeDamage(z.damage); }
        }
        animateZombie(z, dt, zmoving);
      }
      if(z.hpBarElement){
        vector.copy(z.group.position); vector.y += 2.2; vector.project(camera);
        const distToZ = Math.hypot(player.pos.x - z.group.position.x, player.pos.z - z.group.position.z);
        if(vector.z < 1 && distToZ < 50){ 
          z.hpBarElement.style.left = ((vector.x * 0.5 + 0.5) * window.innerWidth) + 'px';
          z.hpBarElement.style.top = ((-vector.y * 0.5 + 0.5) * window.innerHeight) + 'px';
          z.hpBarElement.style.display = "block";
          z.hpBarElement.querySelector(".zombie-hp-fill").style.width = Math.max(0, (z.hp / z.maxHp * 100)) + "%";
        } else { z.hpBarElement.style.display = "none"; }
      }
    }

    spawnTimer -= dt;
    if(spawnTimer <= 0){ spawnTimer = 5; if(!inInterior) spawnZombieNearby(); }

    if(boss && boss.alive){
      const dx = player.pos.x - boss.group.position.x, dz = player.pos.z - boss.group.position.z;
      const dist = Math.hypot(dx, dz); boss.group.lookAt(player.pos.x, boss.group.position.y, player.pos.z);
      if(!inInterior){
        if(dist > 3.5){
          const nx = dx / dist, nz = dz / dist;
          boss.group.position.x += nx * boss.speed * dt; boss.group.position.z += nz * boss.speed * dt;
          bossCollide(boss.group.position); boss.walkPhase += dt * 3;
          boss.legL.rotation.x = Math.sin(boss.walkPhase) * 0.4; boss.legR.rotation.x = -Math.sin(boss.walkPhase) * 0.4;
        } else {
          boss.attackCooldown -= dt;
          if(boss.attackCooldown <= 0){ boss.attackCooldown = 1.5; takeDamage(boss.damage); }
        }
        boss.abilityCooldown -= dt;
        if(boss.abilityCooldown <= 0){ boss.abilityCooldown = 4 + Math.random() * 2; bossAbility(Math.random() < 0.6 ? "acid" : "summon"); }
      }
    }

    // ===== ОПТИМИЗАЦИЯ: ПРОРИСОВКА ЧАНКОВ (Minecraft-style) =====
    const RENDER_DISTANCE = 75;
    for(const chunk of worldChunks){
      if(!chunk.mesh) continue;
      chunk.mesh.visible = (Math.hypot(chunk.x - player.pos.x, chunk.z - player.pos.z) < RENDER_DISTANCE);
    }
    // ===========================================================

    if(drivingCar) updateCarPhysics(dt);
    updateUI();
  }

  renderer.render(scene, camera);
  drawMinimap();

  frameCount++;
  const now = performance.now();
  if(now - lastFpsUpdate > 500){
    fpsValue = Math.round(frameCount * 1000 / (now - lastFpsUpdate));
    frameCount = 0; lastFpsUpdate = now;
    document.getElementById("fps-counter").textContent = SETTINGS.showFps ? "FPS: " + fpsValue : "";
  }
}

// =====================================================================
// СЮДА ВСТАВЬ ЧАСТЬ 6/6 (Кат-сцена, Старт, Пауза, NPC, Машины)
// =====================================================================
// =====================================================================
//  ЧАСТЬ 6/6: Музыка, NPC, Машины, Кат-сцена, Старт
// =====================================================================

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
  initMusicGain(); musicPlaying = true;
  menuMusicTimer = setInterval(() => {
    if(!audioCtx || audioCtx.state !== "running") return;
    const notes = [110, 130.8, 146.8, 164.8, 196, 220, 196, 164.8];
    const n = notes[Math.floor(Math.random() * notes.length)];
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.value = n; g.gain.value = 0.15;
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.8);
    o.connect(g); g.connect(musicGain); o.start(); o.stop(audioCtx.currentTime + 1.8);
  }, 900);
}
function stopMenuMusic(){ if(menuMusicTimer){ clearInterval(menuMusicTimer); menuMusicTimer = null; } musicPlaying = false; }
function playGameMusic(){
  if(!audioCtx) return; initMusicGain();
  if(gameMusicTimer) clearInterval(gameMusicTimer);
  gameMusicTimer = setInterval(() => {
    if(!audioCtx || audioCtx.state !== "running") return;
    const bassNotes = [55, 55, 65.4, 55, 73.4, 55, 65.4, 55];
    const bn = bassNotes[Math.floor(Math.random() * bassNotes.length)];
    const bo = audioCtx.createOscillator(), bg = audioCtx.createGain();
    bo.type = "sawtooth"; bo.frequency.value = bn; bg.gain.value = 0.2;
    bg.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
    bo.connect(bg); bg.connect(musicGain); bo.start(); bo.stop(audioCtx.currentTime + 0.35);
  }, 350);
}
function stopGameMusic(){ if(gameMusicTimer){ clearInterval(gameMusicTimer); gameMusicTimer = null; } }

document.addEventListener("click", function firstClick(){
  initAudio();
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  initMusicGain(); if(!gameStarted) playMenuMusic();
  document.removeEventListener("click", firstClick);
}, { once: true });

// ---------- NPC (ВЫЖИВШИЕ) ----------
function spawnNPC(x, z, color, name) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.35), new THREE.MeshStandardMaterial({ color: color }));
  body.position.y = 1.05; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0xdeb887 }));
  head.position.y = 1.7; head.castShadow = true; g.add(head);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.2), new THREE.MeshStandardMaterial({ color: 0x333 }));
  legL.position.set(-0.16, 0.375, 0); g.add(legL);
  const legR = legL.clone(); legR.position.x = 0.16; g.add(legR);
  g.position.set(x, 0, z); scene.add(g);
  worldChunks.push({ mesh: g, x: x, z: z });
  return { group: g, x, z, name, talked: false };
}
const npcVitya = spawnNPC(-95, 5, 0x4a6a9a, "Витя");
const npcMax = spawnNPC(0, 10, 0x3a3a3a, "Макс");
const npcLyuda = spawnNPC(-15, 10, 0x8a4a6a, "Тётя Люда");

const DIALOGUES = {
  "Витя": ["«Стой! Не подходи! ...Ох, ты живой»", "«Я слышал сигнал с моста. Кто-то там есть»"],
  "Макс": ["«Стой. Не подходи. Я ещё стреляю»", "«Учёный... он открыл портал. Возьми ключ-карту»"],
  "Тётя Люда": ["«Сынок... ты живой? Слава Богу»", "«Я спряталась в подвале. Найдешь патроны — прикрою»"]
};

// ---------- МАШИНЫ ----------
const CAR_DEFS = {
  sedan:  { name: "Седан",       icon: "🚗", speed: 12, accel: 8,  hp: 100, color: 0x2266aa },
  truck:  { name: "Грузовик",    icon: "🚚", speed: 9,  accel: 5,  hp: 180, color: 0xaa4422 },
  sport:  { name: "Спорткар",    icon: "🏎️", speed: 18, accel: 14, hp: 70,  color: 0xaa2222 }
};

function makeCarModel(type){
  const def = CAR_DEFS[type];
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 4.5), new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5, metalness: 0.4 }));
  body.position.y = 0.7; body.castShadow = true; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 2), new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5, metalness: 0.4 }));
  cabin.position.set(0, 1.4, -0.3); cabin.castShadow = true; g.add(cabin);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111 });
  const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10);
  [[-1.1, 0.4, 1.5], [1.1, 0.4, 1.5], [-1.1, 0.4, -1.5], [1.1, 0.4, -1.5]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2; w.position.set(x, y, z); g.add(w);
  });
  return g;
}

// Спавн машин у гаражей
buildings.forEach(b => {
  if(b.isGarage){
    const type = ["sedan", "truck", "sport"][Math.floor(Math.random() * 3)];
    const model = makeCarModel(type);
    const cx = b.x + 6, cz = b.z;
    model.position.set(cx, 0, cz);
    scene.add(model);
    worldChunks.push({ mesh: model, x: cx, z: cz }); 
    cars.push({ group: model, type, def: CAR_DEFS[type], x: cx, z: cz, hp: CAR_DEFS[type].hp, maxHp: CAR_DEFS[type].hp, angle: 0, speed: 0 });
  }
});

function enterCar(car){
  drivingCar = car;
  document.getElementById("car-hud").style.display = "flex";
  document.getElementById("hotbar").style.display = "none";
  document.getElementById("weapon-view").style.display = "none";
  showToast("W - газ, S - тормоз, A/D - руль, F - выйти", "🚗", "#2266aa");
}
function exitCar(){
  player.pos.set(drivingCar.x + 3, 1.7, drivingCar.z);
  drivingCar = null;
  document.getElementById("car-hud").style.display = "none";
  document.getElementById("hotbar").style.display = "flex";
  document.getElementById("weapon-view").style.display = "block";
}
function updateCarPhysics(dt){
  if(!drivingCar) return;
  const car = drivingCar;
  if(keys["KeyW"]) car.speed = Math.min(car.def.speed, car.speed + car.def.accel * dt);
  else if(keys["KeyS"]) car.speed = Math.max(-car.def.speed * 0.5, car.speed - car.def.accel * dt);
  else car.speed *= (1 - dt * 2);
  
  if(Math.abs(car.speed) > 0.5){
    if(keys["KeyA"]) car.angle += dt * 2 * (car.speed > 0 ? 1 : -1);
    if(keys["KeyD"]) car.angle -= dt * 2 * (car.speed > 0 ? 1 : -1);
  }
  car.x += Math.sin(car.angle) * car.speed * dt;
  car.z += Math.cos(car.angle) * car.speed * dt;
  
  for(const b of buildings){
    if(b.isTree || b.isBridge) continue;
    const hw = b.w/2 + 1.5, hd = b.d/2 + 1.5;
    if(car.x > b.x - hw && car.x < b.x + hw && car.z > b.z - hd && car.z < b.z + hd){
      car.speed *= -0.3; break;
    }
  }
  player.pos.set(car.x, 1.7, car.z);
  car.group.position.set(car.x, 0, car.z);
  car.group.rotation.y = car.angle;
  document.getElementById("car-fill").style.width = (car.hp / car.maxHp * 100) + "%";
  document.getElementById("car-text").textContent = Math.ceil(car.hp);
}

// ---------- КАТ-СЦЕНА (КРАСИВАЯ 3D) ----------
const cutsceneScene = new THREE.Scene(); 
cutsceneScene.background = new THREE.Color(0x0a0a0f); 
cutsceneScene.fog = new THREE.Fog(0x0a0a0f, 8, 30);
const cutsceneCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);

cutsceneScene.add(new THREE.AmbientLight(0x334466, 0.6));
const cLamp1 = new THREE.PointLight(0xaaccff, 0.8, 20); cLamp1.position.set(0, 4.5, 0); cutsceneScene.add(cLamp1);

// Пол и стены
const cFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.9 }));
cFloor.position.y = 0; cutsceneScene.add(cFloor);
const cWallMat = new THREE.MeshStandardMaterial({ color: 0x4a4a5a, roughness: 0.95 });
const wb = new THREE.Mesh(new THREE.BoxGeometry(20, 5, 0.3), cWallMat); wb.position.set(0, 2.5, -12); cutsceneScene.add(wb);
const wl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 24), cWallMat); wl.position.set(-10, 2.5, 0); cutsceneScene.add(wl);
const wr = wl.clone(); wr.position.x = 10; cutsceneScene.add(wr);

// Полки с едой
const shelfMat = new THREE.MeshStandardMaterial({ color: 0x6a6a7a, roughness: 0.7 });
const colors = [0xe53935, 0x43a047, 0x1e88e5, 0xfdd835, 0xfb8c00, 0x8e24aa, 0x00acc1];
function makeShelf(x, z, rotY){
  const g = new THREE.Group();
  for(let lv = 0; lv < 3; lv++){
    const board = new THREE.Mesh(new THREE.BoxGeometry(6, 0.15, 1.2), shelfMat);
    board.position.y = 0.5 + lv * 1.4; g.add(board);
    for(let i = 0; i < 8; i++){
      if(Math.random() < 0.2) continue;
      const c = colors[Math.floor(Math.random() * colors.length)];
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
      p.position.set(-2.7 + i * 0.75, 0.5 + lv * 1.4 + 0.4, 0); g.add(p);
    }
  }
  g.position.set(x, 0, z); g.rotation.y = rotY; cutsceneScene.add(g);
}
makeShelf(-7, -8, Math.PI/2); makeShelf(-7, 0, Math.PI/2); makeShelf(-7, 8, Math.PI/2);
makeShelf(7, -8, -Math.PI/2); makeShelf(7, 0, -Math.PI/2); makeShelf(7, 8, -Math.PI/2);

// Касса
const cash = new THREE.Group();
const cashBase = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 1.5), new THREE.MeshStandardMaterial({ color: 0x555566 }));
cashBase.position.y = 0.6; cash.add(cashBase); cash.position.set(0, 0, -6); cutsceneScene.add(cash);

// Герой спит за кассой
const hero = new THREE.Group();
const heroBody = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.4), new THREE.MeshStandardMaterial({ color: 0x2e7d32 }));
heroBody.position.y = 1.05; hero.add(heroBody);
const heroHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshStandardMaterial({ color: 0xdeb887 }));
heroHead.position.y = 1.55; heroHead.position.z = 0.25; heroHead.rotation.x = 0.6; hero.add(heroHead);
hero.position.set(0, 0, -5.2); hero.rotation.y = Math.PI; cutsceneScene.add(hero);

let renderingCutscene = false, currentCutscene = null, cutsceneStartTime = 0, cutsceneLineIndex = 0;
let cutsceneLineTyping = false, cutsceneLineTyped = 0, cutsceneLineTimer = null, cutsceneLineText = "";
let cutsceneSkipRequested = false;

function playCutscene(opts){
  cutsceneSkipRequested = false; currentCutscene = opts; cutsceneStartTime = performance.now(); cutsceneLineIndex = 0;
  renderingCutscene = true; document.getElementById("cutscene").classList.add("show"); document.getElementById("cutscene").classList.remove("skip");
  cutsceneCamera.position.copy(opts.cameraPath[0].pos); cutsceneCamera.lookAt(opts.cameraPath[0].lookAt);
  showCutsceneLine(0); animateCutsceneCamera();
}
function animateCutsceneCamera(){
  if(!currentCutscene || cutsceneSkipRequested) return;
  const path = currentCutscene.cameraPath, elapsed = performance.now() - cutsceneStartTime;
  let acc = 0, from = path[0], to = path[0];
  for(let i = 0; i < path.length - 1; i++){
    if(elapsed < acc + path[i].dur){ from = path[i]; to = path[i+1]; break; }
    acc += path[i].dur; from = path[i]; to = path[i+1] || path[i];
  }
  const t = Math.min(1, (elapsed - acc) / (to.dur || 1));
  cutsceneCamera.position.lerpVectors(from.pos, to.pos, t * t * (3 - 2 * t));
  cutsceneCamera.lookAt(new THREE.Vector3().lerpVectors(from.lookAt, to.lookAt, t * t * (3 - 2 * t)));
  requestAnimationFrame(animateCutsceneCamera);
}
function showCutsceneLine(i){
  if(!currentCutscene || i >= currentCutscene.lines.length){ finishCutscene(); return; }
  cutsceneLineIndex = i; const line = currentCutscene.lines[i];
  cutsceneLineText = line.text; cutsceneLineTyped = 0; cutsceneLineTyping = true;
  const cutsceneTextEl = document.getElementById("cutscene-text");
  cutsceneTextEl.innerHTML = (line.speaker ? `<div class="speaker">${line.speaker}</div>` : "") + `<div class="line" id="cutscene-line"></div><span class="cursor"></span>`;
  const lineEl = document.getElementById("cutscene-line");
  if(cutsceneLineTimer) clearInterval(cutsceneLineTimer);
  cutsceneLineTimer = setInterval(() => {
    if(!cutsceneLineTyping) return;
    cutsceneLineTyped++; lineEl.textContent = cutsceneLineText.slice(0, cutsceneLineTyped);
    if(cutsceneLineTyped >= cutsceneLineText.length){ cutsceneLineTyping = false; clearInterval(cutsceneLineTimer); }
  }, 35);
}
function nextCutsceneLine(){
  if(!currentCutscene) return;
  if(cutsceneLineTyping){ cutsceneLineTyping = false; clearInterval(cutsceneLineTimer); document.getElementById("cutscene-line").textContent = cutsceneLineText; return; }
  if(cutsceneLineIndex + 1 >= currentCutscene.lines.length){ finishCutscene(); return; }
  showCutsceneLine(cutsceneLineIndex + 1);
}
function finishCutscene(){
  if(!currentCutscene) return; const cb = currentCutscene.onEnd;
  currentCutscene = null; renderingCutscene = false; if(cutsceneLineTimer) clearInterval(cutsceneLineTimer);
  document.getElementById("cutscene").classList.add("skip");
  setTimeout(() => { 
    document.getElementById("cutscene").classList.remove("show", "skip"); 
    document.getElementById("cutscene-text").innerHTML = ""; 
    if(typeof cb === "function") cb(); 
  }, 500);
}
window.addEventListener("keydown", e => {
  if(!currentCutscene) return;
  if(e.code === "KeyJ"){ e.preventDefault(); nextCutsceneLine(); }
  if(e.code === "KeyH"){ e.preventDefault(); cutsceneSkipRequested = true; finishCutscene(); }
});


// ---------- СТАРТ / ПАУЗА / МЕНЮ ----------
function pauseGame(){ gamePaused = true; document.getElementById("pause-screen").classList.add("show"); document.exitPointerLock(); }
function resumeGame(){ gamePaused = false; document.getElementById("pause-screen").classList.remove("show"); renderer.domElement.requestPointerLock(); }
function backToMenu(){
  gamePaused = false; gameStarted = false;
  document.getElementById("pause-screen").classList.remove("show");
  document.getElementById("game-ui").style.display = "none"; document.getElementById("crosshair").style.display = "none";
  document.getElementById("hotbar").style.display = "none"; document.getElementById("weapon-view").style.display = "none";
  document.getElementById("boss-hud").style.display = "none";
  document.exitPointerLock(); showScreen("main-menu");
  stopGameMusic(); playMenuMusic();
}

const _origStartGameFinal = function() {
  gameStarted = true; gamePaused = false;
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("show"));
  document.getElementById("game-ui").style.display = "block";
  document.getElementById("crosshair").style.display = "block";
  document.getElementById("hotbar").style.display = "flex";
  document.getElementById("fps-counter").style.display = SETTINGS.showFps ? "block" : "none";
  updateUI(); updateInvHint(); renderInventory(); renderHotbar();
  initWeaponView();
  renderer.domElement.requestPointerLock();
  setTimeout(() => { if(gameStarted && player.alive && !boss) spawnBoss(); }, 120000);
};

window.startGame = function(){
  initAudio();
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  stopMenuMusic(); playGameMusic();
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("show"));
  
  // СРАЗУ ЗАПУСКАЕМ ИГРУ, чтобы управление работало
  _origStartGameFinal();
  
  // Запускаем кат-сцену поверх (рендер переключится, управление заблокируется до конца сцены)
  const path = [
    { pos: new THREE.Vector3(0, 4, 2), lookAt: new THREE.Vector3(0, 1.5, -5), dur: 2000 },
    { pos: new THREE.Vector3(0, 2.5, 0), lookAt: new THREE.Vector3(0, 1.5, -5), dur: 2500 }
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
    renderingCutscene = false; 
    renderer.domElement.requestPointerLock(); // Возвращаем управление
  }});
};

window.continueGame = function(){
  if(!hasSave()){ showToast("Нет сохранения", "💾", "#ef5350"); return; }
  loadGame();
  stopMenuMusic(); playGameMusic();
  _origStartGameFinal(); // Запускаем без кат-сцены
};

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ЗАПУСК ЦИКЛА
applySettingsToUI();
animate();