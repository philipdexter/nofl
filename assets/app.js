const TEAMS = {
  ARI: { city: "Arizona", name: "Cardinals", color: "#97233f", secondary: "#ffb612" },
  ATL: { city: "Atlanta", name: "Falcons", color: "#a71930", secondary: "#a5acaf" },
  BAL: { city: "Baltimore", name: "Ravens", color: "#241773", secondary: "#9e7c0c" },
  BUF: { city: "Buffalo", name: "Bills", color: "#00338d", secondary: "#c60c30" },
  CAR: { city: "Carolina", name: "Panthers", color: "#0085ca", secondary: "#bfc0bf" },
  CHI: { city: "Chicago", name: "Bears", color: "#0b162a", secondary: "#c83803" },
  CIN: { city: "Cincinnati", name: "Bengals", color: "#fb4f14", secondary: "#f2f2f2" },
  CLE: { city: "Cleveland", name: "Browns", color: "#311d00", secondary: "#ff3c00" },
  DAL: { city: "Dallas", name: "Cowboys", color: "#003594", secondary: "#869397" },
  DEN: { city: "Denver", name: "Broncos", color: "#fb4f14", secondary: "#002244" },
  DET: { city: "Detroit", name: "Lions", color: "#0076b6", secondary: "#b0b7bc" },
  GB: { city: "Green Bay", name: "Packers", color: "#203731", secondary: "#ffb612" },
  HOU: { city: "Houston", name: "Texans", color: "#03202f", secondary: "#a71930" },
  IND: { city: "Indianapolis", name: "Colts", color: "#002c5f", secondary: "#a2aaad" },
  JAX: { city: "Jacksonville", name: "Jaguars", color: "#006778", secondary: "#d7a22a" },
  KC: { city: "Kansas City", name: "Chiefs", color: "#e31837", secondary: "#ffb81c" },
  LV: { city: "Las Vegas", name: "Raiders", color: "#000000", secondary: "#a5acaf" },
  LAC: { city: "Los Angeles", name: "Chargers", color: "#0080c6", secondary: "#ffc20e" },
  LAR: { city: "Los Angeles", name: "Rams", color: "#003594", secondary: "#ffd100" },
  MIA: { city: "Miami", name: "Dolphins", color: "#008e97", secondary: "#fc4c02" },
  MIN: { city: "Minnesota", name: "Vikings", color: "#4f2683", secondary: "#ffc62f" },
  NE: { city: "New England", name: "Patriots", color: "#002244", secondary: "#c60c30" },
  NO: { city: "New Orleans", name: "Saints", color: "#101820", secondary: "#d3bc8d" },
  NYG: { city: "New York", name: "Giants", color: "#0b2265", secondary: "#a71930" },
  NYJ: { city: "New York", name: "Jets", color: "#125740", secondary: "#ffffff" },
  PHI: { city: "Philadelphia", name: "Eagles", color: "#004c54", secondary: "#a5acaf" },
  PIT: { city: "Pittsburgh", name: "Steelers", color: "#101820", secondary: "#ffb612" },
  SEA: { city: "Seattle", name: "Seahawks", color: "#002244", secondary: "#69be28" },
  SF: { city: "San Francisco", name: "49ers", color: "#aa0000", secondary: "#b3995d" },
  TB: { city: "Tampa Bay", name: "Buccaneers", color: "#d50a0a", secondary: "#b1babf" },
  TEN: { city: "Tennessee", name: "Titans", color: "#0c2340", secondary: "#4b92db" },
  WSH: { city: "Washington", name: "Commanders", color: "#5a1414", secondary: "#ffb612" },
};

const STORAGE_KEY = "nofl-preferences-v1";
const elements = {
  teamPickerButton: document.querySelector("#team-picker-button"),
  teamPickerLabel: document.querySelector("#team-picker-label"),
  teamPickerPanel: document.querySelector("#team-picker-panel"),
  teamPickerGrid: document.querySelector("#team-picker-grid"),
  clearTeams: document.querySelector("#clear-teams"),
  followedTeams: document.querySelector("#followed-teams"),
  timezoneSelect: document.querySelector("#timezone-select"),
  viewButtons: [...document.querySelectorAll("[data-view]")],
  preseasonToggle: document.querySelector("#preseason-toggle"),
  densityButton: document.querySelector("#density-button"),
  shareButton: document.querySelector("#share-button"),
  todayButton: document.querySelector("#today-button"),
  weekRange: document.querySelector("#week-range"),
  scheduleHeading: document.querySelector("#schedule-heading"),
  gameCount: document.querySelector("#game-count"),
  scheduleList: document.querySelector("#schedule-list"),
  spotlight: document.querySelector("#team-spotlight"),
  spotlightContent: document.querySelector("#spotlight-content"),
  gameTemplate: document.querySelector("#game-template"),
  toast: document.querySelector("#toast"),
};

