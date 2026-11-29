<script lang="ts">
  import { save } from '../lib/store.svelte';
  import { sound } from '../lib/sound';
  import { CONNECTS, ELEMENTS, type ElementId } from '../world/elements';
  import { cell, moveStart, place, reachable, type WorldMap } from '../world/world';
  import ElementIcon from './ElementIcon.svelte';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';

  let { world, onhome, onwalk }: { world: WorldMap; onhome: () => void; onwalk: (id: string) => void } = $props();

  type Tool = ElementId | 'start';
  let tool: Tool = $state('T');
  let svg: SVGSVGElement | undefined = $state();
  let painting = false;
  let history: { rows: string[]; start: { x: number; y: number } }[] = $state([]);
  let hint = $state('');

  const W = $derived(world.rows[0].length);
  const H = $derived(world.rows.length);
  const reach = $derived(reachable(world).size);

  const GROUPS = [
    { id: 'boden', name: 'Boden' },
    { id: 'natur', name: 'Natur' },
    { id: 'bauen', name: 'Bauen' },
    { id: 'dorf', name: 'Dorf' },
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
    if (place(world, t.x, t.y, tool)) sound.tap();
    else if (world.start.x === t.x && world.start.y === t.y && tool !== cell(world, t.x, t.y)) flash('Hier steht Findus! Stell ihn zuerst woanders hin.');
  }

  let flashTimer: ReturnType<typeof setTimeout>;
  function flash(t: string) {
    hint = t;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (hint = ''), 2600);
  }

  function down(e: PointerEvent) {
    history = [...history.slice(-30), { rows: [...world.rows], start: { ...world.start } }];
    painting = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    apply(e);
  }
  function move(e: PointerEvent) {
    if (painting && tool !== 'start') apply(e);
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
    world.start = last.start;
    history = history.slice(0, -1);
    save();
  }

  function clearAll() {
    history = [...history, { rows: [...world.rows], start: { ...world.start } }];
    world.rows = world.rows.map((r) => '.'.repeat(r.length));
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
    <button class="round" onclick={undo} disabled={!history.length} aria-label="Rückgängig"><Icon name="undo" /></button>
    <button class="round" onclick={clearAll} aria-label="Alles wegräumen"><Icon name="trash" /></button>
    <button class="go" onclick={go}><span class="ic"><Icon name="walk" /></span>Losspazieren</button>
  </header>

  <div class="body">
    <aside class="palette" aria-label="Bausteine">
      <button class="el" class:sel={tool === 'start'} onclick={() => (tool = 'start')}>
        <svg viewBox="-50 -50 100 100" aria-hidden="true"><rect x="-50" y="-50" width="100" height="100" rx="18" fill="#7cc35a" /><g transform="scale(0.8)"><FindusFace /></g></svg>
        <span>Findus</span>
      </button>
      {#each GROUPS as g}
        <h3>{g.name}</h3>
        {#each ELEMENTS.filter((e) => e.group === g.id) as e}
          <button class="el" class:sel={tool === e.id} onclick={() => (tool = e.id)}>
            <svg viewBox="-50 -50 100 100" aria-hidden="true">
              <rect x="-50" y="-50" width="100" height="100" rx="18" fill="#7cc35a" />
              <g transform="scale(0.85)"><ElementIcon id={e.id} /></g>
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
              <g transform="translate({x * 100 + 50} {y * 100 + 50})"><ElementIcon id={c as ElementId} links={links(x, y, c)} /></g>
            {/if}
          {/each}
        {/each}
        <g transform="translate({world.start.x * 100 + 50} {world.start.y * 100 + 50}) scale(0.8)" class="findus"><FindusFace /></g>
      </svg>
      {#if hint}<p class="hint">{hint}</p>{/if}
    </section>
  </div>
</main>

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
