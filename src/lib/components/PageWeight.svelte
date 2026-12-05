<script lang="ts">
  /** Reports how much this page moved over the network, measured by the browser itself. */
  import { onMount } from 'svelte';

  let kb = $state<number | null>(null);

  onMount(() => {
    const measure = () => {
      try {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
        const bytes = (nav?.transferSize ?? 0) + res.reduce((s, r) => s + (r.transferSize || 0), 0);
        // transferSize is 0 for cached responses; fall back to encoded sizes so a revisit still reports weight.
        const encoded = (nav?.encodedBodySize ?? 0) + res.reduce((s, r) => s + (r.encodedBodySize || 0), 0);
        kb = Math.round(Math.max(bytes, encoded) / 1024);
      } catch {
        kb = null;
      }
    };
    if (document.readyState === 'complete') setTimeout(measure, 300);
    else addEventListener('load', () => setTimeout(measure, 300), { once: true });
  });
</script>

{#if kb !== null && kb > 0}
  <p class="weight"><span class="num">{kb} kB</span> fetched to show you this page, measured by your browser.</p>
{/if}

<style>
  .weight {
    margin: 0;
  }
</style>
