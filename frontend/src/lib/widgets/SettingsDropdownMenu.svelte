<!-- src/lib/widgets/SettingsDropdownMenu.svelte -->
<script lang="ts">
  import { onMount } from "svelte";
  import { Toggle } from "carbon-components-svelte";
  import { _ as t } from "svelte-i18n";
  import {
    switchTheme,
    switchThemeToSystemPreference,
    type Theme
  } from "../switchingThemes";

  // Row 1: "Use system theme"
  let useSystemTheme = true;

  // Row 2: "Light/Dark" (false = light, true = dark)
  let manualDark = false;

  onMount(() => {
    if (typeof document === "undefined") {
      return;
    }

    const root = document.documentElement;
    const dataTheme = root.dataset.theme as Theme | undefined;

    let currentTheme: Theme;

    if (dataTheme === "light" || dataTheme === "dark") {
      currentTheme = dataTheme;
    } else {
      currentTheme = switchThemeToSystemPreference();
    }

    useSystemTheme = true;
    manualDark = currentTheme === "dark";
  });

  function handleUseSystemToggle(
    event: CustomEvent<{ toggled: boolean }>
  ) {
    const toggled = event.detail.toggled;
    useSystemTheme = toggled;

    if (useSystemTheme) {
      const theme = switchThemeToSystemPreference();
      manualDark = theme === "dark";
    } else {
      const theme: Theme = manualDark ? "dark" : "light";
      switchTheme(theme);
    }
  }

  function handleManualToggle(
    event: CustomEvent<{ toggled: boolean }>
  ) {
    const toggled = event.detail.toggled;
    manualDark = toggled;

    if (!useSystemTheme) {
      const theme: Theme = manualDark ? "dark" : "light";
      switchTheme(theme);
    }
  }
</script>

<div class="settings-menu">
  <div class="settings-menu__section">
    <!-- Row 1: Use system theme -->
    <div class="settings-row">
      <div class="settings-row__text">
        <div class="settings-row__title">
          {$t("settings.useSystemTheme") || "Use system theme"}
        </div>
      </div>

      <div class="settings-row__control">
        <Toggle
          hideLabel={true}
          labelText={$t("settings.useSystemTheme") || "Use system theme"}
          labelA=""
          labelB=""
          size="sm"
          toggled={useSystemTheme}
          on:toggle={handleUseSystemToggle}
        />
      </div>
    </div>

    <!-- Row 2: Dark mode toggle -->
    <div class="settings-row {useSystemTheme ? 'settings-row--disabled' : ''}">
      <div class="settings-row__text">
        <div class="settings-row__title">
          {$t("settings.darkMode") || "Dark mode"}
        </div>
      </div>

      <div class="settings-row__control">
        <Toggle
          hideLabel={true}
          labelText={$t("settings.darkMode") || "Dark mode"}
          size="sm"
          labelA=""
          labelB=""
          toggled={manualDark}
          disabled={useSystemTheme}
          on:toggle={handleManualToggle}
        />
      </div>
    </div>
  </div>
</div>

<style>
  .settings-menu {
    position: fixed;
    top: 3.25rem; /* align with header, similar to ProfileDropdownMenu */
    right: 3.25rem; /* slightly left of the profile menu */
    z-index: 1000;
    background: var(--cds-layer, #ffffff);
    border-radius: 0.25rem;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    padding: 0.5rem;
    min-width: 220px;
    display: flex;
    flex-direction: column;
  }

  .settings-menu__section {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .settings-row {
    padding: 0.25rem 0;
    border-radius: 0.25rem;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.75rem;
  }

  .settings-row__control {
    margin-left: auto;
    display: flex;
    align-items: center;
  }

  .settings-row:hover {
    background-color: var(--cds-hover-ui, #f4f4f4);
  }

  .settings-row__text {
    display: flex;
    flex-direction: column;
  }

  .settings-row__title {
    font-weight: 600;
  }

  .settings-row--disabled {
    opacity: 0.5;
    pointer-events: none;
  }
</style>
