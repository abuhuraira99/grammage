<script lang="ts">
  /** The Grammage mark: three swatch cards fanned on a rivet. */
  let { size = 28, tone = 'cobalt' }: { size?: number; tone?: 'cobalt' | 'paper' } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" class="mark mark--{tone}">
  <g transform="translate(7 26)">
    <rect class="c1" x="-2.6" y="-21" width="9" height="21" rx="1.2" transform="rotate(-28)" />
    <rect class="c2" x="-2.6" y="-21" width="9" height="21" rx="1.2" transform="rotate(-6)" />
    <rect class="c3" x="-2.6" y="-21" width="9" height="21" rx="1.2" transform="rotate(18)" />
    <circle class="rivet" cx="1.9" cy="-3" r="1.7" />
  </g>
</svg>

<style>
  .mark {
    flex: none;
    overflow: visible;
  }
  .c1 {
    fill: var(--vermilion);
  }
  .c2 {
    fill: var(--citrine);
  }
  .c3 {
    fill: var(--pristine);
  }
  .mark--paper .c3 {
    fill: var(--cobalt);
  }
  .rivet {
    fill: var(--ink);
    stroke: rgba(255, 255, 255, 0.7);
    stroke-width: 0.6;
  }
</style>
