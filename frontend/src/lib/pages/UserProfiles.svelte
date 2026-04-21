<!-- src/lib/pages/UserProfiles.svelte -->
<script lang="ts">
  import { Button, Form, Select, SelectItem, Checkbox, TextInput, InlineNotification } from "carbon-components-svelte";
  import { createEventDispatcher, onMount } from "svelte";
  import { AU_TIMEZONES, tzCodeToOffset, offsetToTzCode } from "../constants/timezones";
  import { SUPPORTED_LANGUAGES } from "../i18n";
  import { supabase } from "../supabaseClient";
  import { _ as t} from "svelte-i18n";

  type Role = "customer" | "trader";
  type SaveStatus = "idle" | "success" | "error";

  let saveStatus: SaveStatus = "idle";
  let saveErrorMessage = "";

  interface Account {
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    home_address: string;
    preferred_language: string;
    time_zone: string;
    roles: Role[];
  }

  const requiredFields: (keyof Account)[] = [
    "first_name",
    "last_name",
    "email",
    "mobile",
    "home_address",
    "preferred_language",
    "time_zone",
  ]

  function roleStringToArray(role: string | null): Role[] {
    if (!role) return [];
    if (role === "both") return ["customer", "trader"];
    if (role === "trader") return ["trader"];
    if (role === "customer") return ["customer"];
    return [];
  }

  const emptyAccount: Account = {
    first_name: "",
    last_name: "",
    email: "",
    mobile: "",
    home_address: "",
    preferred_language: "en",
    time_zone: "",
    roles: [],
  };

  let account: Account = { ...emptyAccount};
  let form: Account = { ...emptyAccount};
  let isSaving = false;
  const dispatch = createEventDispatcher<{ save: Account}>();

  $: isFormValid = requiredFields.every((field) => {
    const value = form[field];

    if (typeof value === "string") {
      return value.trim().length > 0;
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    return value !== null && value !== undefined;
  });

  $: console.log("DEBUG | form:", form, "isFormValid:", isFormValid);

  onMount(async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user){
      console.error("No authenticated user", userError);
      return;
    }

    const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

    if (error) {
      console.error("Error loading profile", error);
      return;
    }

    const loaded: Account = {
      ...emptyAccount,
      email: user.email ?? "",
    };

    if (data) {
      const tzCode = offsetToTzCode(data.tz);
      console.log("DB tz value:", data.tz, typeof data.tz);

      loaded.first_name = data.first_name ?? "";
      loaded.last_name = data.last_name ?? "";
      loaded.email = data.email ?? loaded.email;
      loaded.mobile = data.mobile_no ?? "";
      loaded.home_address = data.home_address ?? "";
      loaded.preferred_language = data.pref_lang ?? "en";
      loaded.time_zone = tzCode || "";
      loaded.roles = roleStringToArray(data.role);
    }

    account = { ...loaded};
    form = { ...loaded};
  });

  $: initials = 
    (account.first_name?.[0] ?? "").toUpperCase() +
    (account.last_name?.[0] ?? "").toUpperCase();

  $: fullName = `${account.first_name} ${account.last_name}`

  $: roleLabels =
    account.roles?.length
    ? account.roles.map((r) => (r === "customer" ? $t("profile.roles.customer") : $t("profile.roles.trader")))
    : [$t("profile.summary.rolesUnassigned")];
    function resetForm() {
        form = { ...account };
    }

    function toggleRole(role : Role, checked: boolean) {
      if (checked) {
        if (!form.roles.includes(role)) {
          form.roles = [... form.roles, role];
        }
      } else {
        form.roles = form.roles.filter((r) => r !== role);
      }
    }

    async function handleSave(event: SubmitEvent) {
        event.preventDefault();

        if (!isFormValid || isSaving) return;
        isSaving = true;
        saveStatus = "idle";
        saveErrorMessage = "";

        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
            console.error("No authenticated user", userError)
            saveStatus = "error";
            saveErrorMessage = $t("profile.errors.notLoggedIn");
            isSaving = false;
            return;
        }

        // convert form format into supabase format
        const tzOffset = form.time_zone ? tzCodeToOffset(form.time_zone) : null;

        let dbRole: string;
        const uniqueRoles = Array.from(new Set(form.roles));
        if (uniqueRoles.length === 2) {
          dbRole = "both";
        } else if (uniqueRoles.length === 1){
          dbRole = uniqueRoles[0];
        } else dbRole = null;

        const { error: upsertError } = await supabase
        .from("profiles") //public.profiles
        .upsert({
            id: user.id,
            username: form.email || user.email,
            first_name: form.first_name || null,
            last_name: form.last_name || null,
            email: form.email || null,
            mobile_no: form.mobile || null,
            home_address: form.home_address || null,
            pref_lang: form.preferred_language || null,
            tz: tzOffset,
            role: dbRole,
            updated_at: new Date().toISOString(),
        });

        if (upsertError) {
            console.error("Failed to update profile", upsertError);
            saveStatus = "error";
            saveErrorMessage = $t("profile.errors.saveFailed");
            isSaving = false;
            return;
        }

        account = { ...form };
        dispatch("save", account);

        saveStatus = "success";
        isSaving = false;
    }
</script>

<svelte:head>
  <title>{$t("profile.pageTitle")}</title>
</svelte:head>

