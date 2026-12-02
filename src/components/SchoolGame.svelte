<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { starsFor } from '../engine/extra';
  import { makeSchool, stageFor, STAGES, STAGE_COUNT, type SchoolKind, type SchoolRound } from '../engine/school';
  import { sound } from '../lib/sound';
  import { say } from '../lib/speech';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';

  let {
    kind,
    wins,
    doneLabel = 'Weiterlaufen',
    ondone,
  }: { kind: SchoolKind; wins: number; doneLabel?: string; ondone: (stars: number) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = makeSchool(kind, wins, Math.random);
  // svelte-ignore state_referenced_locally
  const title = kind === 'lesen' ? { name: '📖 Lesen', color: '#d9822b' } : { name: '🔢 Rechnen', color: '#2f8fb0' };
  // svelte-ignore state_referenced_locally
  const stageName = STAGES[kind][game.stage];

  let round = $state(0);
  let mistakes = $state(0);
  let tries = 0;
  let wrong: string[] = $state([]);
  let right = $state('');
  let won = $state(false);
  let message = $state('');
  let timer: ReturnType<typeof setTimeout>;
  const stars = $derived(starsFor(mistakes));
  const r: SchoolRound = $derived(game.rounds[round]);

  function tell(t: string) {
    message = t;
    say(t);
  }

  function choose(id: string) {
    if (won || right || wrong.includes(id)) return;
    sound.tap();
    if (id !== r.answer) {
      mistakes++;
      tries++;
      wrong = [...wrong, id];
      sound.bump();
      tell(tries >= 2 ? r.hint : kind === 'lesen' ? 'Hmm, schau nochmal genau hin.' : 'Hmm, rechne nochmal nach.');
      return;
    }
    right = id;
    sound.dig();
    tell(r.praise);
    timer = setTimeout(next, 2200);
  }

  function next() {
    if (round + 1 >= game.rounds.length) {
      won = true;
      sound.win();
      tell(kind === 'lesen' ? 'Toll gelesen! Findus ist stolz auf dich.' : 'Toll gerechnet! Findus ist stolz auf dich.');
      return;
    }
    round++;
    tries = 0;
    wrong = [];
    right = '';
    tell(game.rounds[round].say);
  }

  onMount(() => tell(game.rounds[0].say));
  onDestroy(() => clearTimeout(timer));

  // Zehner- und Zwanzigerfeld: 5 Punkte pro Reihe, Zehner untereinander
  function dots(n: number, of: number) {
    return Array.from({ length: of }, (_, k) => {
      const ten = Math.floor(k / 10);
      const row = Math.floor((k % 10) / 5);
      const col = k % 5;
      return { x: 70 + col * 92, y: 50 + ten * 210 + row * 92, on: k < n };
    });
  }
</script>

<div class="overlay" role="dialog" aria-label={title.name}>
  <div class="panel" style="--tier:{title.color}">
    <header>
      <span class="badge">{title.name}</span>
      <span class="count">Stufe {game.stage + 1} von {STAGE_COUNT}: {stageName} · Aufgabe {round + 1} von {game.rounds.length}</span>
      <span class="spacer"></span>
      <button class="round" onclick={() => say(message)} aria-label="Nochmal hören"><Icon name="speaker" /></button>
      <button class="later" onclick={() => ondone(0)}>Später</button>
    </header>

    <div class="speech">
      <svg viewBox="-55 -45 110 90" class="face" aria-hidden="true"><FindusFace happy={won || !!right} /></svg>
      <p>{message}</p>
    </div>

    <div class="main">
      {#key round}
        <div class="column">
          <div class="field">
            {#if r.show.kind === 'picture'}
              <div class="pic">{r.show.emoji}</div>
              {#if r.show.parts}
                <div class="sylls">
                  {#each r.show.parts as p}
                    <span class="syl" class:gap={p === null} class:filled={p === null && !!right}>{p ?? (right ? r.answer : '?')}</span>
                  {/each}
                </div>
              {/if}
            {:else if r.show.kind === 'word'}
              <div class="word">{r.show.text}</div>
            {:else if r.show.kind === 'sentence'}
              <div class="sentence">{r.show.text}</div>
            {:else if r.show.kind === 'dots'}
              <svg viewBox="0 0 500 {r.show.of === 10 ? 240 : 450}" class="dots" aria-hidden="true">
                {#each [0, 1].slice(0, r.show.of / 10) as t}
                  <rect x="20" y={8 + t * 210} width="460" height="185" rx="16" fill="#fff" stroke="#c9b28a" stroke-width="5" />
                  <line x1="20" x2="480" y1={100 + t * 210} y2={100 + t * 210} stroke="#c9b28a" stroke-width="4" />
                {/each}
                {#each dots(r.show.n, r.show.of) as d}
                  <circle cx={d.x + 4} cy={d.y + 6} r="34" fill={d.on ? '#e0473f' : '#efe6d6'} stroke={d.on ? '#a62d27' : 'none'} stroke-width="4" />
                {/each}
              </svg>
            {:else if r.show.kind === 'pics'}
              {@const s = r.show}
              <div class="pics">
                <div class="group">
                  {#each Array(s.a) as _, k}
                    <span class="item" class:gone={s.op === '-' && k >= s.a - s.b}><span class="e">{s.emoji}</span></span>
                  {/each}
                </div>
                {#if s.op === '+'}
                  <span class="op">+</span>
                  <div class="group">
                    {#each Array(s.b) as _}<span class="item">{s.emoji}</span>{/each}
                  </div>
                {/if}
              </div>
              <div class="term small">{s.a} {s.op === '-' ? '−' : '+'} {s.b} = {right ? r.answer : '?'}</div>
            {:else if r.show.kind === 'term'}
              <div class="term">{right ? r.show.text.replace('?', r.answer) : r.show.text}</div>
            {:else if r.show.kind === 'row'}
              <div class="row">
                {#each r.show.nums as n}
                  <span class="box" class:gap={n === null}>{n ?? (right ? r.answer : '?')}</span>
                {/each}
              </div>
            {/if}
          </div>
          <div class="choices" class:wide={r.options.some((o) => (o.label?.length ?? 0) > 3)}>
            {#each r.options as o (o.id)}
              <button
                class="choice"
                class:pic={!!o.emoji && !o.label}
                class:wrong={wrong.includes(o.id)}
                class:right={right === o.id}
                disabled={wrong.includes(o.id) || won}
                onclick={() => choose(o.id)}
                aria-label={o.label ?? o.id}
              >
                {#if o.emoji && o.label}<small>{o.emoji}</small>{/if}
                {#if o.label}<span>{o.label}</span>{:else}<span class="emo">{o.emoji}</span>{/if}
              </button>
            {/each}
          </div>
        </div>
      {/key}
    </div>

    {#if won}
      <div class="win">
        <div class="stars">
          {#each [1, 2, 3] as s}<span class:got={s <= stars}>★</span>{/each}
        </div>
        <p>{message}</p>
        {#if stars >= 2 && stageFor(wins + 1) > game.stage}
          <p class="up">Nächstes Mal kommt Stufe {game.stage + 2}: {STAGES[kind][game.stage + 1]}!</p>
        {/if}
        <button class="go" onclick={() => ondone(stars)}><span class="ic"><Icon name="walk" /></span>{doneLabel}</button>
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
    padding: calc(var(--top) - 4px) 12px var(--bottom, 12px);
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
    white-space: nowrap;
  }
  .count {
    opacity: 0.85;
    font-weight: 700;
    font-size: 15px;
  }
  .spacer {
    flex: 1;
  }
  .round {
    width: 50px;
    height: 50px;
    padding: 11px;
    flex: none;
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
  }
  .column {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 18px;
    min-height: 0;
  }
  .field {
    flex: 1;
    min-height: 0;
    width: 100%;
    background: #fbf6ea;
    color: #2b2b2b;
    border-radius: 22px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 14px;
    overflow: hidden;
  }
  .pic {
    font-size: min(26vh, 170px);
    line-height: 1.1;
  }
  .sylls,
  .row {
    display: flex;
    gap: 10px;
  }
  .syl,
  .box {
    min-width: 1.6em;
    padding: 4px 14px;
    border-radius: 14px;
    background: #fff;
    border: 4px solid #e2d3b5;
    font-size: clamp(34px, 6vh, 56px);
    font-weight: 800;
    text-align: center;
  }
  .syl.gap,
  .box.gap {
    border-style: dashed;
    border-color: var(--tier);
    color: var(--tier);
  }
  .syl.filled {
    border-style: solid;
    background: #e5f6dc;
  }
  .word {
    font-size: clamp(64px, 14vh, 120px);
    font-weight: 800;
    letter-spacing: 0.04em;
  }
  .sentence {
    font-size: clamp(32px, 6.5vh, 58px);
    font-weight: 700;
    text-align: center;
    line-height: 1.3;
    max-width: 18em;
  }
  .dots {
    height: 100%;
    max-height: 100%;
    width: auto;
    max-width: 100%;
  }
  .pics {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .group {
    display: grid;
    grid-template-columns: repeat(5, auto);
    gap: 4px 8px;
    padding: 10px;
    border-radius: 16px;
    background: #fff;
  }
  .item {
    position: relative;
    font-size: clamp(30px, 6vh, 52px);
  }
  .item.gone .e {
    opacity: 0.4;
  }
  .item.gone::after {
    content: '';
    position: absolute;
    left: -2px;
    right: -2px;
    top: 50%;
    height: 6px;
    background: #e0473f;
    border-radius: 3px;
    transform: rotate(-35deg);
  }
  .op {
    font-size: 56px;
    font-weight: 800;
  }
  .term {
    font-size: clamp(56px, 12vh, 110px);
    font-weight: 800;
    letter-spacing: 0.03em;
  }
  .term.small {
    font-size: clamp(30px, 6vh, 52px);
  }
  .choices {
    display: flex;
    gap: 16px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .choice {
    min-width: 112px;
    height: 112px;
    border-radius: 22px;
    border: 4px solid #fff;
    background: #fff;
    color: var(--ink);
    padding: 6px 16px;
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.25);
    font-size: 48px;
    font-weight: 800;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    line-height: 1;
  }
  .choices.wide .choice {
    font-size: 38px;
    min-width: 170px;
  }
  .choice small {
    font-size: 22px;
    margin-bottom: 4px;
  }
  .choice .emo {
    font-size: 64px;
  }
  .choice.wrong {
    opacity: 0.35;
    border-color: #ff6b6b;
  }
  .choice.right {
    border-color: #ffd23f;
    background: #e5f6dc;
    transform: scale(1.06);
  }
  .win {
    position: absolute;
    inset: 0;
    background: rgba(20, 50, 25, 0.9);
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
    margin: 0;
  }
  .win .up {
    color: #ffd23f;
  }
  .stars span {
    font-size: 64px;
    color: rgba(255, 255, 255, 0.25);
  }
  .stars span.got {
    color: #ffd23f;
  }
</style>