let schedule = [];
const state = {
  teams: [],
  includePreseason: false,
  view: "all",
  timezone: "local",
  compact: false,
};

function loadPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    for (const key of Object.keys(state)) {
      if (Object.hasOwn(stored, key)) state[key] = stored[key];
    }
    // Migrate preferences saved by the original single-team version.
    if (!Array.isArray(stored.teams) && TEAMS[stored.team]) state.teams = [stored.team];
  } catch {
    // A broken preference should never break the schedule.
  }

  const query = new URLSearchParams(window.location.search);
  const queryTeams = query.get("teams") || query.get("team");
  if (queryTeams) {
    state.teams = [...new Set(queryTeams.split(",").filter((code) => TEAMS[code]))];
  }
  if (query.has("view")) state.view = query.get("view");
  if (query.get("preseason") === "1") state.includePreseason = true;
  if (["local", "America/New_York"].includes(query.get("tz"))) state.timezone = query.get("tz");
  if (query.get("compact") === "1") state.compact = true;
  state.teams = [...new Set((state.teams || []).filter((code) => TEAMS[code]))];
  if (state.view !== "team" || !state.teams.length) state.view = "all";
}

function savePreferences() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function getTimeZone() {
  return state.timezone === "local" ? localZone : state.timezone;
}

function logoPath(code) {
  return `assets/team-logos/${code.toLowerCase()}.png`;
}

function populateTeamPicker() {
  Object.entries(TEAMS)
    .sort(([, a], [, b]) => `${a.city} ${a.name}`.localeCompare(`${b.city} ${b.name}`))
    .forEach(([code, team]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "picker-team";
      button.dataset.team = code;
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = `<img src="${logoPath(code)}" alt="" /><span><small>${team.city}</small><strong>${team.name}</strong></span><b aria-hidden="true">✓</b>`;
      button.addEventListener("click", () => {
        const wasFollowed = state.teams.includes(code);
        toggleTeam(code);
        showToast(`${wasFollowed ? "Unfollowed" : "Following"} ${team.city} ${team.name}`);
      });
      elements.teamPickerGrid.append(button);
    });
}

function setIncludePreseason(include) {
  state.includePreseason = include;
  savePreferences();
  render();
}

function toggleTeam(code) {
  if (!TEAMS[code]) return;
  state.teams = state.teams.includes(code)
    ? state.teams.filter((teamCode) => teamCode !== code)
    : [...state.teams, code];
  if (!state.teams.length) state.view = "all";
  savePreferences();
  render();
}

function clearTeams() {
  if (!state.teams.length) return;
  state.teams = [];
  if (state.view === "team") state.view = "all";
  savePreferences();
  render();
  showToast("All teams cleared");
}

function filteredGames() {
  return schedule.filter((game) =>
    (state.includePreseason || game.seasonType !== "preseason") &&
    (state.view === "all" || state.teams.includes(game.away) || state.teams.includes(game.home))
  );
}

function nextGame(games) {
  const now = Date.now();
  return games.find((game) => game.kickoff && Date.parse(game.kickoff) >= now);
}

function jumpToToday(behavior = "instant") {
  const games = filteredGames();
  const game = nextGame(games) || games.find((game) => !game.kickoff) || games.at(-1);
  if (!game) return;

  const card = document.querySelector(`[data-game-id="${game.id}"]`);
  if (!card) return;
  document.querySelector(".is-today-target")?.classList.remove("is-today-target");
  card.classList.add("is-today-target");
  card.scrollIntoView({ behavior, block: "center" });
  window.setTimeout(() => card.classList.remove("is-today-target"), 2400);
}

// Reuse formatters across the entire season, including when switching filters.
const formats = new Map();
function scheduleFormats() {
  const timeZone = getTimeZone();
  if (!formats.has(timeZone)) {
    formats.set(timeZone, {
      key: new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }),
      day: new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long" }),
      date: new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric" }),
      time: new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", timeZoneName: "short" }),
    });
  }
  return formats.get(timeZone);
}

