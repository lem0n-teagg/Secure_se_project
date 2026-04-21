<!-- src/lib/pages/Appointments.svelte -->
<script lang="ts">
  import { Button, ToastNotification } from "carbon-components-svelte";
  import { onMount } from "svelte";
  import { supabase } from "../supabaseClient";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import { _ as t } from 'svelte-i18n';

  type Status = "published" | "accepted" | "completed" | "cancelled";

  type Service = {
    name: string;
    cost: number;
  };

  type Appointment = {
    id: string;
    service: Service;
    date: string;
    hour: number;
    minute: number;
    ampm: "AM" | "PM";
    status: Status;
    description?: string;
    address?: string | null;
  };

  type JobRow = {
    job_id: number;
    created_at: string;
    job_time: string | null;
    status: string | null;
    type: string | null;
    notes: string | null;
    price: number | null;
    address: string | null;
  };

  const hourOptions = Array.from({ length: 12 }, (_, i) => i + 1);
  const minuteOptions = [0, 15, 30, 45];

  function getLocalTodayISO() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function addDaysISO(baseISO: string, days: number) {
    const d = new Date(baseISO + "T00:00:00");
    d.setDate(d.getDate() + days);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  let todayISO = getLocalTodayISO();
  let maxDateISO = addDaysISO(todayISO, 60);

  // ----- character limit helpers (spaces not counted) -----
  function countCharsNoSpaces(text: string) {
    return text.replace(/\s/g, "").length;
  }

  const SERVICE_LIMIT = 50;
  const DESC_LIMIT = 400;
  const ADDRESS_LIMIT = 100;

  // ----- Book state -----
  let selectedServiceName = "";
  let selectedPriceStr = "";
  let selectedDescription = "";
  let selectedAddress = "";

  let prevServiceName = "";
  let prevDescription = "";
  let prevAddress = "";

  let serviceLimitError = "";
  let descriptionLimitError = "";
  let addressLimitError = "";

  let selectedDate = "";
  let hourStr = "";
  let minuteStr = "";
  let ampm: "" | "AM" | "PM" = "";

  let formError = "";

  let jobs: JobRow[] = [];
  let appointments: Appointment[] = [];

  // ----- Delete state -----
  let isDeleteOpen = false;
  let deletingAppointment: Appointment | null = null;

  // ----- More info modal state -----
  let isInfoOpen = false;
  let infoAppointment: Appointment | null = null;

  function openInfo(appt: Appointment) {
    infoAppointment = appt;
    isInfoOpen = true;
  }

  function closeInfo() {
    isInfoOpen = false;
    infoAppointment = null;
  }

  // ----- Auth + toast state -----
  let currentUserId: string | null = null;

  type ToastKind = "error" | "success" | "info" | "warning";
  let showToast = false;
  let toastKind: ToastKind = "error";
  let toastTitle = "";
  let toastSubtitle = "";

  function showToastWithKind(kind: ToastKind, title: string, subtitle = "") {
    toastKind = kind;
    toastTitle = title;
    toastSubtitle = subtitle;
    showToast = true;
  }
  function showErrorToast(title: string, subtitle = "") {
    showToastWithKind("error", title, subtitle);
  }

  function clearForm() {
    selectedServiceName = "";
    selectedPriceStr = "";
    selectedDescription = "";
    selectedAddress = "";

    prevServiceName = "";
    prevDescription = "";
    prevAddress = "";

    serviceLimitError = "";
    descriptionLimitError = "";
    addressLimitError = "";

    selectedDate = "";
    hourStr = "";
    minuteStr = "";
    ampm = "";
    formError = "";

    todayISO = getLocalTodayISO();
    maxDateISO = addDaysISO(todayISO, 60);
  }

  function validateTime(hs: string, ms: string) {
    const h = Number(hs);
    const m = Number(ms);
    if (!Number.isInteger(h) || h < 1 || h > 12) return $t("appointments.errors.invalidTimeHour");
    if (!Number.isInteger(m) || m < 0 || m > 59) return $t("appointments.errors.invalidTimeMinute");
    return "";
  }

  function mapJobStatus(jobStatus: string | null): Status {
    switch (jobStatus) {
      case "accepted":
      case "completed":
      case "cancelled":
        return jobStatus;
      case "published":
      default:
        return "published";
    }
  }

  function mapJobToAppointment(job: JobRow): Appointment {
    const source = job.job_time ?? job.created_at;
    const d = new Date(source);
    const safe = isNaN(d.getTime()) ? new Date() : d;

    const yyyy = safe.getFullYear();
    const mm = String(safe.getMonth() + 1).padStart(2, "0");
    const dd = String(safe.getDate()).padStart(2, "0");
    const date = `${yyyy}-${mm}-${dd}`;

    let hour24 = safe.getHours();
    let minute = safe.getMinutes();
    let ampm: "AM" | "PM" = "AM";

    if (hour24 >= 12) {
      ampm = "PM";
      if (hour24 > 12) hour24 -= 12;
    } else if (hour24 === 0) {
      hour24 = 12;
    }

    const serviceName = job.type ?? "General service";
    const cost = job.price ?? 0;

    let description: string | undefined;
    if (job.notes) {
      try {
        const parsed = JSON.parse(job.notes);
        if (parsed?.description) description = parsed.description;
      } catch {}
    }

    return {
      id: String(job.job_id),
      service: { name: serviceName, cost },
      date,
      hour: hour24,
      minute,
      ampm,
      status: mapJobStatus(job.status),
      description,
      address: job.address
    };
  }

  function statusLabel(status: Status): string {
    switch (status) {
    case "published":
      return $t("appointments.status.published");
    case "accepted":
      return $t("appointments.status.accepted");
    case "completed":
      return $t("appointments.status.completed");
    case "cancelled":
      return $t("appointments.status.cancelled");
    }
  }

  function refreshAppointmentsFromJobs() {
    appointments = jobs.map(mapJobToAppointment);
  }

  async function fetchCurrentUserAndAppointments() {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        showErrorToast(
          $t("errors.account.notLoggedInTitle"),
          $t("appointments.errors.notLoggedInView")
        );
        jobs = [];
        appointments = [];
        return;
      }

      currentUserId = data.user.id;

      const { data: jobRows, error: jobsError } = await supabase
        .from("jobs")
        .select("job_id, created_at, job_time, status, type, notes, price, address")
        .eq("publisher_id", currentUserId)
        .order("created_at", { ascending: false });

      if (jobsError) {
        showErrorToast(
          $t("appointments.errors.loadAppointmentsTitle"),
          jobsError.message
        );
        jobs = [];
        appointments = [];
        return;
      }

      jobs = jobRows ?? [];
      refreshAppointmentsFromJobs();
    } catch (err: any) {
      showErrorToast(
        $t("appointments.errors.unexpectedTitle"),
        err?.message ?? $t("appointments.errors.genericSubtitle")
      );
      jobs = [];
      appointments = [];
    }
  }

  onMount(fetchCurrentUserAndAppointments);

  // ----- input handlers (char limits, spaces not counted) -----
  function onServiceInput(e: Event) {
    const val = (e.target as HTMLInputElement).value;
    if (countCharsNoSpaces(val) <= SERVICE_LIMIT) {
      selectedServiceName = val;
      prevServiceName = val;
      serviceLimitError = "";
    } else {
      selectedServiceName = prevServiceName;
      serviceLimitError = `You can't write more than ${SERVICE_LIMIT} characters.`;
    }
  }

  function onDescriptionInput(e: Event) {
    const val = (e.target as HTMLTextAreaElement).value;
    if (countCharsNoSpaces(val) <= DESC_LIMIT) {
      selectedDescription = val;
      prevDescription = val;
      descriptionLimitError = "";
    } else {
      selectedDescription = prevDescription;
      descriptionLimitError = `You can't write more than ${DESC_LIMIT} characters.`;
    }
  }

  function onAddressInput(e: Event) {
    const val = (e.target as HTMLInputElement).value;
    if (countCharsNoSpaces(val) <= ADDRESS_LIMIT) {
      selectedAddress = val;
      prevAddress = val;
      addressLimitError = "";
    } else {
      selectedAddress = prevAddress;
      addressLimitError = `You can't write more than ${ADDRESS_LIMIT} characters.`;
    }
  }

  function onPriceInput(e: Event) {
    let val = (e.target as HTMLInputElement).value;
    val = val.replace(/[^\d.]/g, "");
    const parts = val.split(".");
    if (parts.length > 2) {
      val = parts[0] + "." + parts.slice(1).join("");
    }
    selectedPriceStr = val;
  }

  async function bookAppointment() {
    formError = "";
    todayISO = getLocalTodayISO();
    maxDateISO = addDaysISO(todayISO, 60);

    if (
      !selectedServiceName ||
      !selectedPriceStr ||
      !selectedDate ||
      !hourStr ||
      !minuteStr ||
      !ampm ||
      !selectedDescription ||
      !selectedAddress
    ) {
      formError = $t("appointments.errors.allFieldsRequired");
      return;
    }

    if (countCharsNoSpaces(selectedServiceName) > SERVICE_LIMIT) {
      formError = $t("appointments.errors.serviceTooLong", { values: { limit: SERVICE_LIMIT }});
      return;
    }

    if (countCharsNoSpaces(selectedDescription) > DESC_LIMIT) {
      formError = $t("appointments.errors.descriptionTooLong", { values: { limit: DESC_LIMIT }});
      return;
    }

    if (countCharsNoSpaces(selectedAddress) > ADDRESS_LIMIT) {
      formError = $t("appointments.errors.addressTooLong", { values: { limit: ADDRESS_LIMIT }});
      return;
    }

    if (selectedDate < todayISO) {
      formError = $t("appointments.errors.pastDate");
      return;
    }
    if (selectedDate > maxDateISO) {
      formError = $t("appointments.errors.tooFarDate", { values: { days: 60 }});
      return;
    }

    const timeErr = validateTime(hourStr, minuteStr);
    if (timeErr) {
      formError = timeErr;
      return;
    }

    const priceNum = Number(selectedPriceStr);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      formError = $t("appointments.errors.invalidPrice");
      return;
    }

    if (!currentUserId) {
      showErrorToast(
        $t("errors.account.notLoggedInTitle"),
        $t("appointments.errors.notLoggedInBook")
      );
      return;
    }

    const hour = Number(hourStr);
    const minute = Number(minuteStr);

    const notesPayload = {
      date: selectedDate,
      hour,
      minute,
      ampm,
      description: selectedDescription
    };

    let hour24 = hour;
    if (ampm === "PM" && hour24 !== 12) hour24 += 12;
    if (ampm === "AM" && hour24 === 12) hour24 = 0;

    const hour24Str = String(hour24).padStart(2, "0");
    const minutePadded = String(minute).padStart(2, "0");
    const jobTime = new Date(`${selectedDate}T${hour24Str}:${minutePadded}:00`);

    const { data, error } = await supabase
      .from("jobs")
      .insert({
        publisher_id: currentUserId,
        status: "published",
        type: selectedServiceName,
        notes: JSON.stringify(notesPayload),
        price: priceNum,
        job_time: jobTime.toISOString(),
        address: selectedAddress
      })
      .select("job_id, created_at, job_time, status, type, notes, price, address")
      .single();

    if (error || !data) {
    showErrorToast(
      $t("appointments.errors.bookFailedTitle"),
      error?.message ?? ""
    );
      return;
    }

    jobs = [data as JobRow, ...jobs];
    refreshAppointmentsFromJobs();

    clearForm();
    showToastWithKind(
      "success",
      $t("appointments.toasts.bookedTitle"),
      $t("appointments.toasts.bookedSubtitle")
    );
  }

  function openDelete(appt: Appointment) {
    deletingAppointment = appt;
    isDeleteOpen = true;
  }

  function closeDelete() {
    isDeleteOpen = false;
    deletingAppointment = null;
  }

  async function confirmDelete(yes: boolean) {
    if (yes && deletingAppointment) {
      const jobId = Number(deletingAppointment.id);
      if (Number.isNaN(jobId)) {
    showErrorToast(
      $t("appointments.errors.cancelFailedTitle"),
      $t("appointments.errors.cancelFailedSubtitle")
    );
        closeDelete();
        return;
      }

      const { data, error } = await supabase
        .from("jobs")
        .update({ status: "cancelled" })
        .eq("job_id", jobId)
        .eq("publisher_id", currentUserId)
        .select("job_id, created_at, job_time, status, type, notes, price, address")
        .single();

      if (error || !data) {
      showErrorToast(
        $t("appointments.errors.cancelFailedTitle"),
        error?.message ?? ""
      );
        closeDelete();
        return;
      }

      jobs = jobs.map((job) => (job.job_id === jobId ? (data as JobRow) : job));
      refreshAppointmentsFromJobs();
      showToastWithKind(
        "success",
        $t("appointments.toasts.cancelledTitle")
      );
    }
    closeDelete();
  }

  function formatTime(a: Appointment) {
    const mm = a.minute.toString().padStart(2, "0");
    return `${a.hour}:${mm} ${a.ampm}`;
  }

  function closeOnKey(e: KeyboardEvent, closeFn: () => void) {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
      e.preventDefault();
      closeFn();
    }
  }
