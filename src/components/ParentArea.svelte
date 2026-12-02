<script lang="ts">
  import { ABC, lettersOf, readItems, SCHOOL_KINDS, stageFor, STAGES, VOWELS, WINS_PER_STAGE, type SchoolKind } from '../engine/school';
  import { save, store } from '../lib/store.svelte';

  let { onclose }: { onclose: () => void } = $props();

  // Kleine Sperre für Kinder: eine Malaufgabe, die Erstklässler noch nicht rechnen
  const a = 6 + Math.floor(Math.random() * 4);
  const b = 6 + Math.floor(Math.random() * 4);
  let answer = $state('');
  let open = $state(false);
  let shake = $state(false);
  function unlock(e: Event) {
    e.preventDefault();
    if (Number(answer) === a * b) open = true;
    else {
      shake = true;
      answer = '';
      setTimeout(() => (shake = false), 500);
    }
  }

  const NAMES: Record<SchoolKind, string> = { lesen: '📖 Lesen', vorlesen: '🗣️ Vorlesen', rechnen: '🔢 Rechnen' };

  const chosen = $derived(new Set(store.letters));
  function toggle(l: string) {
    store.letters = chosen.has(l) ? store.letters.filter((x) => x !== l) : ABC.filter((x) => x === l || chosen.has(x));
    save();
  }
  function setAll(on: boolean) {
    store.letters = on ? [...ABC] : [];
    save();
  }
  function setStage(kind: SchoolKind, stage: number) {
    store.school[kind] = stage * WINS_PER_STAGE;
    save();
  }

  /** Beispiele, damit man sieht, was geübt wird */
  const preview = $derived.by(() => {
    const known = lettersOf(store.letters);
    return [0, 1, 2].map((s) => readItems(s, known).slice(0, 8).map((p) => p.join('')));
  });
  const noVowel = $derived(store.letters.length > 0 && !store.letters.some((l) => VOWELS.includes(l)));
</script>

<div class="overlay" role="dialog" aria-label="Elternbereich">
  <div class="panel">
    <header>
      <h2>👪 Elternbereich</h2>
      <span class="spacer"></span>
      <button class="close" onclick={onclose}>Schließen</button>
    </header>

    {#if !open}
      <form class="gate" class:shake onsubmit={unlock}>
        <p>Für Erwachsene: Was ist <b>{a} × {b}</b>?</p>
        <!-- svelte-ignore a11y_autofocus -->
        <input type="number" inputmode="numeric" bind:value={answer} autofocus aria-label="Ergebnis" />
        <button class="go" type="submit">Öffnen</button>
      </form>
    {:else}
      <div class="scroll">
        <section>
          <h3>Welche Buchstaben kennt Ihr Kind schon?</h3>
          <p class="note">
            Antippen, was in der Schule schon dran war (Groß- und Kleinbuchstabe zählen zusammen). Lesen und Vorlesen üben dann nur mit
            diesen Buchstaben. Ist nichts angehakt, wird mit dem ganzen ABC geübt.
          </p>
          <div class="abc">
            {#each ABC as l}
              <button class="letter" class:on={chosen.has(l)} onclick={() => toggle(l)} aria-pressed={chosen.has(l)}>
                {l}<small>{l === 'ß' ? '' : l.toLowerCase()}</small>
              </button>
            {/each}
          </div>
          <div class="row">
            <button class="pill" onclick={() => setAll(true)}>Alle</button>
            <button class="pill" onclick={() => setAll(false)}>Keine</button>
            <span class="count">{store.letters.length ? `${store.letters.length} Buchstaben angehakt` : 'Ganzes ABC'}</span>
          </div>
          {#if noVowel}
            <p class="warn">Für Silben braucht es mindestens einen Selbstlaut (A, E, I, O, U). Bis dahin übt das Vorlesen mit dem ganzen ABC.</p>
          {:else}
            <div class="preview">
              {#each STAGES.vorlesen as name, s}
                <p><b>{name}:</b> {preview[s].join(', ') || '–'}</p>
              {/each}
            </div>
          {/if}
        </section>

        <section>
          <h3>Stufen</h3>
          <p class="note">Die Stufe steigt von selbst nach zwei guten Runden. Hier können Sie sie auch direkt einstellen.</p>
          {#each SCHOOL_KINDS as kind}
            <div class="stages">
              <b>{NAMES[kind]}</b>
              {#each STAGES[kind] as name, s}
                <button class="stage" class:on={stageFor(store.school[kind], kind) === s} onclick={() => setStage(kind, s)} title={name}>
                  {s + 1}<small>{name}</small>
                </button>
              {/each}
            </div>
          {/each}
        </section>
      </div>
    {/if}
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.6);
    display: grid;
    place-items: center;
    padding: var(--top) 12px var(--bottom);
    z-index: 30;
  }
  .panel {
    width: min(900px, 100%);
    max-height: 100%;
    background: #f6f1e6;
    color: var(--ink);
    border-radius: 24px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    overflow: hidden;
    -webkit-user-select: text;
    user-select: text;
  }
  header {
    display: flex;
    align-items: center;
  }
  h2 {
    margin: 0;
  }
  h3 {
    margin: 4px 0;
  }
  .spacer {
    flex: 1;
  }
  .close,
  .pill {
    border: 0;
    border-radius: 999px;
    background: #2f6b3a;
    color: #fff;
    padding: 10px 18px;
    font-weight: 700;
  }
  .gate {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 30px 0;
    font-size: 22px;
  }
  .gate p {
    margin: 0;
  }
  .gate input {
    font: inherit;
    font-size: 32px;
    width: 160px;
    text-align: center;
    padding: 8px;
    border-radius: 14px;
    border: 3px solid #c9b28a;
  }
  .shake {
    animation: shake 0.4s;
  }
  @keyframes shake {
    25% {
      transform: translateX(-10px);
    }
    75% {
      transform: translateX(10px);
    }
  }
  .scroll {
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding-bottom: 8px;
  }
  .note {
    margin: 0 0 10px;
    font-size: 15px;
    opacity: 0.8;
  }
  .abc {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
    gap: 8px;
  }
  .letter {
    height: 62px;
    border-radius: 14px;
    border: 3px solid #d9cbb0;
    background: #fff;
    font-size: 26px;
    font-weight: 800;
  }
  .letter small {
    font-size: 20px;
    margin-left: 2px;
    opacity: 0.8;
  }
  .letter.on {
    background: #3aa856;
    border-color: #2e8b3d;
    color: #fff;
  }
  .row {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-top: 10px;
  }
  .count {
    font-weight: 700;
    opacity: 0.8;
  }
  .warn {
    color: #b2382b;
    font-weight: 700;
  }
  .preview {
    margin-top: 8px;
    background: #fff;
    border-radius: 14px;
    padding: 8px 14px;
    font-size: 15px;
  }
  .preview p {
    margin: 4px 0;
  }
  .stages {
    display: flex;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .stages b {
    width: 130px;
  }
  .stage {
    border: 3px solid #d9cbb0;
    background: #fff;
    border-radius: 12px;
    padding: 6px 10px;
    font-weight: 800;
    font-size: 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 120px;
  }
  .stage small {
    font-size: 11px;
    font-weight: 600;
    opacity: 0.8;
  }
  .stage.on {
    background: #2f8fb0;
    border-color: #23708a;
    color: #fff;
  }
</style>
