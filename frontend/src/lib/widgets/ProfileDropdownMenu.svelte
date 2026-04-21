<!-- src/lib/widgets/ProfileDropdownMenu.svelte -->
<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { Button } from "carbon-components-svelte";
  import { _ as t } from 'svelte-i18n';

  export let onClose: (() => void) | undefined;

  const dispatch = createEventDispatcher();

  function handleClose() {
    onClose?.();
  }

  function goToProfile() {
    dispatch("goAccount");
    onClose?.();
  }
</script>

<div class="profile-menu">
  <div class="profile-menu__section">
    <div
      class="menu-item"
      role="button"
      tabindex="0"
      on:click={goToProfile}
      on:keydown={(e) => (e.key == "Enter" || e.key === " ") && goToProfile()}
    >
      <Button kind="ghost">
        {$t("buttons.profile")}
      </Button>
    </div>
  </div>
</div>

<style>
  .profile-menu {
    position: fixed;
    top: 3.25rem; /* just below the header; adjust as needed */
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

  .profile-menu__section {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .profile-menu :global(button) {
    width: 100%;
    justify-content: flex-start;
    box-sizing: border-box;
  }
</style>
