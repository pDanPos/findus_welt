<script lang="ts">
  import { checkPuzzle, emptyPuzzle, MAX_BONES, PUZZLE_H, PUZZLE_W, type CustomPuzzle } from '../engine/custom';
  import { parseLevel } from '../engine/interpreter';
  import type { LevelDef } from '../engine/types';
  import { save } from '../lib/store.svelte';
  import { sound } from '../lib/sound';
  import type { WorldMap } from '../world/world';
  import ElementIcon from './ElementIcon.svelte';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';
  import Minigame from './Minigame.svelte';
  import PuzzleBoard from './PuzzleBoard.svelte';

  /** Rätsel-Werkstatt: Kinder bauen kleine Rätsel, die dann in ihrer Welt als „?“ auftauchen */
  let { world, onclose }: { world: WorldMap; onclose: () => void } = $props();

  type Tool = 'S' | 'L' | 'T' | 'R' | 'F' | '.';
  const TOOLS: { id: Tool; name: string }[] = [
    { id: 'S', name: 'Findus' },
    { id: 'L', name: 'Knochen' },
    { id: 'T', name: 'Baum' },
    { id: 'R', name: 'Stein' },
    { id: 'F', name: 'Blume' },
    { id: '.', name: 'Wiese' },
  ];
  let editing: CustomPuzzle | null = $state(null);
  let tool: Tool = $state('L');
  let trying: LevelDef | null = $state.raw(null);
  let note = $state('');

  const current = () => editing as CustomPuzzle | null;
  const check = $derived.by(() => {
    const p = current();
    return p ? checkPuzzle(p, world.name) : null;
  });
  const board = $derived.by(() => {
    const p = current();
    return p ? parseLevel({ id: p.id, map: p.map, palette: [], slots: 1, intro: '' }, true) : null;
  });

  function startNew() {
    editing = emptyPuzzle();
    note = '';
  }
  function edit(p: CustomPuzzle) {
    editing = { id: p.id, map: [...p.map] };
    note = '';
  }
  function paint(e: PointerEvent) {
    if (!editing) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * PUZZLE_W);
    const y = Math.floor(((e.clientY - r.top) / r.height) * PUZZLE_H);
    if (x < 0 || y < 0 || x >= PUZZLE_W || y >= PUZZLE_H) return;
    let map = editing.map.map((row) => row);
    if (tool === 'S') map = map.map((row) => row.replace('S', '.'));
    if (tool === 'L' && map[y][x] !== 'L' && map.join('').split('L').length - 1 >= MAX_BONES) {
      note = `Höchstens ${MAX_BONES} Knochen.`;
      sound.bump();
      return;
    }
    map[y] = map[y].slice(0, x) + tool + map[y].slice(x + 1);
    editing = { ...editing, map };
    note = '';
    sound.tap();
  }
  function keep() {
    if (!editing || !check?.ok) return;
    const list = world.puzzles ?? [];
    const i = list.findIndex((p) => p.id === editing!.id);
    world.puzzles = i >= 0 ? list.map((p, k) => (k === i ? editing! : p)) : [...list, editing];
    world.updated = Date.now();
    save();
    sound.win();
    editing = null;
  }
  function remove(p: CustomPuzzle) {
    world.puzzles = (world.puzzles ?? []).filter((q) => q.id !== p.id);
    save();
  }
  function tried(stars: number) {
    trying = null;
    note = stars > 0 ? 'Geschafft! Jetzt kannst du es speichern.' : '';
  }
</script>

