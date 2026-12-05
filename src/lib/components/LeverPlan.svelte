<script lang="ts">
  import type { Label } from '../engine/types';
  import { applyLevers, planReductions, PRINCIPLE_NAMES, type LeverId, type LeverParams } from '../engine/levers';
  import { computeSci } from '../engine/sci';
  import { massText, percent } from '../engine/format';

  let { label, params, unit }: { label: Label; params: LeverParams; unit: string } = $props();

  let plan = $derived(planReductions(label, params));
  let chosen = $state<LeverId[]>([]);
  let base = $derived(computeSci(label).sci);
  let combined = $derived(chosen.length ? computeSci(applyLevers(label, chosen, params)).sci : base);
  let combinedSaving = $derived(base > 0 ? (base - combined) / base : 0);
  let best = $derived(Math.max(0.0001, ...plan.map((p) => p.saving)));

  function toggle(id: LeverId) {
    chosen = chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id];
  }
</script>

<div class="plan">
  <ol class="plan__list">
    {#each plan as p (p.id)}
      <li class="lever" class:lever--na={!p.applicable}>
        <div class="lever__main">
          <span class="lever__principle lever__principle--{p.principle}">{PRINCIPLE_NAMES[p.principle]}</span>
          <h3>{p.title}</h3>
          <p>{p.applicable ? p.detail : p.reason}</p>
        </div>
        <div class="lever__effect">
          {#if p.applicable}
            <span class="lever__saving num">−{percent(p.saving)}</span>
            <span class="lever__bar" aria-hidden="true"><span style="width:{(p.saving / best) * 100}%"></span></span>
            <span class="lever__after num">{massText(p.sciAfter)} per {unit}</span>
            <label class="lever__pick">
              <input type="checkbox" checked={chosen.includes(p.id)} onchange={() => toggle(p.id)} />
              Include in plan
            </label>
          {:else}
            <span class="lever__na">Does not apply</span>
          {/if}
        </div>
      </li>
    {/each}
  </ol>
  <div class="plan__total" aria-live="polite">
    {#if chosen.length}
      With {chosen.length} {chosen.length === 1 ? 'change' : 'changes'}:
      <strong class="num">{massText(combined)} per {unit}</strong>, <strong class="num">{percent(combinedSaving)}</strong> lower than today.
    {:else}
      Tick the changes you would make. Combined savings are recalculated together, not added up, because levers overlap.
    {/if}
  </div>
</div>

<style>
  .plan {
    display: grid;
    gap: var(--s-4);
  }
  .plan__list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
  }
  .lever {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(12rem, 16rem);
    gap: var(--s-5);
    padding-block: var(--s-4);
    border-top: 1px solid var(--rule);
  }
  .lever--na {
    opacity: 0.62;
  }
  .lever__main {
    display: grid;
    gap: 0.25rem;
    align-content: start;
  }
  .lever h3 {
    font-size: 1.05rem;
    font-weight: 700;
  }
  .lever p {
    font-size: var(--fs-small);
    color: var(--ink-2);
    max-width: 70ch;
  }
  .lever__principle {
    font-size: 0.7rem;
    font-weight: 650;
    font-stretch: 82%;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--ink-3);
  }
  .lever__effect {
    display: grid;
    gap: 0.3rem;
    align-content: start;
  }
  .lever__saving {
    font-size: 1.6rem;
    font-weight: 800;
    font-stretch: 112%;
    letter-spacing: -0.02em;
    line-height: 1;
  }
  .lever__bar {
    display: block;
    height: 6px;
    background: var(--mist-light);
    border-radius: 2px;
    overflow: hidden;
  }
  .lever__bar span {
    display: block;
    height: 100%;
    background: var(--cobalt-mark);
    border-radius: 2px;
    transition: width 400ms var(--ease-out);
  }
  .lever__after {
    font-size: var(--fs-micro);
    color: var(--ink-3);
  }
  .lever__pick {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: var(--fs-small);
    font-weight: 600;
    cursor: pointer;
    margin-top: 0.2rem;
  }
  .lever__na {
    font-size: var(--fs-small);
    color: var(--ink-3);
  }
  .plan__total {
    padding: var(--s-4);
    border-radius: 4px;
    background: var(--pristine);
    border: 1px solid var(--rule);
    font-size: var(--fs-small);
  }
  @media (max-width: 40rem) {
    .lever {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--s-3);
    }
  }
</style>
