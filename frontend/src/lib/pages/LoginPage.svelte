<!-- src/lib/pages/LoginPage.svelte -->
<script lang="ts">
  import { Button, FluidForm, InlineNotification, PasswordInput, TextInput } from "carbon-components-svelte";
  import Locked from "carbon-icons-svelte/lib/Locked.svelte";
  import UserFilled from "carbon-icons-svelte/lib/UserFilled.svelte";
  import { _ as t } from 'svelte-i18n';
  import { zxcvbn } from "../security/passwordStrength";
  import { supabase } from "../supabaseClient";
  import { validatePassword } from "../validation/validatePassword";

  export let mode: "login" | "signup" = "login";
  export let loginSuccess: (() => void) | null = null;

  let username: string = "";
  let password: string = "";
  let errorMessage: string | null = null;
  let passwordError: string | null = null;

  let strengthScore: number = 0;
  let strengthLabel: string = "";
  let strengthFeedback: string = "";
  let strengthClass: string = "empty";

  let shakeForm = false;

  function toggleMode() {
    mode = mode === "login" ? "signup" : "login";
    errorMessage = null;
    passwordError = null;

    strengthScore = 0;
    strengthLabel = "";
    strengthFeedback = "";
    strengthClass = "empty";
  }

  $: if (mode === "signup") {
    if (!password) {
      strengthScore = 0;
      strengthLabel = "";
      strengthFeedback = "";
      strengthClass = "empty";
    } else {
      const result = zxcvbn(password);
      strengthScore = result.score;
      strengthLabel = getStrengthLabel(result.score)
      strengthFeedback = "";
      strengthClass = result.score <= 1 ? "weak" : result.score === 2 ? "medium" : "strong";
    }
  }

  function getStrengthLabel(score: number): string {
    switch (score) {
      case 0:
        return "Very weak";
      case 1:
        return "Weak";
      case 2:
        return "Okay";
      case 3:
        return "Strong";
      case 4:
        return "Very strong";
      default:
        return "";
    }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = null;

    if (mode === "signup") {
        const error = validatePassword(password);
        if (error) {
          passwordError = error;
          shakeForm = false;
          const formEl = document.querySelector(".login-form");
          if (formEl) formEl.getBoundingClientRect();
          requestAnimationFrame(() => {
            shakeForm = true;
          })
          return;
        } else {
            passwordError = null;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: username,
          password: password,
        });
        if (signUpError) {
          errorMessage = signUpError.message;
          return;
        }
        loginSuccess?.();
        console.log("Signing up user:", { username, password });
    } else if (mode === "login") {
        passwordError = null;
        const { data, error } = await supabase.auth.signInWithPassword({
          email: username,
          password: password,
        });
        if (error) {
          if (error) {
          errorMessage = error.message;
          shakeForm = false;
          const formEl = document.querySelector(".login-form");
          if (formEl) formEl.getBoundingClientRect();
          requestAnimationFrame(() => {
            shakeForm = true;
          })
          return;
        } else {
            passwordError = null;
        }

        }
        if (loginSuccess) {
          console.log("props passed");
        }
        loginSuccess?.();
        console.log("Logging in user:", { username, password }, data.session, error);
    }
  }
</script>

