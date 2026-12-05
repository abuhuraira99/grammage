<script lang="ts">
  /** Grid picker: cloud regions grouped by provider, then countries. Native select for every device. */
  import { COUNTRY_ZONES, zonesFor } from '../engine/grid';

  let {
    value = $bindable(),
    id,
    allowCustom = false,
    countries = true,
    describedby,
  }: { value: string; id?: string; allowCustom?: boolean; countries?: boolean; describedby?: string } = $props();

  const groups = [
    { label: 'AWS', zones: zonesFor('aws') },
    { label: 'Microsoft Azure', zones: zonesFor('azure') },
    { label: 'Google Cloud', zones: zonesFor('gcp') },
  ];
  const fmt = (g: number) => `${Math.round(g)} g/kWh`;
  const strip = (s: string) => s.replace(/^(AWS|Azure|Google Cloud) /, '');
</script>

<select class="control" {id} bind:value aria-describedby={describedby}>
  {#each groups as grp (grp.label)}
    <optgroup label={grp.label}>
      {#each grp.zones as z (z.key)}
        <option value={z.key}>{strip(z.label)} · {z.place} · {fmt(z.g)}</option>
      {/each}
    </optgroup>
  {/each}
  {#if countries}
    <optgroup label="Countries (national grid average)">
      <option value="country:OWID_WRL">World average</option>
      {#each COUNTRY_ZONES as z (z.key)}
        <option value={z.key}>{z.label} · {fmt(z.g)}</option>
      {/each}
    </optgroup>
  {/if}
  {#if allowCustom}
    <optgroup label="Other">
      <option value="custom">Custom value</option>
    </optgroup>
  {/if}
</select>
