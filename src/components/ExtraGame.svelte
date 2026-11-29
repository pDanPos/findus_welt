<script lang="ts">
  import { onMount } from 'svelte';
  import { ANIMAL_NAMES, makeCount, makeMemory, makeTracks, shuffle, starsFor, type ExtraKind, type Thing, type TrackAnimal } from '../engine/extra';
  import { sound } from '../lib/sound';
  import { say } from '../lib/speech';
  import ElementIcon from './ElementIcon.svelte';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';

  let { kind, level, ondone }: { kind: ExtraKind; level: number; ondone: (stars: number) => void } = $props();

  const TITLES: Record<ExtraKind, { name: string; color: string; intro: string }> = {
    memory: { name: 'Memory', color: '#8e5bd6', intro: 'Memory! Dreh immer zwei Karten um und finde die Paare.' },
    tracks: { name: 'Spuren lesen', color: '#a0703c', intro: 'Hier ist jemand gelaufen. Wessen Spur ist das?' },
    count: { name: 'Zählen', color: '#2f8fb0', intro: '' },
  };
  // svelte-ignore state_referenced_locally
  const title = TITLES[kind];
  let mistakes = $state(0);
  let won = $state(false);
  let message = $state('');
  const stars = $derived(starsFor(mistakes, kind === 'memory' ? 2 : 0));
  const rnd = Math.random;

  function tell(t: string) {
    message = t;
    say(t);
  }
  function finish(t: string) {
    won = true;
    sound.win();
    tell(t);
  }

  // --- Memory ---
  // svelte-ignore state_referenced_locally
  const cards: Thing[] = kind === 'memory' ? makeMemory(level, rnd) : [];
  let open: number[] = $state([]);
  let found: number[] = $state([]);
  let lock = false;
  function flip(i: number) {
    if (lock || won || open.includes(i) || found.includes(i)) return;
    sound.tap();
    open = [...open, i];
    if (open.length < 2) return;
    const [a, b] = open;
    if (cards[a] === cards[b]) {
      found = [...found, a, b];
      open = [];
      sound.dig();
      if (found.length === cards.length) finish('Alle Paare gefunden!');
    } else {
      mistakes++;
      lock = true;
      setTimeout(() => {
        open = [];
        lock = false;
      }, 900);
    }
  }

  // --- Spuren ---
  // svelte-ignore state_referenced_locally
  const tracks = kind === 'tracks' ? makeTracks(level, rnd) : [];
  let round = $state(0);
  let wrong: string[] = $state([]);
  const TRACK_NAMES: Record<TrackAnimal, string> = { C: 'der Kuh', O: 'des Schafs', J: 'des Huhns', X: 'der Ente', dog: 'von Findus' };
  function pickTrack(a: TrackAnimal) {
    if (won) return;
    const r = tracks[round];
    if (a !== r.animal) {
      mistakes++;
      wrong = [...wrong, a];
      sound.bump();
      tell('Hmm, schau dir die Abdrücke nochmal genau an.');
      return;
    }
    sound.dig();
    wrong = [];
    if (round + 1 >= tracks.length) finish(`Richtig, das war die Spur ${TRACK_NAMES[a]}! Du bist ein echter Spurenleser.`);
    else {
      round++;
      tell(`Richtig, die Spur ${TRACK_NAMES[a]}! Und diese hier?`);
    }
  }
  // Abdrücke einer Spur: abwechselnd links und rechts entlang einer Kurve
  const prints = Array.from({ length: 7 }, (_, k) => {
    const x = 60 + k * 70;
    const y = 150 + Math.sin(k * 0.8) * 40 + (k % 2 ? 18 : -18);
    const angle = 90 + Math.cos(k * 0.8) * 25;
    return { x, y, angle };
  });

  // --- Zählen ---
  // svelte-ignore state_referenced_locally
  const counts = kind === 'count' ? makeCount(level, rnd) : [];
  let showPlus = $state(false);
  const spots = $derived.by(() => {
    if (kind !== 'count') return [];
    const r = counts[round];
    // Raster mit kleinem Versatz, damit sich nichts überdeckt
    const cells = shuffle(
      Array.from({ length: 40 }, (_, k) => ({ x: 40 + (k % 10) * 56, y: 50 + Math.floor(k / 10) * 70 })),
      rnd,
    );
    return r.things.map((t, k) => ({ ...t, x: cells[k].x + (rnd() - 0.5) * 16, y: cells[k].y + (rnd() - 0.5) * 16 }));
  });
  function askCount() {
    const r = counts[round];
    showPlus = !r.plus;
    tell(r.question);
    if (r.plus) setTimeout(() => (showPlus = true), 1800);
  }
  function pickCount(n: number) {
    if (won) return;
    const r = counts[round];
    if (n !== r.answer) {
      mistakes++;
      wrong = [...wrong, String(n)];
      sound.bump();
      tell('Zähl nochmal ganz langsam, Tier für Tier.');
      return;
    }
    sound.dig();
    wrong = [];
    if (round + 1 >= counts.length) finish(`Genau, ${r.answer}! Super gezählt.`);
    else {
      round++;
      askCount();
    }
  }

  onMount(() => {
    if (kind === 'count') askCount();
    else tell(title.intro);
  });
