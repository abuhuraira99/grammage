<script lang="ts">
  import Icon from '../lib/components/Icon.svelte';
</script>

<div class="wrap nf">
  <p class="nf__code num" aria-hidden="true">0 g</p>
  <h1>Nothing printed on this page.</h1>
  <p class="lede">The address does not match any page. Labels live at /label followed by their code.</p>
  <div class="nf__actions">
    <a class="btn btn--cobalt" href="/">Back to the start <Icon name="arrow-right" size={16} /></a>
    <a class="btn btn--ghost" href="/studio">Make a label</a>
  </div>
</div>

<style>
  .nf {
    padding-block: var(--s-9);
    display: grid;
    gap: var(--s-4);
    justify-items: start;
  }
  .nf__code {
    font-size: clamp(5rem, 3rem + 10vw, 10rem);
    font-weight: 880;
    font-stretch: 125%;
    letter-spacing: -0.05em;
    line-height: 0.85;
    color: var(--cobalt);
  }
  h1 {
    font-size: var(--fs-h2);
  }
  .lede {
    color: var(--ink-2);
  }
  .nf__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-3);
    margin-top: var(--s-3);
  }
</style>
