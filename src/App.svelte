<script lang="ts">
  import EditorScreen from './components/EditorScreen.svelte';
  import HomeScreen from './components/HomeScreen.svelte';
  import WalkScreen from './components/WalkScreen.svelte';
  import { getWorld } from './lib/store.svelte';
  import ReceiveDialog from './components/ReceiveDialog.svelte';

  // Mit einem geteilten Link geöffnet? Dann die Welt zum Speichern anbieten
  const hash = location.hash.includes('w=') ? location.hash : '';
  if (hash) history.replaceState(null, '', location.pathname + location.search);
  let received = $state(hash);

  type Screen = { name: 'home' } | { name: 'edit'; id: string } | { name: 'walk'; id: string };
  let screen: Screen = $state({ name: 'home' });

  const home = () => (screen = { name: 'home' });
  const edit = (id: string) => (screen = { name: 'edit', id });
  const walk = (id: string) => (screen = { name: 'walk', id });
</script>

{#if screen.name === 'home'}
  <HomeScreen onedit={edit} onwalk={walk} />
{:else if screen.name === 'edit' && getWorld(screen.id)}
  <EditorScreen world={getWorld(screen.id)!} onhome={home} onwalk={walk} />
{:else if screen.name === 'walk' && getWorld(screen.id)}
  {#key screen.id}
    <WalkScreen world={getWorld(screen.id)!} onhome={home} onedit={edit} />
  {/key}
{:else}
  <HomeScreen onedit={edit} onwalk={walk} />
{/if}

{#if received}
  <ReceiveDialog code={received} onclose={() => (received = '')} onopen={(id) => { received = ''; walk(id); }} />
{/if}
