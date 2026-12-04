<p align="center">
  <img src=".github/media/hero.gif" alt="TGIANN Phone: three phones playing live recordings of the Kiwitter feed, the lock screen editor and the bank app" width="100%">
</p>

<p align="center">
  <a href="https://github.com/TGIANN/tgiann-phone/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/TGIANN/tgiann-phone?filter=tgiann-phone-v*&label=release&color=2f8cff"></a>
  <a href="LICENSE"><img alt="License: GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-2f8cff"></a>
  <img alt="ESX, QBCore, Qbox" src="https://img.shields.io/badge/framework-ESX%20%7C%20QBCore%20%7C%20Qbox-444">
  <a href="https://demo.tgiann.com/phone/"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-open-2ea44f"></a>
</p>

<p align="center">
  A full phone for FiveM roleplay servers: calls and video calls, messages, a social network, bank, invoices, maps,
  a foldable mode and an in-game admin panel. Every Lua file and the whole React UI are open source.
</p>

<p align="center">
  <a href="https://demo.tgiann.com/phone/"><b>Try the live demo</b></a> ·
  <a href="https://tgiann.gitbook.io/tgiann/scripts/tgiann-phone">Documentation</a> ·
  <a href="https://github.com/TGIANN/tgiann-phone/releases">Download</a> ·
  <a href="https://www.tgiann.com/package/fivem-phone">tgiann.com</a>
</p>

---

## What is in this repository

| Folder | Resource | What it does |
|---|---|---|
| [`tgiann-phone`](tgiann-phone) | the phone | Lua client and server, configs, languages, the built UI (`ui/build`) and its React source (`web`) |
| [`tgiann-phone-lib`](tgiann-phone-lib) | shared services | Messaging, the social core, money, video calls, the camera, map tiles and the `/phoneadmin` panel |
| [`tgiann-phone-assets`](tgiann-phone-assets) | 3D models | The phone, the open (unfolded) phone, the tripod and selfie sticks, for GTA V Legacy (`stream`) and Enhanced (`stream_enhanced`) |

The same three folders are what the [Cfx.re Portal](https://portal.cfx.re) ships: nothing is encrypted there either.

## Features

<table>
  <tr>
    <td align="center" width="33%"><img src=".github/media/panel.gif" width="240" alt="TGI Panel with quick toggles"><br><b>TGI Panel</b><br>Quick toggles, brightness, your number, flashlight, streamer mode</td>
    <td align="center" width="33%"><img src=".github/media/customize.gif" width="240" alt="Lock screen editor"><br><b>Make it yours</b><br>Wallpapers, lock screen clock fonts and colors, widgets, icon looks</td>
    <td align="center" width="33%"><img src=".github/media/calls.gif" width="240" alt="Dialing a number"><br><b>Calls</b><br>Recents, keypad, voicemail, speaker, hold, video calls with face effects</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/media/kiwitter.gif" width="240" alt="Posting on Kiwitter"><br><b>Kiwitter</b><br>A social network with posts, polls, DMs, verified accounts and moderation</td>
    <td align="center"><img src=".github/media/bank.gif" width="240" alt="Bank transfer"><br><b>Bank</b><br>Balance, history and transfers to a phone number or an IBAN</td>
    <td align="center"><img src=".github/media/billing.gif" width="240" alt="Paying an invoice"><br><b>Billing</b><br>Invoices with items, photos and installments, business stats and VAT</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/media/maps.gif" width="240" alt="Searching the map"><br><b>Maps</b><br>The real GTA map, postals, nearby places, routes and friends' locations</td>
    <td align="center"><img src=".github/media/pulse-call.gif" width="240" alt="Incoming call in the TGI Pulse"><br><b>TGI Pulse</b><br>Calls, timers and alerts live at the top of the screen, even with the phone in your pocket</td>
    <td align="center"><img src=".github/media/fold.gif" width="240" alt="Unfolding the phone"><br><b>Foldable</b><br>Unfold to a big screen with two apps side by side</td>
  </tr>
</table>

Also inside: contacts with three address books (SIM, phone, account), SIM cards that carry the number, signal towers
and zones, mail, notes, voice recorder, gallery, calendar, clock, weather, calculator, garage, health, the App Market
for custom apps, a phone shop, and a compatibility layer for scripts written for lb-phone
(`provide 'lb-phone'`).

## Installation

1. **Requirements:** [ox_lib](https://github.com/overextended/ox_lib), [oxmysql](https://github.com/overextended/oxmysql),
   `tgiann-core` and `tgiann-media-lib`. The two TGIANN libraries are free but stay encrypted: get them by claiming
   [TGIANN Phone on tgiann.com](https://www.tgiann.com/package/fivem-phone), they arrive in your
   [Cfx.re Portal](https://portal.cfx.re) account. Calls need [pma-voice](https://github.com/AvarianKnight/pma-voice)
   with the module in [`tgiann-phone/INSTALL/pma-voice`](tgiann-phone/INSTALL/pma-voice).
   Voice memos, call recordings and voice in video calls also need `tgiann-voice-lib` from tgiann.com; without it the
   rest of the phone works and the server console says what is off.
2. Download `tgiann-phone-all.zip` from the [latest release](https://github.com/TGIANN/tgiann-phone/releases/latest)
   and put the three folders in your `resources` (or clone this repo as `resources/[tgiann-phone]`).
3. Add the items: [`items_ox.md`](tgiann-phone/INSTALL/items_ox.md) for ox_inventory,
   [`items_qb.md`](tgiann-phone/INSTALL/items_qb.md) for qb-inventory.
4. Start them after their dependencies:

   ```cfg
   ensure ox_lib
   ensure oxmysql
   ensure tgiann-core
   ensure tgiann-media-lib
   ensure tgiann-phone-assets
   ensure tgiann-phone-lib
   ensure tgiann-phone
   ```

   The database tables are created on the first start.
5. In game, `/phoneadmin` opens the admin panel: apps, shop, lines, signal, Kiwitter and the rest are set there and
   saved live. Server-only settings (webhooks, GIPHY key, logs) are in `tgiann-phone/configs/configServer.lua`.

The full guide, every config and the exports are in the
[documentation](https://tgiann.gitbook.io/tgiann/scripts/tgiann-phone).

## Building the UI

The phone UI is React 19 + Vite + Tailwind CSS 4, built with [Bun](https://bun.sh).

```bash
cd tgiann-phone/web
bun install
bun run dev     # browser preview with mock data
bun run build   # writes the game build to tgiann-phone/ui/build
```

The release zips already contain `ui/build`, so a server never has to build anything.

## Releases and versions

Each resource has its own version in its `fxmanifest.lua`. When a new version is pushed, the
[release workflow](.github/workflows/release.yml) tags it (`tgiann-phone-v2.0.0`, `tgiann-phone-lib-v1.0.0`, ...) and
publishes a release with the changelog, the resource's zip and `tgiann-phone-all.zip`. The same version goes to the
Cfx.re Portal at the same time, so GitHub and the Portal always hold the same code.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: it covers the build step and
the license terms of a contribution.

## License

[GPL-3.0](LICENSE). You may use, change and share it, also on paid servers; a version you share must stay open source
under the same license.

Avatar style "Adventurer" by Lisa Wischofsky, from [DiceBear](https://www.dicebear.com/styles/adventurer/), licensed
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (rendered dynamically, changes were made).
