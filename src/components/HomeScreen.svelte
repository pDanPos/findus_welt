<script lang="ts">
  import { ALL_LEVELS } from '../engine/levels';
  import { deleteWorld, putWorld, schoolWin, store } from '../lib/store.svelte';
  import { STAGES, stageFor, type SchoolKind } from '../engine/school';
  import SchoolGame from './SchoolGame.svelte';
  import ParentArea from './ParentArea.svelte';
  import { createWorld, sampleWorld, type SizeName } from '../world/world';
  import ElementIcon from './ElementIcon.svelte';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';
  import type { ElementId } from '../world/elements';
  import Album from './Album.svelte';
  import ShareDialog from './ShareDialog.svelte';
  import ReceiveDialog from './ReceiveDialog.svelte';
  import type { WorldMap } from '../world/world';

  let { onedit, onwalk }: { onedit: (id: string) => void; onwalk: (id: string) => void } = $props();

  let solved = $derived(ALL_LEVELS.filter((l) => store.stars[l.id]).length);
  let confirmDelete: string | null = $state(null);
  let choosing = $state(false);
  let album = $state(false);
  let sharing: WorldMap | null = $state(null);
  let receiving = $state(false);
  let schoolMenu = $state(false);
  let parents = $state(false);
  let school: SchoolKind | null = $state(null);
  /** Nach jeder Runde neu mischen */
  let schoolRun = $state(0);

  function create(size: SizeName) {
    const w = createWorld(`Welt ${store.worlds.length + 1}`, size);
    putWorld(w);
    choosing = false;
    onedit(w.id);
  }

  function restoreSample() {
    putWorld({ ...sampleWorld(), id: `beispiel-${Date.now().toString(36)}` });
  }
</script>

