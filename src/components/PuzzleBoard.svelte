<script lang="ts">
  import type { ParsedLevel, Pos } from '../engine/types';
  import ElementIcon from './ElementIcon.svelte';
  import FindusFace from './FindusFace.svelte';

  // Spielfeld eines Rätsels: Findus, vergrabene Knochen, Bäume, Steine, Blumen, farbige Trittsteine
  let {
    lvl,
    pos,
    dug,
    path = null,
    bump = false,
    happy = false,
  }: { lvl: ParsedLevel; pos: Pos; dug: number[]; path?: Pos[] | null; bump?: boolean; happy?: boolean } = $props();

  const PAD = { r: '#ff5d5d', b: '#4aa3ff', y: '#ffd23f' } as const;
  const lanternIndex = (x: number, y: number) => lvl.lanterns.findIndex((l) => l.x === x && l.y === y);
</script>

<svg viewBox="0 0 {lvl.width * 100} {lvl.height * 100}" class="board" aria-label="Spielfeld">
  {#each lvl.tiles as row, y}
    {#each row as t, x}
      <rect x={x * 100} y={y * 100} width="100" height="100" fill={(x + y) % 2 ? '#74ba53' : '#7cc35a'} />
      <g transform="translate({x * 100 + 50} {y * 100 + 50})">
        {#if t === 'T' || t === 'R' || t === 'F'}
          <g transform="scale(0.9)"><ElementIcon id={t} /></g>
        {:else if t === 'r' || t === 'b' || t === 'y'}
          <ellipse cx="0" cy="6" rx="38" ry="30" fill="rgba(0,0,0,0.2)" />
          <ellipse cx="0" cy="0" rx="38" ry="30" fill={PAD[t]} stroke="rgba(0,0,0,0.25)" stroke-width="4" />
        {:else if t === 'L'}
          {#if dug.includes(lanternIndex(x, y))}
            <ellipse cx="0" cy="8" rx="34" ry="22" fill="#8b5a2b" />
            <g class="bone">
              <rect x="-24" y="-6" width="48" height="14" rx="7" fill="#fffdf5" stroke="#d8cdb0" stroke-width="3" />
              {#each [[-24, -6], [-24, 8], [24, -6], [24, 8]] as [bx, by]}
                <circle cx={bx} cy={by} r="9" fill="#fffdf5" stroke="#d8cdb0" stroke-width="3" />
              {/each}
              <rect x="-22" y="-5" width="44" height="12" fill="#fffdf5" />
            </g>
          {:else}
            <ellipse cx="0" cy="6" rx="34" ry="24" fill="#a06a3a" />
            <ellipse cx="0" cy="2" rx="26" ry="16" fill="#b97d46" />
            <path d="M-10 -6 L10 10 M10 -6 L-10 10" stroke="#5a3a1a" stroke-width="6" stroke-linecap="round" />
          {/if}
        {/if}
      </g>
    {/each}
  {/each}
  {#if path && path.length > 1}
    <polyline
      points={path.map((p) => `${p.x * 100 + 50},${p.y * 100 + 50}`).join(' ')}
      fill="none"
      stroke="#ffffff"
      stroke-width="9"
      stroke-dasharray="2 22"
      stroke-linecap="round"
      stroke-linejoin="round"
      opacity="0.9"
    />
  {/if}
  <g class="findus" class:bump style="transform: translate({pos.x * 100 + 50}px, {pos.y * 100 + 50}px)">
    <g transform="scale(0.85)"><FindusFace {happy} /></g>
  </g>
</svg>

<style>
  .board {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 18px;
  }
  .findus {
    transition: transform 0.33s ease-in-out;
  }
  .findus.bump > g {
    animation: shake 0.4s;
  }
  .bone {
    animation: pop 0.4s ease-out;
    transform-origin: 0 0;
  }
  @keyframes shake {
    0%,
    100% {
      transform: scale(0.85) translateX(0);
    }
    25% {
      transform: scale(0.85) translateX(-10px);
    }
    75% {
      transform: scale(0.85) translateX(10px);
    }
  }
  @keyframes pop {
    from {
      transform: scale(0.2) translateY(20px);
    }
    to {
      transform: scale(1) translateY(0);
    }
  }
</style>
