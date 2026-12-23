import {
  AmbientLight, BackSide, BufferAttribute, CanvasTexture, DirectionalLight, FrontSide, Group, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { drawForm, drawStamp, H, W, type Request, type Status } from './form';

// The 3D pad. Draws only while something moves, so an idle page costs nothing.
const SW = 2;
const SH = 2.6;
const ease = (t: number) => 1 - (1 - t) ** 3;

function surface(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const map = new CanvasTexture(el);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return { ctx: el.getContext('2d')!, map };
}

export function createPad(host: HTMLElement, start: Request, still: boolean) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  scene.add(new AmbientLight(0xffffff, 2.1));
  const sun = new DirectionalLight(0xffffff, 1.35);
  sun.position.set(-2.5, 3, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(sun);

  const pad = new Group();
  scene.add(pad);
  const desk = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ color: 0x0a0e34, opacity: 0.5 }));
  desk.position.z = -0.09;
  desk.receiveShadow = true;
  pad.add(desk);

  const sheet = (color: string, z: number, turn: number, cols = 1, rows = 1) => {
    const s = surface(W, H);
    const geo = new PlaneGeometry(SW, SH, cols, rows);
    const front = new Mesh(geo, new MeshLambertMaterial({ map: s.map, side: FrontSide, transparent: true }));
    const back = new Mesh(geo, new MeshLambertMaterial({ color, side: BackSide, transparent: true }));
    front.castShadow = front.receiveShadow = back.castShadow = true;
    const g = new Group();
    g.add(front, back);
    g.position.z = z;
    g.rotation.z = turn;
    pad.add(g);
    return { ...s, geo, g, front, back };
  };
  const pink = sheet('#ffbdd1', -0.05, -0.13);
  const canary = sheet('#ffe56b', -0.02, -0.055);
  const white = sheet('#ffffff', 0.015, 0.02, 36, 48);
  drawForm(pink.ctx, '#ffbdd1', 'Pink copy: audit log', start);
  drawForm(canary.ctx, '#ffe56b', 'Canary copy: HR system', start);

  const ink = surface(760, 230);
  const stamp = new Mesh(new PlaneGeometry(1.52, 0.46), new MeshBasicMaterial({ map: ink.map, transparent: true, depthWrite: false }));
  stamp.position.set(0, -0.62, 0.012);
  stamp.visible = false;
  canary.g.add(stamp);

  // Page turn: everything past the line rolls round a cylinder, from the bottom corner up to the glued edge.
  const flat = (white.geo.attributes.position as BufferAttribute).clone();
  const pos = white.geo.attributes.position as BufferAttribute;
  const dx = Math.sin(0.35);
  const dy = -Math.cos(0.35);
  const R = 0.24;
  const far = (SW / 2) * dx - (SH / 2) * dy;
  const curl = (p: number) => {
    const line = far - p * (2 * far + 0.4);
    for (let i = 0; i < flat.count; i++) {
      const x = flat.getX(i);
      const y = flat.getY(i);
      const past = x * dx + y * dy - line;
      let move = 0;
      let z = 0;
      if (past > 0) {
        const a = past / R;
        move = (a < Math.PI ? R * Math.sin(a) : Math.PI * R - past) - past;
        z = a < Math.PI ? R * (1 - Math.cos(a)) : 2 * R;
      }
      pos.setXYZ(i, x + move * dx, y + move * dy, z);
    }
    pos.needsUpdate = true;
    white.geo.computeVertexNormals();
    white.g.position.y = 1.2 * p ** 4;
    const fade = Math.min(1, (1 - p) / 0.3);
    white.front.material.opacity = white.back.material.opacity = fade;
    white.front.castShadow = white.back.castShadow = fade === 1;
    white.g.visible = p < 1;
  };

  let peel = 0;
  let peelTo = 0;
  let hit = 1;
  let drop = still ? 1 : 0;
  let aimX = 0;
  let aimY = 0;
  let last = 0;
  let frame = 0;

  const draw = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.12);
    last = now;
    drop = Math.min(1, drop + dt / 0.9);
    peel = peelTo > peel ? Math.min(peelTo, peel + dt / 0.95) : Math.max(peelTo, peel - dt / 0.5);
    if (peel > 0.75 && stamp.visible) hit = Math.min(1, hit + dt / 0.2);
    const near = 1 - Math.exp(-dt * 7);
    const restX = -0.42 + aimY * 0.1;
    const restY = 0.24 + aimX * 0.16;
    pad.rotation.x += (restX - pad.rotation.x) * near;
    pad.rotation.y += (restY - pad.rotation.y) * near;
    const lift = 1 - ease(drop);
    pink.g.position.x = -lift * 0.35;
    pink.g.rotation.z = -0.13 + lift * 0.3;
    canary.g.position.x = lift * 0.3;
    canary.g.rotation.z = -0.055 - lift * 0.25;
    white.g.position.z = 0.015 + lift * 0.9;
    curl(peel);
    const s = 1 + (1 - ease(hit)) * 0.9;
    stamp.scale.set(s, s, 1);
    (stamp.material as MeshBasicMaterial).opacity = hit;
    pad.position.y = hit < 1 ? -0.03 * hit : 0;
    renderer.render(scene, camera);
    const moving = drop < 1 || peel !== peelTo || (stamp.visible && hit < 1) || Math.abs(restX - pad.rotation.x) + Math.abs(restY - pad.rotation.y) > 0.001;
    frame = moving ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };

  const size = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(6.4, 5.5 / camera.aspect);
    camera.updateProjectionMatrix();
    wake();
  };
  pad.rotation.set(-0.42, 0.24, 0.1);
  new ResizeObserver(size).observe(host);
  if (!still && matchMedia('(pointer: fine)').matches)
    addEventListener('pointermove', (e) => {
      if (scrollY > innerHeight) return;
      aimX = (e.clientX / innerWidth) * 2 - 1;
      aimY = (e.clientY / innerHeight) * 2 - 1;
      wake();
    }, { passive: true });

  const write = (r: Request) => {
    drawForm(white.ctx, '#ffffff', 'White copy: yours', r);
    white.map.needsUpdate = true;
  };
  write(start);
  host.append(renderer.domElement);
  host.classList.add('is-3d');
  size();

  return {
    edit(r: Request) {
      write(r);
      peelTo = 0;
      if (still) peel = 0;
      wake();
    },
    send(r: Request, status: Status) {
      write(r);
      for (const [s, color, copy] of [[canary, '#ffe56b', 'Canary copy: HR system'], [pink, '#ffbdd1', 'Pink copy: audit log']] as const) {
        drawForm(s.ctx, color, copy, r);
        s.map.needsUpdate = true;
      }
      ink.ctx.clearRect(0, 0, 760, 230);
      drawStamp(ink.ctx, status, 760, 230);
      ink.map.needsUpdate = true;
      stamp.visible = true;
      stamp.rotation.z = 0.09;
      hit = still ? 1 : 0;
      peelTo = 1;
      peel = still ? 1 : 0;
      wake();
    },
  };
}
