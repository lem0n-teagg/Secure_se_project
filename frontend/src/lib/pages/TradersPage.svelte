<!-- src/lib/pages/TradersPage.svelte -->
<script lang="ts">
  import {
    Button,
    InlineNotification,
    Select,
    SelectItem,
    Tile,
  } from "carbon-components-svelte";

  import { onMount } from "svelte";
  import { supabase } from "../supabaseClient";
  import { _ as t } from 'svelte-i18n';

  type JobStatus = "published" | "accepted" | "completed" | "cancelled";

  type JobStatusLabel = "Published" | "Accepted" | "Completed" | "Cancelled";

  interface UiJob {
    id: number;
    serviceName: string;
    value: number;
    address: string | null;
    status: JobStatusLabel;
    rawStatus: JobStatus;
    date: string;
    time: string;
    jobTime: string | null;
    accepterId: string | null;
  }

  const statusLabelMap: Record<JobStatus, JobStatusLabel> = {
    published: "Published",
    accepted: "Accepted",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  const TOAST_TIMEOUT = 4000;

  let filterBy: "soonest" | "highest" = "soonest";

  let showAcceptToast = false;
  let showDeclineToast = false;
  let showStartToast = false;
  let showCompleteToast = false;

  let availableJobs: UiJob[] = [];
  let currentJobs: UiJob[] = [];
  let sortedAvailableJobs: UiJob[] = [];

  let userId: string | null = null;
  let loading = false;
  let fetchErrorMsg = "";

  onMount(async () => {
    await loadUserAndJobs();
  });

  async function loadUserAndJobs() {
    loading = true;
    fetchErrorMsg = "";

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        fetchErrorMsg = $t("jobs.errors.mustBeLoggedInTrader");
        return;
      }

      userId = user.id;

      const { data, error } = await supabase
        .from("jobs")
        .select(
          "job_id, type, notes, price, address, status, job_time, accepter_id"
        )
        .in("status", ["published", "accepted", "completed"])
        .order("job_time", { ascending: true });

      if (error) {
        throw error;
      }

      const rows = (data ?? []) as any[];

      const uiJobs: UiJob[] = rows.map((row) => {
        const rawStatus = (row.status ?? "published") as JobStatus;
        const name: string =
          row.type ??
          row.notes ??
          "Untitled job";

        const jobTimeIso: string | null = row.job_time ?? null;
        let date = "";
        let time = "";

        if (jobTimeIso) {
          const dt = new Date(jobTimeIso);
          if (!Number.isNaN(dt.getTime())) {
            date = dt.toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            });
            time = dt.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
            });
          }
        }

        return {
          id: row.job_id,
          serviceName: name,
          value: typeof row.price === "number" ? row.price : 0,
          address: row.address ?? null,
          status: statusLabelMap[rawStatus],
          rawStatus,
          date,
          time,
          jobTime: jobTimeIso,
          accepterId: row.accepter_id ?? null,
        };
      });

      availableJobs = uiJobs.filter((job) => job.rawStatus === "published");
      currentJobs = uiJobs.filter(
        (job) =>
          (job.rawStatus === "accepted" || job.rawStatus === "completed") &&
          job.accepterId === userId
      );

      updateSortedAvailableJobs();
    } catch (err: any) {
      console.error("Failed to load jobs:", err);
      fetchErrorMsg =
        err?.message ?? "Unknown error while loading jobs. Please try again.";
    } finally {
      loading = false;
    }
  }

  function updateSortedAvailableJobs() {
    const jobsCopy = [...availableJobs];

    if (filterBy === "highest") {
      jobsCopy.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    } else {
      // Default / "soonest" – sort by jobTime ascending, then by value desc
      jobsCopy.sort((a, b) => {
        const aTime = a.jobTime ? Date.parse(a.jobTime) : Number.POSITIVE_INFINITY;
        const bTime = b.jobTime ? Date.parse(b.jobTime) : Number.POSITIVE_INFINITY;

        if (aTime !== bTime) {
          return aTime - bTime;
        }

        return (b.value ?? 0) - (a.value ?? 0);
      });
    }

    sortedAvailableJobs = jobsCopy;
  }

  $: updateSortedAvailableJobs();

  async function acceptJob(job: UiJob) {
    if (!userId) {
      fetchErrorMsg = $t("jobs.errors.mustBeLoggedInAccept");
      return;
    }

    showAcceptToast = false;

    try {
      const { data, error } = await supabase
        .from("jobs")
        .update({ status: "accepted", accepter_id: userId })
        .eq("job_id", job.id)
        .eq("status", "published")
        .select();

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        fetchErrorMsg = $t("jobs.errors.noLongerAvailable");
        return;
      }

      await loadUserAndJobs();

      showAcceptToast = true;
      setTimeout(() => {
        showAcceptToast = false;
      }, TOAST_TIMEOUT);
    } catch (err: any) {
      console.error("Failed to accept job:", err);
      fetchErrorMsg =
        err?.message ?? $t("jobs.errors.acceptUnknown");
    }
  }

  async function completeJob(jobId: number) {
    if (!userId) {
      fetchErrorMsg = $t("jobs.errors.mustBeLoggedInComplete");
      return;
    }

    showCompleteToast = false;

    try {
      const { data, error } = await supabase
        .from("jobs")
        .update({ status: "completed" })
        .eq("job_id", jobId)
        .eq("accepter_id", userId)
        .eq("status", "accepted")
        .select();

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        fetchErrorMsg = $t("jobs.errors.cannotMarkCompleted");
        return;
      }

      await loadUserAndJobs();

      showCompleteToast = true;
      setTimeout(() => {
        showCompleteToast = false;
      }, TOAST_TIMEOUT);
    } catch (err: any) {
      console.error("Failed to complete job:", err);
      fetchErrorMsg =
        err?.message ?? $t("jobs.errors.loadUnknown");
    }
  }
