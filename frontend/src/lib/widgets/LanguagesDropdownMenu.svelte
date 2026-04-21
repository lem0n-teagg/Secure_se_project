<!-- src/lib/widgets/LanguageDropdownMenu.svelte -->
<script lang="ts">
  import { Button } from "carbon-components-svelte";
  import Checkmark from "carbon-icons-svelte/lib/Checkmark.svelte";
  import {
    SUPPORTED_LANGUAGES,
    locale,
    setLanguage,
    type LanguageCode
  } from "../i18n";

  // Optional close handler provided by the parent (e.g. to hide the dropdown)
  export let onClose: (() => void) | undefined;

  // Track the current locale from svelte-i18n
  $: currentLocale = $locale as LanguageCode;

  function handleSelect(code: LanguageCode) {
    if (code !== currentLocale) {
      setLanguage(code);
    }
    onClose?.();
  }

  function handleKeyDown(event: KeyboardEvent, code: LanguageCode) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleSelect(code);
    }
  }
</script>

<div class="language-menu">
  <div class="language-menu__section">
    {#each SUPPORTED_LANGUAGES as lang}
      <div
        class="menu-item"
        role="button"
        tabindex="0"
        on:click={() => handleSelect(lang.code)}
        on:keydown={(e) => handleKeyDown(e, lang.code)}
      >
        <Button kind="ghost">
          <span class="language-row">
            <span class="language-label">{lang.label}</span>
            {#if lang.code === currentLocale}
              <span class="language-check">
                <Checkmark />
              </span>
            {/if}
          </span>
        </Button>
      </div>
    {/each}
  </div>
</div>

<style>
  .language-menu {
    position: fixed;
    top: 3.25rem; /* just below the header; align with profile menu */
    right: 1rem;
    z-index: 1000;
    background: var(--cds-layer, #ffffff);
    border-radius: 0.25rem;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    padding: 0.5rem;
    min-width: 220px;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .language-menu__section {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .language-menu :global(button) {
    width: 100%;
    justify-content: flex-start;
    box-sizing: border-box;
  }

  .language-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  .language-label {
    display: inline-flex;
    align-items: center;
  }

  .language-check {
    display: inline-flex;
    align-items: center;
  }
</style>