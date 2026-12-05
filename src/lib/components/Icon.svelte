<script lang="ts">
  /** Authored line icons, 24px grid, 1.6 stroke. */
  export type IconName =
    | 'arrow-right'
    | 'arrow-up-right'
    | 'flip'
    | 'copy'
    | 'check'
    | 'link'
    | 'plus'
    | 'minus'
    | 'trash'
    | 'menu'
    | 'close'
    | 'server'
    | 'storage'
    | 'network'
    | 'device'
    | 'print'
    | 'info'
    | 'alert'
    | 'bolt'
    | 'clock'
    | 'globe'
    | 'download';

  let { name, size = 18, label }: { name: IconName; size?: number; label?: string } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.6"
  stroke-linecap="round"
  stroke-linejoin="round"
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
  class="icon"
>
  {#if name === 'arrow-right'}
    <path d="M4 12h15M13 6l6 6-6 6" />
  {:else if name === 'arrow-up-right'}
    <path d="M7 17L17 7M9 7h8v8" />
  {:else if name === 'flip'}
    <path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2" /><path d="M20 4v4h-4M4 20v-4h4" />
  {:else if name === 'copy'}
    <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
  {:else if name === 'check'}
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  {:else if name === 'link'}
    <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" /><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'minus'}
    <path d="M5 12h14" />
  {:else if name === 'trash'}
    <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
  {:else if name === 'menu'}
    <path d="M4 7h16M4 12h16M4 17h16" />
  {:else if name === 'close'}
    <path d="M6 6l12 12M18 6L6 18" />
  {:else if name === 'server'}
    <rect x="4" y="4.5" width="16" height="6" rx="1" /><rect x="4" y="13.5" width="16" height="6" rx="1" /><path d="M7.5 7.5h.01M7.5 16.5h.01" />
  {:else if name === 'storage'}
    <ellipse cx="12" cy="6" rx="7" ry="2.5" /><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" />
  {:else if name === 'network'}
    <circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2.2 2.3 3.3 5 3.3 8s-1.1 5.7-3.3 8c-2.2-2.3-3.3-5-3.3-8s1.1-5.7 3.3-8z" />
  {:else if name === 'device'}
    <rect x="3.5" y="5" width="17" height="11" rx="1.2" /><path d="M2 19h20" />
  {:else if name === 'print'}
    <path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2" /><rect x="7" y="14" width="10" height="6" />
  {:else if name === 'info'}
    <circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.8h.01" />
  {:else if name === 'alert'}
    <path d="M12 4l9 16H3l9-16z" /><path d="M12 10v4.5M12 17.3h.01" />
  {:else if name === 'bolt'}
    <path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z" />
  {:else if name === 'clock'}
    <circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />
  {:else if name === 'globe'}
    <circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z" />
  {:else if name === 'download'}
    <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
  {/if}
</svg>

<style>
  .icon {
    flex: none;
    display: inline-block;
    vertical-align: middle;
  }
</style>
