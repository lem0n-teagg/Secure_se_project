<!-- src/lib/widgets/WindowCloseBar.svelte-->
<script lang="ts">

  import Close from "carbon-icons-svelte/lib/Close.svelte";

  export let onClose: (() => void) | undefined;

  function handleClose() {
    onClose?.();
  }
  export let backgroundColor: string = "var(--cds-layer, #ffffff)";
  export let iconColor: string = "var(--cds-text-primary, #161616)";
 </script>

 <div
  class="window-close-bar"
  style={`background-color: ${backgroundColor};`}>
  <button
    type="button"
    class="window-close-bar__button"
    aria-label="Close window"
    on:click={handleClose}>
      <Close fill={iconColor}/>
  </button>
</div>

<style>
  .window-close-bar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    height: 2.5rem; /* fixed height */
    padding: 0 0.75rem;
    box-sizing: border-box;
    border-top-left-radius: 0.5rem;
    border-top-right-radius: 0.5rem;
    border-bottom: 1px solid var(--cds-border-subtle, #e0e0e0);
  }

  .window-close-bar__button {
    border: none;
    background: transparent;
    padding: 0.25rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .window-close-bar__button :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .window-close-bar__button:focus-visible {
    outline: 2px solid var(--cds-focus, #0f62fe);
    outline-offset: 2px;
  }
</style>