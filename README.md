# Crunchyroll Custom for Samsung Tizen TVs

An unofficial Crunchyroll client for Samsung TVs, based on the S90C fork and
tested on a 2021 Samsung Frame running Tizen 6. The app appears on the TV as
**Crunchyroll Custom** and can be installed alongside the official store app.

This project is not affiliated with or endorsed by Crunchyroll or Samsung. It
does not bypass an account or subscription.

## Changes in Crunchyroll Custom

### Home and recommendations

Home opens on the first **Continue Watching** card when one is available. Its
series fills the hero, with the audience rating, season and episode counts,
runtime and genres when available. Space is reserved for those details so the
title and controls stay in place as the rating loads.

![Home opens on Continue Watching, with the selected series and its metadata above the row](docs/images/frame-home.jpg)

The selected shelf expands and shows series names under the larger covers.
The shorter hero leaves the next shelf heading visible. **Premiered This
Season** and **Returning This Season** are separate shelves built from AniList
season data matched to Crunchyroll series. Home loads nearby shelves as you
browse and reuses cached tabs when you return. Hero artwork stays still, with
a short fade when new artwork arrives for the same series.

![Returning This Season with larger covers, series names and the next shelf heading visible below](docs/images/frame-seasonal.jpg)

### My List and show details

My List shows episode numbers and names beneath larger thumbnails. Partially
watched episodes keep their **Continue** status. When the latest available
episode is finished, the series moves to **Watched** in the app’s list view.

The show page puts the season’s episodes on the right, with larger thumbnails,
watched markers and an **Up next** tag. You can browse episodes or switch
seasons there. Series backdrops keep their proportions, and related shows sit
in a separate **More Like This** row below.

![Show details with Continue S1 E8 on the left and the matching Up next episode on the right](docs/images/frame-series-details.jpg)

### Remote input and playback

Login and search use Samsung’s native text fields for remote keyboard input.
Accounts with one profile select it automatically.

During playback, press **OK** once to pause, even with the controls hidden.
Press **Up** once to focus **Next Episode**, then **OK** to activate it. The
rounded progress bar sits lower on the screen to leave more room for subtitles.

![Paused player showing the elapsed time and rounded seek bar along the lower edge](docs/images/frame-player.jpg)

## Features inherited from the S90C fork

- English dub playback with separate sign, dub-script and original-script
  controls when Crunchyroll provides those subtitle files
- Positioned ASS subtitle rendering for translated signs and on-screen text
- Reworked player controls, subtitle settings and remote navigation
- Larger TV typography, clearer focus states and smoother shelf movement
- Expanded search filters backed by Crunchyroll and public AniList metadata
- Optional local recommendation, favorite and watched-list files
- A lightweight bunny loading animation designed for TV hardware

Subtitle availability varies by series. If Crunchyroll no longer provides the
original English subtitle file, this client cannot recreate the missing signs.

![Subtitle and sign controls running on the S90C](docs/images/s90c-subtitle-panel.jpg)

## Tested hardware

- Samsung Frame, 2021, Tizen 6 — tested with the Frame changes above.
- Samsung 65-inch S90C OLED, 2023 (QN65S90CDFXZA) — tested by the upstream S90C fork using a Tizen developer connection over TCP port 26101.

Other model years need testing. Please open an issue with the model and firmware
version if you try it.

## Install on a recent Samsung TV

Read [the S90C sideloading guide](docs/S90C-SIDELOAD.md) before installing. It
covers the App Settings path that many older instructions omit, local IP
matching and the full power cycle that opened port 26101 on the tested S90C.

## Build and install

Install [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download)
with the TV extension and Samsung certificate extension, then create an author
certificate and a distributor certificate for the TV.

```sh
npm install
npm run tizen-build
tizen package -t wgt -s <PROFILE-NAME> -- dist -o .
tizen install -n Crunchyroll.wgt -s <TV-IP>:26101 -- /path/to/crunchyroll-custom
tizen run -s <TV-IP>:26101 -p qXuEoRvlCp.Crunchyroll
```

`PROFILE-NAME` is the Tizen security profile. It is not the TV IP address.

## Personal shelves

The following files are intentionally empty in the public repository:

- `server/data/neet-recommendations.json`
- `server/data/your-favorites.json`
- `server/data/watched-cr-ids.json`

They can be filled locally, but do not commit account names, viewing history or
private recommendations to a public fork.

## Project history

The original Tizen client provided authentication, browsing and playback.
The S90C fork added the TV interface and subtitle work described above. This
Frame fork builds on that work and preserves its Git history and Apache-2.0
license. [Original Tizen client](https://github.com/jhassan8/crunchyroll-tizen) ·
[Upstream S90C fork](https://github.com/stationgithub/crunchyroll-tizen-s90c)

Development of the Frame changes was AI-assisted and tested on the television.

## License

The application remains under the Apache License 2.0. Bundled Source Sans 3
font files are distributed under the SIL Open Font License 1.1 in
`css/fonts/SourceSans3-OFL.txt`.
