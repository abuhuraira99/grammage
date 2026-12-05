<script lang="ts">
  /**
   * A number that settles like a meter needle: it travels with mass and a little
   * overshoot instead of jumping. The unit is chosen from the target value so it
   * never flickers mid-travel. Reduced motion shows the final value at once.
   */
  import { Spring, prefersReducedMotion } from 'svelte/motion';
  import { mass, sig } from '../engine/format';

  let { grams, digits = 3 }: { grams: number; digits?: number } = $props();

  const FACTOR: Record<string, number> = { mg: 0.001, g: 1, kg: 1000, t: 1_000_000 };

  let target = $derived(mass(grams, { digits }));
  let scaled = $derived(Number.isFinite(grams) ? grams / FACTOR[target.unit] : 0);

  const needle = new Spring(0, { stiffness: 0.09, damping: 0.42 });
  let first = true;

  $effect(() => {
    const v = scaled;
    if (first || prefersReducedMotion.current) {
      needle.set(v, { instant: true });
      first = false;
    } else {
      needle.target = v;
    }
  });

  let shown = $derived(grams === 0 ? '0' : sig(Math.max(0, needle.current), digits));
</script>

<span class="settle num" aria-hidden="true">{shown}</span><span class="visually-hidden">{target.value}</span>
