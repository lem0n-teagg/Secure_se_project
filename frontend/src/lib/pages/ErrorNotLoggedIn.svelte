<!-- src/lib/pages/ErrorNotLoggedIn.svelte -->
<script lang="ts">
  import { _ as t } from 'svelte-i18n';
  import { Tile } from "carbon-components-svelte";
  import MisuseOutline from "carbon-icons-svelte/lib/MisuseOutline.svelte";

  let title: string = $t("errors.account.notLoggedInTitle");
  let message: string = $t("errors.account.notLoggedInMessage");
</script>

<section class="error-not-logged-in">
  <Tile class="error-card">
    <div class="error-card__header">
      <MisuseOutline class="error-card__icon" aria-hidden="true" />
      <h2 class="error-card__title">{title}</h2>
    </div>
    <p class="error-card__message">{message}</p>
  </Tile>
</section>

<style>
  .error-not-logged-in {
    padding: 1.5rem;
  }

  .error-card {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    border-radius: 0.5rem;
  }

  .error-card__header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .error-card__icon {
    color: var(--cds-support-error, #da1e28);
    flex-shrink: 0;
  }

  .error-card__title {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--cds-text-primary, #161616);
  }

  .error-card__message {
    margin: 0;
    font-size: 0.875rem;
    color: var(--cds-text-secondary, #525252);
  }
</style>
