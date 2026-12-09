// Reckless the War Horse (1953): Seoul racetrack mare, stable boy's
// sister, recoilless rifle platoon, Outpost Vegas 51 solo trips,
// wounded twice, promotions to staff sergeant, Camp Pendleton.
// update(id,f,camera) poses all (pure). Bridge look values unchanged.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone } from "./build";
import { beam, ctex, planksHD, grassHD, cloudHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 128 - 128, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const cableBetween = (mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r = 0.045) => {
  const d = b.clone().sub(a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private mountain = new THREE.Group(); private race = new THREE.Group();
  private yard = new THREE.Group(); private camp = new THREE.Group();
  private street = new THREE.Group(); private pasture = new THREE.Group();
  private horse = new THREE.Group(); private pack = new THREE.Group();
  private dress = new THREE.Group(); private bandage = new THREE.Group();
  private gun = new THREE.Group(); private truck = new THREE.Group();
  private van = new THREE.Group(); private flag = new THREE.Group();
  private pyramid = new THREE.Group();
  private horseHead: THREE.Group | null = null; private horseTail: THREE.Group | null = null;
  private horseLegs: THREE.Group[] = []; private chevrons: THREE.Group[] = [];
  private muzzle: THREE.Mesh | null = null; private muzzle2: THREE.Mesh | null = null;
  private dust: THREE.Mesh[] = []; private routeFlags: THREE.Mesh[] = [];
  private tally: THREE.Mesh[] = []; private bunting: THREE.Mesh[] = [];
  private confetti: THREE.Mesh[] = []; private rays: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream = M("cream", "#f2e3c2"), white = M("white", "#f7f2e4"), stone = M("stoneGrey", "#b8ab94");
    const steelD = M("steelDark", "#3d444c"), black = M("nearBlack", "#23262e");
    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#7e8894", specular: "#d8dde2", shininess: 45 }), 0.15);
    const wood = lam("woodBeam", () => ({ map: beam() }));
    const planks = lam("planksHD", () => ({ map: planksHD() }));
    const glassSolid = M("glassSolid", "#7fb6c9");
    const red = M("signalRed", "#c0353a"), yellow = M("ochre", "#e8b93a"), gold = M("medalGold", "#e8b93a");
    const grassM = M("grassMuted", "#7fae5c");
    const dirt = M("dirt", "#b98d5f"), dirtD = M("dirtD", "#9a744c"), sandM = M("sand", "#d9c08f");
    const olive = M("olive", "#6b7248"), oliveD = M("oliveD", "#4c5432"), canvasM = M("canvasTent", "#a8a06a");
    const chestnut = M("chestnut", "#c07a42"), chestnutD = M("chestnutD", "#a36434"), maneM = M("mane", "#3a2618");
    const shellM = M("shellBody", "#5d6640"), shellTip = M("shellTip", "#c8a84a");
    const hillCols = ["#7d8c5a", "#8a9668", "#6e7f52", "#97a06a"];

    const hills = (G: THREE.Group, baseY = 0, seed = 0) => {
      for (let i = 0; i < 6; i++) {
        const hill = sph(M("hill" + ((i + seed) % 4), hillCols[(i + seed) % 4]), 15, -48 + i * 19, baseY - 5.5, -36 - (i % 2) * 8, 1.35, 0.5, 0.75);
        hill.castShadow = false; G.add(hill);
      }
    };
    const pines = (G: THREE.Group, kit2: Kit, y = 0, zBase = -13) => {
      const b = new Batch();
      for (let i = 0; i < 14; i++) {
        const x = -34 + i * 5.3 + ((i * 37) % 10) / 6;
        if (Math.abs(x) < 8 && zBase > -16) continue;
        prop(b, kit2, i % 3 ? "tree_cone" : "tree_oak", x, y, zBase - (i % 3) * 3.2, 5.5 + (i % 4));
      }
      b.build(G, false);
    };
    const ground = (G: THREE.Group, mat: THREE.Material, y = -0.02) => {
      const g = mesh(new THREE.PlaneGeometry(240, 130), mat, 0, y, -22);
      g.rotation.x = -Math.PI / 2; g.castShadow = false; G.add(g);
    };
    const shell = (s = 1) => {
      const G = new THREE.Group();
      const body = cyl(shellM, 0.16 * s, 0.19 * s, 1.05 * s, 0, 0.52 * s, 0, 12); G.add(body);
      const tip = mesh(new THREE.ConeGeometry(0.16 * s, 0.42 * s, 12), shellTip, 0, 1.25 * s, 0); G.add(tip);
      G.add(cyl(shellTip, 0.2 * s, 0.2 * s, 0.12 * s, 0, 0.08 * s, 0, 12));
      return G;
    };
    const crate = (x: number, y: number, z: number, s = 1, col = "#a97c50") => {
      const G = new THREE.Group(); G.position.set(x, y, z);
      G.add(bx(M("crate" + col, col), -0.75 * s, 0, -0.55 * s, 0.75 * s, 1.0 * s, 0.55 * s));
      G.add(bx(wood, -0.8 * s, 0.92 * s, -0.6 * s, 0.8 * s, 1.06 * s, 0.6 * s));
      return G;
    };
    const tent = (x: number, z: number, s = 1, yaw = 0) => {
      const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = yaw;
      const roof = mesh(new THREE.ConeGeometry(2.6 * s, 2.2 * s, 4), canvasM, 0, 2.5 * s, 0);
      roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.95); G.add(roof);
      G.add(bx(canvasM, -2.2 * s, 0, -1.7 * s, 2.2 * s, 1.55 * s, 1.7 * s));
      G.add(bx(black, -0.55 * s, 0, 1.68 * s, 0.55 * s, 1.35 * s, 1.78 * s));
      G.add(cyl(wood, 0.06 * s, 0.06 * s, 1.4 * s, 0, 4.0 * s, 0, 8));
      return G;
    };
    const sandbags = (G: THREE.Group, x0: number, z: number, n = 7, y0 = 0) => {
      for (let r = 0; r < 3; r++) for (let i = 0; i < n - r; i++) {
        const bag = sph(M("sandbag" + (i % 3), ["#b3a078", "#a3906a", "#c0ac84"][i % 3]), 0.55, x0 + i * 0.95 + r * 0.45, y0 + 0.32 + r * 0.52, z, 1.05, 0.62, 0.8);
        G.add(bag);
      }
    };

    // ---------- Reckless herself (3D, profile to camera, facing +x) ----------
    {
      const H = this.horse;
      const body = sph(chestnut, 1, 0, 1.62, 0, 1.55, 0.78, 0.72); H.add(body);
      H.add(sph(chestnut, 0.72, 1.28, 1.68, 0, 1, 0.95, 0.85)); // chest
      H.add(sph(chestnutD, 0.74, -1.3, 1.66, 0, 1, 0.98, 0.88)); // hindquarters
      const neck = cyl(chestnut, 0.42, 0.58, 1.5, 1.72, 2.25, 0, 14); neck.rotation.z = -0.62; H.add(neck);
      const head = new THREE.Group(); head.position.set(2.28, 2.86, 0); this.horseHead = head;
      head.add(sph(chestnut, 0.46, 0, 0, 0, 1.25, 0.92, 0.78));
      const muzzle = sph(M("muzzle", "#b57a4e"), 0.34, 0.62, -0.22, 0, 1.5, 0.78, 0.72); head.add(muzzle);
      head.add(sph(white, 0.2, 0.3, 0.22, 0.32, 1.35, 0.5, 0.3)); // blaze (camera side)
      for (const sz of [-1, 1]) {
        const ear = mesh(new THREE.ConeGeometry(0.14, 0.48, 8), chestnutD, -0.28, 0.52, sz * 0.2);
        ear.rotation.z = 0.25; head.add(ear);
        head.add(sph(black, 0.085, 0.18, 0.16, sz * 0.36)); // eye
        head.add(sph(black, 0.07, 1.02, -0.3, sz * 0.16)); // nostril
      }
      // forelock + mane down the neck
      head.add(bx(maneM, -0.42, 0.34, -0.12, -0.05, 0.62, 0.12));
      H.add(head);
      const mane = bx(maneM, -0.11, -0.85, -0.09, 0.11, 0.85, 0.09);
      mane.position.set(1.3, 2.55, 0); mane.rotation.z = -0.72; H.add(mane);
      // tail
      const tail = new THREE.Group(); tail.position.set(-1.95, 2.05, 0); this.horseTail = tail;
      const tailMain = cyl(maneM, 0.1, 0.2, 1.9, -0.34, -0.85, 0, 10);
      tailMain.rotation.z = 0.34; tail.add(tailMain);
      H.add(tail);
      // legs (pivot at shoulder/hip, white socks)
      const legPos: [number, number][] = [[1.15, 0.38], [1.15, -0.38], [-1.25, 0.4], [-1.25, -0.4]];
      legPos.forEach(([lx, lz], i) => {
        const leg = new THREE.Group(); leg.position.set(lx, 1.45, lz);
        leg.add(cyl(i % 2 ? chestnutD : chestnut, 0.2, 0.15, 0.95, 0, -0.45, 0, 10));
        leg.add(cyl(white, 0.145, 0.13, 0.42, 0, -1.12, 0, 10)); // sock
        leg.add(bx(black, -0.14, -1.46, -0.14, 0.2, -1.3, 0.14)); // hoof
        H.add(leg); this.horseLegs.push(leg);
      });
      // pack saddle: blanket, panniers, shells
      const pack = new THREE.Group(); this.pack = pack;
      pack.add(bx(M("blanketGreen", "#4c6a4a"), -0.95, 2.18, -0.78, 0.95, 2.42, 0.78));
      pack.add(bx(red, -0.95, 2.1, -0.82, 0.95, 2.22, 0.82));
      for (const sz of [-1, 1]) {
        pack.add(bx(M("pannier", "#a87f52"), -0.8, 1.5, sz > 0 ? 0.6 : -1.02, 0.8, 2.18, sz > 0 ? 1.02 : -0.6));
        for (let i = 0; i < 3; i++) {
          const sh = shell(0.68); sh.position.set(-0.52 + i * 0.52, 2.08, sz * 0.82); sh.rotation.z = 0.1; pack.add(sh);
        }
      }
      pack.add(bx(wood, -0.7, 2.42, -0.18, 0.7, 2.58, 0.18)); // pack frame
      H.add(pack);
      // dress blanket with chevrons (promotion / retirement)
      const dress = new THREE.Group(); dress.visible = false; this.dress = dress;
      dress.add(bx(M("dressRed", "#d93a3a"), -1.05, 1.55, -0.8, 1.05, 2.38, 0.8));
      dress.add(bx(gold, -1.05, 1.55, 0.8, 1.05, 1.68, 0.86));
      dress.add(bx(gold, -1.05, 2.26, 0.8, 1.05, 2.38, 0.86));
      const chevMat = new THREE.MeshBasicMaterial({ color: "#f0c040" });
      for (let c = 0; c < 3; c++) {
        const ch = new THREE.Group();
        for (const sgn of [-1, 1]) {
          const bar = bx(chevMat, -0.21, -0.06, 0, 0.21, 0.06, 0.05);
          bar.position.set(sgn * 0.17, 0, 0.84); bar.rotation.z = -sgn * 0.62; ch.add(bar);
        }
        ch.position.set(-0.55 + c * 0.55, 1.95, 0);
        dress.add(ch); this.chevrons.push(ch);
      }
      H.add(dress);
      // bandage on a foreleg (wounded, gentle: white wrap + red cross hint)
      const band = new THREE.Group(); band.visible = false; this.bandage = band;
      band.add(cyl(white, 0.24, 0.24, 0.5, 1.15, 0.72, 0.38, 12));
      band.add(bx(red, 1.02, 0.66, 0.6, 1.28, 0.78, 0.64));
      band.add(bx(red, 1.09, 0.59, 0.6, 1.21, 0.85, 0.64));
      H.add(band);
      H.traverse((o) => { o.frustumCulled = false; });
      R.add(H);
    }
    // US flag
    {
      const F = this.flag;
      F.add(cyl(steelD, 0.05, 0.06, 5.2, 0, 2.6, 0, 8));
      for (let i = 0; i < 7; i++) F.add(bx(i % 2 ? white : red, 0.06, 3.55 + i * 0.22, -0.025, 2.6, 3.77 + i * 0.22, 0.025));
      F.add(bx(M("flagBlue", "#2c4a7c"), 0.06, 4.2, -0.035, 1.25, 5.09, 0.035));
      R.add(F);
    }
    // recoilless rifle on tripod + muzzle flash
    {
      const G = this.gun;
      const tube = cyl(oliveD, 0.3, 0.36, 4.6, 0, 1.9, 0, 16); tube.rotation.z = Math.PI / 2 - 0.16; G.add(tube);
      const breech = cyl(steelD, 0.46, 0.46, 0.8, -2.2, 1.55, 0, 14); breech.rotation.z = Math.PI / 2 - 0.16; G.add(breech);
      G.add(bx(oliveD, -0.5, 1.15, -0.35, 0.5, 1.6, 0.35));
      for (const [lx, lz] of [[-0.9, 0.9], [-0.9, -0.9], [1.1, 0]] as const) {
        const leg = cyl(steelD, 0.09, 0.11, 1.9, lx * 0.55, 0.62, lz * 0.55, 8);
        leg.rotation.z = lx * 0.42; leg.rotation.x = -lz * 0.42; G.add(leg);
      }
      const flash = sph(new THREE.MeshBasicMaterial({ color: "#ffd76a" }), 0.85, 2.75, 2.28, 0, 1.7, 0.75, 0.75);
      flash.castShadow = false; flash.visible = false; flash.layers.set(NOINK);
      this.muzzle = flash; G.add(flash);
      const flash2 = sph(new THREE.MeshBasicMaterial({ color: "#fff2c8" }), 0.5, 2.6, 2.24, 0, 1.6, 0.7, 0.7);
      flash2.castShadow = false; flash2.visible = false; flash2.layers.set(NOINK);
      this.muzzle2 = flash2; G.add(flash2);
      G.traverse((o) => { o.frustumCulled = false; });
      R.add(G);
    }
    // truck (stuck on the trail)
    {
      const T2 = this.truck;
      T2.add(bx(olive, -3.4, 1.15, -1.25, 0.6, 2.9, 1.25)); // cargo bed walls
      T2.add(bx(canvasM, -3.4, 2.9, -1.3, 0.6, 3.55, 1.3)); // canvas top
      T2.add(bx(oliveD, 0.7, 0.95, -1.2, 2.9, 2.35, 1.2)); // cab
      T2.add(bx(glassSolid, 1.7, 1.75, -1.05, 2.86, 2.3, 1.05));
      T2.add(bx(oliveD, 2.9, 0.95, -1.1, 3.9, 1.7, 1.1)); // bonnet
      T2.add(sph(yellow, 0.2, 3.92, 1.35, 0.75)); T2.add(sph(yellow, 0.2, 3.92, 1.35, -0.75));
      for (const [wx, wz] of [[-2.4, 1.3], [-2.4, -1.3], [2.6, 1.3], [2.6, -1.3]] as const) {
        const wheel = cyl(black, 0.72, 0.72, 0.42, wx, 0.72, wz, 18); wheel.rotation.x = Math.PI / 2; T2.add(wheel);
        const hub = cyl(stone, 0.3, 0.3, 0.46, wx, 0.72, wz, 12); hub.rotation.x = Math.PI / 2; T2.add(hub);
      }
      T2.traverse((o) => { o.frustumCulled = false; });
      R.add(T2);
    }
    // delivery van (analogy)
    {
      const V2 = this.van;
      V2.add(bx(white, -3.2, 0.85, -1.3, 1.2, 3.3, 1.3));
      V2.add(bx(red, -3.2, 2.55, 1.3, 1.2, 2.95, 1.36)); // stripe, camera side
      V2.add(bx(M("vanBlue", "#2f6fb5"), 1.25, 0.85, -1.25, 3.1, 2.2, 1.25));
      V2.add(bx(glassSolid, 1.75, 1.5, 1.24, 2.95, 2.12, 1.32)); V2.add(bx(glassSolid, 3.08, 1.5, -1.0, 3.16, 2.12, 1.0));
      V2.add(sph(yellow, 0.2, 3.14, 1.2, 0.8)); V2.add(sph(yellow, 0.2, 3.14, 1.2, -0.8));
      for (const [wx, wz] of [[-2.2, 1.32], [-2.2, -1.32], [2.2, 1.32], [2.2, -1.32]] as const) {
        const wheel = cyl(black, 0.66, 0.66, 0.4, wx, 0.66, wz, 18); wheel.rotation.x = Math.PI / 2; V2.add(wheel);
        const hub = cyl(stone, 0.28, 0.28, 0.44, wx, 0.66, wz, 12); hub.rotation.x = Math.PI / 2; V2.add(hub);
      }
      V2.traverse((o) => { o.frustumCulled = false; });
      R.add(V2);
    }

    // ---------- mountain trail / Outpost Vegas ----------
    {
      const G = this.mountain;
      ground(G, grassM, -1.6);
      hills(G, 1.5, 1);
      // slope the trail climbs (left low -> right high)
      const slope = bx(M("slope", "#8a9668"), -26, -3.2, -16, 26, 0, 9);
      slope.rotation.z = 0.145; slope.position.y = -0.4; G.add(slope);
      const trail = bx(sandM, -25, -0.06, -2.6, 25, 0.06, 2.6);
      trail.rotation.z = 0.145; trail.position.y = 0.62; G.add(trail);
      for (let i = 0; i < 22; i++) { // rocks + scrub on the slope
        const x = -22 + ((i * 61) % 440) / 10, z = -4.6 - (i % 4);
        const rock = sph(M("rock" + (i % 3), ["#8a8f9a", "#7a7f8a", "#9aa0a8"][i % 3]), 0.5 + ((i * 37) % 10) / 14, x, x * 0.145 + 0.35, z, 1.3, 0.65, 1);
        G.add(rock);
      }
      pines(G, kit, 1.2, -15);
      sandbags(G, 4.6, -4.6, 8, 1.15);
      sandbags(G, -11.5, -4.2, 6, -1.15);
      // route marker flags up the trail
      for (let i = 0; i < 7; i++) {
        const x = -13.5 + i * 4.2, y = x * 0.145 + 0.68;
        G.add(cyl(wood, 0.05, 0.06, 1.5, x, y + 0.7, -3.1, 8));
        const fl = bx(i % 2 ? red : yellow, x + 0.04, y + 1.12, -3.14, x + 0.78, y + 1.46, -3.06);
        G.add(fl); this.routeFlags.push(fl);
      }
      // shell crates at the gun end + ammo dump at the low end
      G.add(crate(8.6, 1.95, -3.4, 1.05)); G.add(crate(10.3, 2.2, -3.2, 0.95, "#8a6a44"));
      G.add(crate(-9.8, -0.85, -3.6, 1.05)); G.add(crate(-8.1, -0.6, -3.4, 0.95, "#7d8c46"));
      for (let i = 0; i < 5; i++) { const sh = shell(1); sh.position.set(7.2 + i * 0.55, 1.72, -2.2); G.add(sh); }
      // trip tally stones (shot 8): a row that grows
      for (let i = 0; i < 12; i++) {
        const st = sph(i % 2 ? yellow : white, 0.26, -6.6 + i * 1.15, -0.28 + i * 0.17, -3.95, 1, 0.75, 1);
        st.visible = false; this.tally.push(st); G.add(st);
      }
      R.add(G);
    }
    // ---------- Seoul racetrack ----------
    {
      const G = this.race;
      ground(G, grassM);
      hills(G, 0, 2);
      const track = mesh(new THREE.PlaneGeometry(90, 13), dirt, 0, 0.02, -3.5);
      track.rotation.x = -Math.PI / 2; track.castShadow = false; G.add(track);
      const inner = mesh(new THREE.PlaneGeometry(90, 3.2), grassM, 0, 0.04, -3.5);
      inner.rotation.x = -Math.PI / 2; inner.castShadow = false; G.add(inner);
      for (const fz of [2.6, -9.6]) { // white rail fence
        for (let i = 0; i < 17; i++) G.add(bx(white, -24 + i * 3 - 0.09, 0, fz - 0.09, -24 + i * 3 + 0.09, 1.25, fz + 0.09));
        G.add(bx(white, -24, 1.12, fz - 0.07, 24, 1.3, fz + 0.07));
        G.add(bx(white, -24, 0.62, fz - 0.06, 24, 0.76, fz + 0.06));
      }
      // grandstand
      const gs = new THREE.Group(); gs.position.set(-11, 0, -17);
      for (let r = 0; r < 4; r++) gs.add(bx(M("stand" + r, ["#c9d4dc", "#d8cfae", "#c9d4dc", "#d8cfae"][r]), -7, r * 1.1, -r * 1.5, 7, r * 1.1 + 1.0, 2.2 - r * 1.5));
      const roof = bx(red, -7.8, 6.4, -6.4, 7.8, 6.75, 3.2); roof.rotation.x = 0.14; gs.add(roof);
      for (const px of [-7, 7]) gs.add(cyl(wood, 0.16, 0.16, 6.4, px, 3.2, 2.4, 10));
      G.add(gs);
      // stable block
      const st = new THREE.Group(); st.position.set(12.5, 0, -15.5);
      st.add(bx(M("stableWall", "#e8d9b8"), -6, 0, -2.6, 6, 4.2, 2.6));
      const sroof = mesh(new THREE.ConeGeometry(7.6, 2.6, 4), lam("stableRoof", () => ({ map: roofHD("#a34a3a") })), 0, 5.5, 0);
      sroof.rotation.y = Math.PI / 4; sroof.scale.set(1.18, 1, 0.62); st.add(sroof);
      for (let i = 0; i < 4; i++) {
        st.add(bx(black, -4.9 + i * 2.9, 0, 2.58, -3.1 + i * 2.9, 3.1, 2.7));
        st.add(bx(wood, -4.9 + i * 2.9, 1.45, 2.7, -3.1 + i * 2.9, 1.62, 2.8));
      }
      G.add(st);
      pines(G, kit, 0, -24);
      // money crate: green bills + gold coins (the $250)
      const mc = crate(1.7, 0, 2.3, 0.8); G.add(mc);
      for (let i = 0; i < 4; i++) {
        const bill = bx(M("bill", "#7da05a"), 1.35 + i * 0.06, 0.86 + i * 0.06, 2.05, 2.1 + i * 0.06, 0.92 + i * 0.06, 2.55);
        bill.rotation.y = i * 0.16; G.add(bill);
      }
      for (let i = 0; i < 6; i++) G.add(cyl(gold, 0.15, 0.15, 0.07, 1.35 + (i % 3) * 0.36, 1.14 + Math.floor(i / 3) * 0.08, 2.85, 14));
      R.add(G);
    }
    // ---------- stable yard (farewell / sister's leg) ----------
    {
      const G = this.yard;
      ground(G, dirt);
      hills(G, 0, 3);
      const st = new THREE.Group(); st.position.set(0, 0, -14);
      st.add(bx(M("yardWall", "#e3c2a8"), -11, 0, -2.8, 11, 5.0, 2.8));
      const sroof = mesh(new THREE.ConeGeometry(13, 3.2, 4), lam("yardRoof", () => ({ map: roofHD("#8f97a8", true) })), 0, 6.6, 0);
      sroof.rotation.y = Math.PI / 4; sroof.scale.set(1.22, 1, 0.5); st.add(sroof);
      for (let i = 0; i < 5; i++) {
        if (i === 2) continue;
        st.add(bx(black, -9.4 + i * 4.2, 0, 2.78, -6.8 + i * 4.2, 3.6, 2.9));
        st.add(bx(wood, -9.4 + i * 4.2, 1.7, 2.9, -6.8 + i * 4.2, 1.88, 3.0));
      }
      st.add(bx(M("yardDoor", "#8a5a3c"), -1.5, 0, 2.78, 1.5, 3.9, 2.92));
      G.add(st);
      for (let i = 0; i < 6; i++) { // hay bales
        const bale = cyl(yellow, 0.72, 0.72, 1.1, -10.5 + i * 1.7, 0.72, -8.5 - (i % 2) * 1.6, 14);
        bale.rotation.x = Math.PI / 2; G.add(bale);
      }
      G.add(crate(8.8, 0, -6.5, 1.1)); G.add(crate(10.5, 0, -6.2, 0.95, "#8a6a44"));
      pines(G, kit, 0, -21);
      // artificial leg on a small table by the sister: socket, pole, shoe
      const legG = new THREE.Group(); legG.position.set(-4.35, 0, 1.7);
      legG.add(bx(planks, -0.85, 0.92, -0.55, 0.85, 1.08, 0.55));
      for (const [lx, lz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]] as const)
        legG.add(bx(wood, lx - 0.09, 0, lz - 0.09, lx + 0.09, 0.95, lz + 0.09));
      const socket = mesh(new THREE.ConeGeometry(0.34, 0.85, 14), M("socket", "#d9a878"), 0, 2.15, 0);
      socket.rotation.x = Math.PI; legG.add(socket);
      legG.add(cyl(steel, 0.09, 0.09, 0.95, 0, 1.55, 0, 10));
      legG.add(bx(M("shoeRed", "#c0353a"), -0.16, 1.08, -0.18, 0.55, 1.28, 0.18));
      legG.add(sph(gold, 0.14, 0, 2.62, 0));
      G.add(legG);
      R.add(G);
    }
    // ---------- Marine camp ----------
    {
      const G = this.camp;
      ground(G, grassM);
      hills(G, 0, 0);
      G.add(tent(-10.5, -11, 1.25, 0.15)); G.add(tent(10.5, -11.5, 1.35, -0.12)); G.add(tent(0, -16, 1.5, 0));
      G.add(crate(-6.8, 0, -4.5, 1.1)); G.add(crate(-5.0, 0, -4.2, 0.95, "#7d8c46")); G.add(crate(6.6, 0, -4.6, 1.05, "#8a6a44"));
      for (let i = 0; i < 6; i++) { const sh = shell(1.05); sh.position.set(4.6 + i * 0.62, 0, -3.1); G.add(sh); }
      for (let i = 0; i < 4; i++) { const sh = shell(0.95); sh.position.set(-7.6 + i * 0.58, 0, -2.6); G.add(sh); }
      sandbags(G, -13.5, -6.5, 6); sandbags(G, 8.2, -7.0, 6);
      pines(G, kit, 0, -22);
      R.add(G);
    }
    // ---------- street (delivery analogy) ----------
    {
      const G = this.street;
      ground(G, grassM);
      const road = mesh(new THREE.PlaneGeometry(110, 8.5), M("road", "#6a707c"), 0, 0.03, 0.5);
      road.rotation.x = -Math.PI / 2; road.castShadow = false; G.add(road);
      for (let i = 0; i < 15; i++) G.add(bx(white, -26 + i * 3.8, 0.05, 0.35, -24.6 + i * 3.8, 0.1, 0.65));
      const cols = ["#e8d9b8", "#d9b48f", "#c9d4dc", "#e3c2a8", "#d8cfae", "#cfe0c8"];
      for (let i = 0; i < 6; i++) {
        const x = -24 + i * 9.6, h = 5 + ((i * 41) % 3);
        const hg = new THREE.Group(); hg.position.set(x, 0, -12.5);
        hg.add(bx(M("streetHouse" + i, cols[i]), -3.6, 0, -2.8, 3.6, h, 2.8));
        const rf = mesh(new THREE.ConeGeometry(5.1, 2.6, 4), lam("streetRoof" + (i % 2), () => ({ map: roofHD(i % 2 ? "#8f97a8" : "#a34a3a", i % 2 === 1) })), 0, h + 1.3, 0);
        rf.rotation.y = Math.PI / 4; rf.scale.set(1.12, 1, 0.85); hg.add(rf);
        hg.add(bx(M("streetDoor", "#8a5a3c"), -0.65, 0, 2.78, 0.65, 2.5, 2.92));
        for (const wx of [-2.1, 2.1]) hg.add(bx(glassSolid, wx - 0.65, h * 0.45, 2.78, wx + 0.65, h * 0.45 + 1.5, 2.9));
        G.add(hg);
      }
      pines(G, kit, 0, -20);
      for (let i = 0; i < 5; i++) { // parcels by the kerb
        const p = crate(-7.5 + i * 1.55, 0, 4.6, 0.62, ["#c9a86a", "#b58a5a", "#d9b48f"][i % 3]);
        p.rotation.y = i * 0.3; G.add(p);
      }
      R.add(G);
    }
    // ---------- pasture / parade (promotion, retirement) ----------
    {
      const G = this.pasture;
      ground(G, grassM);
      hills(G, 0, 1);
      const barn = new THREE.Group(); barn.position.set(-12, 0, -16);
      barn.add(bx(M("barnRed", "#b54a3a"), -5, 0, -3, 5, 5.2, 3));
      const broof = mesh(new THREE.ConeGeometry(7.2, 3.0, 4), lam("barnRoof", () => ({ map: roofHD("#6a707c", true) })), 0, 6.7, 0);
      broof.rotation.y = Math.PI / 4; broof.scale.set(1.15, 1, 0.68); barn.add(broof);
      barn.add(bx(white, -1.7, 0, 2.98, 1.7, 3.6, 3.1));
      barn.add(bx(M("barnDoor", "#8a3a2e"), -1.45, 0.2, 3.1, 1.45, 3.4, 3.2));
      barn.add(bx(glassSolid, -0.8, 4.0, 2.98, 0.8, 4.9, 3.1));
      G.add(barn);
      const silo = cyl(stone, 1.7, 1.7, 8.5, 13.5, 4.25, -16, 18); G.add(silo);
      G.add(sph(red, 1.72, 13.5, 8.5, -16, 1, 0.62, 1));
      for (const fz of [-7.5, 5.5]) { // white pasture fence
        for (let i = 0; i < 17; i++) G.add(bx(white, -24 + i * 3 - 0.09, 0, fz - 0.09, -24 + i * 3 + 0.09, 1.3, fz + 0.09));
        G.add(bx(white, -24, 1.16, fz - 0.07, 24, 1.34, fz + 0.07));
        G.add(bx(white, -24, 0.64, fz - 0.06, 24, 0.78, fz + 0.06));
      }
      for (let i = 0; i < 5; i++) {
        const bale = cyl(yellow, 0.58, 0.58, 0.95, -11 + i * 5.6, 0.58, -6.6 - (i % 2) * 1.4, 14);
        bale.rotation.x = Math.PI / 2; G.add(bale);
      }
      const b = new Batch();
      for (let i = 0; i < 12; i++) prop(b, kit, i % 3 ? "tree_oak" : "tree_fat", -30 + i * 5.6, 0, -11 - (i % 3) * 3, 6.5 + (i % 4));
      b.build(G, false);
      // bunting for the promotion parade
      const buntCols = ["#c0353a", "#f7f2e4", "#2c4a7c", "#e8b93a"];
      for (const bz of [-6, 4]) for (let i = 0; i < 22; i++) {
        const bxPos = -15 + i * 1.42, sag = Math.sin((i / 21) * Math.PI) * -0.85;
        const tri = mesh(new THREE.ConeGeometry(0.3, 0.68, 3), M("bunt" + (i % 4), buntCols[i % 4]), bxPos, 8.2 + sag, bz);
        tri.rotation.x = Math.PI; tri.scale.z = 0.18; tri.visible = false;
        this.bunting.push(tri); G.add(tri);
      }
      for (const px of [-15.5, 15.5]) for (const pz of [-6, 4]) G.add(cyl(steelD, 0.09, 0.11, 8.4, px, 4.2, pz));
      for (let i = 0; i < 30; i++) {
        const cf = mesh(new THREE.PlaneGeometry(0.34, 0.22),
          new THREE.MeshBasicMaterial({ color: buntCols[i % 4], side: THREE.DoubleSide }));
        cf.castShadow = false; cf.visible = false; cf.layers.set(NOINK);
        this.confetti.push(cf); G.add(cf);
      }
      R.add(G);
    }
    // shell pyramid (stats shot)
    {
      const G = this.pyramid;
      const rows = [7, 6, 5, 4, 3];
      rows.forEach((n, r) => {
        for (let i = 0; i < n; i++) {
          const sh = shell(1.15);
          sh.position.set((i - (n - 1) / 2) * 0.78, r * 1.08, -r * 0.18);
          G.add(sh);
        }
      });
      G.position.set(0, 0, -3.4);
      R.add(G);
    }
    // dust puffs at hooves / wheels
    for (let i = 0; i < 26; i++) {
      const d = sph(new THREE.MeshBasicMaterial({ color: "#e8d9b8", transparent: true, opacity: 0.35 }), 0.32, 0, 0, 0);
      d.castShadow = false; d.layers.set(NOINK); d.visible = false;
      this.dust.push(d); R.add(d);
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = true;
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- sets per shot ----
    this.mountain.visible = id === 1 || id === 5 || id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 15;
    this.race.visible = id === 2;
    this.yard.visible = id === 3;
    this.camp.visible = id === 4;
    this.street.visible = id === 11;
    this.pasture.visible = id === 12 || id === 13 || id === 14;
    this.pyramid.visible = id === 9;
    this.gun.visible = id === 5 || id === 6 || id === 8 || id === 10;
    this.truck.visible = id === 7;
    this.van.visible = id === 11;
    this.flag.visible = id === 4 || id === 12 || id === 13 || id === 15;
    this.horse.visible = id !== 11;
    this.pack.visible = id === 1 || id === 4 || id === 5 || id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 15;
    this.dress.visible = id === 12 || id === 13 || id === 14;
    this.bandage.visible = id === 10 && tau > 43.4;
    for (const bnt of this.bunting) bnt.visible = id === 12;
    this.flag.rotation.y = Math.sin(t * 1.8) * 0.14;
    if (id === 4) this.flag.position.set(-8.6, 0, -6);
    if (id === 12 || id === 13) this.flag.position.set(7.6, 0, -5.5);
    if (id === 15) this.flag.position.set(9.2, 1.95, -4.5);
    this.gun.position.set(5.4, 1.62, -5.4); this.gun.scale.setScalar(1.18); this.gun.rotation.y = -0.12;
    this.tally.forEach((st, i) => { st.visible = id === 8 && tau > 31.4 + i * 0.32; });

    // ---- horse posing per shot (anchors from words.json) ----
    let hx = 0, hy = 0, hz = 0, gait = 0, face = 0; // gait: leg swing amplitude
    const climb = (u: number, x0: number, x1: number) => { hx = x0 + (x1 - x0) * u; hy = hx * 0.145 + 0.68; gait = 1; face = 0.145; };
    if (id === 1) { // hook: loaded, climbing alone
      climb(smooth((tau - 0.2) / 4.4), -4.6, 2.6); hz = 0.2;
    } else if (id === 2) { // racetrack: led in, stops by the money crate
      const u = smooth((tau - 4.9) / 3.6); hx = -5.4 + u * 5.2; hy = 0; hz = -0.6; gait = 1 - u * 0.85;
    } else if (id === 3) { // farewell in the yard
      hx = 0.6 + Math.sin(t * 0.7) * 0.14; hy = 0; hz = 0.4; gait = 0.12;
    } else if (id === 4) { // camp training: loaded, proud steps
      const u = smooth((tau - 14.3) / 4.2); hx = -3.8 + u * 6.4; hy = 0; hz = 0.3; gait = 0.9;
    } else if (id === 5) { // memorised trail, solo to the guns
      climb(smooth((tau - 19.0) / 4.0), -5.6, 3.4); hz = 0.2;
    } else if (id === 6) { // Outpost Vegas: arrives under fire, steady
      climb(smooth((tau - 23.4) / 3.8), -3.2, 2.4); hz = 0.4; gait = 0.85;
    } else if (id === 7) { // passes the stuck truck
      climb(smooth((tau - 27.8) / 3.2), -5.2, 1.8); hz = 1.5;
      this.truck.position.set(3.5, 1.15, -4.4); this.truck.scale.setScalar(0.76); this.truck.rotation.set(0, 0.1, 0.085);
    } else if (id === 8) { // fifty-one trips: up, down, up again
      const cyc = (tau - 31.17) / 4.32, ph = cyc * 3 % 2;
      const u = ph < 1 ? smooth(ph) : smooth(2 - ph);
      climb(u, -5.4, 3.2); hz = 0.2; gait = 1.25;
    } else if (id === 9) { // stats: stands by the growing shell pyramid
      hx = -2.2; hy = 0.3; hz = 1.2; gait = 0.1;
      const grow = 0.3 + 0.55 * smooth((tau - 35.6) / 4.2);
      this.pyramid.scale.set(grow, grow, grow); this.pyramid.position.set(1.5, -0.05, -3.2);
    } else if (id === 10) { // wounded twice, keeps going
      climb(smooth((tau - 40.4) / 5.2), -4.8, 2.8); hz = 0.3;
      gait = tau > 43.76 ? 0.62 : 1; // slower, limping slightly after "wounded"
    } else if (id === 11) { // delivery van analogy: van drives the street
      const u = smooth((tau - 46.1) / 3.9);
      this.van.scale.setScalar(0.84); this.van.position.set(-7.6 + u * 13.8, 0, 0.2);
      this.van.rotation.z = Math.sin(t * 9) * 0.008;
    } else if (id === 12) { // promotion parade in dress blanket
      const u = smooth((tau - 50.5) / 3.9); hx = -3.6 + u * 6.2; hy = 0; hz = 0.6; gait = 0.8;
      this.chevrons.forEach((ch, i) => { ch.visible = tau > [51.42, 52.11, 52.9][i]; });
    } else if (id === 13) { // Camp Pendleton pasture
      hx = Math.sin(t * 0.45) * 1.6; hy = 0; hz = 0.4; gait = 0.35;
      this.chevrons.forEach((ch) => { ch.visible = true; });
    } else if (id === 14) { // never a horse: proud close stand
      hx = 0.7; hy = 0; hz = 0.8; gait = 0.06;
      this.chevrons.forEach((ch) => { ch.visible = true; });
    } else if (id === 15) { // callback climb, golden, pack back on
      climb(smooth((tau - 61.0) / 2.7), -2.8, 2.9); hz = 0.2;
    }
    const bobY = Math.abs(Math.sin(t * 5.2)) * 0.09 * gait;
    this.horse.scale.setScalar(0.82);
    this.horse.position.set(hx, hy + bobY, hz);
    this.horse.rotation.set(0, -0.06, face + Math.sin(t * 5.2) * 0.02 * gait);
    const swing = Math.sin(t * 5.2) * 0.55 * gait;
    this.horseLegs[0].rotation.z = swing; this.horseLegs[3].rotation.z = swing * 0.9;
    this.horseLegs[1].rotation.z = -swing; this.horseLegs[2].rotation.z = -swing * 0.9;
    if (this.horseHead) this.horseHead.rotation.z = Math.sin(t * 5.2 + 0.8) * 0.07 * gait + (id === 13 ? -0.32 * (0.5 + 0.5 * Math.sin(t * 0.9)) : 0);
    if (this.horseTail) this.horseTail.rotation.x = Math.sin(t * 2.6) * 0.3;
    // muzzle flash while the Vegas guns fire
    const firing = id === 6 && tau > 25.12;
    const fl = firing ? Math.max(0, Math.sin(t * 13)) ** 3 : 0;
    if (this.muzzle) { this.muzzle.visible = fl > 0.25; this.muzzle.scale.set(1.7 * fl + 0.4, 0.75 * fl + 0.2, 0.75 * fl + 0.2); }
    if (this.muzzle2) { this.muzzle2.visible = fl > 0.25; this.muzzle2.scale.set(1.6 * fl + 0.3, 0.7 * fl + 0.15, 0.7 * fl + 0.15); }
    this.gun.rotation.z = firing ? Math.max(0, Math.sin(t * 13)) * 0.03 : 0;

    // ---- dust / confetti ----
    this.dust.forEach((d, i) => {
      const active = (this.horse.visible && gait > 0.4) || id === 11;
      d.visible = active;
      if (!active) return;
      const cyc = (t * 0.55 + i / 26) % 1;
      const bx2 = id === 11 ? this.van.position.x - 3.4 : hx - 1.6 - cyc * 2.4;
      const by2 = id === 11 ? 0.4 + cyc * 0.8 : hy + 0.25 + cyc * 0.9;
      d.position.set(bx2 + Math.sin(i * 2.3 + t * 2) * 0.3, by2, hz + ((i * 37) % 10) / 8 - 0.6);
      d.scale.setScalar(0.45 + cyc * 0.95);
      (d.material as THREE.MeshBasicMaterial).opacity = 0.2 * Math.sin(cyc * Math.PI);
    });
    this.confetti.forEach((cf, i) => {
      cf.visible = id === 12;
      if (!cf.visible) return;
      const cyc = ((t * 0.16 + i / 30) % 1);
      cf.position.set(-9 + ((i * 61) % 180) / 10, 7.4 - cyc * 7.0, -3 + ((i * 37) % 70) / 10);
      cf.rotation.set(t * (2 + (i % 5)), t * 3 + i, i);
    });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