<main>
  <header>
    <svg viewBox="-55 -45 110 90" class="logo" aria-hidden="true"><FindusFace happy /></svg>
    <div>
      <h1>Findus Welt</h1>
      <p>Bau deine Welt und lauf mit Findus hindurch. Jedes <b class="q">?</b> ist ein Rätsel!</p>
    </div>
    <button class="pill albumbtn" onclick={() => (schoolMenu = true)}>📚 Lesen & Rechnen</button>
    <button class="pill albumbtn" onclick={() => (album = true)}>📒 Album</button>
    <button class="pill albumbtn" onclick={() => (parents = true)}>👪 Eltern</button>
    <button class="pill albumbtn" onclick={() => (receiving = true)}>📥 Welt empfangen</button>
    <span class="pill progress" title="Gelöste Rätsel">
      🦴 {store.total} {store.total === 1 ? 'Rätsel' : 'Rätsel'} gelöst
      {#if solved < ALL_LEVELS.length}<small>({solved} von {ALL_LEVELS.length} verschiedenen)</small>{:else}<small>(alle {ALL_LEVELS.length} geschafft!)</small>{/if}
    </span>
  </header>

  <section class="worlds">
    <button class="tile new" onclick={() => (choosing = true)}>
      <span class="plus"><Icon name="plus" /></span>
      <span>Neue Welt bauen</span>
    </button>
    {#each store.worlds as w (w.id)}
      <article class="tile">
        <svg viewBox="0 0 {w.rows[0].length * 10} {w.rows.length * 10}" class="mini" aria-hidden="true">
          <rect width="100%" height="100%" fill="#7cc35a" />
          {#each w.rows as row, y}
            {#each row.split('') as c, x}
              {#if c !== '.'}
                <g transform="translate({x * 10 + 5} {y * 10 + 5}) scale(0.1)"><ElementIcon id={c as ElementId} /></g>
              {/if}
            {/each}
          {/each}
          <g transform="translate({w.start.x * 10 + 5} {w.start.y * 10 + 5}) scale(0.11)"><FindusFace /></g>
        </svg>
        <h2>{w.name}</h2>
        <div class="actions">
          <button class="go small" onclick={() => onwalk(w.id)}><span class="ic"><Icon name="walk" /></span>Spielen</button>
          <button class="round" onclick={() => onedit(w.id)} aria-label="Bauen"><Icon name="hammer" /></button>
          <button class="round" onclick={() => (sharing = w)} aria-label="Teilen"><Icon name="share" /></button>
          {#if confirmDelete === w.id}
            <button class="round danger" onclick={() => { deleteWorld(w.id); confirmDelete = null; }} aria-label="Wirklich löschen"><Icon name="check" /></button>
          {:else}
            <button class="round" onclick={() => (confirmDelete = w.id)} aria-label="Löschen"><Icon name="trash" /></button>
          {/if}
        </div>
        {#if confirmDelete === w.id}
          <p class="warn">Nochmal auf den Haken tippen, dann ist die Welt weg.</p>
        {/if}
      </article>
    {/each}
  </section>
  <button class="link" onclick={restoreSample}>Neue Beispielwelt „Findus’ Dorf“ holen</button>

  {#if choosing}
    <div class="dialog" role="dialog" aria-label="Wie groß soll die Welt werden?">
      <div class="box">
        <h2>Wie groß soll deine Welt werden?</h2>
        <div class="sizes">
          <button onclick={() => create('klein')}><b>Klein</b><span>12 × 9 Felder</span></button>
          <button onclick={() => create('mittel')}><b>Mittel</b><span>16 × 12 Felder</span></button>
          <button onclick={() => create('gross')}><b>Groß</b><span>24 × 16 Felder</span></button>
        </div>
        <button class="link" onclick={() => (choosing = false)}>Abbrechen</button>
      </div>
    </div>
  {/if}
  {#if schoolMenu}
    <div class="dialog" role="dialog" aria-label="Lesen und Rechnen">
      <div class="box">
        <h2>Was möchtest du üben?</h2>
        <div class="sizes">
          {#each [['lesen', '📖 Lesen'], ['vorlesen', '🗣️ Vorlesen'], ['rechnen', '🔢 Rechnen']] as [k, name]}
            {@const kind = k as SchoolKind}
            <button onclick={() => { school = kind; schoolMenu = false; schoolRun++; }}>
              <b>{name}</b><span>Stufe {stageFor(store.school[kind], kind) + 1} von {STAGES[kind].length}: {STAGES[kind][stageFor(store.school[kind], kind)]}</span>
            </button>
          {/each}
        </div>
        <p class="note">Lesen und Rechnen kommen auch beim Spielen: jedes dritte <b class="q">?</b> ist eine Lese-, Vorlese- oder Rechenrunde. Beim Vorlesen hört ein Erwachsener zu und tippt auf „Richtig“.</p>
        <button class="link" onclick={() => (schoolMenu = false)}>Schließen</button>
      </div>
    </div>
  {/if}
  {#if school}
    {#key schoolRun}
      <SchoolGame kind={school} wins={store.school[school]} letters={store.letters} doneLabel="Fertig" ondone={(stars) => { schoolWin(school!, stars); school = null; schoolMenu = true; }} />
    {/key}
  {/if}
  {#if album}<Album onclose={() => (album = false)} />{/if}
  {#if parents}<ParentArea onclose={() => (parents = false)} />{/if}
  {#if sharing}<ShareDialog world={sharing} onclose={() => (sharing = null)} />{/if}
  {#if receiving}<ReceiveDialog onclose={() => (receiving = false)} onopen={(id) => { receiving = false; onwalk(id); }} />{/if}
</main>

<style>
  .albumbtn {
    border: 0;
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }
  main {
    height: 100%;
    overflow-y: auto;
    padding: var(--top) 24px 40px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 18px;
    flex-wrap: wrap;
    margin-bottom: 22px;
  }
  .logo {
    width: 96px;
    flex: none;
  }
  h1 {
    margin: 0;
    font-size: clamp(30px, 5vw, 46px);
  }
  header p {
    margin: 4px 0 0;
    font-size: 18px;
    opacity: 0.9;
  }
  .q {
    display: inline-grid;
    place-items: center;
    width: 1.5em;
    height: 1.5em;
    border-radius: 50%;
    background: var(--sun);
    color: #5a3a00;
  }
  .progress {
    margin-left: auto;
    font-size: 18px;
  }
  .worlds {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 18px;
  }
  .tile {
    background: rgba(0, 0, 0, 0.22);
    border-radius: 22px;
    padding: 14px;
    border: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .tile h2 {
    margin: 0;
    font-size: 20px;
  }
  .mini {
    width: 100%;
    border-radius: 12px;
    display: block;
  }
  .new {
    align-items: center;
    justify-content: center;
    min-height: 220px;
    font-size: 20px;
    font-weight: 700;
    border: 4px dashed rgba(255, 255, 255, 0.4);
    background: rgba(255, 255, 255, 0.06);
  }
  .plus {
    width: 64px;
  }
  .actions {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .go.small {
    font-size: 18px;
    padding: 8px 18px 8px 12px;
    margin-right: auto;
  }
  .danger {
    background: #e74c3c;
  }
  .warn {
    margin: 0;
    font-size: 15px;
    color: #ffd0c8;
  }
  .link {
    background: none;
    border: 0;
    text-decoration: underline;
    opacity: 0.85;
    margin-top: 20px;
    font-size: 16px;
  }
  .dialog {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.55);
    display: grid;
    place-items: center;
    padding: 16px;
    z-index: 10;
  }
  .box {
    background: #2f6b3a;
    border-radius: 24px;
    padding: 24px;
    max-width: 640px;
    width: 100%;
    text-align: center;
  }
  .sizes {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin: 18px 0 6px;
  }
  .sizes button {
    border: 0;
    border-radius: 18px;
    background: #4f9a63;
    padding: 20px 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 22px;
  }
  .note {
    font-size: 15px;
    opacity: 0.85;
  }
  .sizes span {
    font-size: 15px;
    opacity: 0.85;
  }
</style>
