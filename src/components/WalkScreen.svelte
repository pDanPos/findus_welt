<script lang="ts">
  import { onMount } from 'svelte';
  import { ALL_LEVELS } from '../engine/levels';
  import { nextLevel, tierFor } from '../engine/progression';
  import { genIndex } from '../engine/generator';
  import type { LevelDef } from '../engine/types';
  import { sound } from '../lib/sound';
  import { announce, flag, schoolWin, solve, solvedIds, store, save } from '../lib/store.svelte';
  import { collarColor } from '../lib/album';
  import { EXTRA_KINDS, levelFor, type ExtraKind } from '../engine/extra';
  import { checkPuzzle } from '../engine/custom';
  import ExtraGame from './ExtraGame.svelte';
  import SchoolGame from './SchoolGame.svelte';
  import { SCHOOL_KINDS, type SchoolKind } from '../engine/school';
  import Album from './Album.svelte';
  import { WalkScene } from '../three/scene';
  import { stickFromDrag, type Stick } from '../world/steer';
  import { pinchZoom } from '../world/zoom';
  import { buryBone, type WorldMap } from '../world/world';
  import type { DayTime, Weather } from '../three/atmosphere';
  import { advance, nextTask, type Task, type TaskEvent, type TaskKind } from '../world/tasks';
  import { say as speak } from '../lib/speech';
  import ElementIcon from './ElementIcon.svelte';
  import Icon from './Icon.svelte';
  import Minigame from './Minigame.svelte';

  let { world, onhome, onedit }: { world: WorldMap; onhome: () => void; onedit: (id: string) => void } = $props();

  let canvas: HTMLCanvasElement | undefined = $state();
  let scene: WalkScene | null = null;
  let level: LevelDef | null = $state.raw(null);
  let extra: ExtraKind | null = $state(null);
  let school: SchoolKind | null = $state(null);
  let album = $state(false);
  const busy = $derived(!!level || !!extra || !!school || album);
  let compass: { angle: number; dist: number } | null = $state(null);
  let error = $state('');
  let toast = $state('');
  let toastTimer: ReturnType<typeof setTimeout>;
  function say(t: string) {
    toast = t;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = ''), 2800);
  }
  const NAMES = { C: 'Die Kuh', O: 'Das Schaf', J: 'Das Huhn', X: 'Die Ente' } as const;

  // Freunde: der Bauer gibt Aufgaben, Funki sucht seine Lichter
  let task: Task | null = $state(null);
  let funkiLeft = $state(0);
  let bubble: { who: 'S' | 'f'; text: string } | null = $state(null);
  let bubbleTimer: ReturnType<typeof setTimeout>;
  let lastNear: 'S' | 'f' | null = null;
  let sparkCompass: { angle: number; dist: number } | null = $state(null);
  /** Neues im Album melden */
  function checkAlbum() {
    const items = announce();
    if (!items.length) return;
    sound.herd();
    say(`Neu im Album: ${items[0].name}${items.length > 1 ? ` und ${items.length - 1} mehr` : ''}!`);
  }
  function dress() {
    scene?.dress(collarColor(store.outfit.collar), store.outfit.collar === 'collar-glocke', store.outfit.hat);
  }
  function skyFlags() {
    if (store.time === 'nacht') flag('night');
    if (store.weather === 'schnee') flag('snow');
    checkAlbum();
  }
  /** Abwechslung: eigene Rätsel, Lesen und Rechnen, ab dem dritten gelösten Rätsel auch Memory, Spuren und Zählen */
  function openQuestion() {
    sound.question();
    store.questions += 1;
    save();
    const own = world.puzzles ?? [];
    const pick = own[Math.floor(store.questions / 4) % Math.max(1, own.length)];
    const ownLevel = own.length && store.questions % 4 === 2 && pick ? checkPuzzle(pick, world.name) : null;
    if (ownLevel?.ok) level = ownLevel.def;
    // Jedes dritte „?“ ist Lesen, Rechnen oder Vorlesen für die erste Klasse (der Reihe nach)
    else if (store.questions % 3 === 1) school = SCHOOL_KINDS[Math.floor(store.questions / 3) % SCHOOL_KINDS.length];
    else if (solvedIds().length >= 3 && store.questions % 3 === 0) extra = EXTRA_KINDS[(store.questions / 3) % EXTRA_KINDS.length];
    else level = nextLevel(solvedIds());
  }
  function talk(who: 'S' | 'f', text: string) {
    bubble = { who, text };
    speak(text);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => (bubble = null), 7000);
  }
  function meet(who: 'S' | 'f') {
    if (who === 'S') {
      scene?.cheer('S');
      if (!task) {
        task = nextTask($state.snapshot(world) as WorldMap, store.lastTask as TaskKind | undefined);
        talk('S', task.text);
      } else talk('S', `Denk dran: ${task.short}!`);
    } else if (funkiLeft === 0 && scene) {
      const n = scene.startSparks(3);
      if (!n) return;
      funkiLeft = n;
      scene.cheer('f');
      sound.funki();
      talk('f', `Hallo Findus! Ich habe ${n === 1 ? 'ein Licht' : n === 2 ? 'zwei Lichter' : 'drei Lichter'} verloren. Hilfst du mir suchen? Ich fliege mit!`);
    }
  }
  function progress(e: TaskEvent) {
    if (!task) return;
    const before = task.got;
    const done = advance(task, e, world);
    if (done) {
      store.helped += 1;
      store.lastTask = task.kind;
      save();
      setTimeout(checkAlbum, 3500);
      task = null;
      sound.win();
      scene?.cheer('S');
      talk('S', 'Super gemacht, Findus! Merci vielmal! Komm wieder, ich hab noch mehr zu tun.');
    } else if (task.got > before) {
      sound.spark();
      say(`${task.got} von ${task.need}!`);
    }
  }
  function sparkFound(left: number) {
    funkiLeft = left;
    if (left > 0) say(left === 1 ? 'Noch ein Licht!' : `Noch ${left} Lichter!`);
    else {
      store.sparks += 1;
      save();
      setTimeout(checkAlbum, 3500);
      sound.win();
      talk('f', 'Juhu! Alle meine Lichter sind wieder da. Danke, Findus, du bist der Beste!');
    }
  }
  const TIMES: { id: DayTime; icon: string; name: string }[] = [
    { id: 'tag', icon: '☀️', name: 'Tag' },
    { id: 'abend', icon: '🌇', name: 'Abend' },
    { id: 'nacht', icon: '🌙', name: 'Nacht' },
  ];
  const WEATHER: { id: Weather; icon: string; name: string }[] = [
    { id: 'sonne', icon: '🌤️', name: 'Schönes Wetter' },
    { id: 'regen', icon: '🌧️', name: 'Regen' },
    { id: 'schnee', icon: '❄️', name: 'Schnee' },
  ];
  const timeNow = $derived(TIMES.find((t) => t.id === store.time) ?? TIMES[0]);
  const weatherNow = $derived(WEATHER.find((w) => w.id === store.weather) ?? WEATHER[0]);
  function nextTime() {
    const t = TIMES[(TIMES.indexOf(timeNow) + 1) % TIMES.length];
    store.time = t.id;
    save();
    scene?.setTime(t.id);
    say(t.name);
    skyFlags();
  }
  function nextWeather() {
    const w = WEATHER[(WEATHER.indexOf(weatherNow) + 1) % WEATHER.length];
    store.weather = w.id;
    save();
    scene?.setWeather(w.id);
    say(w.name);
    skyFlags();
  }
  type Key = 'up' | 'down' | 'left' | 'right';
  const held: Record<Key, boolean> = { up: false, down: false, left: false, right: false };
  /** Position des Joystick-Punkts (-1 bis 1, oben positiv) */
  let stick: Stick = $state({ x: 0, y: 0 });
  let dragging = $state(false);
  let base: HTMLDivElement | undefined = $state();
  let solved = $derived(ALL_LEVELS.filter((l) => store.stars[l.id]).length);
  let upcoming = $derived(nextLevel(Object.keys(store.stars)));

  onMount(() => {
    try {
      scene = new WalkScene(
        canvas!,
        $state.snapshot(world) as WorldMap,
        openQuestion,
        undefined,
        (kind, penned) => {
          if (penned) {
            sound.herd();
            say(`${NAMES[kind]} ist im Gehege!`);
            progress({ type: 'herd', kind });
            flag('herd');
            setTimeout(checkAlbum, 3000);
          } else say(`${NAMES[kind]} ist ausgebüxt!`);
        },
        { time: store.time, weather: store.weather },
        {
          onTile: (x, y, cell) => progress({ type: 'tile', x, y, cell }),
          onSpark: sparkFound,
          onSplash: () => {
            if (!store.flags.includes('splash')) {
              flag('splash');
              checkAlbum();
            }
          },
        },
      );
      dress();
      skyFlags();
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
      if (busy) return;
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
    const tick = setInterval(() => {
      compass = scene && !busy ? scene.nearestQuestion() : null;
      sparkCompass = scene && !busy && funkiLeft ? scene.nearestSpark() : null;
      const near = scene?.friendNear() ?? null;
      if (near && near !== lastNear && !busy) meet(near);
      lastNear = near;
    }, 120);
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
    if (busy) return;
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
    const near = scene?.bark() ?? [];
    if (near.length) progress({ type: 'bark', near });
  }

  function done(stars: number) {
    const won = (!!level || !!extra || !!school) && stars > 0;
    if (school) schoolWin(school, stars);
    const own = !!level && !tierFor(level.id);
    if (own) {
      if (stars > 0) store.total += 1;
      save();
    } else if (level && stars > 0) solve(level.id, stars);
    else if (level) {
      store.last = level.id;
      save();
    }
    if (extra && stars > 0) {
      store.total += 1;
      flag(extra === 'memory' ? 'memory' : extra === 'tracks' ? 'tracks' : 'count');
    }
    level = null;
    extra = null;
    school = null;
    stickUp();
    scene?.resume();
    // Zur Belohnung vergräbt Findus den Knochen hier; er bleibt in der Welt liegen
    if (won && scene) {
      buryBone(world, scene.dig());
      save();
      say('Findus vergräbt seinen Knochen!');
      progress({ type: 'puzzle' });
      setTimeout(checkAlbum, 1800);
    }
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
    <span class="pill tier" style="--c:{tierFor(upcoming.id)!.color}">{solved < ALL_LEVELS.length ? `Nächstes Rätsel: ${tierFor(upcoming.id)!.name}` : `Neues Rätsel ${ALL_LEVELS.length + genIndex(upcoming.id)}`}</span>
    <button class="round sky album" onclick={() => { album = true; stickUp(); }} aria-label="Album">📒</button>
    <button class="round sky" onclick={nextTime} aria-label="Tageszeit: {timeNow.name}">{timeNow.icon}</button>
    <button class="round sky" onclick={nextWeather} aria-label="Wetter: {weatherNow.name}">{weatherNow.icon}</button>
    <button class="round" class:on={store.voice} onclick={() => { store.voice = !store.voice; save(); }} aria-label="Findus spricht">
      <Icon name={store.voice ? 'speaker' : 'mute'} />
    </button>
  </header>

  {#if sparkCompass}
    <div class="compass spark" aria-hidden="true">
      <span class="q">✨</span>
      <svg viewBox="-30 -30 60 60" style="transform: rotate({-sparkCompass.angle}rad)"><path d="M0 -26 L12 -8 H5 V8 H-5 V-8 H-12 Z" fill="currentColor" /></svg>
      <span class="dist">Funkis Licht · {sparkCompass.dist < 2 ? 'ganz nah!' : `${Math.round(sparkCompass.dist)} Felder`}</span>
    </div>
  {:else if compass}
    <div class="compass" aria-hidden="true">
      <span class="q">?</span>
      <svg viewBox="-30 -30 60 60" style="transform: rotate({-compass.angle}rad)"><path d="M0 -26 L12 -8 H5 V8 H-5 V-8 H-12 Z" fill="currentColor" /></svg>
      <span class="dist">{compass.dist < 2 ? 'ganz nah!' : `${Math.round(compass.dist)} Felder`}</span>
    </div>
  {/if}

  {#if error}<p class="error">{error}</p>{/if}
  {#if toast}<p class="toast" role="status">{toast}</p>{/if}
  {#if task && !busy}
    <p class="task"><span>Aufgabe</span> {task.short}{#if task.need > 1}&nbsp;· {task.got}/{task.need}{/if}</p>
  {/if}
  {#if bubble && !busy}
    <button class="bubble" onclick={() => (bubble = null)}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true"><ElementIcon id={bubble.who} /></svg>
      <span>{bubble.text}</span>
    </button>
  {/if}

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
  {#if extra}
    <ExtraGame kind={extra} level={levelFor(store.total)} ondone={done} />
  {/if}
  {#if school}
    <SchoolGame kind={school} wins={store.school[school]} letters={store.letters} ondone={done} />
  {/if}
  {#if album}
    <Album onclose={() => (album = false)} ondress={dress} />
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
  header .album {
    margin-left: auto;
  }
  .sky {
    font-size: 26px;
    line-height: 1;
  }
  .task {
    position: absolute;
    left: 16px;
    top: calc(var(--top) + 64px);
    margin: 0;
    background: rgba(0, 0, 0, 0.35);
    color: #fff;
    padding: 8px 14px;
    border-radius: 999px;
    font-weight: 800;
    font-size: 15px;
    pointer-events: none;
  }
  .task span {
    background: #c62828;
    border-radius: 999px;
    padding: 2px 8px;
    margin-right: 4px;
    font-size: 12px;
    text-transform: uppercase;
  }
  .bubble {
    position: absolute;
    left: 50%;
    bottom: calc(var(--bottom) + 190px);
    transform: translateX(-50%);
    width: min(560px, calc(100% - 32px));
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    background: #fff;
    color: var(--ink);
    border: 0;
    border-radius: 20px;
    padding: 12px 16px;
    font: inherit;
    font-weight: 700;
    font-size: 18px;
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.3);
    animation: pop 0.25s ease-out;
  }
  .bubble svg {
    width: 56px;
    height: 56px;
    flex: none;
  }
  .compass.spark .q {
    background: #fff3a0;
  }
  .toast {
    position: absolute;
    top: calc(var(--top) + 124px);
    left: 50%;
    transform: translateX(-50%);
    margin: 0;
    background: #fff;
    color: var(--ink);
    padding: 10px 18px;
    border-radius: 16px;
    font-weight: 800;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3);
    pointer-events: none;
    white-space: nowrap;
    animation: pop 0.25s ease-out;
  }
  @keyframes pop {
    from {
      transform: translateX(-50%) scale(0.7);
      opacity: 0;
    }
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
