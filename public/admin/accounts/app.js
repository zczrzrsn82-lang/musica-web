(() => {
const config = window.MUSICA_ADMIN_CONFIG;
const loginPanel = document.querySelector("#login-panel");
const adminShell = document.querySelector("#admin-shell");
const loginMessage = document.querySelector("#login-message");
const accountStatus = document.querySelector("#account-status");
const accountResults = document.querySelector("#account-results");
const featureStatus = document.querySelector("#feature-status");
const featureFlagsContainer = document.querySelector("#feature-flags");
const appIconsContainer = document.querySelector("#app-icons");
const appIconStatus = document.querySelector("#app-icon-status");
const whatsNewStatus = document.querySelector("#whats-new-status");
const whatsNewItems = document.querySelector("#whats-new-items");
const whatsNewReleases = document.querySelector("#whats-new-releases");
const destinationOptions = [
  ["dashboard", "Home"], ["connections", "Connect"], ["groups", "Friends & Groups"],
  ["sound_map", "Sound Map"], ["settings", "Settings"]
];
const featureFlagKeys = [
  "dashboard_editor", "live_atmosphere_testing", "musica_mac_beta",
  "advanced_reporting", "snapchat_experiments", "developer_tools", "experimental_features"
];

if (window.location.protocol === "file:") {
  loginMessage.textContent = "Open the local web server to sign in securely.";
  const link = document.createElement("a");
  link.href = "http://localhost:4173/";
  link.textContent = "Open Musica Admin";
  loginMessage.append(document.createElement("br"), link);
  document.querySelector("#google-login").disabled = true;
} else if (!window.supabase?.createClient || !config?.supabaseUrl || !config?.supabasePublishableKey || config.supabaseUrl.includes("YOUR_PROJECT_REF") || config.supabasePublishableKey === "sb_publishable_REPLACE_ME") {
  loginMessage.textContent = "This admin portal still needs its public Supabase configuration.";
  document.querySelector("#google-login").disabled = true;
} else {
  const supabase = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: { persistSession: true, detectSessionInUrl: true, flowType: "pkce" }
  });

  document.querySelector("#google-login").addEventListener("click", async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
    if (error) loginMessage.textContent = error.message;
  });

  document.querySelector("#account-search").addEventListener("submit", async event => {
    event.preventDefault();
    const query = document.querySelector("#account-query").value.trim();
    if (query.length < 2) { accountStatus.textContent = "Enter at least two characters."; return; }
    accountStatus.textContent = "Searching…";
    accountResults.replaceChildren();
    const { data, error } = await supabase.rpc("musica_admin_find_accounts", { p_query: query, p_limit: 20 });
    if (error) { accountStatus.textContent = "Search was not authorised or could not be completed."; return; }
    accountStatus.textContent = data?.length ? "" : "No accounts found.";
    for (const account of data ?? []) accountResults.append(accountRow(account));
  });

  function accountRow(account) {
    const row = document.createElement("article"); row.className = "account";
    const detail = document.createElement("div");
    detail.innerHTML = `<strong>${escapeHTML(account.username ? "@" + account.username : account.display_name || "Musica account")}</strong><small>${escapeHTML(account.account_status || "active")} · ${escapeHTML(account.role || "user")}</small>`;
    const button = document.createElement("button");
    const suspended = account.account_status === "suspended";
    button.className = suspended ? "secondary" : "danger";
    button.textContent = suspended ? "Lift ban" : "Ban";
    button.addEventListener("click", async () => {
      const isBanned = !suspended;
      const reason = window.prompt(isBanned ? "Reason for ban" : "Reason for lifting ban", "") ?? "";
      if (isBanned && !reason.trim()) return;
      button.disabled = true;
      const { error } = await supabase.rpc("musica_admin_set_account_enforcement", {
        p_target_user_id: account.musica_user_id,
        p_action: isBanned ? "ban" : "restore",
        p_reason: reason.trim(),
        p_duration_days: null,
        p_guideline: "",
        p_decision_source: "human_reviewed"
      });
      button.disabled = false;
      if (error) { accountStatus.textContent = "The server rejected that account action."; return; }
      accountStatus.textContent = isBanned ? "Account banned and active sessions revoked." : "Account ban lifted; the account can sign in again.";
      accountStatus.className = "status ok";
      account.account_status = isBanned ? "banned" : "active";
      row.replaceWith(accountRow(account));
    });
    row.append(detail, button); return row;
  }

  function renderFeatureFlags() {
    featureFlagsContainer.replaceChildren();
    for (const key of featureFlagKeys) {
      const card = document.createElement("article"); card.className = "feature";
      const detail = document.createElement("div"); detail.innerHTML = `<strong>${escapeHTML(key.replaceAll("_", " "))}</strong><small>Global experimental control</small>`;
      const button = document.createElement("button"); button.className = "secondary"; button.textContent = "Set status";
      button.addEventListener("click", async () => {
        const enabled = window.confirm(`Enable ${key}? Choose Cancel to disable it.`);
        const reason = window.prompt("Reason for this global change", "") ?? "";
        if (!reason.trim()) return;
        button.disabled = true;
        const { error } = await supabase.rpc("musica_admin_set_experimental_feature_flag", { p_feature_key: key, p_is_enabled: enabled, p_reason: reason.trim() });
        button.disabled = false;
        featureStatus.textContent = error ? "The server rejected that feature change." : `${key} was ${enabled ? "enabled" : "disabled"}.`;
        featureStatus.className = error ? "status" : "status ok";
      });
      card.append(detail, button); featureFlagsContainer.append(card);
    }
  }

  function destinationSelect(value = "dashboard") {
    const select = document.createElement("select"); select.className = "item-destination";
    for (const [key, label] of destinationOptions) {
      const option = document.createElement("option"); option.value = key; option.textContent = label; option.selected = key === value; select.append(option);
    }
    return select;
  }

  function addWhatsNewItem(item = {}) {
    if (whatsNewItems.children.length >= 6) { whatsNewStatus.textContent = "A release can contain up to six rows."; return; }
    const row = document.createElement("article"); row.className = "release-item";
    const field = (label, className, value, max, wide = false) => {
      const wrapper = document.createElement("label"); if (wide) wrapper.className = "wide"; wrapper.textContent = label;
      const input = document.createElement("input"); input.className = className; input.required = className !== "item-badge"; input.maxLength = max; input.value = value || ""; wrapper.append(input); return wrapper;
    };
    row.append(
      field("Title", "item-title", item.title, 60),
      field("SF Symbol", "item-symbol", item.symbol_name || "sparkles", 80),
      field("Description", "item-body", item.body, 180, true),
      field("Badge (optional)", "item-badge", item.badge, 20)
    );
    const destination = document.createElement("label"); destination.textContent = "Opens"; destination.append(destinationSelect(item.destination)); row.append(destination);
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "danger wide"; remove.textContent = "Remove row"; remove.addEventListener("click", () => row.remove()); row.append(remove);
    whatsNewItems.append(row);
  }

  function readWhatsNewItems() {
    return Array.from(whatsNewItems.children).map((row, index) => ({
      id: `feature-${index + 1}`,
      title: row.querySelector(".item-title").value.trim(),
      body: row.querySelector(".item-body").value.trim(),
      symbol_name: row.querySelector(".item-symbol").value.trim(),
      badge: row.querySelector(".item-badge").value.trim() || null,
      destination: row.querySelector(".item-destination").value
    }));
  }

  function fillWhatsNewForm(release) {
    document.querySelector("#whats-new-version").value = release.target_version || "";
    document.querySelector("#whats-new-eyebrow").value = release.eyebrow || "Musica";
    document.querySelector("#whats-new-title").value = release.title || "What's New";
    document.querySelector("#whats-new-summary").value = release.summary || "";
    document.querySelector("#whats-new-button-title").value = release.primary_button_title || "Explore Now";
    document.querySelector("#whats-new-primary-destination").value = release.primary_destination || "dashboard";
    whatsNewItems.replaceChildren(); for (const item of release.items || []) addWhatsNewItem(item);
  }

  async function renderWhatsNew() {
    whatsNewReleases.replaceChildren();
    const { data, error } = await supabase.rpc("musica_admin_list_whats_new");
    if (error) { whatsNewStatus.textContent = "What's New releases could not be loaded."; return; }
    for (const release of data ?? []) {
      const card = document.createElement("article"); card.className = "account";
      const detail = document.createElement("div"); detail.innerHTML = `<strong>${escapeHTML(release.target_version)} · revision ${release.revision}</strong><small>${release.is_published ? "published" : "unpublished"} · ${escapeHTML(release.title)}</small>`;
      const edit = document.createElement("button"); edit.type = "button"; edit.className = "secondary"; edit.textContent = "Edit"; edit.addEventListener("click", () => fillWhatsNewForm(release));
      card.append(detail, edit); whatsNewReleases.append(card);
    }
  }

  const primaryDestination = document.querySelector("#whats-new-primary-destination");
  for (const [key, label] of destinationOptions) { const option = document.createElement("option"); option.value = key; option.textContent = label; primaryDestination.append(option); }
  document.querySelector("#add-whats-new-item").addEventListener("click", () => addWhatsNewItem());
  addWhatsNewItem({ title: "New feature", body: "Tell people what changed.", symbol_name: "sparkles", badge: "New", destination: "dashboard" });

  document.querySelector("#whats-new-form").addEventListener("submit", async event => {
    event.preventDefault(); const items = readWhatsNewItems();
    if (!items.length) { whatsNewStatus.textContent = "Add at least one feature row."; return; }
    whatsNewStatus.textContent = "Publishing…";
    const { error } = await supabase.rpc("musica_admin_publish_whats_new", {
      p_target_version: document.querySelector("#whats-new-version").value.trim(),
      p_eyebrow: document.querySelector("#whats-new-eyebrow").value.trim(),
      p_title: document.querySelector("#whats-new-title").value.trim(),
      p_summary: document.querySelector("#whats-new-summary").value.trim(),
      p_primary_button_title: document.querySelector("#whats-new-button-title").value.trim(),
      p_primary_destination: primaryDestination.value,
      p_items: items
    });
    whatsNewStatus.textContent = error ? "The server rejected this release. Check every field." : "Update card published.";
    whatsNewStatus.className = error ? "status" : "status ok"; if (!error) renderWhatsNew();
  });

  document.querySelector("#unpublish-whats-new").addEventListener("click", async () => {
    const version = document.querySelector("#whats-new-version").value.trim(); if (!version) { whatsNewStatus.textContent = "Enter the version to unpublish."; return; }
    const { data, error } = await supabase.rpc("musica_admin_unpublish_whats_new", { p_target_version: version });
    whatsNewStatus.textContent = error ? "The server rejected that request." : (data ? `${version} was unpublished.` : `${version} was not found.`);
    whatsNewStatus.className = error ? "status" : "status ok"; if (!error) renderWhatsNew();
  });

  async function renderAppIcons() {
    appIconsContainer.replaceChildren();
    appIconStatus.textContent = "Loading app icons…";
    const { data, error } = await supabase.rpc("musica_admin_list_app_icon_controls");
    if (error) { appIconStatus.textContent = "App-icon controls could not be loaded."; return; }
    appIconStatus.textContent = data?.length ? "" : "No app-icon controls have been seeded yet.";
    for (const icon of data ?? []) {
      const card = document.createElement("article"); card.className = "feature";
      const detail = document.createElement("div");
      detail.innerHTML = `<strong>${escapeHTML(icon.display_name)}</strong><small>${escapeHTML(icon.icon_name)} · ${icon.is_enabled ? "enabled" : "disabled"}</small>`;
      const button = document.createElement("button");
      button.className = icon.is_enabled ? "danger" : "secondary";
      button.textContent = icon.is_enabled ? "Disable" : "Enable";
      button.addEventListener("click", async () => {
        const reason = window.prompt(icon.is_enabled ? "Reason for disabling this icon" : "Reason for enabling this icon", "") ?? "";
        if (!reason.trim()) return;
        button.disabled = true;
        const { error: updateError } = await supabase.rpc("musica_admin_set_app_icon_status", {
          p_icon_name: icon.icon_name, p_is_enabled: !icon.is_enabled, p_reason: reason.trim()
        });
        button.disabled = false;
        if (updateError) { appIconStatus.textContent = "The server rejected that app-icon change."; return; }
        icon.is_enabled = !icon.is_enabled;
        appIconStatus.textContent = `${icon.display_name} was ${icon.is_enabled ? "enabled" : "disabled"}.`;
        appIconStatus.className = "status ok";
        renderAppIcons();
      });
      card.append(detail, button); appIconsContainer.append(card);
    }
  }

  function escapeHTML(value) { const node = document.createElement("span"); node.textContent = value || ""; return node.innerHTML; }
  async function renderSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (!session || error) {
      loginPanel.hidden = false;
      adminShell.hidden = true;
      accountResults.replaceChildren();
      featureFlagsContainer.replaceChildren();
      document.querySelector("#session-actions").replaceChildren();
      if (error) loginMessage.textContent = "Your session could not be restored. Please sign in again.";
      return;
    }
    const button = document.createElement("button"); button.className = "secondary"; button.textContent = "Sign out";
    button.addEventListener("click", () => supabase.auth.signOut()); document.querySelector("#session-actions").replaceChildren(button);
    const { data: access, error: accessError } = await supabase.rpc("musica_my_internal_access");
    if (accessError || access?.[0]?.role !== "admin" || access[0].account_status !== "active") {
      loginPanel.hidden = false;
      adminShell.hidden = true;
      loginMessage.textContent = accessError ? "Admin access could not be verified. Please try again." : "This account does not have active Admin access.";
      return;
    }
    loginMessage.textContent = "";
    loginPanel.hidden = true; adminShell.hidden = false; renderFeatureFlags(); renderAppIcons(); renderWhatsNew();
  }
  // Leave the auth callback before calling another Auth method (which takes its lock).
  supabase.auth.onAuthStateChange(() => setTimeout(() => renderSession().catch(showSessionError), 0));
  renderSession().catch(showSessionError);
  function showSessionError() {
    loginMessage.textContent = "Unable to connect. Check your connection and try again.";
    loginPanel.hidden = false;
    adminShell.hidden = true;
  }
}
})();
