<svelte:options namespace="svg" />

<script lang="ts">
  // Findus von vorne: schwarzer Kopf, weiße Blesse und Schnauze, braune Backen und Augenpunkte.
  // Mittelpunkt (0,0), etwa 100 Einheiten breit.
  let { happy = false }: { happy?: boolean } = $props();
</script>

<g class="findus">
  <path d="M-34 -22 L-48 6 L-30 14 Z" fill="#141213" />
  <path d="M34 -22 L48 6 L30 14 Z" fill="#141213" />
  <ellipse cx="0" cy="0" rx="34" ry="32" fill="#1d1b1c" />
  <ellipse cx="-17" cy="14" rx="11" ry="9" fill="#b8602a" />
  <ellipse cx="17" cy="14" rx="11" ry="9" fill="#b8602a" />
  <path d="M-5 -30 Q0 -32 5 -30 L9 4 H-9 Z" fill="#f6f3ee" />
  <ellipse cx="0" cy="17" rx="16" ry="13" fill="#f6f3ee" />
  <circle cx="-13" cy="-14" r="4" fill="#b8602a" />
  <circle cx="13" cy="-14" r="4" fill="#b8602a" />
  {#if happy}
    <path d="M-19 -4 Q-13 -10 -7 -4" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" />
    <path d="M7 -4 Q13 -10 19 -4" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" />
  {:else}
    <circle cx="-13" cy="-4" r="5.5" fill="#3b2412" />
    <circle cx="13" cy="-4" r="5.5" fill="#3b2412" />
    <circle cx="-11.5" cy="-5.5" r="1.8" fill="#fff" />
    <circle cx="14.5" cy="-5.5" r="1.8" fill="#fff" />
  {/if}
  <ellipse cx="0" cy="9" rx="6.5" ry="4.5" fill="#141213" />
  <path d="M0 13 V18 M-7 19 Q0 25 7 19" stroke="#3a2a2a" stroke-width="2.2" fill="none" stroke-linecap="round" />
  {#if happy}
    <path d="M-4 21 Q0 31 4 21 Z" fill="#ff7b8a" />
  {/if}
</g>
