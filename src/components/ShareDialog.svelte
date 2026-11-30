<script lang="ts">
  import qrcode from 'qrcode-generator';
  import { shareLink } from '../world/share';
  import type { WorldMap } from '../world/world';
  import Icon from './Icon.svelte';
  import MiniMap from './MiniMap.svelte';

  let { world, onclose }: { world: WorldMap; onclose: () => void } = $props();

  const link = $derived(shareLink(world));
  // QR-Code als SVG-Pfad (ein Quadrat pro dunklem Modul)
  const qr = $derived.by(() => {
    const q = qrcode(0, 'L');
    q.addData(link);
    q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { n, d };
  });
  let copied = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      copied = false;
    }
  }
  async function share() {
    try {
      await navigator.share({ title: `Findus Welt: ${world.name}`, text: `Lauf mit Findus durch meine Welt „${world.name}“!`, url: link });
    } catch {
      // abgebrochen
    }
  }
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;
</script>

<div class="overlay" role="dialog" aria-label="Welt teilen">
  <div class="panel">
    <header>
      <h2>Welt teilen: {world.name}</h2>
      <span class="spacer"></span>
      <button class="round" onclick={onclose} aria-label="Schließen"><Icon name="close" /></button>
    </header>
    <div class="body">
      <svg viewBox="-4 -4 {qr.n + 8} {qr.n + 8}" class="qr" role="img" aria-label="QR-Code für diese Welt">
        <rect x="-4" y="-4" width={qr.n + 8} height={qr.n + 8} fill="#fff" />
        <path d={qr.d} fill="#1d1b1c" shape-rendering="crispEdges" />
      </svg>
      <div class="side">
        <div class="preview"><MiniMap {world} /></div>
        <p>Das andere iPad scannt den Code mit der Kamera. Dann öffnet sich Findus Welt mit dieser Welt.</p>
        <p class="small">Ist Findus Welt dort als App auf dem Home-Bildschirm? Dann den Link schicken, kopieren und in der App unter „Welt empfangen“ einfügen.</p>
        <div class="buttons">
          {#if canShare}<button class="go" onclick={share}>Teilen …</button>{/if}
          <button class="go alt" onclick={copy}>{copied ? 'Kopiert!' : 'Link kopieren'}</button>
        </div>
      </div>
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
    width: min(860px, 100%);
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
  h2 {
    margin: 0;
    font-size: 22px;
  }
  .spacer {
    flex: 1;
  }
  .round {
    width: 50px;
    height: 50px;
    padding: 11px;
  }
  .body {
    display: flex;
    gap: 18px;
    align-items: flex-start;
  }
  .qr {
    width: min(360px, 45vw);
    flex: none;
    border-radius: 16px;
  }
  .side {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .preview {
    width: 180px;
  }
  p {
    margin: 0;
    font-weight: 600;
    line-height: 1.35;
  }
  .small {
    font-size: 14px;
    opacity: 0.85;
  }
  .buttons {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  .alt {
    background: #fff;
    color: var(--ink);
  }
  @media (max-aspect-ratio: 1/1) {
    .body {
      flex-direction: column;
      align-items: center;
    }
    .qr {
      width: min(360px, 80vw);
    }
  }
</style>
