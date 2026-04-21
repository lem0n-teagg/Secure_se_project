<script lang="ts">

  // i18n init
  import { i18nReady } from "./lib/i18n";
  const setupResult = i18nReady

  // custom pages
  import AboutPage from "./lib/pages/AboutPage.svelte";
  import Appointments from "./lib/pages/Appointments.svelte";
  import ErrorNotLoggedIn from "./lib/pages/ErrorNotLoggedIn.svelte";
  import LoginPage from "./lib/pages/LoginPage.svelte";
  import TradersPage from "./lib/pages/TradersPage.svelte";
  import UserProfiles from "./lib/pages/UserProfiles.svelte";
  import ErrorWrongRole from "./lib/pages/ErrorWrongRole.svelte";
  import ReportCOVID from "./lib/pages/ReportCOVID.svelte";

  // custom widgets
  import Modal from "./lib/widgets/Modal.svelte";
  import ProfileDropdownMenu from "./lib/widgets/ProfileDropdownMenu.svelte";
  import SettingsDropdownMenu from "./lib/widgets/SettingsDropdownMenu.svelte";
  import WindowCloseBar from "./lib/widgets/WindowCloseBar.svelte";
  import LanguagesDropdownMenu from "./lib/widgets/LanguagesDropdownMenu.svelte";

  // homepage components
  import {
    Column,
    Content,
    Grid,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    Loading,
    Row,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent
  } from "carbon-components-svelte";

  import { _ as t } from 'svelte-i18n';

  import { onMount } from "svelte";

  import { switchThemeToSystemPreference } from "./lib/switchingThemes";

  import { supabase } from "./lib/supabaseClient";

  import { UserAvatarFilledAlt } from "carbon-icons-svelte";
  import Earth from "carbon-icons-svelte/lib/Earth.svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";
  import Logout from "carbon-icons-svelte/lib/Logout.svelte";
  import SettingsAdjust from "carbon-icons-svelte/lib/SettingsAdjust.svelte";

  type UserRole = "customer" | "trader" | "both" | null;
  let userRole: UserRole = null;

  // UI states
  let isLoggedIn = false;
  let isSideNavOpen = false;
  let showLoginModal = false;
  let showNotLoggedInModal = false;
  let showProfileMenu = false;
  let showSettingsMenu = false;
  let showAboutModal = false; 
  let showWrongRoleModal = false;
  let showLanguagesMenu = false;

  type Page = "home" | "appointments" | "traders" | "account" | "report-covid" | "about"; //Add remaining pages.
  let currentPage: Page = "home"

  // UI handlers
  async function handleLogoutClick() {
    showSettingsMenu = false;
    showProfileMenu = false;

    if (isLoggedIn) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Error signing out:", error.message);
        return;
      }
      isLoggedIn = false;
      userRole = null;
      showProfileMenu = false;
      currentPage = "home"
    } else {
      showNotLoggedInModal = true;
    }
    closeAllPopups();
  }

  function handleAvatarClick() {
    closeAllPopups();
    if (isLoggedIn) showProfileMenu = !showProfileMenu;
    else showLoginModal = true;
  }

  async function handleLoginSuccess() {
    isLoggedIn = true;
    showLoginModal = false;

    await loadAndSetUserRole();
    closeAllPopups();
  }

  function closeAllPopups() {
    showProfileMenu = false;
    showLoginModal = false;
    showLanguagesMenu = false;
    showNotLoggedInModal = false;
    showSettingsMenu = false;
    showWrongRoleModal = false;
    showAboutModal = false;
    currentPage = "home";
  }

  function showWrongRoleError() {
    closeAllPopups();
    showWrongRoleModal = true;
  }

  function requireLogin(): boolean {
    if (!isLoggedIn) {
      showNotLoggedInModal = true;
      return false;
    }
    return true;
  }

  function handleAppointmentsNavClick() {
    if (!requireLogin()) return;
    if (userRole === "customer" || userRole === "both") {
      currentPage = "appointments";
    } else {
      showWrongRoleError();
    }
  }

  function handleJobsNavClick() {
    if (!requireLogin()) return;
    if (userRole === "trader" || userRole === "both") {
      currentPage = "traders";
    } else {
      showWrongRoleError();
    }
  }

  function handleCovidNavClick() {
    if (!requireLogin()) return;
    if (userRole === "trader" || userRole === "both") {
      currentPage = "report-covid";
    } else {
      showWrongRoleError();
    }
  }


  async function loadAndSetUserRole() {
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error("Error fetching authenticated user:", userError);
        userRole = null;
        return;
      }

      const userId = userData?.user?.id;
      if (!userId) {
        userRole = null;
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      if (profileError) {
        console.error("Error fetching user profile role:", profileError);
        userRole = null;
        return;
      }

      const role = profile?.role as UserRole | null;
      if (role === "customer" || role === "trader" || role === "both") {
        userRole = role;
      } else {
        userRole = null;
      }
    } catch (err) {
      console.error("Unexpected error while loading user role:", err);
      userRole = null;
    }
  }


  // debug tools
  if (import.meta.env.DEV) {
    (window as any).debugApp = {
      setLoggedIn(v: boolean) {
        isLoggedIn = v;
      }
    }
  }

  // on mount: set initial theme according to system preference
  onMount(() => {
    switchThemeToSystemPreference();

    const initAuth = async () => {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if(error) {
        console.error("Error restoring session", error);
        return;
      }

      isLoggedIn = !!session?.user;

      if (session?.user) {
        await loadAndSetUserRole();
      } else {
        userRole = null;
      }

      supabase.auth.onAuthStateChange((_event, newSession) => {
        isLoggedIn = !!newSession?.user;
        if (newSession?.user) {
          loadAndSetUserRole();
        } else {
          userRole = null;
        }
      });
    };

    initAuth();
  });

