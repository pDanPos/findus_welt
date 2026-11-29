<script lang="ts">
  import { onMount } from 'svelte';
  import { ALL_LEVELS, tierOf } from '../engine/levels';
  import { nextLevel } from '../engine/progression';
  import type { LevelDef } from '../engine/types';
  import { sound } from '../lib/sound';
  import { solve, solvedIds, store, save } from '../lib/store.svelte';
  import { WalkScene } from '../three/scene';
  import { stickFromDrag, type Stick } from '../world/steer';
  import { pinchZoom } from '../world/zoom';
  import type { WorldMap } from '../world/world';
  import Icon from './Icon.svelte';
  import Minigame from './Minigame.svelte';

  let { world, onhome, onedit }: { world: WorldMap; onhome: () => void; onedit: (id: string) => void } = $props();

  let canvas: HTMLCanvasElement | undefined = $state();
  let scene: WalkScene | null = null;
  let level: LevelDef | null = $state.raw(null);
  let compass: { angle: number; dist: number } | null = $state(null);
  let error = $state('');
  type Key = 'up' | 'down' | 'left' | 'right';
  const held: Record<Key, boolean> = { up: false, down: false, left: false, right: false };
  /** Position des Joystick-Punkts (-1 bis 1, oben positiv) */
  let stick: Stick = $state({ x: 0, y: 0 });
  let dragging = $state(false);
  let base: HTMLDivElement | undefined = $state();
  let solved = $derived(ALL_LEVELS.filter((l) => store.stars[l.id]).length);
  let upcoming = $derived(nextLevel(Object.keys(store.stars), store.last, () => 0));

  onMount(() => {
    try {
      scene = new WalkScene(canvas!, $state.snapshot(world) as WorldMap, () => {
        sound.question();
        level = nextLevel(solvedIds(), store.last);
      });
      (window as unknown as { findus?: WalkScene }).findus = scene;
    } catch (e) {
      error = 'Die 3D-Welt kann auf diesem Gerät leider nicht angezeigt werden.';
      console.error(e);
    }
    const keys: Record<string, Key> = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    };
    const kd = (e: KeyboardEvent) => {
      if (level) return;
      if (e.code === 'Space') bark();
      const k = keys[e.code];
      if (k) {
        held[k] = true;
        fromKeys();
        e.preventDefault();
      }
    };
    const ku = (e: KeyboardEvent) => {
      const k = keys[e.code];
      if (k) {
        held[k] = false;
        fromKeys();
      }
    };
    const tick = setInterval(() => (compass = scene && !level ? scene.nearestQuestion() : null), 120);
    const noGesture = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', noGesture);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      clearInterval(tick);
      document.removeEventListener('gesturestart', noGesture);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      scene?.dispose();
      scene = null;
    };
  });

  function sync() {
    if (scene) scene.input = { ...stick };
  }

  function fromKeys() {
    if (dragging) return;
    const x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    const y = (held.up ? 1 : 0) - (held.down ? 1 : 0);
    const len = Math.hypot(x, y) || 1;
    stick = { x: x / len, y: y / len };
    sync();
  }

  // Joystick: Punkt in der Mitte festhalten und in die gewünschte Richtung ziehen
  function drag(e: PointerEvent) {
    if (!base) return;
    const r = base.getBoundingClientRect();
    stick = stickFromDrag(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2), r.width * 0.32);
    sync();
  }
  function stickDown(e: PointerEvent) {
    if (level) return;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    dragging = true;
    drag(e);
  }
  function stickMove(e: PointerEvent) {
    if (dragging) drag(e);
  }
  function stickUp() {
    dragging = false;
    stick = { x: 0, y: 0 };
    sync();
  }

  // Zwei Finger auf der 3D-Welt: auseinanderziehen = hineinzoomen, zusammenziehen = herauszoomen
  const fingers = new Map<number, { x: number; y: number }>();
  let pinch: { d0: number; z0: number } | null = null;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  function touchDown(e: PointerEvent) {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // ohne Capture geht es auch, solange der Finger auf der Welt bleibt
    }
    if (fingers.size === 2 && scene) pinch = { d0: spread(), z0: scene.zoom };
  }
  function touchMove(e: PointerEvent) {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && fingers.size === 2 && scene) scene.zoom = pinchZoom(pinch.z0, pinch.d0, spread());
  }
  function touchUp(e: PointerEvent) {
    fingers.delete(e.pointerId);
    if (fingers.size < 2) pinch = null;
  }
  function wheel(e: WheelEvent) {
    if (scene) scene.zoom = scene.zoom * Math.exp(e.deltaY * 0.0015);
  }

  function bark() {
    sound.bark();
    scene?.bark();
  }

  function done(stars: number) {
    if (level && stars > 0) solve(level.id, stars);
    else if (level) {
      store.last = level.id;
      save();
    }
    level = null;
    stickUp();
    scene?.resume();
  }
</script>

