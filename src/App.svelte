<script lang="ts">
  import type { Component } from 'svelte';
  import { router, TITLES, type RouteId } from './lib/router.svelte';
  import Nav from './lib/components/Nav.svelte';
  import Footer from './lib/components/Footer.svelte';
  import Landing from './routes/Landing.svelte';

  // The landing page ships in the main bundle; every other page loads on demand.
  const loaders: Record<Exclude<RouteId, 'home'>, () => Promise<{ default: Component }>> = {
    studio: () => import('./routes/Studio.svelte'),
    label: () => import('./routes/LabelView.svelte'),
    grid: () => import('./routes/Grid.svelte'),
    claims: () => import('./routes/Claims.svelte'),
    compare: () => import('./routes/Compare.svelte'),
    method: () => import('./routes/Method.svelte'),
    'not-found': () => import('./routes/NotFound.svelte'),
  };

  let page = $derived(router.route === 'home' ? null : loaders[router.route]());

  $effect(() => {
    document.title = TITLES[router.route];
  });
</script>

<a class="skip" href="#main">Skip to content</a>
<Nav tone={router.route === 'home' ? 'cobalt' : 'paper'} current={router.route} />

<main id="main" tabindex="-1">
  {#if router.route === 'home'}
    <Landing />
  {:else if page}
    {#await page}
      <div class="loading wrap" aria-live="polite" aria-busy="true">
        <span class="visually-hidden">Loading</span>
        <span class="loading__sheet" aria-hidden="true"></span>
      </div>
    {:then mod}
      {@const Page = mod.default}
      <Page />
    {:catch}
      <div class="wrap loading-error" role="alert">
        <h1>This page did not load.</h1>
        <p>The connection dropped while fetching it. Reloading usually fixes it.</p>
        <button class="btn btn--ink" onclick={() => location.reload()}>Reload</button>
      </div>
    {/await}
  {/if}
</main>

<Footer />

<style>
  .skip {
    position: absolute;
    left: var(--s-4);
    top: -4rem;
    z-index: 100;
    padding: 0.6rem 1rem;
    background: var(--citrine);
    color: var(--ink);
    font-weight: 650;
    border-radius: var(--radius-control);
    transition: top 160ms var(--ease-out);
  }
  .skip:focus {
    top: var(--s-3);
  }
  main {
    display: block;
    min-height: 60vh;
  }
  main:focus {
    outline: none;
  }
  .loading {
    padding-block: var(--s-8);
  }
  .loading__sheet {
    display: block;
    height: 14rem;
    border-radius: var(--radius-card);
    background: linear-gradient(100deg, var(--pristine) 30%, #fbfbf9 50%, var(--pristine) 70%);
    background-size: 300% 100%;
    animation: sheen 1.4s var(--ease-in-out) infinite;
    box-shadow: var(--shadow-sheet);
  }
  @keyframes sheen {
    from {
      background-position: 100% 0;
    }
    to {
      background-position: 0 0;
    }
  }
  .loading-error {
    display: grid;
    gap: var(--s-4);
    justify-items: start;
    padding-block: var(--s-8);
  }
</style>
