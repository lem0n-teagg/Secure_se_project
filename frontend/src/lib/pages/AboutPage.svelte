<!-- src/lib/pages/AboutPage.svelte -->
<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import { _ as t } from 'svelte-i18n';

  const dispatch = createEventDispatcher();

  function close() {
    dispatch("close");
  }
</script>

<svelte:head>
  <title>{$t("about.title")}</title>
</svelte:head>

<div class="about-container">
  <button class="close-btn" on:click={close} aria-label={$t("about.closeAria")}>
    <Close />
  </button>

  <h1>{$t("about.headingMain")}</h1>

  <h2>{$t("about.section1.heading")}</h2>
  <p>{$t("about.section1.body")}</p>

  <h2>{$t("about.section2.heading")}</h2>
  <p>{$t("about.section2.body")}</p>

  <h2>{$t("about.section3.heading")}</h2>
  <p>{$t("about.section3.body")}</p>
</div>

<style>
  .about-container {
    max-width: 800px;
    margin: 2rem auto;
    padding: 1.75rem;
    background: var(--cds-layer);
    color: var(--cds-text-primary);
    border: 1px solid var(--cds-border-subtle);
    border-radius: 0.75rem;
    position: relative;

    max-height: calc(100vh - 4rem);
    overflow-y: auto;
    overscroll-behavior: contain;

    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  .about-container::-webkit-scrollbar {
    display: none;
  }

  .close-btn {
    position: absolute;
    top: 0.75rem;
    right: 0.75rem;
    border: none;
    background: transparent;
    padding: 0.25rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--cds-icon-primary);
  }

  .close-btn:hover {
    background: var(--cds-layer-hover);
    border-radius: 4px;
  }

  h1 {
    margin-top: 0;
    font-size: 1.8rem;
  }

  h2 {
    margin-top: 1.5rem;
    margin-bottom: 0.75rem;
  }

  p {
    line-height: 1.6;
    margin-bottom: 0.75rem;
  }
</style>
