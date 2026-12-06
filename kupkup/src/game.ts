/**
 * Game: wires world state (session), rendering, input, HUD, audio, saving and features.
 * World changes are only ever made via session.dispatch() → Transport → applyAction().
 */
import * as THREE from 'three';
import { B, DEFAULT_HOTBAR, blockDef, isSolid } from './world/blocks';
import { World } from './world/world';
import { Session } from './world/session';
import { PlayerRegistry, SIZE_SCALE, newPlayerId, type PlayerState, type SizeMode } from './world/players';
import { LocalTransport } from './net/transport';
import { bodyBox, collideMove, stepBody, unstick, type Body } from './world/physics';
import { raycast, type RayHit } from './world/raycast';
import { DAY_LENGTH, daylight, isNight } from './world/daycycle';
import type { Vec3i } from './world/actions';
import { mirrorPos, type MirrorState } from './features/mirror';
import { portalDestination, portalInBox } from './features/portals';
import { Kupcuk } from './features/kupcuk';
import { CandyRain } from './features/candy';
import { SPEEDS, TimeMachine } from './features/timeMachine';
import type { Renderer } from './render/renderer';
import { Effects, paintColor } from './render/effects';
import type { Input } from './input/input';
import type { Hud } from './ui/hud';
import { sound } from './audio/sound';
import { applyEdits, compactLog, expandLog, newWorldId, serializeEdits, SAVE_FORMAT, SAVE_VERSION, type SaveData } from './save/serialize';
import { saveWorld } from './save/db';
import type { Settings } from './settings';
import { isTouch } from './settings';
import { toast } from './ui/dom';
import * as menus from './ui/menus';

export interface GameHost {
  renderer: Renderer;
  input: Input;
  hud: Hud;
  settings: Settings;
  openSettings(onBack: () => void): void;
  exitToMenu(): void;
}

const REACH = 6;

export class Game {
  readonly world: World;
  readonly players = new PlayerRegistry();
  readonly session: Session;
  readonly transport: LocalTransport;
  readonly local: PlayerState;
  readonly body: Body;
  private effects = new Effects();
  private kupcuk = new Kupcuk();
  private kupcukId: string;
  private candy = new CandyRain();
  hotbar: number[];
  selected = 0;
  paintMode = false;
  paintIndex = 1;
  mirror: MirrorState = { enabled: false, axis: 'x', plane: 0 };
  timeOfDay = 0.05;
  private meta: { id: string; name: string; created: number };
  private target: RayHit | null = null;
  private digProgress = 0;
  private digKey = '';
  private digSoundTimer = 0;
  private stepAcc = 0;
  private camYOffset = 0;
  private portalLock = false;
  private portalHintCooldown = 0;
  private autosave = 30;
  private netTimer = 0;
  private ready = false;
  paused = false;
  private tm: { machine: TimeMachine; angle: number; ui: menus.TimeMachineUi } | null = null;
  private fpsFrames = 0;
  private fpsTime = 0;
  private unsubs: (() => void)[] = [];
  private disposed = false;

  constructor(private host: GameHost, save: SaveData | null, newWorld?: { name: string; seed: string }) {
    const s = host.settings;
    const seed = save?.seed ?? newWorld!.seed;
    this.world = new World(seed);
    const pid = save?.player.id ?? newPlayerId();
    this.transport = new LocalTransport(pid);
    this.local = {
      id: pid, name: s.playerName, color: s.playerColor,
      x: 0, y: 0, z: 0, yaw: 0, pitch: -0.15, size: 'normal', flying: false, isLocal: true,
    };
    this.players.add(this.local);
    this.kupcukId = pid + ':kupcuk';
    this.session = new Session(this.world, this.players, this.transport);
    this.body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, width: 0.6, height: 1.8, stepHeight: 1.01, onGround: false, inWater: false, flying: false };
    this.hotbar = [...DEFAULT_HOTBAR];

