<script lang="ts">
  import { putWorld } from '../lib/store.svelte';
  import { sound } from '../lib/sound';
  import { decodeWorld } from '../world/share';
  import Icon from './Icon.svelte';
  import MiniMap from './MiniMap.svelte';

  let { code = '', onclose, onopen }: { code?: string; onclose: () => void; onopen: (id: string) => void } = $props();

  // svelte-ignore state_referenced_locally
  let text = $state(code);
  const world = $derived(text.trim() ? decodeWorld(text) : null);

  function keep() {
    if (!world) return;
    putWorld(world);
    sound.win();
    onopen(world.id);
  }
</script>

<div class="overlay" role="dialog" aria-label="Welt empfangen">
  <div class="panel">
    <header>
      <h2>Welt empfangen</h2>
      <span class="spacer"></span>
      <button class="round" onclick={onclose} aria-label="Schließen"><Icon name="close" /></button>
    </header>
    {#if !code}
      <p>Füge hier den Link ein, den du bekommen hast:</p>
      <textarea bind:value={text} placeholder="https://…#w=…" rows="3"></textarea>
    {/if}
    {#if world}
      <div class="found">
        <div class="preview"><MiniMap {world} /></div>
        <div>
          <h3>„{world.name}“</h3>
          <p>{world.rows[0].length} × {world.rows.length} Felder{world.puzzles?.length ? ` · ${world.puzzles.length} selbst gebaute Rätsel` : ''}</p>
          <button class="go" onclick={keep}><span class="ic"><Icon name="walk" /></span>Speichern und losspazieren</button>
        </div>
      </div>
    {:else if text.trim()}
      <p class="bad">Dieser Link passt leider nicht. Ist er vollständig?</p>
    {/if}
  </div>
</div>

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
    width: min(720px, 100%);
    max-height: 100%;
    overflow-y: auto;
    background: linear-gradient(#244a2b, #2f6b3a);
    border-radius: 26px;
    border: 4px solid #ffd23f;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  h2,
  h3 {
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
  textarea {
    font: inherit;
    font-size: 16px;
    border-radius: 14px;
    border: 0;
    padding: 10px 12px;
    resize: vertical;
    user-select: text;
    -webkit-user-select: text;
  }
  .found {
    display: flex;
    gap: 16px;
    align-items: center;
  }
  .found > div:last-child {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .preview {
    width: 220px;
    flex: none;
  }
  .bad {
    color: #ffd0d0;
  }
</style>
