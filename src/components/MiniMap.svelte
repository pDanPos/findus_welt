<script lang="ts">
  import type { ElementId } from '../world/elements';
  import type { WorldMap } from '../world/world';
  import ElementIcon from './ElementIcon.svelte';
  import FindusFace from './FindusFace.svelte';

  /** Kleines Vorschaubild einer Welt von oben */
  let { world }: { world: WorldMap } = $props();
</script>

<svg viewBox="0 0 {world.rows[0].length * 10} {world.rows.length * 10}" class="mini" aria-hidden="true">
  <rect width="100%" height="100%" fill="#7cc35a" />
  {#each world.rows as row, y}
    {#each row.split('') as c, x}
      {#if c !== '.'}
        <g transform="translate({x * 10 + 5} {y * 10 + 5}) scale(0.1)"><ElementIcon id={c as ElementId} /></g>
      {/if}
    {/each}
  {/each}
  <g transform="translate({world.start.x * 10 + 5} {world.start.y * 10 + 5}) scale(0.11)"><FindusFace /></g>
</svg>

<style>
  .mini {
    width: 100%;
    display: block;
    border-radius: 12px;
  }
</style>