<main class="login-page">
  <section class="login-card" class:shake={shakeForm}>
    <!-- Row 1: avatar icon -->
    <div class="avatar-row">
      <div class="avatar-icon">
        <UserFilled size={32} />
      </div>
    </div>

    <!-- Row 2: title -->
    <div class="title-row">
      <h2 class="login-title">{mode === "login" ? $t("auth.loginLabel") : $t("auth.signupLabel")}</h2>
    </div>

    <!-- Rows 3–5: Carbon form -->
    <FluidForm class="login-form" on:submit={handleSubmit}>
    <!-- error banner -->
    {#if errorMessage}
      <InlineNotification
        kind="error"
        title={$t("errors.genericTitle")}
        subtitle={errorMessage}
        hideCloseButton={false}
        on:close={() => (errorMessage = null)}
        class="error-notification"
      />
    {/if}
    
    <!-- username -->
    <div class="input-row">
        <span class="input-icon">
        <UserFilled size={16} />
        </span>
        <TextInput
        id="email"
        labelText={$t("auth.emailLabel")}
        placeholder={$t("auth.emailPlaceholder")}
        bind:value={username}
        autocomplete="email"
        required
        />
    </div>

    <!-- password -->
    <div class="input-row">
        <span class="input-icon">
        <Locked size={16} />
        </span>
        <PasswordInput
        id="password"
        labelText={$t("auth.passwordLabel")}
        placeholder={$t("auth.passwordPlaceholder")}
        bind:value={password}
        autocomplete="current-password"
        required
        invalid={mode === "signup" && !!passwordError}
        invalidText={mode === "signup" && passwordError ? passwordError : ""}
        />
    </div>

    <!-- password strength meter -->
    {#if mode === "signup"}
      <div class="password-strength">
        <div class="password-strength-bar">
          <div class={`password-strength-fill ${strengthClass}`}
               style={`width: ${(strengthScore + 1) * 20}%`}
        ></div>
      </div>
      <div class="password-strength-meta">
        {#if strengthLabel}
          <span class="password-strength-label">{strengthLabel}</span>
        {/if}
      </div>
      </div>
    {/if}
    <!-- buttons -->
    <div class="button-row">
      <div class="login-button">
        <Button
        type="submit"
        kind="primary"
        disabled={ !username || !password }
        >
          {mode === "login" ? $t("auth.loginLabel") : $t("auth.signupLabel")}
        </Button>
      </div>
      <Button
      type="button"
      kind="ghost"
      class="mode-toggle-button"
      on:click={toggleMode}
      >
        {mode === "login" ? $t("auth.signupLabel") : $t("auth.loginLabel")}
      </Button>
    </div>
    </FluidForm>
  </section>
</main>

<style>
  .login-card {
    width: 440px;
    max-width: 100%;
    padding: 2rem 2rem 2.5rem;
    border-radius: 0.5rem;
    background: var(--cds-layer, #ffffff);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .error-notification {
    margin-bottom: 1rem;
  }

  .avatar-row {
    display: flex;
    justify-content: center;
  }

  .avatar-icon {
    width: 64px;
    height: 64px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--cds-layer-accent, #e0e0e0);
    color: var(--cds-icon-primary, #161616);
  }

  .title-row {
    text-align: center;
  }

  .login-title {
    margin: 0;
    font-size: 1.5rem;
    color: var(--cds-text-primary, #161616);
  }

  .input-row {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
  }

  .input-icon {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--cds-icon-secondary, #525252);
  }

  .button-row {
    margin-top: 0.5rem;
    position: relative;
    display: flex;
    justify-content: flex-end;
    align-items: center;
  }

  .login-button {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
  }

  .password-strength {
    margin: 0.25rem 0 0.75rem 2.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }

  .password-strength-bar {
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: var(--cds-layer-accent, #e0e0e0);
    overflow: hidden;
  }

  .password-strength-fill {
    display: block;
    height: 100%;
    min-width: 2px;
    width: 0%;
    transition: width 0.2s ease;
  }

  .password-strength-fill.empty {
    background: transparent;
    width: 0 !important;
  }

  .password-strength-fill.weak {
    background-color: #ff0000;
  }

  .password-strength-fill.medium {
    background-color: #ffff00;
  }

  .password-strength-fill.strong {
    background-color: #408000;
  }

  .password-strength-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    font-size: 0.8rem;
    color: var(--cds-text-secondary, #525252);
  }

  .password-strength-label {
    font-weight: 600;
  }

  .password-strength-feedback {
    opacity: 0.85;
  }

  .login-card.shake {
    animation: login-shake 0.4s ease;
  }

  @keyframes login-shake {
    0% { transform: translateX(0); }
    20% { transform: translateX(-6px); }
    40% { transform: translateX(6px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
    100% { transform: translateX(0); }
  }

</style>