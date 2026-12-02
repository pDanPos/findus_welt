<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { flatten, parseLevel, run, slotsUsed, type RunResult } from '../engine/interpreter';
  import { ALL_LEVELS } from '../engine/levels';
  import { tierFor } from '../engine/progression';
  import { genIndex } from '../engine/generator';
  import { PY_ERROR_SAY, PY_NAME, parsePy, pyLineParts } from '../engine/python';
  import { rulesPath, runRules } from '../engine/rules';
  import { pathOf, solve as solvePlain } from '../engine/solver';
  import { LOOP_BODY_MAX, LOOP_MAX, LOOP_MIN, MAGIC_MAX, isLoop, type Block, type Card, type Command, type Dir, type LevelDef, type Loop, type Pad, type Pos, type PyLine, type Ref, type Rule } from '../engine/types';
  import { sound } from '../lib/sound';
  import { store } from '../lib/store.svelte';
  import { hush, say } from '../lib/speech';
  import CardIcon from './CardIcon.svelte';
  import FindusFace from './FindusFace.svelte';
  import Icon from './Icon.svelte';
  import PuzzleBoard from './PuzzleBoard.svelte';

  // Ein Mini-Game: ein Funki-Rätsel, bei dem Findus Knochen ausgräbt.
  let { level, ondone }: { level: LevelDef; ondone: (stars: number) => void } = $props();

  // svelte-ignore state_referenced_locally
  const def = level;
  const lvl = parseLevel(def);
  const mode = def.mode ?? 'plan';
  const tier = tierFor(def.id) ?? { id: 'eigen', name: 'Selbst gebaut', funki: 'eigenes Rätsel', color: '#e67e22', levels: [] };
  const number = genIndex(def.id) ? ALL_LEVELS.length + genIndex(def.id) : ALL_LEVELS.indexOf(def) + 1;
  const hasMagic = def.palette.includes('magic');
  const fixedWhen = (def.rules ?? []).map((r) => r.when !== null);

  let program: Block[] = $state(structuredClone(def.prefilled ?? []));
  let magic: Command[] = $state([...(def.prefilledMagic ?? [])]);
  let rules: Rule[] = $state(structuredClone(def.rules ?? []));
  let lines: PyLine[] = $state(structuredClone(def.prefilledCode ?? []));

  let sel: Ref | null = $state(null);
  let openLoop: number | null = $state(null);
  let boxOpen = $state(false);
  let selLine = $state(-1);
  let selRule = $state((def.rules ?? []).findIndex((r) => !r.then));

  let pos: Pos = $state({ ...lvl.start });
  let dug: number[] = $state([]);
  let running = $state(false);
  let active: Ref | null = $state(null);
  let activeLine = $state(-1);
  let errRef: Ref | null = $state(null);
  let errLine = $state(-1);
  let bump = $state(false);
  let message = $state(def.intro);
  let fails = $state(0);
  let hinted = $state(false);
  let showPath = $state(false);
  let won = $state(false);
  let stars = $state(0);
  let alive = true;

  const used = $derived(mode === 'code' ? lines.length : mode === 'rules' ? rules.filter((r) => r.then).length : slotsUsed(program));

  onMount(() => say(def.intro));
  onDestroy(() => {
    alive = false;
    hush();
  });

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const same = (a: Ref | null, b: Ref) => !!a && a.i === b.i && a.j === b.j;

  function talk(t: string) {
    message = t;
    say(t);
  }

  function reset() {
    pos = { ...lvl.start };
    dug = [];
    errRef = null;
    errLine = -1;
    active = null;
    activeLine = -1;
    bump = false;
  }

  function full() {
    sound.bump();
    talk(mode === 'code' ? 'Mehr Zeilen passen nicht. Geht es auch kürzer?' : 'Der Plan ist voll. Geht es auch kürzer?');
  }

  /* ---------- Karten-Plan (Funki-Welten 1 bis 3) ---------- */
  function tapCard(c: Card) {
    if (running || won) return;
    reset();
    sound.tap();
    if (mode === 'rules') {
      if (c === 'up' || c === 'down' || c === 'left' || c === 'right') {
        if (selRule < 0) selRule = rules.findIndex((r) => !r.then);
        if (selRule < 0) return talk('Tippe zuerst auf einen Pfeil-Platz neben einem Stein.');
        rules[selRule].then = c;
        selRule = rules.findIndex((r) => !r.then);
      }
      return;
    }
    if (mode === 'code') return codeCard(c);

    if (boxOpen) {
      if (c === 'loop' || c === 'magic') return;
      if (magic.length >= MAGIC_MAX) return full();
      magic.push(c);
      return;
    }
    if (sel && c !== 'loop') {
      const { i, j } = sel;
      if (j !== undefined) (program[i] as Loop).body[j] = c;
      else program[i] = c;
      sel = null;
      return;
    }
    sel = null;
    if (used >= def.slots) return full();
    if (openLoop !== null && c !== 'loop') {
      const loop = program[openLoop] as Loop;
      if (loop.body.length >= LOOP_BODY_MAX) {
        openLoop = null;
      } else {
        loop.body.push(c);
        return;
      }
    }
    if (c === 'loop') {
      program.push({ repeat: 2, body: [] });
      openLoop = program.length - 1;
    } else {
      program.push(c);
    }
  }

  function tapBlock(i: number, j?: number) {
    if (running || won) return;
    reset();
    sound.tap();
    boxOpen = false;
    const b = program[i];
    if (isLoop(b) && j === undefined) {
      openLoop = openLoop === i ? null : i;
      sel = same(sel, { i }) ? null : { i };
      return;
    }
    sel = same(sel, { i, j }) ? null : { i, j };
  }

  function cycle(i: number) {
    if (running || won) return;
    reset();
    sound.tap();
    const b = program[i] as Loop;
    b.repeat = b.repeat >= LOOP_MAX ? LOOP_MIN : b.repeat + 1;
  }

  function removeSel() {
    if (!sel) return;
    reset();
    const { i, j } = sel;
    if (j !== undefined) (program[i] as Loop).body.splice(j, 1);
    else {
      program.splice(i, 1);
      if (openLoop === i) openLoop = null;
      else if (openLoop !== null && openLoop > i) openLoop--;
    }
    sel = null;
  }

  function toggleBox() {
    if (running || won) return;
    sound.tap();
    boxOpen = !boxOpen;
    sel = null;
    openLoop = null;
  }

  /* ---------- Python-Zeilen (Funki-Welt 6 und Profi) ---------- */
  function codeCard(c: Card) {
    if (c === 'magic') return;
    const cmd = c === 'loop' ? 'for' : c;
    if (selLine >= 0) {
      const l = lines[selLine];
      lines[selLine] = { cmd, indent: cmd === 'for' ? 0 : l.indent, repeat: cmd === 'for' ? (l.repeat ?? 2) : undefined };
      selLine = -1;
      return;
    }
    if (lines.length >= def.slots) return full();
    const prev = lines.at(-1);
    const indent = cmd !== 'for' && prev && (prev.cmd === 'for' || prev.indent > 0) ? 1 : 0;
    lines.push({ cmd, indent, repeat: cmd === 'for' ? 2 : undefined });
  }

  function tapLine(n: number) {
    if (running || won) return;
    reset();
    sound.tap();
    selLine = selLine === n ? -1 : n;
  }
  function indentLine(n: number) {
    if (running || won) return;
    reset();
    sound.tap();
    lines[n].indent = lines[n].indent ? 0 : 1;
  }
  function countLine(n: number) {
    if (running || won) return;
    reset();
    sound.tap();
    const r = lines[n].repeat ?? 2;
    lines[n].repeat = r >= LOOP_MAX ? LOOP_MIN : r + 1;
  }
  function removeLine() {
    if (selLine < 0) return;
    reset();
    lines.splice(selLine, 1);
    selLine = -1;
  }

  /* ---------- Regeln (Funki-Welt 4) ---------- */
  const PAD_CYCLE: (Pad | null)[] = ['r', 'b', 'y', null];
  const PAD_COLOR = { r: '#ff5d5d', b: '#4aa3ff', y: '#ffd23f' } as const;
  const PAD_NAME = { r: 'rot', b: 'blau', y: 'gelb' } as const;
  function cyclePad(k: number) {
    if (running || won || fixedWhen[k]) return;
    reset();
    sound.tap();
    const cur = PAD_CYCLE.indexOf(rules[k].when);
    rules[k].when = PAD_CYCLE[(cur + 1) % PAD_CYCLE.length];
  }
  function tapRule(k: number) {
    if (running || won) return;
    reset();
    sound.tap();
    if (selRule === k && rules[k].then) {
      rules[k].then = null;
      return;
    }
    selRule = k;
  }

  /* ---------- Hilfe ---------- */
  const solutionPath = $derived.by((): Pos[] | null => {
    if (mode === 'rules') return def.solutionRules ? rulesPath(lvl, def.solutionRules) : null;
    let cmds: Command[] | null = null;
    if (mode === 'code' && def.solutionCode) cmds = flatten(parsePy(def.solutionCode).program).map((s) => s.cmd);
    else if (def.solution) cmds = flatten(def.solution, def.solutionMagic ?? []).map((s) => s.cmd);
    else cmds = solvePlain(lvl);
    return cmds ? pathOf(lvl, cmds) : null;
  });

  function hint() {
    sound.tap();
    hinted = true;
    showPath = true;
    talk('Schau, die gepunktete Spur zeigt dir meinen Weg. Bei jedem Knochen muss ich graben.');
  }

  /* ---------- Start ---------- */
  async function start() {
    if (running || won) return;
    reset();
    sel = null;
    selLine = -1;
    boxOpen = false;
    openLoop = null;
    let res: RunResult;
    let lineOf: ((r: Ref) => number) | null = null;
    if (mode === 'rules') {
      res = runRules(lvl, rules);
    } else if (mode === 'code') {
      if (!lines.length) return talk('Lege zuerst ein paar Wortkarten in den Code.');
      const p = parsePy(lines);
      if (p.error) {
        errLine = p.error.line;
        return fail(PY_ERROR_SAY[p.error.kind]);
      }
      res = run(lvl, p.program);
      lineOf = p.lineOf;
    } else {
      if (!program.length) return talk('Lege zuerst Karten in den Plan, dann drück auf Start.');
      res = run(lvl, program, { magic });
    }

    running = true;
    hush();
    for (const ev of res.events) {
      active = ev.ref;
      activeLine = lineOf ? lineOf(ev.ref) : -1;
      if (ev.kind === 'move') {
        pos = ev.to;
        sound.step();
      } else if (ev.kind === 'light') {
        dug = [...dug, ev.lantern];
        sound.dig();
      } else if (ev.kind === 'fizzle') {
        sound.bump();
      } else if (ev.kind === 'bump') {
        bump = true;
        sound.bump();
      }
      await wait(ev.kind === 'bump' ? 550 : 400);
      if (!alive) return;
    }
    running = false;
    active = null;
    activeLine = -1;

    if (res.outcome === 'success') return win();
    errRef = res.errorRef ?? null;
    if (lineOf && errRef) errLine = lineOf(errRef);
    if (res.outcome === 'bump') fail(mode === 'rules' ? 'Autsch, da komme ich nicht weiter! Welche Regel muss anders sein?' : 'Autsch, da komme ich nicht weiter! Die rote Stelle ist schuld.');
    else if (res.outcome === 'loop') fail('Hilfe, ich laufe im Kreis! Welche Regel fehlt noch?');
    else if (res.events.some((e) => e.kind === 'fizzle')) fail('Da, wo ich gegraben habe, war kein Knochen. Und es liegen noch Knochen vergraben!');
    else fail(dug.length ? 'Ein paar Knochen habe ich, aber nicht alle! Was fehlt noch?' : 'Ich habe noch keinen Knochen ausgegraben. Vergiss die Pfote nicht!');
  }

  function fail(t: string) {
    fails++;
    if (fails >= 2 && !showPath) {
      showPath = true;
      t += ' Ich zeige dir meinen Weg als Spur.';
    }
    talk(t);
  }

  function win() {
    won = true;
    stars = hinted || fails > 2 ? (fails > 3 ? 1 : 2) : fails === 0 ? 3 : 2;
    sound.win();
    talk(stars === 3 ? 'Wuff! Alle Knochen gefunden, beim ersten Versuch!' : 'Wuff! Alle Knochen gefunden. Super gemacht!');
  }

  const isDir = (c: Card): c is Dir => c === 'up' || c === 'down' || c === 'left' || c === 'right';
  const word = (c: Card) => (c === 'loop' ? 'for' : c === 'magic' ? 'zauber()' : PY_NAME[c] + '()');
