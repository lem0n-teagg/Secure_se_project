<!-- src/lib/widgets/Modal.svelte -->
<script lang="ts">
  export let open: boolean = false;
  export let onClose: (() => void) | undefined;

  let overlayPointerDown = false;

  function close() {
    onClose?.();
  }

  function handleOverlayPointerDown(event: PointerEvent) {
    // Only track if the pointer went down on the backdrop itself
    if (event.target === event.currentTarget) {
      overlayPointerDown = true;
    }
  }

  function handleOverlayPointerUp(event: PointerEvent) {
    // Close only if press *and* release are both on the backdrop
    if (overlayPointerDown && event.target === event.currentTarget) {
      close();
    }
    overlayPointerDown = false;
  }

  function handleOverlayPointerCancel() {
    overlayPointerDown = false;
  }

  // keyboard: handle Enter / Space when overlay is focused
  function handleOverlayKeydown(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      close();
    }
  }
</script>

{#if open}
  <div class="modal-root">
    <div
      class="modal-overlay"
      role="button"
      tabindex="0"
      aria-label="Close dialog"
      on:pointerdown={handleOverlayPointerDown}
      on:pointerup={handleOverlayPointerUp}
      on:pointercancel={handleOverlayPointerCancel}
      on:keydown={handleOverlayKeydown}
    >
      <div class="modal-window" role="dialog" aria-modal="true">
        <slot />
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-root {
    position: fixed;
    inset: 0;
    z-index: 999;
    pointer-events: none;
  }

  .modal-overlay {
    position: absolute;
    inset: 0;
    pointer-events: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(2px);
  }

  .modal-window {
    pointer-events: auto;
    background: var(--cds-layer, #ffffff);
    border-radius: 0.5rem;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    max-width: 90vw;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: visible;
  }
</style>