function formatDateParts(kickoff) {
  if (!kickoff) return { key: "tbd", day: "Date & time", date: "To be announced" };
  const date = new Date(kickoff);
  const format = scheduleFormats();
  return { key: format.key.format(date), day: format.day.format(date), date: format.date.format(date) };
}

function formatKickoff(kickoff) {
  if (!kickoff) return { time: "TBD", zone: "Schedule flex" };
  const parts = scheduleFormats().time.formatToParts(new Date(kickoff));
  const zone = parts.find((part) => part.type === "timeZoneName")?.value || "";
  const time = parts
    .filter((part) => !["timeZoneName", "literal"].includes(part.type) || part.value.trim() === ":")
    .map((part) => part.value)
    .join("")
    .trim();
  return { time, zone };
}

function weekRange(games) {
  const datedGames = games.filter((game) => game.kickoff);
  if (!datedGames.length) return "Dates and kickoff times to be announced";
  const first = new Date(datedGames[0].kickoff);
  const last = new Date(datedGames.at(-1).kickoff);
  const timeZone = getTimeZone();
  const firstLabel = new Intl.DateTimeFormat("en-US", { timeZone, month: "long", day: "numeric" }).format(first);
  const lastLabel = new Intl.DateTimeFormat("en-US", { timeZone, month: "long", day: "numeric" }).format(last);
  return firstLabel === lastLabel ? firstLabel : `${firstLabel} — ${lastLabel}`;
}

function makeTeam(teamElement, code, side) {
  if (code === "TBD") {
    teamElement.disabled = true;
    teamElement.querySelector(`.${side}-token`).remove();
    teamElement.querySelector(`.${side}-name`).textContent = "TBD";
    return;
  }
  const team = TEAMS[code];
  const isFollowed = state.teams.includes(code);
  teamElement.dataset.team = code;
  teamElement.setAttribute("aria-label", `${isFollowed ? "Unfollow" : "Follow"} the ${team.city} ${team.name}`);
  teamElement.setAttribute("aria-pressed", String(isFollowed));
  teamElement.querySelector(`.${side}-token`).innerHTML = `<img src="${logoPath(code)}" alt="" />`;
  teamElement.querySelector(`.${side}-token`).style.setProperty("--team-color", team.color);
  teamElement.querySelector(`.${side}-token`).style.setProperty("--team-secondary", team.secondary);
  teamElement.querySelector(`.${side}-city`).textContent = team.city;
  teamElement.querySelector(`.${side}-name`).textContent = team.name;
  teamElement.addEventListener("click", () => {
    toggleTeam(code);
    showToast(`${isFollowed ? "Unfollowed" : "Following"} ${team.city} ${team.name}`);
  });
}

function buildGameCard(game) {
  const card = elements.gameTemplate.content.firstElementChild.cloneNode(true);
  const followedInGame = [game.away, game.home].filter((code) => state.teams.includes(code));
  const selected = followedInGame.length > 0;
  const kickoff = formatKickoff(game.kickoff);
  card.dataset.gameId = game.id;
  card.querySelector(".time-value").textContent = kickoff.time;
  card.querySelector(".time-zone").textContent = kickoff.zone;
  makeTeam(card.querySelector(".away-team"), game.away, "away");
  makeTeam(card.querySelector(".home-team"), game.home, "home");
  card.querySelector(".network").textContent = game.broadcast;
  card.querySelector(".venue").textContent = [game.venue, game.location].filter(Boolean).join(" · ");
  card.querySelector(".game-note").textContent = game.note || (game.neutralSite ? "Neutral site" : "");

  if (selected) {
    card.classList.add("is-followed");
    card.style.setProperty("--team-accent", TEAMS[followedInGame[0]].color);
    if (followedInGame.length === 2) card.classList.add("is-double-followed");
  } else if (state.teams.length && state.view === "all") {
    card.classList.add("is-dimmed");
  }

  const calendarButton = card.querySelector(".calendar-button");
  if (!game.kickoff || !TEAMS[game.away] || !TEAMS[game.home]) {
    calendarButton.disabled = true;
    calendarButton.title = "Calendar export will be available when both teams and kickoff are known";
  } else {
    calendarButton.addEventListener("click", () => downloadCalendar(game));
  }
  const recapLink = card.querySelector(".recap-link");
  if (game.recapUrl) {
    recapLink.href = game.recapUrl;
    recapLink.setAttribute(
      "aria-label",
      `Watch ${TEAMS[game.away].city} ${TEAMS[game.away].name} at ${TEAMS[game.home].city} ${TEAMS[game.home].name} recap on YouTube`,
    );
  } else {
    recapLink.remove();
  }
  return card;
}

