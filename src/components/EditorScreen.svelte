<script lang="ts">
  import { save } from '../lib/store.svelte';
  import { sound } from '../lib/sound';
  import { CONNECTS, ELEMENTS, TURNABLE, type ElementId } from '../world/elements';
  import { cell, moveStart, place, reachable, rotate, turnAt, type WorldMap } from '../world/world';
  import ElementIcon from './ElementIcon.svelte';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';
  import PuzzleMaker from './PuzzleMaker.svelte';

  let { world, onhome, onwalk }: { world: WorldMap; onhome: () => void; onwalk: (id: string) => void } = $props();

  type Tool = ElementId | 'start' | 'rotate';
  let tool: Tool = $state('T');
  /** Drehung für neu gesetzte Gegenstände (Vierteldrehungen im Uhrzeigersinn) */
  let turn = $state(0);
  const turnable = (id: string) => TURNABLE.includes(id as ElementId);
  const canTurn = $derived(turnable(tool));
  let svg: SVGSVGElement | undefined = $state();
  let painting = false;
  type Snap = { rows: string[]; turns?: string[]; start: { x: number; y: number } };
  let history: Snap[] = $state([]);
  const snap = (): Snap => ({ rows: [...world.rows], turns: world.turns ? [...world.turns] : undefined, start: { ...world.start } });
  let hint = $state('');
  let maker = $state(false);

  const W = $derived(world.rows[0].length);
  const H = $derived(world.rows.length);
  const reach = $derived(reachable(world).size);

  const GROUPS = [
    { id: 'boden', name: 'Boden' },
    { id: 'natur', name: 'Natur' },
    { id: 'bauen', name: 'Bauen' },
    { id: 'dorf', name: 'Dorf' },
    { id: 'tiere', name: 'Tiere' },
    { id: 'freunde', name: 'Freunde' },
  ] as const;

  function links(x: number, y: number, id: string): boolean[] {
    const ok = CONNECTS[id as ElementId];
    if (!ok) return [false, false, false, false];
    return [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].map(([dx, dy]) => ok.includes(cell(world, x + dx, y + dy) as ElementId));
  }

  function tileAt(e: PointerEvent): { x: number; y: number } | null {
    if (!svg) return null;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const x = Math.floor(p.x / 100);
    const y = Math.floor(p.y / 100);
    return x >= 0 && y >= 0 && x < W && y < H ? { x, y } : null;
  }

  function apply(e: PointerEvent) {
    const t = tileAt(e);
    if (!t) return;
    if (tool === 'start') {
      if (moveStart(world, t.x, t.y)) sound.tap();
      else flash('Findus kann nur auf Wiese, Weg, Blumen oder Pilzen stehen.');
      return;
    }
    if (tool === 'rotate') {
      if (!turnable(cell(world, t.x, t.y))) {
        flash('Tipp auf ein Haus, einen Stall, eine Kirche, eine Bank, Heu, einen Brunnen, ein Beet oder den Bauern, um es zu drehen.');
        return;
      }
      if (rotate(world, t.x, t.y)) sound.tap();
      return;
    }
    if (place(world, t.x, t.y, tool, turnable(tool) ? turn : 0)) sound.tap();
    else if (world.start.x === t.x && world.start.y === t.y && tool !== cell(world, t.x, t.y)) flash('Hier steht Findus! Stell ihn zuerst woanders hin.');
  }

  let flashTimer: ReturnType<typeof setTimeout>;
  function flash(t: string) {
    hint = t;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (hint = ''), 2600);
  }

  function down(e: PointerEvent) {
    history = [...history.slice(-30), snap()];
    painting = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    apply(e);
  }
  function move(e: PointerEvent) {
    if (painting && tool !== 'start' && tool !== 'rotate') apply(e);
  }
  function up() {
    if (!painting) return;
    painting = false;
    save();
  }

  function undo() {
    const last = history.at(-1);
    if (!last) return;
    world.rows = last.rows;
    world.turns = last.turns;
    world.start = last.start;
    history = history.slice(0, -1);
    save();
  }

  function clearAll() {
    history = [...history, snap()];
    world.rows = world.rows.map((r) => '.'.repeat(r.length));
    world.turns = world.rows.map((r) => '0'.repeat(r.length));
    save();
  }

  function rename(e: Event) {
    const v = (e.currentTarget as HTMLInputElement).value.trim();
    world.name = v || 'Meine Welt';
    save();
  }

  function go() {
    save();
    if (reach < 6) {
      flash('Findus hat zu wenig Platz zum Laufen. Mach ein paar Felder frei!');
      return;
    }
    onwalk(world.id);
  }
</script>