</script>

{#snippet track(a: TrackAnimal)}
  {#if a === 'C'}
    <path d="M-3 -16 Q-14 -14 -13 2 Q-12 14 -3 14 Z M3 -16 Q14 -14 13 2 Q12 14 3 14 Z" fill="#5d4330" />
  {:else if a === 'O'}
    <path d="M-2 -13 L-8 2 Q-8 10 -2 10 Z M2 -13 L8 2 Q8 10 2 10 Z" fill="#5d4330" />
  {:else if a === 'J'}
    <path d="M0 14 V-4 M0 -4 L-12 -16 M0 -4 V-20 M0 -4 L12 -16 M0 14 V20" stroke="#5d4330" stroke-width="3.5" stroke-linecap="round" fill="none" />
  {:else if a === 'X'}
    <path d="M0 14 L-15 -14 Q0 -8 15 -14 Z" fill="#5d4330" />
    <path d="M0 14 L-15 -14 M0 14 V-12 M0 14 L15 -14" stroke="#3e2c20" stroke-width="2" />
  {:else}
    <ellipse cx="0" cy="6" rx="9" ry="8" fill="#5d4330" />
    {#each [[-11, -7], [-4, -13], [4, -13], [11, -7]] as [x, y]}<ellipse cx={x} cy={y} rx="3.6" ry="4.6" fill="#5d4330" />{/each}
  {/if}
{/snippet}

{#snippet animal(a: TrackAnimal | Thing)}
  {#if a === 'dog'}<FindusFace />{:else}<ElementIcon id={a} />{/if}
{/snippet}

<div class="overlay" role="dialog" aria-label={title.name}>
  <div class="panel" style="--tier:{title.color}">
    <header>
      <span class="badge">{title.name}</span>
      {#if kind !== 'memory'}<span class="count">Runde {Math.min(round + 1, 3)} von 3</span>{/if}
      <span class="spacer"></span>
      <button class="round" onclick={() => say(message)} aria-label="Nochmal hören"><Icon name="speaker" /></button>
      <button class="later" onclick={() => ondone(0)}>Später</button>
    </header>

    <div class="speech">
      <svg viewBox="-55 -45 110 90" class="face" aria-hidden="true"><FindusFace happy={won} /></svg>
      <p>{message}</p>
    </div>

    <div class="main">
      {#if kind === 'memory'}
        <div class="memory" style="--cols:{cards.length > 10 ? 4 : 4}">
          {#each cards as c, i}
            <button class="mcard" class:up={open.includes(i) || found.includes(i)} class:found={found.includes(i)} onclick={() => flip(i)} aria-label="Karte {i + 1}">
              {#if open.includes(i) || found.includes(i)}
                <svg viewBox="-50 -50 100 100" aria-hidden="true"><rect x="-50" y="-50" width="100" height="100" rx="14" fill="#7cc35a" />{@render animal(c)}</svg>
              {:else}
                <span class="back">🐾</span>
              {/if}
            </button>
          {/each}
        </div>
      {:else if kind === 'tracks'}
        {@const r = tracks[round]}
        <div class="column">
          <svg viewBox="0 0 600 300" class="field" aria-hidden="true">
            <rect width="600" height="300" rx="22" fill="#e9dcc0" />
            <path d="M0 230 Q150 200 300 240 T600 220 V300 H0 Z" fill="#dccca8" />
            {#each prints as p}
              <g transform="translate({p.x} {p.y}) rotate({p.angle})">{@render track(r.animal)}</g>
            {/each}
            <g transform="translate(560 150)"><circle r="50" fill="#3e8e41" /><circle cx="-22" cy="-20" r="30" fill="#4caf50" /><circle cx="18" cy="24" r="32" fill="#43a047" /></g>
          </svg>
          <div class="choices">
            {#each r.options as a}
              <button class="choice" class:wrong={wrong.includes(a)} disabled={wrong.includes(a) || won} onclick={() => pickTrack(a)} aria-label={a}>
                <svg viewBox="-55 -50 110 100" aria-hidden="true">{@render animal(a)}</svg>
              </button>
            {/each}
          </div>
        </div>
      {:else}
        {@const r = counts[round]}
        <div class="column">
          <svg viewBox="0 0 600 340" class="field" aria-hidden="true">
            <rect width="600" height="340" rx="22" fill="#7cc35a" />
            {#each spots as s}
              {#if s.group === 0 || showPlus}
                <g class:arrive={s.group === 1} transform="translate({s.x} {s.y}) scale(0.48)"><ElementIcon id={s.kind} /></g>
              {/if}
            {/each}
          </svg>
          <div class="choices">
            {#each r.options as n}
              <button class="choice num" class:wrong={wrong.includes(String(n))} disabled={wrong.includes(String(n)) || won} onclick={() => pickCount(n)}>{n}</button>
            {/each}
          </div>
          <p class="sr">{ANIMAL_NAMES[r.ask][1]}</p>
        </div>
      {/if}
    </div>

    {#if won}
      <div class="win">
        <div class="stars">
          {#each [1, 2, 3] as s}<span class:got={s <= stars}>★</span>{/each}
        </div>
        <p>{message}</p>
        <button class="go" onclick={() => ondone(stars)}><span class="ic"><Icon name="walk" /></span>Weiterlaufen</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(10, 25, 12, 0.55);
    display: grid;
    place-items: center;
    padding: calc(var(--top) - 4px) 12px var(--bottom);
    z-index: 20;
  }
  .panel {
    position: relative;
    width: min(980px, 100%);
    height: 100%;
    max-height: 820px;
    background: linear-gradient(#244a2b, #2f6b3a);
    border-radius: 26px;
    border: 4px solid var(--tier);
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
    display: flex;
    flex-direction: column;
    padding: 14px;
    gap: 10px;
    overflow: hidden;
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .badge {
    background: var(--tier);
    border-radius: 999px;
    padding: 6px 14px;
    font-weight: 800;
  }
  .count {
    opacity: 0.85;
    font-weight: 700;
  }
  .spacer {
    flex: 1;
  }
  .round {
    width: 50px;
    height: 50px;
    padding: 11px;
  }
  .later {
    border: 0;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.3);
    padding: 12px 18px;
    font-weight: 700;
  }
  .speech {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .face {
    width: 64px;
    flex: none;
  }
  .speech p {
    margin: 0;
    background: #fff;
    color: var(--ink);
    border-radius: 18px;
    padding: 10px 16px;
    font-size: clamp(15px, 1.8vw, 20px);
    font-weight: 600;
    flex: 1;
  }
  .main {
    flex: 1;
    min-height: 0;
    display: grid;
    place-items: center;
  }
  .memory {
    display: grid;
    grid-template-columns: repeat(var(--cols), 1fr);
    gap: 12px;
    width: min(100%, 64vh);
  }
  .mcard {
    aspect-ratio: 1;
    border-radius: 16px;
    border: 0;
    padding: 0;
    background: #f6f3ee;
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.25);
    display: grid;
    place-items: center;
    transition: transform 0.15s;
  }
  .mcard .back {
    font-size: 34px;
  }
  .mcard.up {
    background: #fff;
  }
  .mcard svg {
    width: 92%;
    height: 92%;
  }
  .mcard.found {
    opacity: 0.75;
    transform: scale(0.94);
    outline: 4px solid #ffd23f;
  }
  .column {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
  }
  .field {
    width: min(100%, 92vh);
    max-height: 60%;
  }
  .choices {
    display: flex;
    gap: 16px;
    justify-content: center;
  }
  .choice {
    width: 104px;
    height: 104px;
    border-radius: 22px;
    border: 4px solid #fff;
    background: #7cc35a;
    padding: 6px;
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.25);
  }
  .choice svg {
    width: 100%;
    height: 100%;
  }
  .choice.num {
    background: #fff;
    color: var(--ink);
    font-size: 44px;
    font-weight: 800;
  }
  .choice.wrong {
    opacity: 0.35;
    border-color: #ff6b6b;
  }
  .arrive {
    animation: arrive 0.6s ease-out;
  }
  @keyframes arrive {
    from {
      opacity: 0;
    }
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
  .win {
    position: absolute;
    inset: 0;
    background: rgba(20, 50, 25, 0.88);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    text-align: center;
    padding: 20px;
  }
  .win p {
    font-size: 22px;
    font-weight: 700;
    max-width: 560px;
  }
  .stars span {
    font-size: 64px;
    color: rgba(255, 255, 255, 0.25);
  }
  .stars span.got {
    color: #ffd23f;
  }
</style>
