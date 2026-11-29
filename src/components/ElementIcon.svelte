<svelte:options namespace="svg" />

<script lang="ts">
  import type { ElementId } from '../world/elements';

  // Draufsicht eines Bausteins für den 2D-Editor, Feld von -50 bis 50.
  // `links`: Nachbarn, mit denen sich Mauer/Zaun verbinden (rechts, links, unten, oben)
  let { id, links = [false, false, false, false] }: { id: ElementId | 'start'; links?: boolean[] } = $props();
  const segs = $derived(
    links.some(Boolean)
      ? ([
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const).filter((_, k) => links[k])
      : ([
          [1, 0],
          [-1, 0],
        ] as const),
  );
</script>

{#if id === '.'}
  <path d="M-20 10 l4 -12 l3 12 M8 -14 l4 -12 l3 12 M-6 30 l3 -10 l3 10" stroke="#5ea343" stroke-width="3" fill="none" stroke-linecap="round" />
{:else if id === 'D'}
  <rect x="-50" y="-50" width="100" height="100" fill="#d9b98a" />
  <circle cx="-20" cy="-15" r="4" fill="#b49a74" />
  <circle cx="18" cy="22" r="5" fill="#b49a74" />
  <circle cx="25" cy="-25" r="3" fill="#b49a74" />
{:else if id === 'W'}
  <rect x="-50" y="-50" width="100" height="100" fill="#3f9fe0" />
  <path d="M-34 -14 q8 -8 16 0 t16 0 M2 16 q8 -8 16 0 t16 0" stroke="#bfe4ff" stroke-width="4" fill="none" stroke-linecap="round" />
{:else if id === 'T'}
  <circle cx="4" cy="6" r="38" fill="rgba(0,0,0,0.15)" />
  <circle cx="0" cy="0" r="38" fill="#3f9b3a" />
  <circle cx="-12" cy="-12" r="16" fill="#5cb84e" />
  <circle cx="14" cy="8" r="12" fill="#4caf50" />
  <circle cx="-16" cy="16" r="5" fill="#e53935" />
  <circle cx="18" cy="-16" r="5" fill="#e53935" />
{:else if id === 'P'}
  <circle cx="4" cy="6" r="38" fill="rgba(0,0,0,0.15)" />
  <path d="M0 -40 L14 -14 L40 0 L14 14 L0 40 L-14 14 L-40 0 L-14 -14 Z" fill="#2e7d4f" />
  <path d="M0 -24 L9 -9 L24 0 L9 9 L0 24 L-9 9 L-24 0 L-9 -9 Z" fill="#3d9a64" />
  <circle r="5" fill="#7a4a24" />
{:else if id === 'B'}
  <circle cx="-14" cy="6" r="22" fill="#4f9e45" />
  <circle cx="14" cy="10" r="20" fill="#4f9e45" />
  <circle cx="0" cy="-12" r="22" fill="#5cb052" />
  <circle cx="-4" cy="-18" r="4" fill="#ff8fb1" />
  <circle cx="16" cy="6" r="4" fill="#ff8fb1" />
{:else if id === 'F'}
  {#each [[-24, -20, '#ff6b9a'], [20, -26, '#ffd23f'], [0, 4, '#b07cff'], [-22, 26, '#ffffff'], [24, 22, '#ff8c42']] as [x, y, c]}
    <g transform="translate({x} {y})">
      {#each [0, 72, 144, 216, 288] as a}
        <circle cx="0" cy="-7" r="6" fill={c as string} transform="rotate({a})" />
      {/each}
      <circle r="4.5" fill="#ffcc33" />
    </g>
  {/each}
{:else if id === 'G'}
  {#each [[-18, -14, 15], [16, 4, 18], [-8, 24, 11]] as [x, y, r]}
    <circle cx={x} cy={y} r={r} fill="#e53935" />
    <circle cx={x - r / 3} cy={y - r / 3} r={r / 5} fill="#fff" />
    <circle cx={x + r / 3} cy={y + r / 4} r={r / 6} fill="#fff" />
  {/each}
{:else if id === 'R'}
  <path d="M-34 10 L-24 -24 L8 -34 L34 -10 L30 22 L0 34 L-26 28 Z" fill="#9e9e9e" />
  <path d="M-24 -24 L8 -34 L34 -10 L4 -4 Z" fill="#bdbdbd" />
{:else if id === 'M' || id === 'Z'}
  {@const wall = id === 'M'}
  {#each segs as [dx, dy]}
    {#if wall}
      <rect x={dx > 0 ? 0 : dx < 0 ? -50 : -16} y={dy > 0 ? 0 : dy < 0 ? -50 : -16} width={dx ? 50 : 32} height={dy ? 50 : 32} fill="#b3a796" stroke="#8f8373" stroke-width="2" />
    {:else}
      <rect x={dx > 0 ? 0 : dx < 0 ? -50 : -4} y={dy > 0 ? 0 : dy < 0 ? -50 : -4} width={dx ? 50 : 8} height={dy ? 50 : 8} fill="#a0703c" />
      <circle cx={dx * 45} cy={dy * 45} r="6" fill="#8a5a2c" />
    {/if}
  {/each}
  {#if wall}
    <rect x="-18" y="-18" width="36" height="36" fill="#a89b88" stroke="#8f8373" stroke-width="2" />
  {:else}
    <circle r="7" fill="#8a5a2c" />
  {/if}
{:else if id === 'Y'}
  {@const across = links[0] || links[1] || !(links[2] || links[3])}
  <g transform={across ? '' : 'rotate(90)'}>
    <rect x="-50" y="-5" width="10" height="10" fill="#a0703c" />
    <rect x="40" y="-5" width="10" height="10" fill="#a0703c" />
    <rect x="-42" y="-9" width="14" height="18" rx="2" fill="#7a4a24" />
    <rect x="28" y="-9" width="14" height="18" rx="2" fill="#7a4a24" />
    <path d="M-32 0 L8 -34" stroke="#b98348" stroke-width="9" stroke-linecap="round" />
    <path d="M-12 18 A40 40 0 0 0 -32 0" stroke="#ffffff" stroke-width="3" stroke-dasharray="4 5" fill="none" opacity="0.7" />
  </g>
{:else if id === 'H'}
  <rect x="-44" y="-40" width="88" height="80" rx="4" fill="#b5462e" />
  <rect x="-44" y="-40" width="88" height="40" rx="4" fill="#c85a3e" />
  <path d="M-44 0 H44" stroke="#7d2f1f" stroke-width="4" />
  <rect x="14" y="-30" width="12" height="14" fill="#7a6a5a" />
  <rect x="-10" y="36" width="20" height="10" fill="#7a4a24" />
{:else if id === 'A'}
  <rect x="-46" y="-42" width="92" height="84" rx="4" fill="#5d4037" />
  <rect x="-46" y="-42" width="92" height="42" rx="4" fill="#6d4c41" />
  <path d="M-46 0 H46" stroke="#3e2723" stroke-width="4" />
  <rect x="-20" y="38" width="40" height="10" fill="#a33a2a" />
{:else if id === 'L'}
  <circle r="28" fill="rgba(255,226,122,0.35)" />
  <circle r="16" fill="#ffe27a" stroke="#2f2f35" stroke-width="5" />
{:else if id === 'N'}
  <circle r="38" fill="#a7a7a7" />
  <circle r="30" fill="#4aa3df" />
  <circle r="7" fill="#8b5a2b" />
  <path d="M7 0 H24" stroke="#9aa3ad" stroke-width="5" stroke-linecap="round" />
{:else if id === 'K'}
  <rect x="-34" y="-14" width="68" height="10" rx="2" fill="#a0703c" />
  <rect x="-34" y="0" width="68" height="10" rx="2" fill="#a0703c" />
  <rect x="-34" y="-26" width="68" height="7" rx="2" fill="#8a5a2c" />
{:else if id === 'E'}
  {#each [[-14, -14], [16, 16]] as [x, y]}
    <circle cx={x} cy={y} r="22" fill="#e8c15a" stroke="#c9a040" stroke-width="3" />
    <path d="M{x} {y} m-10 0 a10 10 0 1 1 10 10 a6 6 0 1 1 -6 -6" stroke="#c9a040" stroke-width="2.5" fill="none" />
  {/each}
{:else if id === 'C'}
  <ellipse cx="0" cy="4" rx="22" ry="34" fill="#8d5a3b" />
  <ellipse cx="-6" cy="8" rx="10" ry="12" fill="#f4efe6" />
  <ellipse cx="0" cy="-36" rx="13" ry="12" fill="#8d5a3b" />
  <ellipse cx="0" cy="-42" rx="8" ry="5" fill="#f1c7b4" />
  <path d="M-12 -40 l-8 -6 M12 -40 l8 -6" stroke="#f4efe6" stroke-width="4" stroke-linecap="round" />
  <circle cx="0" cy="-24" r="4" fill="#e0b33a" />
{:else if id === 'O'}
  <ellipse cx="0" cy="-34" rx="9" ry="11" fill="#3b3330" />
  {#each [[-12, -14], [12, -14], [-14, 4], [14, 4], [-10, 20], [10, 20], [0, -2], [0, 14]] as [x, y]}
    <circle cx={x} cy={y} r="13" fill="#f6f1e7" stroke="#ddd3c2" stroke-width="2" />
  {/each}
  <path d="M-9 -36 l-9 -2 M9 -36 l9 -2" stroke="#3b3330" stroke-width="5" stroke-linecap="round" />
{:else if id === 'J'}
  <ellipse cx="0" cy="6" rx="17" ry="21" fill="#fbfaf6" stroke="#ddd5c6" stroke-width="2" />
  <circle cx="0" cy="-20" r="10" fill="#fbfaf6" stroke="#ddd5c6" stroke-width="2" />
  <path d="M-4 -28 q4 -9 8 0" fill="#d8322b" />
  <path d="M-4 -30 L0 -38 L4 -30 Z" fill="#f2a53a" />
  <path d="M-8 26 l8 8 l8 -8" fill="#c9b99a" />
{:else if id === 'X'}
  <rect x="-50" y="-50" width="100" height="100" fill="#3f9fe0" />
  <path d="M-34 -22 q8 -6 16 0 M10 30 q8 -6 16 0" stroke="#bfe3ff" stroke-width="4" fill="none" stroke-linecap="round" />
  <ellipse cx="0" cy="6" rx="15" ry="20" fill="#f5f2e8" />
  <circle cx="0" cy="-16" r="10" fill="#2f7d4a" />
  <path d="M-5 -24 L0 -34 L5 -24 Z" fill="#ffb300" />
{:else if id === 'U'}
  <rect x="-50" y="-50" width="100" height="100" fill="#3f9fe0" />
  <g transform={links[0] || links[1] ? 'rotate(90)' : ''}>
    <rect x="-50" y="-34" width="100" height="68" fill="#b98348" />
    {#each [-36, -18, 0, 18, 36] as x}<path d="M{x} -34 V34" stroke="#8a5a2c" stroke-width="3" />{/each}
    <rect x="-50" y="-40" width="100" height="8" fill="#7a4a24" />
    <rect x="-50" y="32" width="100" height="8" fill="#7a4a24" />
  </g>
{:else if id === 'Q'}
  <rect x="-34" y="-44" width="68" height="64" rx="3" fill="#f4f1ea" stroke="#c9c2b4" stroke-width="3" />
  <path d="M-34 -12 H34" stroke="#8d3b2c" stroke-width="5" />
  <rect x="-16" y="12" width="32" height="32" fill="#e8e3d8" stroke="#c9c2b4" stroke-width="3" />
  <circle cx="0" cy="28" r="12" fill="#4a8f7a" />
  <circle cx="0" cy="28" r="4" fill="#e0b33a" />
{:else if id === 'V'}
  <rect x="-44" y="-44" width="88" height="88" rx="6" fill="#6b4a2f" />
  {#each [-26, 0, 26] as y, k}
    <rect x="-40" y={y - 8} width="80" height="16" rx="4" fill="#7d5636" />
    {#each [-28, -9, 10, 29] as x}
      {#if k === 1}<path d="M{x} {y - 6} l-4 8 h8 Z" fill="#4caf50" /><circle cx={x} cy={y + 4} r="3" fill="#ff8c1a" />
      {:else}<circle cx={x} cy={y} r="8" fill={k ? '#7cc35a' : '#a7d36f'} />{/if}
    {/each}
  {/each}
{:else if id === 'I'}
  <path d="M-46 40 L-10 -40 L4 -22 L12 -34 L46 40 Z" fill="#8a8f86" />
  <path d="M-10 -40 L4 -22 L12 -34 L22 -12 L10 -16 L0 -8 L-10 -18 L-20 -18 Z" fill="#f7fbff" />
  <path d="M-46 40 L-10 -40 L-4 40 Z" fill="#7c8178" />
{:else if id === 'S'}
  <circle cy="10" r="26" fill="#c62828" />
  <path d="M-14 -6 h28 v32 h-28 Z" fill="#ffffff" />
  {#each [0, 10, 20] as y}<circle cx="0" cy={y - 2} r="3" fill="#ffd54f" />{/each}
  <circle cy="-20" r="18" fill="#f1c7a0" />
  <ellipse cy="-30" rx="26" ry="10" fill="#1d1b1c" />
  <rect x="-13" y="-46" width="26" height="16" rx="3" fill="#1d1b1c" />
  <path d="M-8 -14 h16" stroke="#9e9e9e" stroke-width="4" stroke-linecap="round" />
{:else if id === 'f'}
  <path d="M-8 -24 Q-14 -38 -18 -40 M8 -24 Q14 -38 18 -40" stroke="#1d2350" stroke-width="2.5" fill="none" stroke-linecap="round" />
  <circle cx="-18" cy="-40" r="3.5" fill="#ff8fb1" />
  <circle cx="18" cy="-40" r="3.5" fill="#ff8fb1" />
  <ellipse cx="-19" cy="-20" rx="13" ry="9" fill="#ffffff" fill-opacity="0.85" transform="rotate(-30 -19 -20)" />
  <ellipse cx="19" cy="-20" rx="13" ry="9" fill="#ffffff" fill-opacity="0.85" transform="rotate(30 19 -20)" />
  <circle r="25" fill="#ffd23f" />
  <path d="M-25 8 Q0 18 25 8 A25 25 0 0 1 -25 8 Z" fill="#ffb627" />
  <circle cx="-9" cy="-5" r="5" fill="#1d2350" />
  <circle cx="9" cy="-5" r="5" fill="#1d2350" />
  <path d="M-7 5 Q0 11 7 5" stroke="#1d2350" stroke-width="2.5" fill="none" stroke-linecap="round" />
{:else if id === 'start'}
  <circle r="40" fill="rgba(255,255,255,0.4)" />
{/if}
