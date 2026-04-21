<!-- src/lib/pages/ReportCOVID.svelte -->
<script lang="ts">
    import {
      Button,
      Checkbox,
      Form,
      InlineNotification,
      Select,
      SelectItem,
      TextArea,
      TextInput
    } from "carbon-components-svelte";

    import { supabase } from "../supabaseClient";
    import { onMount } from "svelte";

    import { _ as t } from 'svelte-i18n';

    let showSuccess = false;
    let showError = false;
    let errorMessage = ""

  interface CovidReportData {
    fullName: string;
    email: string;
    homeAddress: string;
    diagnosisDate: string;
    diagnosisTime: string;
    testMethod: string;
    placeOfDiagnosis: string;
    lastDayWorked: string;
    visitedFloor: string;
    confirm: boolean;
  }

  let form: CovidReportData = {
    fullName: "",
    email: "",
    homeAddress: "",
    diagnosisDate: "",
    diagnosisTime: "",
    testMethod: "",
    placeOfDiagnosis: "",
    lastDayWorked: "",
    visitedFloor: "",
    confirm: false
  };

  onMount(async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      console.error("No authenticated user", userError);
      return;
    }

    const { data, error: ProfileError } = await supabase
      .from("profiles")
      .select("first_name, last_name, email, home_address")
      .eq("id", user.id)
      .maybeSingle();
    
    if (ProfileError) {
      console.error("Error loading profile", ProfileError);
      return;
    }

    if (data) {
      const fullName = `${data.first_name ?? ""} ${data.last_name ?? ""}`.trim();

      form = {
        ...form,
        fullName,
        email: data.email ?? "",
        homeAddress: data.home_address ?? "",
      };
    }
  });

  async function handleSubmit() {
    event.preventDefault();

    showSuccess = false;
    showError = false;
    errorMessage = ""

    if (!form.confirm) {
      showError = true;
      errorMessage = $t("errors.infoConfirmationRequired");
      return;
    }
    
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      showError = true;
      errorMessage = $t("errors.account.notLoggedInMessage");
      return;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ covid_safe: false })
      .eq("id", user.id);

    if (updateError) {
      showError = true;
      errorMessage = $t("errors.genericMessage");
      return;
    }

    showSuccess = true;
    console.log("Form submitted:", form);
  }

  function clearForm() {
    form = {
      fullName: "",
      email: "",
      homeAddress: "",
      diagnosisDate: "",
      diagnosisTime: "",
      testMethod: "",
      placeOfDiagnosis: "",
      lastDayWorked: "",
      visitedFloor: "",
      confirm: false
    };
  }
</script>

<svelte:head>
  <title>Report COVID</title>
</svelte:head>

<div class="covid-form-container">
  <Form class="covid-form" on:submit={handleSubmit}>
    {#if showSuccess}
      <InlineNotification
        kind="success"
        title={$t("covid.reportSubmittedTitle")}
        subtitle={$t("covid.reportSubmittedMessage")}
        lowContrast
        on:close={() => (showSuccess = false)}
      />
    {/if}

    {#if showError}
      <InlineNotification
        kind="error"
        title={$t("covid.cannotSubmitTitle")}
        subtitle={errorMessage}
        lowContrast
        on:close={() => (showSuccess = false)}
      />
    {/if}

    <h2>{$t("covid.formTitle")}</h2>

    <TextInput
      id="fullName"
      labelText={$t("auth.fullName")}
      bind:value={form.fullName}
      required
    />
      <TextInput
      id="email"
      type="email"
      labelText={$t("auth.emailLabel")}
      bind:value={form.email}
      required
    />
      <TextInput
      id="homeAddress"
      labelText={$t("appointments.labels.address")}
      bind:value={form.homeAddress}
      required
    />
      <TextInput
      id="diagnosisDate"
      type="date"
      labelText={$t("covid.diagnosisDateLabel")}
      bind:value={form.diagnosisDate}
      required
    />
      <TextInput
      id="diagnosisTime"
      type="time"
      labelText={$t("covid.diagnosisTimeLabel")}
      bind:value={form.diagnosisTime}
      required
    />
    <Select
      id="testMethod"
      labelText={$t("covid.testMethodLabel")}
      bind:selected={form.testMethod}
      required
    >
      <SelectItem value="" text="Select..." />
      <SelectItem value="PCR" text={$t("covid.PCRlabel")} />
      <SelectItem value="Rapid Antigen" text={$t("covid.rapidAntigenLabel")} />
      <SelectItem value="Other" text={$t("covid.otherLabel")} />
    </Select>
    <TextArea
      id="LocationLast24Hours"
      labelText={$t("covid.last48QLabel")}
      rows={3}
      bind:value={form.visitedFloor}
      required
    />
    <Checkbox
      id="confirm"
      labelText={$t("covid.confirmationLabel")}
      bind:checked={form.confirm}
      required
    />
    <div class="button-row">
      <Button kind="primary" type="submit">Submit</Button>
      <Button kind="secondary" type="button" on:click={clearForm}>Clear</Button>
    </div>
  </Form>
</div>

<style>
  .button-row {
    display: flex;
    gap: 12px;
  }


.covid-form-container {
  background: var(--cds-layer);
  border: 1px solid var(--cds-border-subtle);
  border-radius: 12px;
  padding: 24px;
  margin: 16px auto;
  max-width: 650px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.06);
}

.covid-form-container h2 {
  color: var(--cds-text-primary);
  margin-top: 0;
}

</style>