</script>

<svelte:head>
  <title>{$t("appointments.pageTitle")}</title>
</svelte:head>

<div class="layout">
  <!-- LEFT -->
  <section class="left sticky">
    <h1>{$t("appointments.bookTitle")}</h1>

    <div class="book-scroll">
      <div class="grid">
        <div class="labels">
          <div class="lbl">{$t("appointments.labels.service")}</div>
          <div class="lbl">{$t("appointments.labels.price")}</div>
          <div class="lbl">{$t("appointments.labels.date")}</div>
          <div class="lbl">{$t("appointments.labels.time")}</div>
          <div class="lbl">{$t("appointments.labels.address")}</div>
          <div class="lbl">{$t("appointments.labels.description")}</div>
        </div>

        <div class="inputs">
          <div class="row">
            <input
              class="control"
              type="text"
              placeholder={$t("appointments.placeholders.serviceName", {
                values: { limit: SERVICE_LIMIT }
              })}
              bind:value={selectedServiceName}
              on:input={onServiceInput}
            />
            <div class="hint">
              {$t("appointments.hints.charCount", {
                values: {
                  count: countCharsNoSpaces(selectedServiceName),
                  limit: SERVICE_LIMIT
                }
              })}
            </div>
            {#if serviceLimitError}
              <div class="limit-error">{serviceLimitError}</div>
            {/if}
        </div>


        <div class="row price-wrap">
          <span class="price-prefix">$</span>
          <input
            class="control price-input"
            type="text"
            inputmode="decimal"
            placeholder={$t("appointments.placeholders.price")}
            bind:value={selectedPriceStr}
            on:input={onPriceInput}
          />
        </div>

        <div class="row">
          <input
            class="control"
            type="date"
            bind:value={selectedDate}
            min={todayISO}
            max={maxDateISO}
          />
          <div class="hint">
            {$t("appointments.hints.bookUpToDays", { values: { days: 60 } })}
          </div>
        </div>

        <div class="row time">
          <select class="control" bind:value={hourStr}>
            <option value="" disabled selected>Hour</option>
            {#each hourOptions as h}
              <option value={String(h)}>{h}</option>
            {/each}
          </select>

          <select class="control" bind:value={minuteStr}>
            <option value="" disabled selected>Minute</option>
            {#each minuteOptions as m}
              <option value={String(m).padStart(2, "0")}>
                {String(m).padStart(2, "0")}
              </option>
            {/each}
          </select>

          <select class="control" bind:value={ampm}>
            <option value="" disabled selected>AM/PM</option>
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>

          <!-- Address -->
          <div class="row">
            <input
              class="control"
              type="text"
              placeholder={$t("appointments.placeholders.address", {
                values: { limit: ADDRESS_LIMIT }
              })}
              bind:value={selectedAddress}
              on:input={onAddressInput}
            />
            <div class="hint">
              {$t("appointments.hints.charCount", {
                values: {
                  count: countCharsNoSpaces(selectedAddress),
                  limit: ADDRESS_LIMIT
                }
              })}
            </div>
          </div>
        {#if addressLimitError}
          <div class="limit-error">{addressLimitError}</div>
        {/if}
          <div class="row">
            <textarea
              class="control textarea"
              rows="8"
              placeholder={$t("appointments.placeholders.description", {
                values: { limit: DESC_LIMIT }
              })}
              bind:value={selectedDescription}
              on:input={onDescriptionInput}
            ></textarea>
            <div class="hint">
              {$t("appointments.hints.charCount", {
                values: {
                  count: countCharsNoSpaces(selectedDescription),
                  limit: DESC_LIMIT
                }
              })}
            </div>
            {#if descriptionLimitError}
              <div class="limit-error">{descriptionLimitError}</div>
            {/if}
          </div>

          {#if formError}
            <div class="error">{formError}</div>
          {/if}

          <div class="row buttons">
            <Button kind="primary" on:click={bookAppointment}>{$t("appointments.buttons.book")}</Button>
            <Button kind="secondary" on:click={clearForm}>{$t("appointments.buttons.clear")}</Button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- RIGHT -->
  <section class="right">
    <div class="right-header">
      <h1>{$t("appointments.listTitle")}</h1>
    </div>

    <div class="cards scroll-area">
      {#if appointments.length === 0}
        <div class="empty">
          {$t("appointments.emptyList")}
        </div>
      {:else}
        {#each appointments as a (a.id)}
          <div class="card">
            <div class="card-header">
              <div class="title">
                {a.service.name} -
                <div class="price">${a.service.cost}</div>
              </div>

              <span class="pill {a.status}">
                {statusLabel(a.status)}
              </span>
            </div>

            <div class="datetime">
              {a.date} at {formatTime(a)}
            </div>

            {#if a.description}
              <div
                class="more-info"
                role="button"
                tabindex="0"
                on:click={() => openInfo(a)}
                on:keydown={(e) => closeOnKey(e, () => openInfo(a))}
              >
                {$t("appointments.moreInfo")}
              </div>
            {/if}

            <div class="card-actions">
              {#if a.status === "published"}
                <Button
                  kind="danger"
                  on:click={() => openDelete(a)}
                >
                  {$t("appointments.buttons.cancelAppointment")}
                </Button>
              {/if}
            </div>
          </div>
        {/each}
      {/if}
    </div>
  </section>
</div>

<!-- MORE INFO MODAL -->
{#if isInfoOpen && infoAppointment}
  <div
    class="backdrop"
    role="button"
    tabindex="0"
    aria-label="Close more info modal"
    on:click|self={closeInfo}
    on:keydown={(e) => closeOnKey(e, closeInfo)}
  >
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-label={$t("appointments.modals.descriptionDialogLabel")}
      tabindex="0"
      on:click|stopPropagation
      on:keydown|stopPropagation
    >
      <div class="modal-header">
      <h2>{$t("appointments.modals.descriptionTitle")}</h2>
        <button class="modal-close" on:click={closeInfo} aria-label={$t("appointments.modals.closeDescription")}>
          <Close />
        </button>
      </div>

      <div class="modal-body">
        <p class="desc-text">
          {infoAppointment.description ?? $t("appointments.modals.noDescription")}
        </p>
      </div>
    </div>
  </div>
{/if}

<!-- DELETE CONFIRM MODAL -->
{#if isDeleteOpen && deletingAppointment}
  <div
    class="backdrop"
    role="button"
    tabindex="0"
    aria-label="Close delete modal"
    on:click|self={closeDelete}
    on:keydown={(e) => closeOnKey(e, closeDelete)}
  >
    <div
      class="modal small"
      role="dialog"
      aria-modal="true"
      aria-label={$t("appointments.modals.cancelDialogLabel")}
      tabindex="0"
      on:click|stopPropagation
      on:keydown|stopPropagation
    >
      <h2>{$t("appointments.modals.cancelTitle")}</h2>
      <p class="confirm-text">{$t("appointments.modals.cancelBody")}</p>

      <div class="modal-actions">
        <Button kind="primary" on:click={() => confirmDelete(false)}>{$t("appointments.modals.cancelNo")}</Button>
        <Button kind="danger" on:click={() => confirmDelete(true)}>{$t("appointments.modals.cancelYes")}</Button>
      </div>
    </div>
  </div>
{/if}

{#if showToast}
  <div class="toast-container">
    <ToastNotification
      kind={toastKind}
      title={toastTitle}
      subtitle={toastSubtitle}
      timeout={5000}
      lowContrast
      on:close={() => (showToast = false)}
    />
  </div>
{/if}

<style>
  :global(body) {
    background: var(--cds-ui-background);
    font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  }

  .layout {
    display: grid;
    grid-template-columns: 60% 40%;
    height: 100%;
    gap: 18px;
    padding: 18px;
  }

  section {
    background: var(--cds-layer);
    border-radius: 8px;
    padding: 18px 20px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    min-height: 80vh;
  }

  h1 {
    text-align: center;
    font-size: 28px;
    font-weight: 700;
    margin: 6px 0 18px;
  }

  .sticky {
    position: sticky;
    top: 12px;
    align-self: start;
    height: fit-content;
  }

  .book-scroll {
    max-height: calc(80vh - 70px);
    overflow-y: auto;
    padding-right: 6px;
  }

  .grid {
    display: grid;
    grid-template-columns: 120px 1fr;
    gap: 14px;
    align-items: start;
  }

  .labels,
  .inputs {
    display: grid;
    gap: 14px;
    grid-template-rows:
      78px
      38px
      58px
      38px
      78px
      auto;
  }

  .lbl {
    font-weight: 600;
    font-size: 14px;
    color: var(--cds-text-primary);
    display: flex;
    align-items: center;
  }

  .row { width: 100%; }

  .row.time {
    display: grid;
    grid-template-columns: 140px 140px 140px;
    gap: 10px;
  }

  .control {
    width: 100%;
    height: 38px;
    border: 1px solid var(--cds-border-subtle);
    border-radius: 3px;
    padding: 6px 10px;
    font-size: 14px;
    background: var(--cds-field);
    color: var(--cds-text-primary);
    outline: none;
  }

  .textarea {
    height: auto;
    resize: none;
    min-height: unset;
  }

  .hint {
    font-size: 12px;
    opacity: 0.7;
    margin-top: 4px;
    line-height: 1.2;
    height: 16px;
  }

  .limit-error {
    font-size: 12px;
    color: #c00018;
    margin-top: 2px;
    line-height: 1.4;
    white-space: normal;
  }

  .control:focus {
    border-color: var(--cds-focus);
    box-shadow: 0 0 0 2px var(--cds-focus-inset);
  }

  .price-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }
  .price-prefix {
    position: absolute;
    left: 10px;
    font-size: 14px;
    opacity: 0.8;
    pointer-events: none;
  }
  .price-input {
    padding-left: 22px;
  }

  .buttons {
    display: flex;
    gap: 12px;
    margin-top: 6px;
  }

  .error {
    color: #c00018;
    font-size: 13px;
    margin-top: -6px;
  }

  .right {
    display: flex;
    flex-direction: column;
    padding: 0;
  }

  .right-header {
    position: sticky;
    top: 0;
    background: var(--cds-layer);
    z-index: 2;
    padding: 18px 20px 0;
    border-bottom: 1px solid var(--cds-border-subtle);
  }

  .scroll-area {
    overflow-y: auto;
    padding: 16px 20px 20px;
    max-height: calc(80vh - 60px);
    display: grid;
    gap: 16px;
  }

  .empty {
    text-align: center;
    opacity: 0.8;
    padding: 18px 0;
  }

  .card {
    background: var(--cds-layer-accent);
    border: 1px solid var(--cds-border-subtle);
    border-radius: 4px;
    padding: 16px;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }

  .title {
    font-size: 20px;
    font-weight: 700;
    line-height: 1.1;
  }
  .price {
    font-size: 20px;
    font-weight: 700;
    margin-top: 2px;
  }

  .pill {
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 999px;
    align-self: center;
    background: var(--cds-tag-background);
    color: var(--cds-tag-text);
  }
  .pill.published { background: #e7f0ff; color: #1a56db; }
  .pill.accepted { background: #fff3d8; color: #b06a00; }
  .pill.completed { background: #e7f7ea; color: #1c7c37; }
  .pill.cancelled { background: #e0e0e0; color: #555555; }

  .datetime {
    text-align: center;
    font-size: 14px;
    color: var(--cds-text-primary);
    margin: 10px 0 12px;
  }

  .more-info {
    margin: 4px 0 10px;
    font-size: 13px;
    font-weight: 600;
    color: #0f62fe;
    cursor: pointer;
    width: fit-content;
    text-decoration: underline;
  }
  .more-info:hover { opacity: 0.85; }

  .card-actions {
    display: flex;
    gap: 10px;
  }

  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.35);
    display: grid;
    place-items: center;
    z-index: 999;
    padding: 16px;
  }

  .modal {
    width: min(520px, 95vw);
    background: var(--cds-layer);
    border-radius: 6px;
    padding: 16px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.2);
  }
  .modal.small { width: min(380px, 95vw); }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  .modal-close {
    border: none;
    background: transparent;
    cursor: pointer;
    padding: 4px;
    display: grid;
    place-items: center;
    color: var(--cds-icon-primary);
  }
  .modal-close:hover {
    background: var(--cds-layer-hover);
    border-radius: 4px;
  }

  .modal h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 800;
  }

  .desc-text {
    font-size: 14px;
    line-height: 1.6;
    white-space: pre-wrap;
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 14px;
  }

  .confirm-text {
    font-size: 14px;
    color: var(--cds-text-primary);
    margin: 6px 0 14px;
  }

  .toast-container {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 1000;
  }
</style>