function appendDateGroups(games, parent) {
  const groups = new Map();
  games.forEach((game) => {
    const date = formatDateParts(game.kickoff);
    if (!groups.has(date.key)) groups.set(date.key, { ...date, games: [] });
    groups.get(date.key).games.push(game);
  });

  groups.forEach((group) => {
    const section = document.createElement("section");
    section.className = "date-group";
    const heading = document.createElement("h3");
    heading.className = "date-heading";
    heading.append(document.createTextNode(group.day));
    const subheading = document.createElement("span");
    subheading.textContent = group.date;
    heading.append(subheading);
    const cardList = document.createElement("div");
    cardList.className = "date-games";
    group.games.forEach((game) => cardList.append(buildGameCard(game)));
    section.append(heading, cardList);
    parent.append(section);
  });
}

function renderSchedule() {
  const games = filteredGames();
  elements.scheduleHeading.textContent = state.view === "team" ? "My teams" : "Full season";
  elements.weekRange.textContent = weekRange(games);
  elements.gameCount.textContent = `${games.length} ${games.length === 1 ? "game" : "games"}`;
  elements.scheduleList.replaceChildren();

  if (!games.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "<h3>Nothing on this channel.</h3><p>Switch back to all games.</p>";
    elements.scheduleList.append(empty);
    elements.scheduleList.setAttribute("aria-busy", "false");
    return;
  }

  const weeks = new Map();
  games.forEach((game) => {
    const key = `${game.seasonType}-${game.week}`;
    if (!weeks.has(key)) weeks.set(key, []);
    weeks.get(key).push(game);
  });
  weeks.forEach((weekGames) => {
    const section = document.createElement("section");
    section.className = "all-week-group";
    const heading = document.createElement("h3");
    heading.className = "all-week-heading";
    heading.textContent = weekGames[0].weekLabel;
    section.append(heading);
    appendDateGroups(weekGames, section);
    elements.scheduleList.append(section);
  });
  elements.scheduleList.setAttribute("aria-busy", "false");
}

function renderSpotlight() {
  if (!state.teams.length) {
    elements.spotlight.removeAttribute("data-color");
    elements.spotlight.style.removeProperty("--spotlight-color");
    elements.spotlightContent.innerHTML = '<p class="spotlight-empty">Choose one or more teams to make this schedule yours.</p>';
    return;
  }

  const game = nextGame(schedule.filter((game) => state.teams.includes(game.away) || state.teams.includes(game.home)));
  if (!game) {
    elements.spotlight.removeAttribute("data-color");
    elements.spotlightContent.textContent = "No upcoming kickoff announced.";
    return;
  }
  const focusCode = state.teams.includes(game.away) ? game.away : game.home;
  const team = TEAMS[focusCode];
  elements.spotlight.dataset.color = focusCode;
  elements.spotlight.style.setProperty("--spotlight-color", team.color);
  elements.spotlightContent.replaceChildren();
  const wrapper = document.createElement("div");
  wrapper.className = "spotlight-matchup";
  const opponentCode = game.away === focusCode ? game.home : game.away;
  const opponent = TEAMS[opponentCode];
  const homeAway = game.home === focusCode ? "vs." : "at";
  const title = document.createElement("strong");
  title.textContent = `${team.name} ${homeAway} ${opponent?.name ?? "TBD"}`;
  const detail = document.createElement("p");
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: getTimeZone(), weekday: "long", month: "long", day: "numeric",
  }).format(new Date(game.kickoff));
  detail.textContent = `${game.weekLabel} · ${date} · ${formatKickoff(game.kickoff).time}`;
  wrapper.append(title, detail);
  elements.spotlightContent.append(wrapper);
}