<main>
  <canvas
    bind:this={canvas}
    onpointerdown={touchDown}
    onpointermove={touchMove}
    onpointerup={touchUp}
    onpointercancel={touchUp}
    onwheel={wheel}
  ></canvas>

  <header>
    <button class="round" onclick={onhome} aria-label="Zur Startseite"><Icon name="home" /></button>
    <button class="round" onclick={() => onedit(world.id)} aria-label="Welt umbauen"><Icon name="hammer" /></button>
    <span class="pill" title="Gelöste Rätsel">🦴 {store.total}{#if solved < ALL_LEVELS.length}<small class="of">&nbsp;· {solved}/{ALL_LEVELS.length}</small>{/if}</span>
    <span class="pill tier" style="--c:{tierOf(upcoming.id).color}">{solved < ALL_LEVELS.length ? `Nächstes Rätsel: ${tierOf(upcoming.id).name}` : `Bonus-Rätsel: ${tierOf(upcoming.id).name}`}</span>
    <button class="round" class:on={store.voice} onclick={() => { store.voice = !store.voice; save(); }} aria-label="Findus spricht">
      <Icon name={store.voice ? 'speaker' : 'mute'} />
    </button>
  </header>

  {#if compass}
    <div class="compass" aria-hidden="true">
      <span class="q">?</span>
      <svg viewBox="-30 -30 60 60" style="transform: rotate({-compass.angle}rad)"><path d="M0 -26 L12 -8 H5 V8 H-5 V-8 H-12 Z" fill="currentColor" /></svg>
      <span class="dist">{compass.dist < 2 ? 'ganz nah!' : `${Math.round(compass.dist)} Felder`}</span>
    </div>
  {/if}

  {#if error}<p class="error">{error}</p>{/if}

  <nav class="controls" aria-label="Steuerung">
    <div
      class="stick"
      class:active={dragging}
      bind:this={base}
      role="slider"
      aria-label="Findus bewegen: Punkt in eine Richtung ziehen"
      aria-valuenow={0}
      tabindex="-1"
      onpointerdown={stickDown}
      onpointermove={stickMove}
      onpointerup={stickUp}
      onpointercancel={stickUp}
      onlostpointercapture={stickUp}
      oncontextmenu={(e) => e.preventDefault()}
    >
      <span class="knob" style="transform: translate({stick.x * 70}%, {-stick.y * 70}%)"></span>
    </div>
    <button class="bark" onclick={bark}>Wuff!</button>
  </nav>

  {#if level}
    <Minigame {level} ondone={done} />
  {/if}
</main>

<style>
  main {
    position: fixed;
    inset: 0;
  }
  canvas {
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
  }
  header {
    position: absolute;
    top: var(--top);
    left: 16px;
    right: 16px;
    display: flex;
    gap: 10px;
    align-items: center;
    pointer-events: none;
  }
  header > * {
    pointer-events: auto;
  }
  header .round:last-child {
    margin-left: auto;
  }
  .tier {
    box-shadow: inset 6px 0 0 var(--c);
  }
  .of {
    opacity: 0.75;
    font-weight: 600;
  }
  .compass {
    position: absolute;
    top: calc(var(--top) + 64px);
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 999px;
    padding: 6px 14px 6px 6px;
    color: var(--sun);
    font-weight: 800;
    pointer-events: none;
  }
  .compass .q {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--sun);
    color: #5a3a00;
    display: grid;
    place-items: center;
    font-size: 22px;
  }
  .compass svg {
    width: 40px;
    transition: transform 0.12s linear;
  }
  .compass .dist {
    color: #fff;
    font-size: 15px;
  }
  .error {
    position: absolute;
    top: 40%;
    left: 50%;
    transform: translateX(-50%);
    background: #fff;
    color: #222;
    padding: 16px 22px;
    border-radius: 16px;
  }
  .controls {
    position: absolute;
    left: 0;
    right: 0;
    bottom: var(--bottom);
    display: flex;
    justify-content: center;
    align-items: flex-end;
    gap: 24px;
    pointer-events: none;
  }
  .stick {
    position: relative;
    width: 170px;
    height: 170px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.28);
    border: 5px solid rgba(255, 255, 255, 0.85);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25), inset 0 0 0 10px rgba(0, 0, 0, 0.08);
    pointer-events: auto;
    touch-action: none;
    display: grid;
    place-items: center;
  }
  .knob {
    width: 46%;
    height: 46%;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.25);
    border: 5px solid #3ecf6e;
    transition: transform 0.15s ease-out;
    pointer-events: none;
  }
  .stick.active .knob {
    transition: none;
    background: var(--sun);
    border-color: #e09a00;
  }
  .bark {
    pointer-events: auto;
    width: 84px;
    height: 84px;
    border-radius: 50%;
    border: 4px solid #b8602a;
    background: #f6f3ee;
    color: #1d1b1c;
    font-weight: 800;
    font-size: 18px;
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.25);
    margin-bottom: 10px;
  }
  .bark:active {
    transform: translateY(3px);
  }
  @media (max-width: 560px) {
    .stick {
      width: 140px;
      height: 140px;
    }
    .bark {
      width: 66px;
      height: 66px;
    }
    .controls {
      gap: 10px;
    }
    .tier {
      display: none;
    }
  }
</style>