<div class="overlay" role="dialog" aria-label="Rätsel-Werkstatt">
  <div class="panel">
    <header>
      {#if editing}<button class="round" onclick={() => (editing = null)} aria-label="Zurück"><Icon name="back" /></button>{/if}
      <h2>🧩 Rätsel-Werkstatt</h2>
      <span class="spacer"></span>
      <button class="round" onclick={onclose} aria-label="Schließen"><Icon name="close" /></button>
    </header>

    {#if !editing}
      <p>Bau eigene Rätsel für deine Welt! Sie tauchen dann beim Spazieren als „?“ auf, auch bei Freunden, denen du die Welt schickst.</p>
      <div class="list">
        <button class="tile new" onclick={startNew}><span class="plus"><Icon name="plus" /></span>Neues Rätsel</button>
        {#each world.puzzles ?? [] as p, k}
          <div class="tile">
            <PuzzleBoard lvl={parseLevel({ id: p.id, map: p.map, palette: [], slots: 1, intro: '' }, true)} pos={{ x: -9, y: -9 }} dug={[]} />
            <b>Rätsel {k + 1}</b>
            <div class="row">
              <button class="round" onclick={() => edit(p)} aria-label="Ändern"><Icon name="hammer" /></button>
              <button class="round" onclick={() => remove(p)} aria-label="Löschen"><Icon name="trash" /></button>
            </div>
          </div>
        {/each}
      </div>
    {:else if board}
      <div class="maker">
        <div class="tools">
          {#each TOOLS as t}
            <button class="tool" class:sel={tool === t.id} onclick={() => (tool = t.id)}>
              <svg viewBox="-50 -50 100 100" aria-hidden="true">
                <rect x="-50" y="-50" width="100" height="100" rx="16" fill="#7cc35a" />
                {#if t.id === 'S'}<g transform="scale(0.8)"><FindusFace /></g>
                {:else if t.id === 'L'}<g transform="scale(1.1)"><rect x="-24" y="-6" width="48" height="14" rx="7" fill="#fffdf5" />{#each [[-24, -6], [-24, 8], [24, -6], [24, 8]] as [bx, by]}<circle cx={bx} cy={by} r="9" fill="#fffdf5" />{/each}</g>
                {:else if t.id !== '.'}<g transform="scale(0.85)"><ElementIcon id={t.id} /></g>{/if}
              </svg>
              <span>{t.name}</span>
            </button>
          {/each}
        </div>
        <div class="stage">
          <div class="grid" style="aspect-ratio:{PUZZLE_W}/{PUZZLE_H}" onpointerdown={paint} role="application" aria-label="Rätselfeld">
            <PuzzleBoard lvl={board} pos={board.start} dug={[]} />
          </div>
          <p class="status" class:ok={check?.ok}>
            {#if note}{note}{:else if check?.ok}✓ Lösbar! Findus braucht {check.steps} Schritte.{:else}{check?.why}{/if}
          </p>
          <div class="row">
            <button class="go alt" disabled={!check?.ok} onclick={() => check?.ok && (trying = check.def)}><span class="ic"><Icon name="play" /></span>Ausprobieren</button>
            <button class="go" disabled={!check?.ok} onclick={keep}><span class="ic"><Icon name="check" /></span>Speichern</button>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
{#if trying}
  <Minigame level={trying} ondone={tried} />
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(10, 25, 12, 0.6);
    display: grid;
    place-items: center;
    padding: calc(var(--top) - 4px) 12px var(--bottom);
    z-index: 30;
  }
  .panel {
    width: min(980px, 100%);
    height: 100%;
    max-height: 820px;
    background: linear-gradient(#244a2b, #2f6b3a);
    border-radius: 26px;
    border: 4px solid #e67e22;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    overflow-y: auto;
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  h2 {
    margin: 0;
  }
  .spacer {
    flex: 1;
  }
  .round {
    width: 50px;
    height: 50px;
    padding: 11px;
  }
  p {
    margin: 0;
    font-weight: 600;
  }
  .list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 12px;
  }
  .tile {
    background: rgba(0, 0, 0, 0.22);
    border-radius: 18px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    border: 0;
    font-weight: 800;
  }
  .tile.new {
    justify-content: center;
    min-height: 180px;
    border: 3px dashed rgba(255, 255, 255, 0.4);
  }
  .plus {
    width: 56px;
    height: 56px;
  }
  .row {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .maker {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 16px;
  }
  .tools {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    align-content: start;
    width: 190px;
    flex: none;
  }
  .tool {
    border: 3px solid transparent;
    background: rgba(0, 0, 0, 0.2);
    border-radius: 16px;
    padding: 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-weight: 700;
    font-size: 14px;
  }
  .tool svg {
    width: 100%;
  }
  .tool.sel {
    border-color: var(--sun);
    background: rgba(255, 210, 63, 0.25);
  }
  .stage {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: center;
  }
  .grid {
    width: min(100%, 620px);
    touch-action: none;
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  }
  .status {
    background: rgba(0, 0, 0, 0.25);
    border-radius: 14px;
    padding: 10px 14px;
    text-align: center;
  }
  .status.ok {
    background: rgba(62, 207, 110, 0.3);
  }
  .alt {
    background: #fff;
    color: var(--ink);
  }
  @media (max-aspect-ratio: 1/1) {
    .maker {
      flex-direction: column;
    }
    .tools {
      width: 100%;
      grid-template-columns: repeat(6, 1fr);
    }
  }
</style>