</script>

{#await setupResult}
  <p>Loading...</p>
{:then}
  <main>
    <Header
      class="app-header"
      persistentHamburgerMenu={true}
      company={$t("names.companyName")}
      platformName={$t("names.commercialName")}
      bind:isSideNavOpen>
      <svelte:fragment slot="skip-to-content">
        <SkipToContent />
      </svelte:fragment>
      <HeaderUtilities>
        <div class="header-settings-wrapper">
          <HeaderGlobalAction
            iconDescription= {$t("header.Language")}
            tooltipAlignment="start"
            icon={Earth}
            on:click={() => {closeAllPopups(); showLanguagesMenu = !showLanguagesMenu;}}
          />
          <HeaderGlobalAction
            iconDescription={$t("header.help")}
            tooltipAlignment="start"
            icon={Help}
            on:click={() => (currentPage = "about")}
          />
          <HeaderGlobalAction
            iconDescription={$t("header.settings")}
            tooltipAlignment="start"
            icon={SettingsAdjust}
            on:click={() => {closeAllPopups(); showSettingsMenu = !showSettingsMenu}}
          />
        </div>
        <HeaderGlobalAction
          iconDescription={$t("header.profile")}
          icon={UserAvatarFilledAlt}
          on:click={handleAvatarClick}
        />
        <HeaderGlobalAction
          iconDescription={$t("header.logout")}
          icon={Logout}
          on:click={handleLogoutClick}
        />
      </HeaderUtilities>
    </Header>
    <SideNav bind:isOpen={isSideNavOpen}>
      <SideNavItems>
        <SideNavLink
          text={$t("nav.appointments")}
          isSelected={currentPage === "appointments"}
          on:click={handleAppointmentsNavClick}
         />
         <SideNavLink
          text={$t("nav.jobs")}
          isSelected={currentPage === "traders"}
          on:click={handleJobsNavClick}
        />
        <SideNavLink
          text={$t("nav.reportCovid")}
          isSelected={currentPage === "report-covid"}
          on:click={handleCovidNavClick}
        />
      </SideNavItems>
    </SideNav>

    <Content>
        {#if currentPage === "appointments"}
    <Appointments />
        {:else if currentPage === "traders"}
        <TradersPage />
        {:else if currentPage === "report-covid"}
    <ReportCOVID />
        {:else if currentPage === "account"}
        <UserProfiles />
        {:else if currentPage === "about"}
        <AboutPage on:close={() => (currentPage = "home")} />
  {:else}
    <Grid>
      <Row>
        <Column>
          <h1>{$t("nav.welcome")}</h1>
        </Column>
      </Row>
    </Grid>
  {/if}
    </Content>


    <!-- profile dropdown menu -->
    {#if isLoggedIn && showProfileMenu}
      <ProfileDropdownMenu
        onClose={() => (showProfileMenu = false)}
        on:goAccount={() => {
          currentPage = "account";
          showProfileMenu = false
        }}
      />
    {/if}

    <!-- about modal-->
    <Modal open={showAboutModal} onClose={() => (showAboutModal = false)}>
      <WindowCloseBar onClose={() => (showAboutModal = false)} />
        <AboutPage />
    </Modal>

    <!-- languages dropdown menu -->
    {#if showLanguagesMenu}
      <LanguagesDropdownMenu
        onClose={() => (showLanguagesMenu = false)}
      />
    {/if}

    <!-- settings dropdown menu -->
    {#if showSettingsMenu}
      <SettingsDropdownMenu
        on:close={() => (showSettingsMenu = false)}
      />
    {/if}

    <!-- login modal -->
    <Modal open={showLoginModal} onClose={closeAllPopups}>
      <WindowCloseBar
        onClose={closeAllPopups}
      />
      <LoginPage
        mode="login"
        loginSuccess={handleLoginSuccess}
      />
    </Modal>

    <!-- not logged in error modal -->
    <Modal open={showNotLoggedInModal} onClose={closeAllPopups}>
      <WindowCloseBar
        onClose={closeAllPopups}
      />
      <ErrorNotLoggedIn />
    </Modal>

    <!-- wrong role error modal -->
    <Modal open={showWrongRoleModal} onClose={closeAllPopups}>
      <WindowCloseBar
        onClose={closeAllPopups}
      />
      <ErrorWrongRole />
    </Modal>
  </main>
{:catch error}
  <p>Error loading: {error.message}</p>
{/await}

<style>
  /* Hide tooltip text and bubble only for header icon-only buttons */
  /* Hide the assistive text bubble on hover/focus */
  :global(.bx--header .bx--btn--icon-only:hover .bx--assistive-text),
  :global(.bx--header .bx--btn--icon-only:focus .bx--assistive-text) {
    display: none !important;
  }

  /* Hide the tooltip “bubble” (::before) Carbon draws for icon-only buttons */
  :global(
    .bx--header
    .bx--btn.bx--btn--icon-only.bx--tooltip__trigger.bx--tooltip--a11y::before
  ) {
    display: none !important;
  }

  /* SideNav */
  :global(.bx--side-nav) {
    background: var(--cds-layer) !important;
  }

  :global(.bx--side-nav__link-text) {
    color: var(--cds-text-primary) !important;
  }

  :global(.bx--side-nav__link:hover),
  :global(.bx--side-nav__link:focus) {
    background: var(--cds-layer-hover) !important;
  }

  :global(.bx--side-nav__link--current),
  :global(.bx--side-nav__link--current .bx--side-nav__link-text) {
    background: var(--cds-layer-selected) !important;
  }
</style>
