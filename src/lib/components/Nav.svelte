<script lang="ts">
  import type { RouteId } from '../router.svelte';
  import Mark from './Mark.svelte';
  import Icon from './Icon.svelte';

  let { tone = 'paper', current }: { tone?: 'cobalt' | 'paper'; current: RouteId } = $props();
  let open = $state(false);

  const links: { href: string; id: RouteId; text: string }[] = [
    { href: '/studio', id: 'studio', text: 'Studio' },
    { href: '/grid', id: 'grid', text: 'Grid' },
    { href: '/claims', id: 'claims', text: 'Claims' },
    { href: '/compare', id: 'compare', text: 'Compare' },
    { href: '/method', id: 'method', text: 'Method' },
  ];

  $effect(() => {
    // Close the menu whenever the route changes.
    void current;
    open = false;
  });
</script>

<header class="nav nav--{tone}" class:stock={tone === 'cobalt'} class:stock--cobalt={tone === 'cobalt'}>
  <div class="wrap nav__row">
    <a class="brand" href="/" aria-label="Grammage, home">
      <Mark size={30} tone={tone === 'cobalt' ? 'cobalt' : 'paper'} />
      <span class="brand__word">Grammage</span>
    </a>

    <nav class="nav__links" aria-label="Main">
      <ul>
        {#each links as l (l.id)}
          <li><a href={l.href} aria-current={current === l.id ? 'page' : undefined}>{l.text}</a></li>
        {/each}
      </ul>
    </nav>

    <a class="btn btn--primary btn--small nav__cta" href="/studio">Make a label</a>

    <button
      class="nav__toggle"
      aria-expanded={open}
      aria-controls="mobile-menu"
      onclick={() => (open = !open)}
    >
      <Icon name={open ? 'close' : 'menu'} size={22} />
      <span class="visually-hidden">{open ? 'Close menu' : 'Open menu'}</span>
    </button>
  </div>

  {#if open}
    <div id="mobile-menu" class="nav__sheet">
      <ul class="wrap">
        {#each links as l (l.id)}
          <li><a href={l.href} aria-current={current === l.id ? 'page' : undefined}>{l.text}</a></li>
        {/each}
        <li><a class="btn btn--primary" href="/studio">Make a label</a></li>
      </ul>
    </div>
  {/if}
</header>

<style>
  .nav {
    position: relative;
    z-index: 20;
  }
  .nav--paper {
    background: var(--pristine);
    border-bottom: 1px solid var(--rule);
  }
  .nav__row {
    display: flex;
    align-items: center;
    gap: var(--s-5);
    min-height: 4.25rem;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    text-decoration: none;
    margin-right: auto;
  }
  .brand__word {
    font-size: 1.32rem;
    font-weight: 820;
    font-stretch: 118%;
    letter-spacing: -0.03em;
    line-height: 1;
  }
  .nav__links ul {
    display: flex;
    gap: var(--s-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .nav__links a {
    display: inline-block;
    padding: 0.45rem 0.7rem;
    font-weight: 560;
    font-size: 0.98rem;
    text-decoration: none;
    border-radius: var(--radius-control);
    color: inherit;
    opacity: 0.86;
    transition:
      opacity 150ms var(--ease-out),
      background-color 150ms var(--ease-out);
  }
  .nav__links a:hover {
    opacity: 1;
    background: color-mix(in srgb, currentColor 9%, transparent);
  }
  .nav__links a[aria-current='page'] {
    opacity: 1;
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 0.4em;
  }
  .nav--cobalt .nav__links a[aria-current='page'] {
    text-decoration-color: var(--citrine);
  }
  .nav--paper .nav__links a[aria-current='page'] {
    text-decoration-color: var(--cobalt);
  }
  .nav__toggle {
    display: none;
    width: 2.75rem;
    height: 2.75rem;
    align-items: center;
    justify-content: center;
    border: 1px solid color-mix(in srgb, currentColor 35%, transparent);
    border-radius: var(--radius-control);
    background: transparent;
  }
  .nav__sheet {
    border-top: 1px solid color-mix(in srgb, currentColor 18%, transparent);
    padding-block: var(--s-3) var(--s-5);
  }
  .nav__sheet ul {
    display: grid;
    gap: var(--s-1);
    margin: 0;
    list-style: none;
  }
  .nav__sheet a:not(.btn) {
    display: block;
    padding: 0.7rem 0;
    font-size: 1.15rem;
    font-weight: 600;
    text-decoration: none;
    border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  }
  .nav__sheet .btn {
    margin-top: var(--s-4);
    width: 100%;
  }
  @media (max-width: 52rem) {
    .nav__links,
    .nav__cta {
      display: none;
    }
    .nav__toggle {
      display: inline-flex;
    }
  }
</style>