function renderFollowedTeams() {
  elements.followedTeams.replaceChildren();
  if (!state.teams.length) {
    const hint = document.createElement("span");
    hint.className = "followed-empty";
    hint.textContent = "No teams followed yet";
    elements.followedTeams.append(hint);
    return;
  }

  state.teams.forEach((code) => {
    const team = TEAMS[code];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "followed-team";
    button.style.setProperty("--team-color", team.color);
    button.innerHTML = `<span><img src="${logoPath(code)}" alt="" /></span> ${team.name} <b aria-hidden="true">×</b>`;
    button.setAttribute("aria-label", `Unfollow the ${team.city} ${team.name}`);
    button.addEventListener("click", () => {
      toggleTeam(code);
      showToast(`Unfollowed ${team.city} ${team.name}`);
    });
    elements.followedTeams.append(button);
  });
}

function renderControls() {
  renderFollowedTeams();
  elements.teamPickerLabel.textContent = state.teams.length
    ? `${state.teams.length} ${state.teams.length === 1 ? "team" : "teams"} followed`
    : "Choose teams…";
  elements.clearTeams.disabled = !state.teams.length;
  elements.teamPickerGrid.querySelectorAll(".picker-team").forEach((button) => {
    button.setAttribute("aria-pressed", String(state.teams.includes(button.dataset.team)));
  });
  elements.preseasonToggle.checked = state.includePreseason;
  elements.timezoneSelect.value = state.timezone;
  elements.viewButtons.forEach((button) => {
    const active = button.dataset.view === state.view;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  elements.densityButton.setAttribute("aria-pressed", String(state.compact));
  document.body.classList.toggle("is-compact", state.compact);
}

function render() {
  renderControls();
  renderSchedule();
  renderSpotlight();
}

function escapeICS(value) {
  return value.replaceAll("\\", "\\\\").replaceAll(",", "\\,").replaceAll(";", "\\;").replaceAll("\n", "\\n");
}

function toICSDate(date) {
  return date.toISOString().replaceAll(/[-:]/g, "").replace(".000", "");
}

function downloadCalendar(game) {
  const start = new Date(game.kickoff);
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  const away = TEAMS[game.away];
  const home = TEAMS[game.home];
  const title = `${away.city} ${away.name} at ${home.city} ${home.name}`;
  const location = [game.venue, game.location].filter(Boolean).join(", ");
  const contents = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NOFL//Spoiler-free schedule//EN",
    "BEGIN:VEVENT",
    `UID:${game.id}@nofl.local`,
    `DTSTAMP:${toICSDate(new Date())}`,
    `DTSTART:${toICSDate(start)}`,
    `DTEND:${toICSDate(end)}`,
    `SUMMARY:${escapeICS(title)}`,
    `LOCATION:${escapeICS(location)}`,
    `DESCRIPTION:${escapeICS(`${game.weekLabel} · ${game.broadcast || "Broadcast TBD"}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([contents], { type: "text/calendar;charset=utf-8" }));
  link.download = `${game.away}-at-${game.home}-week-${game.week}.ics`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Calendar event downloaded");
}

let toastTimer;
function showToast(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  toastTimer = setTimeout(() => elements.toast.classList.remove("is-visible"), 2200);
}

async function shareView() {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  if (state.teams.length) url.searchParams.set("teams", state.teams.join(","));
  if (state.includePreseason) url.searchParams.set("preseason", "1");
  if (state.view !== "all") url.searchParams.set("view", state.view);
  if (state.timezone !== "local") url.searchParams.set("tz", state.timezone);
  if (state.compact) url.searchParams.set("compact", "1");
  try {
    await navigator.clipboard.writeText(url.toString());
    showToast("View link copied");
  } catch {
    window.history.replaceState({}, "", url);
    showToast("Shareable view added to the address bar");
  }
}

const AFC = new Set("BAL BUF CIN CLE DEN HOU IND JAX KC LAC LV MIA NE NYJ PIT TEN".split(" "));

function conference(code) {
  if (!TEAMS[code]) return null;
  return AFC.has(code) ? "AFC" : "NFC";
}

function bracketMatch(teams) {
  const match = document.createElement("div");
  match.className = "bracket-match";
  for (const code of teams) {
    const row = document.createElement("div");
    if (TEAMS[code]) {
      const logo = document.createElement("img");
      logo.src = logoPath(code);
      logo.alt = "";
      row.append(logo);
      row.title = TEAMS[code].name;
      row.classList.toggle("favorite", state.teams.includes(code));
    }
    row.append(code);
    match.append(row);
  }
  return match;
}

function openBracket() {
  const dialog = document.querySelector("#bracket");
  const playoffs = schedule.filter((game) => game.seasonType === "postseason");
  for (const lane of dialog.querySelectorAll("[data-conference]")) {
    const name = lane.dataset.conference;
    const games = playoffs.filter((game) => (conference(game.home) || conference(game.away)) === name);
    lane.replaceChildren();
    for (const [week, label, count] of [[1, "Wild Card", 3], [2, "Divisional", 2], [3, name + " title", 1]]) {
      const round = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = label;
      round.append(heading);
      const matches = games.filter((game) => game.week === week);
      for (let i = 0; i < count; i++) {
        const game = matches[i];
        let teams = ["TBD", "TBD"];
        if (game) teams = [game.home, game.away];
        // Unassigned ESPN slots have no conference or seed. Show the format
        // only until actual pairings arrive, never infer a seed from list order.
        else if (!matches.length && week === 1) teams = [`Seed ${2 + i}`, `Seed ${7 - i}`];
        else if (!matches.length && week === 2 && i === 0) teams = ["Seed 1", "TBD"];
        round.append(bracketMatch(teams));
      }
      lane.append(round);
    }
  }

  const final = playoffs.find((game) => game.week === 4);
  const finalists = final ? [final.home, final.away] : [];
  const slots = ["AFC", "NFC"].map((name) => finalists.find((code) => conference(code) === name) || name);
  dialog.querySelector(".finalists").replaceChildren(bracketMatch(slots));
  dialog.querySelector(".final-date").textContent = final?.kickoff
    ? new Intl.DateTimeFormat("en-US", { timeZone: getTimeZone(), dateStyle: "medium", timeStyle: "short" })
        .format(new Date(final.kickoff))
    : "Kickoff TBD";
  dialog.showModal();
  dialog.scrollTop = 0;
}

function bindEvents() {
  document.querySelector("#open-bracket").addEventListener("click", openBracket);
  elements.teamPickerButton.addEventListener("click", () => {
    const open = elements.teamPickerPanel.hidden;
    elements.teamPickerPanel.hidden = !open;
    elements.teamPickerButton.setAttribute("aria-expanded", String(open));
  });
  elements.clearTeams.addEventListener("click", clearTeams);
  document.addEventListener("click", (event) => {
    const picker = elements.teamPickerButton.closest(".team-picker-wrap");
    if (!elements.teamPickerPanel.hidden && !picker.contains(event.target)) {
      elements.teamPickerPanel.hidden = true;
      elements.teamPickerButton.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.teamPickerPanel.hidden) {
      elements.teamPickerPanel.hidden = true;
      elements.teamPickerButton.setAttribute("aria-expanded", "false");
      elements.teamPickerButton.focus();
    }
  });
  elements.timezoneSelect.addEventListener("change", (event) => {
    state.timezone = event.target.value;
    savePreferences();
    render();
  });
  elements.viewButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      if (button.dataset.view === "team" && !state.teams.length) {
        showToast("Choose one or more teams first");
        event.stopPropagation();
        window.scrollTo({ top: 0, behavior: "instant" });
        elements.teamPickerButton.focus({ preventScroll: true });
        if (elements.teamPickerPanel.hidden) elements.teamPickerButton.click();
        return;
      }
      if (state.view === button.dataset.view) return;
      state.view = button.dataset.view;
      savePreferences();
      render();
      jumpToToday();
    });
  });
  elements.preseasonToggle.addEventListener("change", (event) => setIncludePreseason(event.target.checked));
  elements.todayButton.addEventListener("click", () => jumpToToday("auto"));
  document.querySelector(".back-top").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    elements.teamPickerButton.focus({ preventScroll: true });
  });
  elements.densityButton.addEventListener("click", () => {
    state.compact = !state.compact;
    savePreferences();
    renderControls();
  });
  elements.shareButton.addEventListener("click", shareView);
}

async function init() {
  populateTeamPicker();
  loadPreferences();
  bindEvents();
  try {
    const response = await fetch("data/schedule.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Schedule request failed: ${response.status}`);
    const payload = await response.json();
    schedule = payload.games;
    render();
    await document.fonts.ready;
    jumpToToday();
  } catch (error) {
    console.error(error);
    elements.scheduleList.innerHTML = '<div class="error-card">The schedule could not load. Serve this folder with a local web server and try again.</div>';
    elements.scheduleList.setAttribute("aria-busy", "false");
  }
}

init();
