<script lang="ts">
  import Mark from './Mark.svelte';
  import PageWeight from './PageWeight.svelte';
</script>

<footer class="footer stock stock--cobalt">
  <div class="wrap footer__grid">
    <div class="footer__brand">
      <a class="brand" href="/" aria-label="Grammage, home">
        <Mark size={34} />
        <span>Grammage</span>
      </a>
      <p>The carbon label for software. Built on the Green Software Foundation’s Software Carbon Intensity specification (ISO/IEC 21031:2024). Grammage is an independent project and is not endorsed by the Foundation.</p>
    </div>

    <nav aria-label="Footer" class="footer__cols">
      <div>
        <h2>Use it</h2>
        <ul>
          <li><a href="/studio">Label studio</a></li>
          <li><a href="/grid">Live grid and time shifting</a></li>
          <li><a href="/claims">Claims checker</a></li>
          <li><a href="/compare">Totals or intensity</a></li>
        </ul>
      </div>
      <div>
        <h2>Read it</h2>
        <ul>
          <li><a href="/method">Method and sources</a></li>
          <li><a href="/method#api">API and badges</a></li>
          <li><a href="https://sci.greensoftware.foundation/" rel="external noopener" target="_blank">SCI specification</a></li>
          <li><a href="https://github.com/abuhuraira99/grammage" rel="external noopener" target="_blank">Source code</a></li>
        </ul>
      </div>
    </nav>
  </div>
  <div class="wrap footer__base">
    <PageWeight />
    <p>No accounts, no cookies, no trackers. Labels live in their own links.</p>
    <p>MIT licensed · Built by <a href="https://www.linkedin.com/in/abu-huraira-dev" rel="external noopener" target="_blank">Abu Huraira</a></p>
  </div>
</footer>

<style>
  .footer {
    padding-block: var(--s-8) var(--s-6);
    margin-top: 0;
  }
  .footer__grid {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
    gap: var(--s-7);
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.65rem;
    text-decoration: none;
    font-size: 1.6rem;
    font-weight: 820;
    font-stretch: 118%;
    letter-spacing: -0.03em;
  }
  .footer__brand p {
    margin-top: var(--s-4);
    color: var(--on-cobalt-2);
    max-width: 46ch;
    font-size: var(--fs-small);
  }
  .footer__cols {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-6);
  }
  h2 {
    font-size: 0.8rem;
    font-weight: 700;
    font-stretch: 85%;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--on-cobalt-2);
    margin-bottom: var(--s-3);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s-2);
  }
  ul a {
    text-decoration: none;
  }
  ul a:hover {
    text-decoration: underline;
  }
  .footer__base {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-3) var(--s-6);
    margin-top: var(--s-8);
    padding-top: var(--s-5);
    border-top: 1px solid var(--on-cobalt-rule);
    font-size: var(--fs-micro);
    color: var(--on-cobalt-2);
  }
  @media (max-width: 48rem) {
    .footer__grid {
      grid-template-columns: 1fr;
      gap: var(--s-6);
    }
  }
</style>