</script>

<div class="overlay" role="dialog" aria-label="Rätsel">
  <div class="panel" style="--tier:{tier.color}">
    <header>
      <span class="badge">{tier.name} <small>({tier.funki})</small></span>
      <span class="count">{number === 0 ? 'Ein Rätsel aus dieser Welt' : number > ALL_LEVELS.length ? `Neues Rätsel ${number} · schon ${store.total} gelöst` : `Rätsel ${number} von ${ALL_LEVELS.length}`}</span>
      <span class="spacer"></span>
      <button class="round" onclick={hint} disabled={showPath || won} aria-label="Tipp"><Icon name="bulb" /></button>
      <button class="round" onclick={() => say(message, true)} aria-label="Nochmal hören"><Icon name="speaker" /></button>
      <button class="later" onclick={() => ondone(0)}>Später</button>
    </header>

    <div class="speech">
      <svg viewBox="-55 -45 110 90" class="face" aria-hidden="true"><FindusFace happy={won} /></svg>
      <p>{message}</p>
    </div>

    <div class="main">
      <div class="board" style="aspect-ratio:{lvl.width}/{lvl.height}">
        <PuzzleBoard {lvl} {pos} {dug} {bump} happy={won} path={showPath ? solutionPath : null} />
      </div>

      <div class="editor">
        {#if mode === 'plan'}
          {#if hasMagic}
            <div class="box" class:open={boxOpen}>
              <button class="boxhead" onclick={toggleBox}><span class="mini"><CardIcon cmd="magic" /></span>Zauberkiste {boxOpen ? '(offen)' : ''}</button>
              <div class="cards">
                {#each magic as m, k}
                  <button class="card small" class:on={active?.m === k} onclick={() => { if (!running) { magic.splice(k, 1); reset(); } }} aria-label="Aus der Kiste nehmen"><CardIcon cmd={m} /></button>
                {/each}
                {#each { length: MAGIC_MAX - magic.length } as _}
                  <span class="slot small"></span>
                {/each}
              </div>
            </div>
          {/if}
          <div class="plan" aria-label="Plan">
            {#each program as b, i}
              {#if isLoop(b)}
                <div class="loop" class:open={openLoop === i} class:sel={same(sel, { i })} class:err={errRef?.i === i && errRef.j === undefined}>
                  <button class="loophead" onclick={() => tapBlock(i)} aria-label="Wiederhole-Karte"><CardIcon cmd="loop" /></button>
                  <button class="times" onclick={() => cycle(i)} aria-label="Wie oft">{b.repeat}×</button>
                  {#each b.body as s, j}
                    <button class="card" class:on={active?.i === i && active.j === j} class:sel={same(sel, { i, j })} class:err={errRef?.i === i && errRef.j === j} onclick={() => tapBlock(i, j)}><CardIcon cmd={s} /></button>
                  {/each}
                  {#if openLoop === i && b.body.length < LOOP_BODY_MAX}<span class="slot"></span>{/if}
                </div>
              {:else}
                <button class="card" class:on={active?.i === i} class:sel={same(sel, { i })} class:err={errRef?.i === i} onclick={() => tapBlock(i)}><CardIcon cmd={b} /></button>
              {/if}
            {/each}
            {#each { length: Math.max(0, def.slots - used - (openLoop !== null ? 1 : 0)) } as _}
              <span class="slot"></span>
            {/each}
          </div>
          <div class="tools">
            <span class="used">{used} / {def.slots} Karten</span>
            {#if sel}<button class="remove" onclick={removeSel}><Icon name="close" /> Karte weg</button>{/if}
          </div>
        {:else if mode === 'code'}
          <div class="code" aria-label="Code">
            {#each lines as l, n}
              <div class="row" class:on={activeLine === n} class:err={errLine === n} class:sel={selLine === n}>
                <span class="num">{n + 1}</span>
                <button class="indent" onclick={() => indentLine(n)} aria-label="Zeile {n + 1} einrücken">{l.indent ? '⇤' : '⇥'}</button>
                <button class="text" style="padding-left:{0.4 + l.indent * 1.6}em" onclick={() => tapLine(n)}>
                  {#each pyLineParts(l) as p}
                    {#if p.tone === 'num'}
                      <span class="countbtn" role="button" tabindex="-1" onclick={(e) => { e.stopPropagation(); countLine(n); }} onkeydown={() => {}}>{p.text}</span>
                    {:else}
                      <span class="t-{p.tone}">{p.text}</span>
                    {/if}
                  {/each}
                </button>
              </div>
            {/each}
            {#each { length: Math.max(0, def.slots - lines.length) } as _, k}
              <div class="row empty"><span class="num">{lines.length + k + 1}</span></div>
            {/each}
          </div>
          <div class="tools">
            <span class="used">{lines.length} / {def.slots} Zeilen</span>
            {#if selLine >= 0}<button class="remove" onclick={removeLine}><Icon name="close" /> Zeile weg</button>{/if}
          </div>
        {:else}
          <p class="ruleinfo">Ich laufe von allein geradeaus. Auf einem farbigen Stein biege ich ab, wenn es eine Regel dafür gibt.</p>
          <div class="rules">
            {#each rules as r, k}
              <div class="rule" class:err={errRef?.i === k}>
                <span>Wenn</span>
                <button class="pad" class:fixed={fixedWhen[k]} style="--pad:{r.when ? PAD_COLOR[r.when] : 'transparent'}" onclick={() => cyclePad(k)} aria-label="Farbe">
                  {r.when ? PAD_NAME[r.when] : '?'}
                </button>
                <span>dann</span>
                <button class="card" class:sel={selRule === k} onclick={() => tapRule(k)} aria-label="Pfeil">
                  {#if r.then}<CardIcon cmd={r.then} />{:else}<span class="slot inner"></span>{/if}
                </button>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </div>

    <footer>
      <div class="palette">
        {#each def.palette.filter((c) => mode !== 'rules' || isDir(c)) as c}
          {#if mode === 'code'}
            <button class="word {c === 'loop' ? 'w-loop' : c === 'light' ? 'w-light' : 'w-move'}" onclick={() => tapCard(c)}>
              <span class="mini"><CardIcon cmd={c} /></span>{word(c)}
            </button>
          {:else}
            <button class="card" onclick={() => tapCard(c)}><CardIcon cmd={c} /></button>
          {/if}
        {/each}
      </div>
      <button class="go start" onclick={start} disabled={running || won} aria-label="Start"><span class="ic"><Icon name="play" /></span>Start</button>
    </footer>

    {#if won}
      <div class="win">
        <div class="stars">
          {#each [1, 2, 3] as s}<span class:got={s <= stars}>★</span>{/each}
        </div>
        <p>Alle Knochen gefunden!</p>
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
    animation: fade 0.25s;
  }
  .panel {
    --card: 62px;
    position: relative;
    width: min(1180px, 100%);
    height: 100%;
    max-height: 860px;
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
  .badge small {
    font-weight: 600;
    opacity: 0.85;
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
    font-size: clamp(15px, 1.7vw, 19px);
    font-weight: 600;
    line-height: 1.35;
    flex: 1;
  }
  .main {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 14px;
  }
  .board {
    flex: 1.1;
    min-width: 0;
    max-height: 100%;
    align-self: center;
    max-width: 58%;
  }
  .editor {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: rgba(0, 0, 0, 0.22);
    border-radius: 18px;
    padding: 12px;
    overflow-y: auto;
  }
  .card {
    width: var(--card);
    height: var(--card);
    padding: 0;
    border: 0;
    background: none;
    border-radius: 15px;
    flex: none;
    transition: transform 0.1s;
  }
  .card:active {
    transform: scale(0.92);
  }
  .card.small,
  .slot.small {
    width: calc(var(--card) * 0.75);
    height: calc(var(--card) * 0.75);
  }
  .card.on {
    transform: scale(1.12);
    filter: drop-shadow(0 0 8px #ffe27a);
  }
  .card.sel {
    outline: 4px solid #fff;
    outline-offset: 2px;
  }
  .card.err {
    outline: 4px solid #ff6b6b;
    outline-offset: 2px;
  }
  .slot {
    width: var(--card);
    height: var(--card);
    border-radius: 15px;
    border: 3px dashed rgba(255, 255, 255, 0.35);
    flex: none;
    display: block;
  }
  .slot.inner {
    width: 100%;
    height: 100%;
  }
  .plan {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-content: flex-start;
    min-height: calc(var(--card) + 16px);
  }
  .loop {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px;
    border-radius: 18px;
    border: 4px solid #ff9a3c;
    background: rgba(255, 154, 60, 0.15);
  }
  .loop.open {
    box-shadow: 0 0 0 3px #fff;
  }
  .loop.err {
    border-color: #ff6b6b;
  }
  .loophead {
    width: calc(var(--card) * 0.8);
    height: calc(var(--card) * 0.8);
    padding: 0;
    border: 0;
    background: none;
  }
  .times {
    min-width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 3px solid #ff9a3c;
    background: #fff;
    color: #b85a10;
    font-weight: 800;
    font-size: 18px;
  }
  .box {
    border-radius: 16px;
    border: 3px solid #8b5cf6;
    padding: 8px;
    background: rgba(139, 92, 246, 0.12);
  }
  .box.open {
    box-shadow: 0 0 0 3px #fff;
    background: rgba(139, 92, 246, 0.3);
  }
  .boxhead {
    display: flex;
    align-items: center;
    gap: 8px;
    border: 0;
    background: none;
    font-weight: 800;
    padding: 0 0 6px;
  }
  .mini {
    width: 30px;
    display: inline-block;
    flex: none;
  }
  .cards {
    display: flex;
    gap: 6px;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: auto;
  }
  .used {
    opacity: 0.8;
    font-weight: 700;
  }
  .remove {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 0;
    border-radius: 999px;
    background: #e74c3c;
    padding: 8px 14px 8px 10px;
    font-weight: 700;
  }
  .remove :global(svg) {
    width: 20px;
  }
  .code {
    display: flex;
    flex-direction: column;
    gap: 5px;
    background: #0e1a10;
    border-radius: 14px;
    padding: 8px;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: clamp(15px, 1.6vw, 20px);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 46px;
    border-radius: 10px;
    padding: 0 4px;
  }
  .row.on {
    background: rgba(255, 226, 122, 0.25);
    box-shadow: inset 4px 0 0 #ffe27a;
  }
  .row.err {
    background: rgba(255, 107, 107, 0.3);
    box-shadow: inset 4px 0 0 #ff6b6b;
  }
  .row.sel {
    box-shadow: inset 0 0 0 3px #fff;
  }
  .row.empty {
    opacity: 0.4;
  }
  .num {
    width: 1.6em;
    text-align: right;
    color: #6f8f74;
    font-size: 0.8em;
  }
  .indent {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    border: 0;
    background: rgba(255, 255, 255, 0.12);
    font-size: 22px;
    flex: none;
  }
  .text {
    flex: 1;
    text-align: left;
    border: 0;
    background: none;
    font: inherit;
    padding: 8px;
    min-height: 40px;
  }
  .t-move,
  .word.w-move {
    color: #6cb8ff;
  }
  .t-light,
  .word.w-light {
    color: #ffd23f;
  }
  .t-loop {
    color: #ffa65c;
  }
  .t-plain {
    color: #e6efe6;
  }
  .countbtn {
    display: inline-block;
    min-width: 1.6em;
    text-align: center;
    border-radius: 8px;
    background: #ff9a3c;
    color: #fff;
    font-weight: 800;
    padding: 2px 4px;
  }
  .ruleinfo {
    margin: 0;
    opacity: 0.85;
  }
  .rules {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .rule {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 20px;
    font-weight: 700;
    padding: 6px;
    border-radius: 16px;
  }
  .rule.err {
    background: rgba(255, 107, 107, 0.3);
  }
  .pad {
    width: 90px;
    height: 56px;
    border-radius: 50%;
    border: 3px dashed rgba(255, 255, 255, 0.6);
    background: var(--pad);
    font-weight: 800;
    color: #1d1b1c;
  }
  .pad.fixed {
    border-style: solid;
    border-color: rgba(0, 0, 0, 0.3);
    cursor: default;
  }
  footer {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .palette {
    flex: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    background: rgba(0, 0, 0, 0.22);
    border-radius: 18px;
    padding: 10px;
  }
  .word {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: var(--card);
    padding: 6px 14px 6px 8px;
    border-radius: 14px;
    background: #0e1a10;
    border: 3px solid currentColor;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 19px;
    font-weight: 700;
  }
  .word.w-loop {
    color: #ffa65c;
  }
  .word .mini {
    width: 38px;
  }
  .start {
    font-size: 24px;
    padding: 14px 26px 14px 18px;
  }
  .win {
    position: absolute;
    inset: 0;
    background: rgba(20, 50, 25, 0.82);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    animation: fade 0.3s;
  }
  .win p {
    font-size: 28px;
    font-weight: 800;
    margin: 0;
  }
  .stars span {
    font-size: 80px;
    color: rgba(255, 255, 255, 0.25);
    margin: 0 6px;
  }
  .stars span.got {
    color: #ffd23f;
    text-shadow: 0 4px 0 #c99a00;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @media (max-aspect-ratio: 1/1) {
    .main {
      flex-direction: column;
    }
    .board {
      max-width: 100%;
      flex: none;
      max-height: 40%;
    }
  }
  @media (max-width: 700px) {
    .panel {
      --card: 50px;
    }
    .badge small,
    .count {
      display: none;
    }
  }
</style>