    if (save) {
      applyEdits(this.world, save.edits);
      this.session.restoreLog(expandLog(save.log));
      this.meta = { id: save.id, name: save.name, created: save.created };
      const p = save.player;
      Object.assign(this.local, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, size: p.size ?? 'normal', flying: !!p.flying });
      this.body.x = p.x; this.body.y = p.y; this.body.z = p.z; this.body.flying = !!p.flying;
      this.timeOfDay = save.timeOfDay ?? 0.05;
      if (save.hotbar?.length === 9) this.hotbar = save.hotbar.map((id) => (blockDef(id).hidden ? B.Stone : id));
    } else {
      this.meta = { id: newWorldId(), name: newWorld!.name, created: Date.now() };
      this.isNew = true;
      const sp = this.world.gen.findSpawn();
      this.body.x = sp.x; this.body.y = sp.y; this.body.z = sp.z;
    }
    this.applySize(this.local.size, true);

    host.renderer.setWorld(this.world);
    host.renderer.fx.add(this.effects.group);
    this.kupcuk.placeNear(this.world, this.body.x, this.body.y, this.body.z);

    this.unsubs.push(this.session.onApplied((r) => this.onApplied(r.action.type, r.action.pos, r.action.blockId, r.action.playerId, r.action.color ?? 0, r.action.meta)));
    // Network-ready: incoming player positions would update remote avatars here.
    this.unsubs.push(this.transport.onMessage((m, from) => { if (m.type === 'player' && from !== this.local.id) { /* remote player (phase 2) */ } }));

    const onVis = () => { if (document.visibilityState === 'hidden') { this.save(); sound.suspend(); } else sound.resume(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onVis);
    this.unsubs.push(() => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onVis); });

    this.applySettings();
    host.hud.show(true);
    this.refreshHud();
    host.input.enabled = true;
    if (!save) this.save();
  }

  get name() { return this.meta.name; }
  get id() { return this.meta.id; }

  applySettings() {
    const s = this.host.settings;
    this.host.renderer.setViewDistance(s.viewDistance);
    this.host.renderer.autoResolution = s.autoResolution;
    this.candy.enabled = s.candyRain;
    this.local.name = s.playerName;
    this.local.color = s.playerColor;
  }

  // ---------------- HUD ----------------
  private refreshHud() {
    const hud = this.host.hud;
    hud.setHotbar(this.hotbar, this.selected);
    hud.setFlying(this.body.flying);
    hud.setPaint(this.paintMode, this.paintIndex);
    hud.setMirror(this.mirror.enabled, this.mirror.axis);
    hud.setSize(this.local.size);
    hud.setUndo(this.session.canUndo(), this.session.canRedo());
  }

  selectSlot(i: number) {
    this.selected = (i + 9) % 9;
    this.host.hud.setHotbar(this.hotbar, this.selected);
    this.host.hud.flashBlockName(blockDef(this.hotbar[this.selected]).name);
    if (this.paintMode) { this.paintMode = false; this.host.hud.setPaint(false, this.paintIndex); }
    sound.play('click');
  }

  setHotbarBlock(id: number) {
    const existing = this.hotbar.indexOf(id);
    if (existing >= 0) this.selected = existing;
    else this.hotbar[this.selected] = id;
    this.paintMode = false;
    this.refreshHud();
    this.host.hud.flashBlockName(blockDef(id).name);
  }

  togglePaint() {
    this.paintMode = !this.paintMode;
    this.host.hud.setPaint(this.paintMode, this.paintIndex);
    toast(this.paintMode ? '🖌️ Boya fırçası: dokun ve boya!' : 'Fırça kapandı');
    sound.play('click');
  }

  setPaintColor(i: number) {
    this.paintIndex = i;
    this.host.hud.setPaint(this.paintMode, i);
    sound.play('click');
  }

  toggleMirror() {
    this.mirror.enabled = !this.mirror.enabled;
    if (this.mirror.enabled) this.mirror.plane = this.mirror.axis === 'x' ? Math.floor(this.body.x) + 0.5 : Math.floor(this.body.z) + 0.5;
    this.host.hud.setMirror(this.mirror.enabled, this.mirror.axis);
    toast(this.mirror.enabled ? '🪞 Ayna modu: koyduğun her blok karşıya da konur' : 'Ayna kapandı');
    sound.play('click');
  }

  switchMirrorAxis() {
    this.mirror.axis = this.mirror.axis === 'x' ? 'z' : 'x';
    this.mirror.plane = this.mirror.axis === 'x' ? Math.floor(this.body.x) + 0.5 : Math.floor(this.body.z) + 0.5;
    this.host.hud.setMirror(true, this.mirror.axis);
    sound.play('click');
  }

  toggleFly() {
    this.body.flying = !this.body.flying;
    this.body.vy = this.body.flying ? 2 : 0;
    this.local.flying = this.body.flying;
    this.host.hud.setFlying(this.body.flying);
    toast(this.body.flying ? '🕊️ Uçuyorsun!' : 'Uçuş kapandı', 1000);
  }

  applySize(mode: SizeMode, silent = false) {
    const s = SIZE_SCALE[mode];
    const b = this.body;
    const was = b.height;
    b.width = 0.6 * s;
    b.height = 1.8 * s;
    b.stepHeight = mode === 'tiny' ? 0.3 : 1.01 * s;
    this.local.size = mode;
    this.host.renderer.camera.near = Math.max(0.01, 0.05 * Math.min(1, s));
    this.host.renderer.camera.updateProjectionMatrix();
    unstick(this.world, b);
    if (!silent) {
      sound.play('potion');
      this.effects.sparkle(b.x, b.y + Math.min(was, b.height) / 2, b.z, '#b15cff');
      toast(mode === 'tiny' ? '🐜 Minicik oldun! Dünya kocaman görünüyor.' : mode === 'giant' ? '🦖 Dev oldun!' : '🙂 Normal boyuna döndün');
      this.host.hud.setSize(mode);
      this.host.hud.toggleSizeMenu(false);
    }
  }

  undo() {
    if (this.session.undo()) sound.play('undo');
    else toast('Geri alınacak bir şey yok');
    this.refreshHud();
  }

  redo() {
    if (this.session.redo()) sound.play('undo');
    else toast('Yinelenecek bir şey yok');
    this.refreshHud();
  }

  // ---------------- World interaction ----------------
  private get scale() { return SIZE_SCALE[this.local.size]; }

  private eye(): THREE.Vector3 {
    return new THREE.Vector3(this.body.x, this.body.y + this.body.height * 0.9 + this.camYOffset, this.body.z);
  }

  private updateTarget() {
    const cam = this.host.renderer.camera;
    const dir = new THREE.Vector3();
    cam.getWorldDirection(dir);
    const o = cam.position;
    const reach = REACH * Math.min(2, Math.max(0.7, this.scale));
    this.target = raycast(this.world, o.x, o.y, o.z, dir.x, dir.y, dir.z, reach);
    this.host.renderer.setHighlight(this.target ? [this.target.x, this.target.y, this.target.z] : null);
  }

  private withMirror(pos: Vec3i, fn: (p: Vec3i, group: string) => void) {
    const group = this.session.newGroup();
    fn(pos, group);
    if (this.mirror.enabled) {
      const m = mirrorPos(pos, this.mirror);
      if (m) fn(m, group);
    }
  }

  private placeBlock() {
    const t = this.target;
    if (!t) return;
    if (this.paintMode) { this.paintBlock(); return; }
    const id = this.hotbar[this.selected];
    const pos: Vec3i = [t.x + t.nx, t.y + t.ny, t.z + t.nz];
    // Placing onto a plant replaces it.
    if (blockDef(t.id).render === 'cross') { pos[0] = t.x; pos[1] = t.y; pos[2] = t.z; }
    if (isSolid(id) && this.intersectsPlayer(pos)) return;
    this.withMirror(pos, (p, group) => {
      if (isSolid(id) && this.intersectsPlayer(p)) return;
      if (blockDef(this.world.getBlock(p[0], p[1], p[2])).render === 'cross') this.session.dispatch({ type: 'break', pos: p, blockId: 0, group });
      this.session.dispatch({ type: 'place', pos: p, blockId: id, group });
    });
  }

  private paintBlock() {
    const t = this.target;
    if (!t) return;
    this.withMirror([t.x, t.y, t.z], (p, group) => {
      this.session.dispatch({ type: 'paint', pos: p, blockId: this.world.getBlock(p[0], p[1], p[2]), color: this.paintIndex, group });
    });
  }

  private breakTarget() {
    const t = this.target;
    if (!t) return;
    if (blockDef(t.id).unbreakable) return;
    this.withMirror([t.x, t.y, t.z], (p, group) => this.session.dispatch({ type: 'break', pos: p, blockId: 0, group }));
  }

  private intersectsPlayer(p: Vec3i): boolean {
    const box = bodyBox(this.body);
    const hit = (b: number[]) => p[0] < b[3] && p[0] + 1 > b[0] && p[1] < b[4] && p[1] + 1 > b[1] && p[2] < b[5] && p[2] + 1 > b[2];
    if (hit(box)) return true;
    const kb = bodyBox(this.kupcuk.body);
    return hit(kb);
  }

  /** Feedback for every applied action (sound + particles). */
  private onApplied(type: string, pos: Vec3i, blockId: number, playerId: string, color: number, meta?: string) {
    const [x, y, z] = pos;
    if (playerId === this.kupcukId) {
      this.effects.spawnBurst(x + 0.5, y + 0.4, z + 0.5, '#ffe14d', 10, 2, 0.6);
      return;
    }
    if (meta) return;
    if (type === 'place') { sound.play(blockId === B.Balloon ? 'pop' : 'place'); }
    else if (type === 'break') { sound.play('break'); }
    else if (type === 'paint') { sound.play('paint'); this.effects.spawnBurst(x + 0.5, y + 0.5, z + 0.5, paintColor(color), 10, 2.5, 0.5); }
    this.host.hud.setUndo(this.session.canUndo(), this.session.canRedo());
  }

  // ---------------- Frame update ----------------
  update(dt: number) {
    if (this.disposed) return;
    const { renderer, input, hud } = this.host;
    this.fps(dt);
    if (this.tm) { this.updateTimeMachine(dt); return; }

    // Wait until the terrain under the player exists.
    if (!this.ready) {
      const r = renderer.chunks;
      if (r && r.isReadyAround(this.body.x, this.body.z)) {
        this.ready = true;
        if (this.isNew) this.moveOffTrees();
        unstick(this.world, this.body);
      }
    }

    for (const ev of input.drain()) this.handleEvent(ev);
    if (this.paused) { this.render(dt); return; }

    // Look
    const [lx, ly] = input.consumeLook();
    this.local.yaw += lx;
    this.local.pitch = Math.max(-1.55, Math.min(1.55, this.local.pitch + ly));

    this.timeOfDay = (this.timeOfDay + dt / DAY_LENGTH) % 1;
    const night = isNight(this.timeOfDay);

    // Balloons rise and carry riders.
    this.session.tick(dt, (f, dy) => {
      const b = this.body;
      const top = f.y - dy + 1;
      if (Math.abs(b.y - top) < 0.08 && b.x + b.width / 2 > f.x && b.x - b.width / 2 < f.x + 1 && b.z + b.width / 2 > f.z && b.z - b.width / 2 < f.z + 1) {
        collideMove(this.world, b, 0, f.y + 1 - b.y, 0);
      }
    });

    if (this.ready) this.updatePlayer(dt, input);

    // Küpçük
    const kev = this.kupcuk.update(dt, this.world, this.body.x, this.body.y, this.body.z, this.local.yaw);
    if (kev.chirp) sound.play('kupcuk');
    if (kev.flower) {
      const flower = Math.random() < 0.5 ? B.FlowerRed : B.FlowerYellow;
      this.session.dispatch({ type: 'place', pos: kev.flower, blockId: flower }, this.kupcukId);
    }
    this.candy.update(dt);
    sound.tickMusic(dt, night);

    // Target + digging
    this.updateCamera();
    this.updateTarget();
    this.updateDig(dt, input.isDigging);

    // Autosave
    this.autosave -= dt;
    if (this.autosave <= 0) { this.autosave = 30; this.save(); }
    // Broadcast our position ~10x/s (multiplayer-ready; local transport ignores it).
    this.netTimer -= dt;
    if (this.netTimer <= 0) {
      this.netTimer = 0.1;
      const p = this.local;
      this.transport.send({ type: 'player', id: p.id, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, size: p.size });
    }
    hud.setDesktopHint(!isTouch && !input.locked && !this.paused);
    this.render(dt);
  }

  private updatePlayer(dt: number, input: Input) {
    const b = this.body;
    const st = input.state;
    const s = this.scale;
    const sizeSpeed = this.local.size === 'tiny' ? 0.55 : this.local.size === 'giant' ? 1.7 : 1;
    let speed = (b.flying ? (st.sprint ? 18 : 11) : st.sprint ? 6.4 : 4.6) * sizeSpeed;
    if (b.inWater && !b.flying) speed *= 0.6;
    const yaw = this.local.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const wishX = (rx * st.moveX + fx * st.moveZ) * speed;
    const wishZ = (rz * st.moveX + fz * st.moveZ) * speed;
    const jumpH = 1.25 * Math.max(1, s);
    const ox = b.x, oz = b.z;
    const moveIn = {
      wishX, wishZ, jump: st.jump, down: st.down,
      jumpVelocity: Math.sqrt(2 * 28 * jumpH), flySpeed: 8 * Math.max(1, s * 0.8),
    };
    // Sub-steps keep movement correct on slow devices (low FPS ⇒ big dt).
    const steps = Math.max(1, Math.ceil(dt / (1 / 40)));
    const ev = stepBody(this.world, b, moveIn, dt / steps);
    for (let i = 1; i < steps; i++) {
      const e2 = stepBody(this.world, b, moveIn, dt / steps);
      ev.bounced ||= e2.bounced; ev.enteredWater ||= e2.enteredWater;
      ev.stepped += e2.stepped; ev.landedSpeed = Math.max(ev.landedSpeed, e2.landedSpeed);
    }
    if (this.local.flying && !b.flying) this.host.hud.setFlying(false);
    this.local.flying = b.flying;
    if (ev.bounced) { sound.play('boing'); this.effects.spawnBurst(b.x, b.y, b.z, '#ff4f6d', 14, 4, 0.6); }
    if (ev.enteredWater) sound.play('splash');
    if (ev.stepped) this.camYOffset -= ev.stepped;
    if (st.jump && ev.landedSpeed === 0 && b.vy > 5 && !b.flying && !b.inWater && !ev.bounced && this.wasOnGround) sound.play('jump');
    this.wasOnGround = b.onGround;
    if (ev.landedSpeed > 6) sound.play('step');
    if (b.onGround) {
      this.stepAcc += Math.hypot(b.x - ox, b.z - oz);
      if (this.stepAcc > 2.1 * s) { this.stepAcc = 0; sound.play('step'); }
    }
    // Fell out of the world? Back to the surface.
    if (b.y < -10) {
      b.y = this.world.surfaceY(Math.floor(b.x), Math.floor(b.z)) + 1;
      b.vy = 0;
    }
    // Teleport doors
    const box = bodyBox(b);
    const portal = portalInBox(this.world, box[0], box[1], box[2], box[3], box[4], box[5]);
    this.portalHintCooldown -= dt;
    if (!portal) this.portalLock = false;
    else if (!this.portalLock) {
      const dest = portalDestination(this.world, portal[0], portal[1], portal[2]);
      if (dest) {
        this.effects.sparkle(b.x, b.y + 0.8, b.z, blockDef(this.world.getBlock(portal[0], portal[1], portal[2])).color);
        b.x = dest[0] + 0.5; b.y = dest[1]; b.z = dest[2] + 0.5;
        b.vx = b.vy = b.vz = 0;
        unstick(this.world, b);
        this.effects.sparkle(b.x, b.y + 0.8, b.z, blockDef(this.world.getBlock(dest[0], dest[1], dest[2])).color);
        sound.play('teleport');
        this.camYOffset = 0;
        this.portalLock = true;
      } else if (this.portalHintCooldown <= 0) {
        toast('✨ Aynı renkte ikinci bir kapı koyarsan ışınlanırsın!');
        this.portalHintCooldown = 6;
      }
    }
    this.local.x = b.x; this.local.y = b.y; this.local.z = b.z;
  }
  private wasOnGround = false;
  private isNew = false;

  /** New worlds: don't start on top of a tree — find nearby open ground. */
  private moveOffTrees() {
    const bx = Math.floor(this.body.x), bz = Math.floor(this.body.z);
    for (let r = 0; r <= 24; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = bx + dx, z = bz + dz;
      const y = this.world.surfaceY(x, z);
      const top = this.world.getBlock(x, y, z);
      if ((top === B.Grass || top === B.Sand || top === B.SnowGrass) && this.world.getBlock(x, y + 1, z) !== B.Water && !isSolid(this.world.getBlock(x, y + 2, z)) && !isSolid(this.world.getBlock(x, y + 3, z))) {
        this.body.x = x + 0.5; this.body.y = y + 1; this.body.z = z + 0.5;
        this.kupcuk.placeNear(this.world, this.body.x, this.body.y, this.body.z);
        return;
      }
    }
  }

  private updateCamera() {
    const cam = this.host.renderer.camera;
    this.camYOffset *= Math.exp(-14 * (1 / 60));
    if (Math.abs(this.camYOffset) < 0.001) this.camYOffset = 0;
    cam.position.copy(this.eye());
    cam.rotation.set(this.local.pitch, this.local.yaw, 0);
    cam.updateMatrixWorld();
  }

  private updateDig(dt: number, digging: boolean) {
    const hud = this.host.hud;
    const t = this.target;
    if (!digging || !t || blockDef(t.id).unbreakable) {
      this.digProgress = 0;
      this.digKey = '';
      hud.setDig(null);
      return;
    }
    const key = t.x + ',' + t.y + ',' + t.z;
    if (key !== this.digKey) { this.digKey = key; this.digProgress = 0; }
    const breakTime = isTouch ? 0.4 : 0.25;
    this.digProgress += dt / breakTime;
    this.digSoundTimer -= dt;
    if (this.digSoundTimer <= 0) { this.digSoundTimer = 0.12; sound.play('dig'); }
    hud.setDig(this.digProgress);
    if (this.digProgress >= 1) {
      const id = t.id;
      this.effects.spawnBurst(t.x + 0.5, t.y + 0.5, t.z + 0.5, blockDef(id).color, 14, 3, 0.7);
      this.breakTarget();
      this.digProgress = 0;
      this.digKey = '';
      hud.setDig(null);
    }
  }

  private render(dt: number) {
    const r = this.host.renderer;
    const day = daylight(this.timeOfDay);
    const cam = r.camera.position;
    const underwater = this.world.getBlock(Math.floor(cam.x), Math.floor(cam.y), Math.floor(cam.z)) === B.Water;
    const kb = this.kupcuk.body;
    this.effects.updateKupcuk(kb.x, kb.y, kb.z, this.kupcuk.yaw, this.kupcuk.squash, 0.2 + day * 0.8, isNight(this.timeOfDay), performance.now() / 1000);
    this.effects.updateFloaters(this.world.floaters, 0.2 + day * 0.8);
    this.effects.update(dt, cam, this.candy.intensity);
    this.effects.setMirror(this.mirror.enabled, this.mirror.axis, this.mirror.plane, this.body.x, this.body.y + 2, this.body.z);
    r.render(dt, this.timeOfDay, underwater, this.body.x, this.body.z);
  }

  private fps(dt: number) {
    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      const f = Math.round(this.fpsFrames / this.fpsTime);
      const r = this.host.renderer;
      this.host.hud.setFps(this.host.settings.showFps ? `${f} FPS · ${r.pixelRatio.toFixed(2)}x · ${r.chunks?.loadedCount ?? 0} parça` : null);
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }
  }

  private handleEvent(ev: string) {
    if (this.tm) return;
    if (ev === 'menu') { if (this.paused) this.resume(); else this.pause(); return; }
    if (this.paused) return;
    switch (ev) {
      case 'tap': case 'place': this.placeBlock(); break;
      case 'toggleFly': this.toggleFly(); break;
      case 'panel': this.openPanel(); break;
      case 'undo': this.undo(); break;
      case 'redo': this.redo(); break;
      case 'paintTool': this.togglePaint(); break;
      case 'mirror': this.toggleMirror(); break;
      case 'size': {
        const order: SizeMode[] = ['normal', 'tiny', 'giant'];
        this.applySize(order[(order.indexOf(this.local.size) + 1) % 3]);
        break;
      }
      case 'slotNext': this.selectSlot(this.selected + 1); break;
      case 'slotPrev': this.selectSlot(this.selected - 1); break;
      default:
        if (ev.startsWith('slot')) this.selectSlot(Number(ev.slice(4)));
    }
  }

  // ---------------- Menus ----------------
  pause() {
    if (this.paused || this.tm) return;
    this.paused = true;
    this.host.input.resetTouches();
    this.host.input.exitLock();
    this.host.hud.setDig(null);
    menus.showPause({
      resume: () => this.resume(),
      timeMachine: () => this.openTimeMachine(),
      settings: () => this.host.openSettings(() => { this.paused = false; this.pause(); }),
      saveExit: async () => { await this.save(); this.host.exitToMenu(); },
    }, this.meta.name);
    this.save();
  }

  resume() {
    menus.closeAll();
    this.paused = false;
    this.host.input.enabled = true;
    this.host.input.requestLock();
  }

  openPanel() {
    this.paused = true;
    this.host.input.resetTouches();
    this.host.input.exitLock();
    menus.showBlockPanel(this.hotbar[this.selected], (id) => { this.setHotbarBlock(id); this.resume(); }, () => this.resume());
  }

  // ---------------- Time machine ----------------
  openTimeMachine() {
    const actions = [...this.session.log];
    if (!actions.length) {
      toast('Henüz hiç blok koymadın. Önce bir şeyler inşa et!');
      return;
    }
    this.world.settleFloaters();
    const machine = new TimeMachine(this.world.seed, actions);
    machine.speed = 5;
    const r = this.host.renderer;
    r.setWorld(machine.world);
    r.setViewDistance(Math.min(this.host.settings.viewDistance, Math.max(3, Math.ceil(machine.radius / 16) + 2)));
    r.setHighlight(null);
    this.effects.group.visible = false;
    this.host.hud.show(false);
    const ui = menus.showTimeMachineBar(SPEEDS, machine.speed,
      (s) => { machine.speed = s; },
      () => { machine.playing = !machine.playing; ui.setPlaying(machine.playing); },
      () => { machine.restart(); r.chunks?.invalidateAll(); machine.playing = true; ui.setPlaying(true); },
      () => this.closeTimeMachine(),
    );
    this.tm = { machine, angle: this.local.yaw, ui };
    // Give the world a moment to stream in before starting.
    machine.playing = false;
    setTimeout(() => { if (this.tm?.machine === machine) { machine.playing = true; ui.setPlaying(true); } }, 1200);
  }

  private updateTimeMachine(dt: number) {
    const tm = this.tm!;
    const m = tm.machine;
    m.step(dt, (a) => { if (a.type === 'place' && Math.random() < 0.3) sound.play('place'); });
    if (m.done && m.playing) { m.playing = false; tm.ui.setPlaying(false); toast('🎬 Son! İşte senin eserin.'); }
    tm.ui.setProgress(m.progress, m.index, m.actions.length);
    tm.angle += dt * 0.18;
    const [cx, cy, cz] = m.center;
    const R = m.radius;
    const cam = this.host.renderer.camera;
    cam.position.set(cx + Math.cos(tm.angle) * R, cy + R * 0.55 + 4, cz + Math.sin(tm.angle) * R);
    cam.lookAt(cx, cy, cz);
    cam.updateMatrixWorld();
    this.host.renderer.render(dt, 0.2, false, cx, cz); // always a sunny day for the film
  }

  closeTimeMachine() {
    if (!this.tm) return;
    this.tm.ui.remove();
    this.tm = null;
    const r = this.host.renderer;
    r.setWorld(this.world);
    r.setViewDistance(this.host.settings.viewDistance);
    this.effects.group.visible = true;
    this.host.hud.show(true);
    this.paused = false;
    this.pause();
  }

  // ---------------- Saving ----------------
  toSaveData(): SaveData {
    const p = this.local;
    // A balloon in flight is saved where it will land.
    const edits = serializeEdits(this.world);
    for (const f of this.world.floaters) {
      const key = Math.floor(f.x / 16) + ',' + Math.floor(f.z / 16);
      const lx = ((f.x % 16) + 16) % 16, lz = ((f.z % 16) + 16) % 16;
      (edits[key] ??= []).push((lx * 16 + lz) * 96 + f.targetY, f.blockId | (f.paint << 8));
    }
    return {
      format: SAVE_FORMAT,
      version: SAVE_VERSION,
      id: this.meta.id,
      name: this.meta.name,
      seed: this.world.seed,
      created: this.meta.created,
      updated: Date.now(),
      timeOfDay: this.timeOfDay,
      player: { id: p.id, name: p.name, color: p.color, x: this.body.x, y: this.body.y, z: this.body.z, yaw: p.yaw, pitch: p.pitch, size: p.size, flying: this.body.flying },
      hotbar: [...this.hotbar],
      edits,
      log: compactLog(this.session.log),
    };
  }

  private thumbnail(): string | undefined {
    try {
      const r = this.host.renderer;
      if (this.tm) return undefined;
      r.gl.render(r.scene, r.camera);
      const c = document.createElement('canvas');
      c.width = 224; c.height = 126;
      const src = r.gl.domElement;
      const ar = src.width / src.height;
      const sw = ar > 16 / 9 ? src.height * 16 / 9 : src.width;
      const sh = ar > 16 / 9 ? src.height : src.width * 9 / 16;
      c.getContext('2d')!.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, 224, 126);
      return c.toDataURL('image/jpeg', 0.7);
    } catch {
      return undefined;
    }
  }

  private saving: Promise<void> | null = null;
  async save(): Promise<void> {
    if (this.saving) return this.saving;
    const data = this.toSaveData();
    const thumb = this.ready ? this.thumbnail() : undefined;
    try { localStorage.setItem('kupkup.last', data.id); } catch { /* ignore */ }
    this.saving = saveWorld(data, thumb).catch((e) => { console.error(e); toast('Kaydedilemedi!'); }).finally(() => { this.saving = null; });
    return this.saving;
  }

  dispose() {
    this.disposed = true;
    if (this.tm) { this.tm.ui.remove(); this.tm = null; }
    for (const u of this.unsubs) u();
    this.session.dispose();
    this.transport.close();
    this.effects.group.removeFromParent();
    this.host.renderer.setWorld(null);
    this.host.renderer.setHighlight(null);
    this.host.hud.show(false);
    this.host.input.enabled = false;
    this.host.input.exitLock();
  }
}
