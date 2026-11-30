<script lang="ts">
  type Name = 'home' | 'speaker' | 'play' | 'back' | 'retry' | 'bulb' | 'check' | 'trash' | 'hammer' | 'plus' | 'undo' | 'close' | 'walk' | 'mute' | 'turn' | 'share';
  let { name }: { name: Name } = $props();
</script>

<svg viewBox="-30 -30 60 60" aria-hidden="true">
  {#if name === 'home'}
    <path d="M-14 0 L0 -13 L14 0 V14 H4 V4 H-4 V14 H-14 Z" fill="currentColor" />
  {:else if name === 'speaker' || name === 'mute'}
    <path d="M-14 -6 H-7 L3 -15 V15 L-7 6 H-14 Z" fill="currentColor" />
    {#if name === 'speaker'}
      <path d="M8 -8 Q14 0 8 8 M12 -13 Q22 0 12 13" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" />
    {:else}
      <path d="M8 -7 L20 7 M20 -7 L8 7" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" />
    {/if}
  {:else if name === 'play'}
    <path d="M-9 -15 L15 0 L-9 15 Z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round" />
  {:else if name === 'back'}
    <path d="M14 -5 H-2 V-14 L-16 0 L-2 14 V5 H14 Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" />
  {:else if name === 'retry' || name === 'undo'}
    <path d="M-12 6 A14 14 0 1 0 -8 -10" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" />
    <path d="M-16 -18 L-4 -14 L-12 -4 Z" fill="currentColor" />
  {:else if name === 'share'}
    <path d="M0 6 V-16 M-9 -8 L0 -17 L9 -8" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M-12 -2 H-15 V16 H15 V-2 H12" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === 'turn'}
    <path d="M-13 -4 A14 14 0 1 1 -4 13" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" />
    <path d="M-21 -10 L-13 2 L-5 -10 Z" fill="currentColor" />
  {:else if name === 'bulb'}
    <path d="M0 -18 A12 12 0 0 1 7 4 Q5 6 5 9 H-5 Q-5 6 -7 4 A12 12 0 0 1 0 -18 Z" fill="currentColor" />
    <rect x="-5" y="11" width="10" height="4" rx="2" fill="currentColor" />
    <path d="M-3 17 H3" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
  {:else if name === 'check'}
    <path d="M-15 1 L-4 12 L16 -12" stroke="currentColor" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === 'trash'}
    <path d="M-14 -10 H14 M-5 -10 V-15 H5 V-10" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M-11 -5 H11 L9 16 H-9 Z" fill="currentColor" />
  {:else if name === 'hammer'}
    <rect x="-3" y="-6" width="6" height="24" rx="2" fill="#c9884a" transform="rotate(-35)" />
    <path d="M-14 -14 L2 -20 L8 -6 L-8 0 Z" fill="currentColor" transform="rotate(-35)" />
  {:else if name === 'plus'}
    <path d="M0 -16 V16 M-16 0 H16" stroke="currentColor" stroke-width="6" stroke-linecap="round" />
  {:else if name === 'close'}
    <path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke="currentColor" stroke-width="6" stroke-linecap="round" />
  {:else if name === 'walk'}
    <ellipse cx="0" cy="8" rx="9" ry="7.5" fill="currentColor" />
    <ellipse cx="-11" cy="-4" rx="4" ry="5.5" fill="currentColor" />
    <ellipse cx="-4" cy="-12" rx="4" ry="5.5" fill="currentColor" />
    <ellipse cx="4" cy="-12" rx="4" ry="5.5" fill="currentColor" />
    <ellipse cx="11" cy="-4" rx="4" ry="5.5" fill="currentColor" />
  {/if}
</svg>

<style>
  svg {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    display: block;
  }
</style>