<main>
  <header>
    <button class="round" onclick={onhome} aria-label="Zur Startseite"><Icon name="home" /></button>
    <input class="name" value={world.name} onchange={rename} aria-label="Name der Welt" maxlength="30" />
    <button class="turnbtn" onclick={() => (turn = (turn + 1) % 4)} disabled={!canTurn} aria-label="Neue Gegenstände drehen">
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <rect x="-50" y="-50" width="100" height="100" rx="18" fill="#7cc35a" />
        {#if canTurn}<g transform="rotate({turn * 90}) scale(0.85)"><ElementIcon id={tool as ElementId} /></g>{/if}
      </svg>
      <span class="ic"><Icon name="turn" /></span>
    </button>
    <button class="round" onclick={undo} disabled={!history.length} aria-label="Rückgängig"><Icon name="undo" /></button>
    <button class="round" onclick={clearAll} aria-label="Alles wegräumen"><Icon name="trash" /></button>
    <button class="pill puzzles" onclick={() => (maker = true)}>🧩 Rätsel{#if world.puzzles?.length}&nbsp;({world.puzzles.length}){/if}</button>
    <button class="go" onclick={go}><span class="ic"><Icon name="walk" /></span>Losspazieren</button>
  </header>

  <div class="body">
    <aside class="palette" aria-label="Bausteine">
      <button class="el" class:sel={tool === 'start'} onclick={() => (tool = 'start')}>
        <svg viewBox="-50 -50 100 100" aria-hidden="true"><rect x="-50" y="-50" width="100" height="100" rx="18" fill="#7cc35a" /><g transform="scale(0.8)"><FindusFace /></g></svg>
        <span>Findus</span>
      </button>
      <button class="el" class:sel={tool === 'rotate'} onclick={() => (tool = 'rotate')}>
        <svg viewBox="-50 -50 100 100" aria-hidden="true"><rect x="-50" y="-50" width="100" height="100" rx="18" fill="#7cc35a" /><path d="M-22 -6 A24 24 0 1 1 -6 22" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" /><path d="M-36 -16 L-22 6 L-8 -16 Z" fill="#fff" /></svg>
        <span>Drehen</span>
      </button>
      {#each GROUPS as g}
        <h3>{g.name}</h3>
        {#each ELEMENTS.filter((e) => e.group === g.id) as e}
          <button class="el" class:sel={tool === e.id} onclick={() => (tool = e.id)}>
            <svg viewBox="-50 -50 100 100" aria-hidden="true">
              <rect x="-50" y="-50" width="100" height="100" rx="18" fill="#7cc35a" />
              <g transform="rotate({turnable(e.id) ? turn * 90 : 0}) scale(0.85)"><ElementIcon id={e.id} /></g>
            </svg>
            <span>{e.name}</span>
          </button>
        {/each}
      {/each}
    </aside>

    <section class="stage">
      <svg
        bind:this={svg}
        viewBox="0 0 {W * 100} {H * 100}"
        style="aspect-ratio:{W}/{H}; --ar:{W / H}"
        class="grid"
        role="application"
        aria-label="Bauplatz"
        onpointerdown={down}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={up}
      >
        <rect width={W * 100} height={H * 100} fill="#7cc35a" />
        {#each world.rows as row, y}
          {#each row.split('') as c, x}
            {#if (x + y) % 2}
              <rect x={x * 100} y={y * 100} width="100" height="100" fill="#74ba53" />
            {/if}
            {#if c !== '.'}
              <g transform="translate({x * 100 + 50} {y * 100 + 50}) rotate({turnable(c) ? turnAt(world, x, y) * 90 : 0})"><ElementIcon id={c as ElementId} links={links(x, y, c)} /></g>
            {/if}
          {/each}
        {/each}
        <g transform="translate({world.start.x * 100 + 50} {world.start.y * 100 + 50}) scale(0.8)" class="findus"><FindusFace /></g>
      </svg>
      {#if hint}<p class="hint">{hint}</p>{/if}
    </section>
  </div>
</main>
{#if maker}<PuzzleMaker {world} onclose={() => (maker = false)} />{/if}

<style>
  main {
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: var(--top) 16px var(--bottom);
    gap: 12px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .puzzles {
    border: 0;
    font: inherit;
    font-weight: 800;
    padding: 12px 16px;
    white-space: nowrap;
  }
  .name {
    flex: 1;
    min-width: 0;
    font: inherit;
    font-size: 22px;
    font-weight: 700;
    color: #fff;
    background: rgba(0, 0, 0, 0.22);
    border: 0;
    border-radius: 14px;
    padding: 10px 14px;
    user-select: text;
    -webkit-user-select: text;
  }
  .turnbtn {
    position: relative;
    width: 56px;
    height: 56px;
    flex: none;
    padding: 0;
    border: 3px solid var(--sun);
    border-radius: 16px;
    background: rgba(0, 0, 0, 0.2);
  }
  .turnbtn svg {
    width: 100%;
    height: 100%;
    display: block;
    border-radius: 13px;
  }
  .turnbtn .ic {
    position: absolute;
    right: -8px;
    bottom: -8px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--sun);
    color: var(--ink);
    display: grid;
    place-items: center;
  }
  .turnbtn .ic :global(svg) {
    width: 20px;
    height: 20px;
  }
  .turnbtn:disabled {
    opacity: 0.35;
    border-color: transparent;
  }
  .body {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 14px;
  }
  .palette {
    width: 196px;
    flex: none;
    overflow-y: auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    align-content: start;
    padding-right: 4px;
  }
  .palette h3 {
    grid-column: 1 / -1;
    margin: 8px 0 0;
    font-size: 14px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.75;
  }
  .el {
    border: 3px solid transparent;
    background: rgba(0, 0, 0, 0.2);
    border-radius: 16px;
    padding: 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 14px;
    font-weight: 700;
  }
  .el svg {
    width: 100%;
    display: block;
  }
  .el.sel {
    border-color: var(--sun);
    background: rgba(255, 210, 63, 0.25);
  }
  .stage {
    flex: 1;
    min-width: 0;
    display: grid;
    place-items: center;
    position: relative;
  }
  .stage {
    container-type: size;
  }
  .grid {
    width: min(100cqw, 100cqh * var(--ar));
    height: auto;
    border-radius: 14px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    touch-action: none;
    display: block;
  }
  .hint {
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    background: #fff;
    color: var(--ink);
    padding: 10px 16px;
    border-radius: 14px;
    font-weight: 700;
    margin: 0;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3);
    text-align: center;
  }
  @media (max-aspect-ratio: 1/1) {
    .body {
      flex-direction: column-reverse;
    }
    .palette {
      width: 100%;
      display: flex;
      overflow-x: auto;
      overflow-y: hidden;
      padding-bottom: 4px;
    }
    .palette h3 {
      display: none;
    }
    .el {
      width: 92px;
      flex: none;
    }
  }
</style>
