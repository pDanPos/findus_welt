<script lang="ts">
  import { COLLARS, HATS, STICKERS, collarColor, unlockedIds } from '../lib/album';
  import { albumState, save, store } from '../lib/store.svelte';
  import { sound } from '../lib/sound';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';

  let { onclose, ondress }: { onclose: () => void; ondress?: () => void } = $props();

  const have = $derived(new Set(unlockedIds(albumState())));
  const stickerCount = $derived(STICKERS.filter((s) => have.has(s.id)).length);
  let info = $state('');

  function wear(kind: 'collar' | 'hat', id: string, hint: string) {
    if (!have.has(id)) {
      info = `Noch verschlossen: ${hint}.`;
      sound.bump();
      return;
    }
    store.outfit = { ...store.outfit, [kind]: id };
    save();
    sound.tap();
    info = '';
    ondress?.();
  }
  const hatEmoji = $derived(HATS.find((h) => h.id === store.outfit.hat)?.emoji ?? '');
</script>

<div class="overlay" role="dialog" aria-label="Album">
  <div class="panel">
    <header>
      <h2>📒 Findus' Album</h2>
      <span class="spacer"></span>
      <span class="pill">{stickerCount} von {STICKERS.length} Stickern</span>
      <button class="round" onclick={onclose} aria-label="Schließen"><Icon name="close" /></button>
    </header>

    <div class="scroll">
      <section class="dress">
        <div class="preview">
          <svg viewBox="-60 -70 120 130" aria-hidden="true">
            <FindusFace happy />
            <path d="M-26 30 Q0 44 26 30" stroke={collarColor(store.outfit.collar)} stroke-width="8" fill="none" stroke-linecap="round" />
            {#if store.outfit.collar === 'collar-glocke'}<path d="M-6 38 h12 l3 10 h-18 Z" fill="#e0b33a" />{:else}<circle cx="0" cy="42" r="5" fill="#ffcc33" />{/if}
          </svg>
          {#if store.outfit.hat !== 'hat-ohne'}<span class="hat">{hatEmoji}</span>{/if}
        </div>
        <div class="wardrobe">
          <h3>Halsbänder</h3>
          <div class="row">
            {#each COLLARS as c}
              <button class="item" class:sel={store.outfit.collar === c.id} class:locked={!have.has(c.id)} onclick={() => wear('collar', c.id, c.hint)} title={c.name}>
                <span class="swatch" style="--c:{c.color}">{#if c.id === 'collar-glocke'}🔔{/if}</span>
                <small>{have.has(c.id) ? c.name : '🔒 ' + c.hint}</small>
              </button>
            {/each}
          </div>
          <h3>Hüte</h3>
          <div class="row">
            {#each HATS as h}
              <button class="item" class:sel={store.outfit.hat === h.id} class:locked={!have.has(h.id)} onclick={() => wear('hat', h.id, h.hint)} title={h.name}>
                <span class="emoji">{h.emoji}</span>
                <small>{have.has(h.id) ? h.name : '🔒 ' + h.hint}</small>
              </button>
            {/each}
          </div>
          {#if info}<p class="info">{info}</p>{/if}
        </div>
      </section>

      <h3>Sticker</h3>
      <section class="stickers">
        {#each STICKERS as s}
          <div class="sticker" class:locked={!have.has(s.id)}>
            <span class="emoji">{s.emoji}</span>
            <b>{s.name}</b>
            <small>{have.has(s.id) ? 'Geschafft!' : s.hint}</small>
          </div>
        {/each}
      </section>
      <p class="stats">🦴 {store.total} Rätsel und Spiele · 👨‍🌾 {store.helped} Aufgaben für den Bauern · 💡 {store.sparks} × Funkis Lichter gefunden</p>
    </div>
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
    width: min(980px, 100%);
    height: 100%;
    max-height: 860px;
    background: linear-gradient(#5b3d1f, #7a5530);
    border-radius: 26px;
    border: 4px solid #ffd23f;
    display: flex;
    flex-direction: column;
    padding: 14px;
    gap: 10px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  h2 {
    margin: 0;
    font-size: 24px;
  }
  h3 {
    margin: 10px 0 6px;
    font-size: 15px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.85;
  }
  .spacer {
    flex: 1;
  }
  .round {
    width: 50px;
    height: 50px;
    padding: 11px;
  }
  .scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-right: 4px;
  }
  .dress {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    background: rgba(0, 0, 0, 0.2);
    border-radius: 20px;
    padding: 12px;
  }
  .preview {
    position: relative;
    width: 150px;
    flex: none;
    background: #7cc35a;
    border-radius: 20px;
    padding: 8px;
  }
  .preview .hat {
    position: absolute;
    left: 50%;
    top: -6px;
    transform: translateX(-50%);
    font-size: 46px;
  }
  .wardrobe {
    flex: 1;
    min-width: 0;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .item {
    width: 96px;
    border-radius: 16px;
    border: 3px solid transparent;
    background: rgba(255, 255, 255, 0.12);
    padding: 8px 4px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .item small {
    font-size: 12px;
    font-weight: 700;
    line-height: 1.2;
    text-align: center;
  }
  .item.sel {
    border-color: #ffd23f;
    background: rgba(255, 210, 63, 0.25);
  }
  .item.locked {
    opacity: 0.55;
  }
  .swatch {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--c);
    border: 4px solid rgba(255, 255, 255, 0.7);
    display: grid;
    place-items: center;
    font-size: 20px;
  }
  .emoji {
    font-size: 36px;
    line-height: 44px;
  }
  .info {
    margin: 8px 0 0;
    font-weight: 700;
    color: #ffe27a;
  }
  .stickers {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 10px;
  }
  .sticker {
    background: #fff8e6;
    color: var(--ink);
    border-radius: 18px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 2px;
    box-shadow: 0 4px 0 rgba(0, 0, 0, 0.2);
    transform: rotate(-1deg);
  }
  .sticker:nth-child(2n) {
    transform: rotate(1.5deg);
  }
  .sticker small {
    font-size: 12px;
    opacity: 0.75;
  }
  .sticker.locked {
    background: rgba(255, 255, 255, 0.15);
    color: #fff;
    box-shadow: none;
  }
  .sticker.locked .emoji {
    filter: grayscale(1) brightness(0.4);
  }
  .stats {
    font-weight: 700;
    opacity: 0.9;
  }
  @media (max-width: 600px) {
    .dress {
      flex-direction: column;
      align-items: center;
    }
  }
</style>
