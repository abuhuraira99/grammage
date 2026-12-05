<script lang="ts">
  /**
   * A provenance ticket: the small tag tied to a number that says where it came from.
   * Opens on hover, focus or tap.
   */
  let { text, label = 'Source' }: { text: string; label?: string } = $props();
  let open = $state(false);
  const id = `ticket-${Math.random().toString(36).slice(2, 9)}`;
</script>

<span class="ticket" class:open>
  <button
    type="button"
    class="ticket__tab"
    aria-describedby={id}
    aria-expanded={open}
    onclick={() => (open = !open)}
    onblur={() => (open = false)}
    onkeydown={(e) => e.key === 'Escape' && (open = false)}
  >
    {label}
  </button>
  <span role="tooltip" {id} class="ticket__body">{text}</span>
</span>

<style>
  .ticket {
    position: relative;
    display: inline-flex;
    vertical-align: middle;
  }
  .ticket__tab {
    display: inline-flex;
    align-items: center;
    height: 1.2rem;
    padding: 0 0.4rem 0 0.55rem;
    border: 1px solid currentColor;
    border-radius: 2px 6px 6px 2px;
    background: transparent;
    font-size: 0.62rem;
    font-weight: 650;
    font-stretch: 80%;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    line-height: 1;
    opacity: 0.72;
    position: relative;
    transition: opacity 150ms var(--ease-out);
  }
  /* The punched hole of a string tag. */
  .ticket__tab::before {
    content: '';
    position: absolute;
    left: 0.17rem;
    width: 0.2rem;
    height: 0.2rem;
    border-radius: 50%;
    border: 1px solid currentColor;
  }
  .ticket__tab:hover,
  .ticket__tab:focus-visible,
  .open .ticket__tab {
    opacity: 1;
  }
  .ticket__body {
    position: absolute;
    z-index: 30;
    bottom: calc(100% + 8px);
    right: -0.5rem;
    width: max-content;
    max-width: min(18rem, 70vw);
    padding: 0.55rem 0.7rem;
    border-radius: 4px;
    background: var(--ink);
    color: var(--pristine);
    font-family: var(--font-mono);
    font-size: 0.68rem;
    line-height: 1.5;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    text-align: left;
    box-shadow: var(--shadow-card);
    opacity: 0;
    visibility: hidden;
    transform: translateY(4px);
    transition:
      opacity 160ms var(--ease-out),
      transform 160ms var(--ease-out),
      visibility 0s linear 160ms;
    pointer-events: none;
  }
  .ticket:hover .ticket__body,
  .ticket:focus-within .ticket__body,
  .open .ticket__body {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
    transition:
      opacity 160ms var(--ease-out),
      transform 160ms var(--ease-out);
  }
</style>
