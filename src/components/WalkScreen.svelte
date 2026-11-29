<script lang="ts">
  import { onMount } from 'svelte';
  import { ALL_LEVELS, tierOf } from '../engine/levels';
  import { nextLevel } from '../engine/progression';
  import type { LevelDef } from '../engine/types';
  import { sound } from '../lib/sound';
  import { solve, solvedIds, store, save } from '../lib/store.svelte';
  import { WalkScene, type Input } from '../three/scene';
  import type { WorldMap } from '../world/world';
  import Icon from './Icon.svelte';
  import Minigame from './Minigame.svelte';

  let { world, onhome, onedit }: { world: WorldMap; onhome: () => void; onedit: (id: string) => void } = $props();

  let canvas: HTMLCanvasElement | undefined = $state();
  let scene: WalkScene | null = null;
  let level: LevelDef | null = $state.raw(null);
  let compass: { angle: number; dist: number } | null = $state(null);
  let error = $state('');
  let held: Input = $state({ forward: false, back: false, left: false, right: false });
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
    const keys: Record<string, keyof Input> = {
      ArrowUp: 'forward',
      KeyW: 'forward',
      ArrowDown: 'back',
      KeyS: 'back',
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
        sync();
        e.preventDefault();
      }
    };
    const ku = (e: KeyboardEvent) => {
      const k = keys[e.code];
      if (k) {
        held[k] = false;
        sync();
      }
    };
    const tick = setInterval(() => (compass = scene && !level ? scene.nearestQuestion() : null), 120);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      clearInterval(tick);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      scene?.dispose();
      scene = null;
    };
  });

  function sync() {
    if (scene) scene.input = { ...held };
  }

  // Knöpfe unten: gedrückt halten = laufen. Mehrere Finger gleichzeitig gehen (z.B. vor und links).
  function press(k: keyof Input) {
    return {
      down: (e: PointerEvent) => {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        held[k] = true;
        sync();
      },
      up: () => {
        held[k] = false;
        sync();
      },
    };
  }
  const pads = (['left', 'forward', 'back', 'right'] as const).map((k) => ({ k, ...press(k) }));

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
    held = { forward: false, back: false, left: false, right: false };
    scene?.resume();
  }
</script>

<main>
  <canvas bind:this={canvas}></canvas>

  <header>
    <button class="round" onclick={onhome} aria-label="Zur Startseite"><Icon name="home" /></button>
    <button class="round" onclick={() => onedit(world.id)} aria-label="Welt umbauen"><Icon name="hammer" /></button>
    <span class="pill">🦴 {solved} / {ALL_LEVELS.length}</span>
    <span class="pill tier" style="--c:{tierOf(upcoming.id).color}">Nächstes Rätsel: {tierOf(upcoming.id).name}</span>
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
    <div class="pad">
      {#each pads as p (p.k)}
        <button
          class="arrow {p.k}"
          class:held={held[p.k]}
          aria-label={{ left: 'Nach links drehen', forward: 'Vorwärts', back: 'Rückwärts', right: 'Nach rechts drehen' }[p.k]}
          onpointerdown={p.down}
          onpointerup={p.up}
          onpointercancel={p.up}
          onlostpointercapture={p.up}
          oncontextmenu={(e) => e.preventDefault()}
        >
          <svg viewBox="-30 -30 60 60" aria-hidden="true">
            {#if p.k === 'left' || p.k === 'right'}
              <path d={p.k === 'left' ? 'M14 16 A18 18 0 0 0 -6 -12' : 'M-14 16 A18 18 0 0 1 6 -12'} stroke="currentColor" stroke-width="7" fill="none" stroke-linecap="round" />
              <path d={p.k === 'left' ? 'M-18 -12 L0 -22 L-2 0 Z' : 'M18 -12 L0 -22 L2 0 Z'} fill="currentColor" />
            {:else}
              <path d="M0 -20 L18 4 H7 V20 H-7 V4 H-18 Z" fill="currentColor" transform={p.k === 'back' ? 'rotate(180)' : ''} />
            {/if}
          </svg>
        </button>
      {/each}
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
  .pad {
    display: flex;
    gap: 12px;
    padding: 10px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.25);
    pointer-events: auto;
  }
  .arrow {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    border: 0;
    background: rgba(255, 255, 255, 0.88);
    color: #2f6b3a;
    padding: 16px;
    touch-action: none;
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.25);
  }
  .arrow.forward,
  .arrow.back {
    background: #ffffff;
    color: #1e8a45;
  }
  .arrow.held {
    transform: translateY(3px);
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.25);
    background: var(--sun);
    color: #5a3a00;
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
    .arrow,
    .bark {
      width: 66px;
      height: 66px;
      padding: 12px;
    }
    .controls {
      gap: 10px;
    }
    .tier {
      display: none;
    }
  }
</style>