<main class="account-page">
    <section class="account-layout">
        <aside class="summary-panel">
            <div class="avatar">
                <span>{initials}</span>
            </div>

            <div class="summary-text">
                <h1 class="full-name">{fullName}</h1>
                <p class="email">{account.email}</p>

                <div class="role-pill-container">
                    {#each roleLabels as label}
                        <span class="role-pill">{label}</span>
                    {/each}
                </div>
            </div>
        </aside>

        <section class="details-panel">
            <h2 class="section-title">{$t("profile.sections.accountDetails")}</h2>
            <Form on:submit={handleSave} class="details-form">
                <div class="two-column">
                    <TextInput
                        id="first_name"
                        labelText={$t("profile.labels.firstName")}
                        bind:value={form.first_name}
                        required
                    />
                    <TextInput
                        id="last_name"
                        labelText={$t("profile.labels.lastName")}
                        bind:value={form.last_name}
                        required
                    />
                </div>
                    <TextInput
                        id="email"
                        type="email"
                        labelText={$t("profile.labels.email")}
                        bind:value={form.email}
                        required
                    />
                    <TextInput
                        id="phone"
                        labelText={$t("profile.labels.phone")}
                        placeholder={$t("profile.placeholders.phone")}
                        bind:value={form.mobile}
                    />
                    <TextInput
                        id="home_address"
                        labelText={$t("profile.labels.homeAddress")}
                        placeholder={$t("profile.placeholders.homeAddress")}
                        bind:value={form.home_address}
                    />

                    <div class="three-column">
                        <Select
                            id="preferredLanguage"
                            class="control"
                            labelText={$t("profile.labels.preferredLanguage")}
                            bind:selected={form.preferred_language}  
                        >
                            {#each SUPPORTED_LANGUAGES as lang}
                                <SelectItem value={lang.code} text={lang.label} />
                            {/each}
                        </Select>

                        <Select
                            labelText={$t("profile.labels.timeZone")}
                            bind:selected={form.time_zone}
                        >
                            {#each AU_TIMEZONES as tz}
                                <SelectItem value={tz.code} text={tz.label} />
                            {/each}
                        </Select>

                        <div class="role-group">
                            <span class="role-label">{$t("profile.labels.roles")}</span>
                            <div class="role-options">
                              <Checkbox
                                  id="role-customer"
                                  labelText={$t("profile.roles.customer")}
                                  checked={form.roles.includes("customer")}
                                  on:change={(event) => toggleRole("customer", (event.target as HTMLInputElement).checked)}
                              />
                              <Checkbox
                                id="role-trader"
                                labelText={$t("profile.roles.trader")}
                                checked={form.roles.includes("trader")}
                                on:change={(event) => toggleRole("trader", (event.target as HTMLInputElement).checked)}
                              />
                            </div>
                          </div>
                    </div>
                
                    <div class="button-row">
                      {#if saveStatus === "success"}
                        <InlineNotification
                          title={$t("profile.notifications.successTitle")}
                          subtitle={$t("profile.notifications.successSubtitle")}
                          kind="success"
                          lowContrast
                          on:close={() => (saveStatus = "idle")}
                        />
                      {:else if saveStatus === "error"}
                        <InlineNotification
                          title={$t("profile.notifications.errorTitle")}
                          subtitle={saveErrorMessage}
                          kind="error"
                          lowContrast
                          on:close={() => (saveStatus = "idle")}
                        />
                      {/if}
                        <Button kind="secondary" type="button" on:click={resetForm}>{$t("profile.buttons.reset")}</Button>
                        <Button kind="primary" type="submit" 
                          disabled={!isFormValid || isSaving}
                        >
                          {#if isSaving}
                            {$t("profile.buttons.saving")}
                          {:else}
                            {$t("profile.buttons.save")}
                          {/if}
                        </Button>
                    </div>
            </Form>
        </section>
    </section>
</main>

<style>
  .account-page {
    padding: 1.5rem;
    box-sizing: border-box;
  }

  .account-layout {
    max-width: 960px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 5fr);
    gap: 1.5rem;
  }

  .summary-panel {
    background: var(--cds-layer);
    border-radius: 12px;
    border: 1px solid var(--cds-border-subtle);
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  }

  .avatar {
    width: 80px;
    height: 80px;
    border-radius: 999px;
    background: var(--cds-layer-accent);
    color: var(--cds-text-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.4rem;
    font-weight: 700;
    margin-bottom: 1rem;
  }

  .summary-text {
    text-align: center;
  }

  .full-name {
    margin: 0 0 0.25rem;
    font-size: 1.4rem;
    color: var(--cds-text-primary);
  }

  .email {
    margin: 0 0 0.75rem;
    font-size: 0.9rem;
    color: var(--cds-text-secondary);
    word-break: break-all;
  }

  .role-pill-container {
    display: flex;
    gap: 0.4rem;
    justify-content: center;
    flex-wrap: wrap;
  }

  .role-pill {
    background: var(--cds-tag-background);
    color: var(--cds-tag-text);
    padding: 0.25rem 0.75rem;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 600;
  }

  .role-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .role-label {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--cds-text-primary)
  }

  .role-options {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .details-panel {
    background: var(--cds-layer);
    border-radius: 12px;
    border: 1px solid var(--cds-border-subtle);
    padding: 1.5rem;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  }

  .section-title {
    margin: 0 0 1rem;
    font-size: 1.2rem;
    font-weight: 600;
    color: var(--cds-text-primary);
  }

  :global(.bx--form-item) {
    margin-bottom: 1rem;
  }

  .two-column {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
    
  }

  .three-column {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1rem;
  }

  .button-row {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 0.5rem;
  }

  @media (max-width: 900px) {
    .account-layout {
      grid-template-columns: 1fr;
    }

    .summary-panel {
      order: -1;
    }

    .two-column {
      grid-template-columns: 1fr;
    }
  }
</style>