# NOFL

A polished, spoiler-free view of the 2026 NFL schedule. It shows
matchups, kickoff times, broadcasts, venues, and official NFL YouTube recaps—but
never scores, winners, records, or live states.

## Features

- All 49 preseason and 272 regular-season games
- One continuous schedule with sticky week headings and All games / My teams controls
- Optional playoff bracket with AFC and NFC rounds and Super Bowl kickoff
- Jump to the next matching kickoff on load or with Today
- Follow multiple teams and highlight or isolate all of their games
- Visual 32-team picker with locally bundled team marks and a clear-all action
- Optional preseason games and support for postseason rounds
- Automatic local-time conversion with an Eastern-time option
- Shareable filtered URLs and `.ics` calendar downloads
- Official NFL YouTube recap links for completed games
- Locally saved team preferences, compact mode, keyboard support, and responsive layouts
- Locally bundled fonts and no runtime dependencies

## Run locally

```sh
python3 -m http.server 4173
```

Then open <http://localhost:4173>. A server is needed because browsers usually
block `fetch()` for JSON when an HTML file is opened directly from disk.

## GitHub Pages

The site uses only relative asset paths, so it works at a project URL such as
`https://philipdexter.github.io/nofl/`. In the repository's **Settings → Pages**,
choose **GitHub Actions** as the publishing source. The workflow publishes
the static site on every push to `main` and after each scheduled recap update.

## Update the schedule

In GitHub Actions, choose **Update NOFL schedule** → **Run workflow** on
`main`. This manual-only workflow refreshes kickoff times, broadcasts and
playoff matchups from ESPN, preserves recap links by game ID, validates the
schedule and publishes the site. Run it again as matchups are announced.
Unconfirmed playoff teams appear as TBD. The daily recap job runs separately.

The updater uses Python's standard library and strips the source response down
to an allowlist of spoiler-safe fields:

```sh
python3 scripts/update_schedule.py
python3 scripts/check_spoilers.py
```

It can also normalize a saved full-season snapshot:

```sh
python3 scripts/update_schedule.py --input /path/to/snapshot.json
```

The schedule was checked against the [official NFL schedule](https://www.nfl.com/schedules/2026/).
Dates, times, and broadcasts remain subject to flex scheduling.

## Update recap links

Install [yt-dlp](https://github.com/yt-dlp/yt-dlp), then run:

```sh
python3 scripts/update_recaps.py
python3 scripts/update_recaps.py --team BUF --team NYG --team NE
python3 scripts/check_spoilers.py
```

The recap updater only accepts videos from the official NFL YouTube channel
that match both teams and the correct week; it verifies the season from the
title or upload date. Existing links are skipped, so it is safe to run every
Monday morning. Use `--dry-run` to search without changing the schedule,
`--team` (repeatable) to limit the teams, or `--refresh` to re-check existing
links.

### Daily recap updates

The GitHub Actions workflow runs daily at 08:00 Helsinki time. It installs `yt-dlp` and
Deno, searches for missing official NFL recap links for all teams,
checks the schedule for spoilers, commits new links and deploys the site.
You can also run **Update recaps and publish NOFL** manually from the Actions tab.
The optional YouTube verification input performs a dry-run search for an existing
recap to check that the search tool works on the hosted runner.