</script>

<svelte:head>
  <title>{$t("jobs.pageTitle")}</title>
</svelte:head>

<main class="page">
  <!--  wrapper container -->
  <div class="traders-container">

    <!-- LEFT: Available Jobs -->
    <section class="panel panel--left">
      <div class="panel-head">
        <h1 class="panel-title">{$t("jobs.availableTitle")}</h1>

        <div class="filter-box">
          <Select bind:value={filterBy} labelText="">
            <SelectItem value="highest" text={$t("jobs.filters.highest")} />
            <SelectItem value="soonest" text={$t("jobs.filters.soonest")} />
          </Select>
        </div>
      </div>

      {#if showAcceptToast}
        <InlineNotification
          kind="success"
          title={$t("jobs.toasts.acceptedTitle")}
          subtitle={$t("jobs.toasts.acceptedSubtitle")}
          lowContrast
        />
      {/if}

      {#if showDeclineToast}
        <InlineNotification
          kind="warning"
          title={$t("jobs.toasts.declinedTitle")}
          subtitle={$t("jobs.toasts.declinedSubtitle")}
          lowContrast
        />
      {/if}

      {#if sortedAvailableJobs.length === 0}
        <p class="empty">{$t("jobs.emptyAvailable")}</p>
      {:else}
        <div class="list-scroll">
          {#each sortedAvailableJobs as job}
            <Tile class="job-tile">
              <div class="job-header">
                <h3 class="job-name">{job.serviceName}</h3>
                <div class="job-value">${job.value}</div>
              </div>

              <div class="job-meta">
                <div><strong>Date:</strong> {job.date}</div>
                <div><strong>Time:</strong> {job.time}</div>
              </div>

              <div class="job-address">
                <strong>Address:</strong> {job.address}
              </div>

              <div class="job-actions">
                <Button size="small" kind="primary" on:click={() => acceptJob(job)}>
                  {$t("jobs.buttons.accept")}
                </Button>
              </div>
            </Tile>
          {/each}
        </div>
      {/if}
    </section>

    <!-- RIGHT: Current Jobs -->
    <section class="panel panel--right">
      <h2 class="panel-title panel-title--small">
        {$t("jobs.currentTitle")}
      </h2>

      {#if showStartToast}
        <InlineNotification
          kind="info"
          title={$t("jobs.toasts.startedTitle")}
          subtitle={$t("jobs.toasts.startedSubtitle")}
          lowContrast
        />
      {/if}

      {#if showCompleteToast}
        <InlineNotification
          kind="success"
          title={$t("jobs.toasts.completedTitle")}
          subtitle={$t("jobs.toasts.completedSubtitle")}
          lowContrast
        />
      {/if}

      {#if currentJobs.length === 0}
        <p class="empty">{$t("jobs.emptyCurrent")}</p>
      {:else}
        <div class="list-scroll">
          {#each currentJobs as job}
            <Tile class="job-tile job-tile--current">
              <div class="job-header">
                <h3 class="job-name">{job.serviceName}</h3>
                <div class="job-value">${job.value}</div>
              </div>

              <div class="job-meta">
                <div><strong>{$t("jobs.labels.date")}:</strong> {job.date}</div>
                <div><strong>{$t("jobs.labels.time")}:</strong> {job.time}</div>
              </div>

              <div class="job-address">
                <strong>Address:</strong> {job.address}
              </div>

              <div class="current-footer">
                <span class={"status status--" + job.status.toLowerCase()}>
                  {job.status}
                </span>

                <div class="job-actions">
                  {#if job.status === "Accepted"}
                    <Button size="small" kind="primary" on:click={() => completeJob(job.id)}>
                      {$t("jobs.buttons.complete")}
                    </Button>
                  {/if}
                </div>
              </div>
            </Tile>
          {/each}
        </div>
      {/if}
    </section>

  </div>
</main>

<style>
  :global(html, body) {
    height: 100%;
    margin: 0;
    overflow: hidden;
    background: var(--cds-ui-background);
  }

  :global(.bx--content) {
    padding: 0 !important;
    max-width: none !important;
    min-width: 0 !important;
  }

  .page {
    width: 100%;
    height: 100dvh;
    padding: clamp(0.5rem, 1.5vw, 1rem);
    box-sizing: border-box;
  }

  /* manage shrink */
  .traders-container {
    display: grid;
    grid-template-columns: minmax(0, 6fr) minmax(0, 4fr);
    gap: clamp(0.75rem, 0.1vw, 1rem);
    width: 100%;
    height: 100%;
    min-width: 0;
  }

  .panel {
    min-width: 0;
    background: var(--cds-layer);
    border-radius: 12px;
    border: 1px solid var(--cds-border-subtle);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 6px 18px rgba(0,0,0,0.06);
  }

  .panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 1.25rem;
    border-bottom: 1px solid var(--cds-border-subtle);
    background: var(--cds-layer);
    position: sticky;
    top: 0;
    z-index: 2;
  }

  .panel-title {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 700;
    color: var(--cds-text-primary);
  }

  .panel-title--small {
    padding: 1rem 1.25rem;
    font-size: 1.05rem;
    border-bottom: 1px solid var(--cds-border-subtle);
    background: var(--cds-layer);
    position: sticky;
    top: 0;
    z-index: 2;
    margin: 0;
    color: var(--cds-text-primary)
  }

  .filter-box {
    width: 170px;
    flex-shrink: 0;
  }

  .list-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 0.9rem 1rem 1.1rem;
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }

  .job-tile {
    background: var(--cds-layer-accent);
    border: 1px solid var(--cds-border-subtle);
    border-radius: 8px;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .job-tile--current {
    background: var(--cds-layer-accent);
    border-color: var(--cds-border-strong);
  }

  .job-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.75rem;
  }

  .job-name {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    flex: 1;
    word-break: break-word;
    color: var(--cds-text-primary)
  }

  .job-value {
    font-weight: 700;
    font-size: 1rem;
    white-space: nowrap;
    color: var(--cds-link-primary);
  }

  .job-meta {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.4rem 0.8rem;
    font-size: 0.92rem;
    color: var(--cds-link-secondary);
  }

  .job-address {
    font-size: 0.92rem;
    color: var(--cds-text-primary);
    background: var(--cds-layer);
    border: 1px dashed var(--cds-border-subtle);
    padding: 0.5rem;
    border-radius: 4px;
    word-break: break-word;
  }

  .job-actions {
    margin-top: 0.25rem;
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .current-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 0.4rem;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .status {
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 600;
    text-transform: capitalize;
    white-space: nowrap;
  }

  .status--accepted { background: #e8f0fe; color: #1a56db; }
  .status--started  { background: #fff7e6; color: #b45309; }
  .status--completed { background: #e6f9ed; color: #15803d; }

  .empty {
    padding: 1rem;
    color: var(--cds-text-secondary);
  }

  @media (max-width: 900px) {
    :global(html, body) { overflow: auto; }

    .traders-container {
      grid-template-columns: 1fr;
      height: auto;
    }

    .job-meta {
      grid-template-columns: 1fr;
    }

    .job-actions {
      justify-content: flex-start;
    }

    .current-footer {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.5rem;
    }
  }
</style>
