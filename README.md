<p align="center">
  <img src=".github/media/hero.gif" alt="TGIANN Phone: three phones playing live recordings of the Kiwitter feed, the lock screen editor and the bank app" width="100%">
</p>

<p align="center">
  <a href="https://github.com/TGIANN/tgiann-phone/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/TGIANN/tgiann-phone?filter=tgiann-phone-v*&label=release&color=2f8cff"></a>
  <a href="LICENSE"><img alt="License: GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-2f8cff"></a>
  <img alt="ESX, QBCore, Qbox" src="https://img.shields.io/badge/framework-ESX%20%7C%20QBCore%20%7C%20Qbox-444">
  <img alt="lb-phone compatible" src="https://img.shields.io/badge/lb--phone%20apps-compatible-7a5cff">
  <a href="https://demo.tgiann.com/phone/"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-open-2ea44f"></a>
</p>

<p align="center">
  A full phone for FiveM roleplay servers: 20 built-in apps, voice and video calls, a social network, bank, invoices,
  maps, a foldable mode and an in-game admin panel. Every Lua file and the whole React UI are open source.
</p>

<h3 align="center">
  <a href="https://demo.tgiann.com/phone/">▶ Try the live demo in your browser</a>
</h3>

<p align="center">
  <a href="https://tgiann.gitbook.io/tgiann/scripts/tgiann-phone">Documentation</a> ·
  <a href="https://github.com/TGIANN/tgiann-phone/releases/latest">Download</a> ·
  <a href="https://github.com/TGIANN/tgiann-lib/releases/latest">tgiann-lib</a> ·
  <a href="https://github.com/TGIANN/tgiann-media-lib/releases/latest">tgiann-media-lib</a> ·
  <a href="https://github.com/TGIANN/tgiann-voice-lib/releases/latest">tgiann-voice-lib</a> ·
  <a href="https://www.tgiann.com/package/fivem-phone">tgiann.com</a>
</p>

---

## Contents

- [Highlights](#highlights)
- [Apps for lb-phone work here](#apps-for-lb-phone-work-here)
- [The apps, one by one](#the-apps-one-by-one)
- [The phone itself](#the-phone-itself)
- [Admin panel](#admin-panel)
- [For developers](#for-developers)
- [What is in this repository](#what-is-in-this-repository)
- [Installation](#installation)
- [Building the UI](#building-the-ui) · [Releases](#releases-and-versions) · [Contributing](#contributing) · [License](#license)

## Highlights

<table>
  <tr>
    <td align="center" width="33%"><img src=".github/media/panel.gif" width="240" alt="TGI Panel with quick toggles"><br><b>TGI Panel</b><br>Quick toggles, brightness, your number, flashlight, streamer mode</td>
    <td align="center" width="33%"><img src=".github/media/customize.gif" width="240" alt="Lock screen editor"><br><b>Make it yours</b><br>Wallpapers, lock screen clock fonts and colors, widgets, icon looks</td>
    <td align="center" width="33%"><img src=".github/media/pulse-call.gif" width="240" alt="Incoming call in the TGI Pulse"><br><b>TGI Pulse</b><br>Calls, timers and alerts live at the top of the screen, even with the phone in your pocket</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/media/kiwitter.gif" width="240" alt="Posting on Kiwitter"><br><b>Kiwitter</b><br>A full social network: posts, polls, DMs, Premium and moderation</td>
    <td align="center"><img src=".github/media/bank.gif" width="240" alt="Bank transfer"><br><b>Bank</b><br>Transfers to a phone number or an IBAN, money requests, shared accounts</td>
    <td align="center"><img src=".github/media/fold.gif" width="240" alt="Unfolding the phone"><br><b>Foldable</b><br>Unfold to a big screen with two apps side by side</td>
  </tr>
</table>

- **Open source, all of it.** The Lua client and server, the configs and the React UI source are in this repository and
  in the Cfx.re Portal download. Nothing is encrypted.
- **Set up in game.** `/phoneadmin` opens one panel for apps, the phone store, job lines, calls, signal, billing,
  Kiwitter and the rest. Changes are saved and sent to players live, no restart.
- **Physical phones and SIM cards.** By default the phone is an inventory item that carries its own account, and the
  number lives on a SIM card item that can be moved, lost or replaced.
- **Runs lb-phone apps.** The phone answers to `exports["lb-phone"]`, so apps and scripts written for lb-phone keep
  working ([details](#apps-for-lb-phone-work-here)).
- **ESX, QBCore and Qbox** through the open source [`tgiann-lib`](https://github.com/TGIANN/tgiann-lib), with ox_inventory and qb-inventory item lists in
  [`INSTALL`](tgiann-phone/INSTALL).
- **English and Turkish** language files, every text of the UI included.

## Apps for lb-phone work here

TGIANN Phone ships a compatibility layer for lb-phone. With `config.compat.lbPhone = true` (the default, in
[`tgiann-phone/configs/config.lua`](tgiann-phone/configs/config.lua)) the resource provides `lb-phone`, so:

- **Custom apps made for lb-phone work as they are.** An app that calls `AddCustomApp` with a `ui` page shows up on
  the home screen and in the App Market, opens in the phone, and talks to the phone through the same globals
  (`fetchNui`, `onNuiEvent` / `useNuiEvent`, `components.setPopUp`, `setContextMenu`, `createCall`, gallery, GIF and
  emoji pickers, `SendNotification`, settings and locale). Apps without a `ui` run their `onUse` handler. When the app's
  resource stops, its app is removed.
- **Scripts that call lb-phone** keep working: client and server exports for notifications, opening apps, contacts,
  calls and custom numbers, mail, messages, transactions, Birdy posts (Kiwitter here), the camera, the flashlight and
  more, the `lb-phone:*` events, and the lb-phone callback protocol.
- **Your own apps without a script:** `config.customApps` in
  [`configs/configApps.lua`](tgiann-phone/configs/configApps.lua) takes the same format as lb-phone's
  `Config.CustomApps`.

What does not carry over:

- The music and live trays (`ShowMusicTray`, `ShowLiveTray`) are accepted but not drawn, and `IsLive` always returns
  `false`.
- The App Market takes an app's `price` and `defaultApp` only from the server: from `config.customApps` or from the
  server export `AddPhoneApp`. An app added only from the client is free and players install it from the App Market.
- InstaPic, Trendy, DarkChat and crypto exports need `tgiann-phone-apps` (a separate, paid pack); without it they
  return empty values.
- If you also run the real lb-phone, set `lbPhone = false` and delete the `provide 'lb-phone'` line in
  `fxmanifest.lua`.

## The apps, one by one

All 20 built-in apps are on by default. In the admin panel each one can be turned off, or moved to the App Market so
players install it themselves. Phone, Settings, App Market and Mail always stay.

### 📞 Phone

<table><tr>
<td width="280" align="center"><img src=".github/media/calls.gif" width="260" alt="Dialing a number"></td>
<td>
<ul>
  <li>Keypad, recents, favorites and voicemail with your own greeting.</li>
  <li>Hold, mute, speaker, add people to the call: group calls up to <b>32 people</b> by default.</li>
  <li><b>Video calls</b> up to 4 people, with face effects (sunglasses, crowns, cat ears and more) and backgrounds.</li>
  <li><b>Call recording</b>, saved to the contact and playable later.</li>
  <li>Do Not Disturb that lets favorites and repeated calls through.</li>
  <li><b>Job lines</b>: 911, 311 or any number you add reaches the players of a job by call or message (on duty only, if you want).</li>
  <li>Voice through <a href="https://github.com/TGIANN/tgiann-voice">TGIANN Voice</a> or <a href="https://github.com/AvarianKnight/pma-voice">pma-voice</a>.</li>
</ul>
</td>
</tr></table>

### 👥 Contacts

<table><tr>
<td width="280" align="center"><img src=".github/media/contacts.gif" width="260" alt="Adding a contact"></td>
<td>
<ul>
  <li>Three address books: on the <b>SIM card</b> (moves with the SIM), on the <b>phone</b>, or on the <b>account</b> (follows the player to a new phone).</li>
  <li>Photo, company, birthday, pronouns, a ringtone and a message tone per contact.</li>
  <li>Share a contact by message or TDrop, block a number, merge duplicates.</li>
  <li>Each contact keeps its call history and call recordings.</li>
</ul>
</td>
</tr></table>

### 💬 Messages

<table><tr>
<td width="280" align="center"><img src=".github/media/messages.gif" width="260" alt="Chatting in Messages"></td>
<td>
<ul>
  <li>One-to-one and <b>group chats</b>.</li>
  <li>Send photos, camera shots, <b>voice messages</b>, your <b>location</b>, <b>money</b>, a contact or a note.</li>
  <li><b>GIFs and stickers</b> (GIPHY) and emoji search.</li>
  <li>Reactions, edit and delete, pin and mute chats (1 hour, 8 hours, always), block.</li>
</ul>
</td>
</tr></table>

### 📷 Camera

<p align="center"><img src=".github/media/camera.gif" width="480" alt="The phone on a tripod in game, filming the player"></p>

- Photo and video (up to 30 seconds by default), square mode, front and back lens.
- A **tripod** and **selfie sticks** as real props in the world, and about 30 poses for selfies.
- Your voice is recorded with the video.
- Photos and videos are stored through `tgiann-media-lib`.

### 🖼️ Gallery

<table><tr>
<td width="280" align="center"><img src=".github/media/gallery.gif" width="260" alt="Browsing the gallery"></td>
<td>
<ul>
  <li>Albums and memories (today, this week, this month, older), search and filters.</li>
  <li>Share by Messages or <b>TDrop</b>, set as wallpaper, add a photo from a link, zoom, delete.</li>
</ul>
</td>
</tr></table>

### 🥝 Kiwitter

<table><tr>
<td width="280" align="center"><img src=".github/media/kiwitter-premium.gif" width="260" alt="Kiwitter Premium"></td>
<td>
<ul>
  <li>Posts with images, replies, reposts, quotes and <b>polls</b> (2 to 4 options, 1 hour to 7 days).</li>
  <li>Hashtags and trends, explore, bookmarks, follows, notifications and <b>DMs</b>.</li>
  <li>Accounts with a username and password, sign-up and password reset by e-mail code, up to 3 profiles per account.</li>
  <li><b>Kiwitter Premium</b>: edit for 60 minutes, longer posts, more images, a blue badge, highlighted replies.</li>
  <li>Verified, government and business badges, given by admins or sold (off by default).</li>
  <li>Reports with reasons, and <b>auto moderation</b>: a post is removed or an account banned once enough different players reported it.</li>
  <li>Optional <b>Discord feed</b> of new posts (<a href="tgiann-phone/INSTALL/kiwitter_discord_feed.md">setup</a>).</li>
</ul>
</td>
</tr></table>

### ✉️ Mail

<table><tr>
<td width="280" align="center"><img src=".github/media/mail.gif" width="260" alt="Replying to a mail"></td>
<td>
<ul>
  <li>Inbox, sent and trash with restore, mark as unread.</li>
  <li>Compose, reply and forward with photo attachments.</li>
  <li>Extra mail accounts besides the phone's own (can be turned off).</li>
  <li>Scripts send mail to players through exports.</li>
</ul>
</td>
</tr></table>

### 🏦 Bank

<table><tr>
<td width="280" align="center"><img src=".github/media/bank-card.gif" width="260" alt="Bank account settings"></td>
<td>
<ul>
  <li>Balance and history with the detail of every transaction.</li>
  <li><b>Transfer</b> to an IBAN or a phone number, and <b>request money</b>.</li>
  <li><b>Shared accounts</b> with withdraw and transfer permissions per person.</li>
  <li>Account tiers, card color, hide balances, the ATMs on the map.</li>
</ul>
</td>
</tr></table>

### 🧾 Billing

<table><tr>
<td width="280" align="center"><img src=".github/media/billing-business.gif" width="260" alt="Business invoices"></td>
<td>
<ul>
  <li>Invoices with items, photos and a signature; pay one or all.</li>
  <li><b>Installments</b>, disputes and refunds.</li>
  <li>Business invoices with the company logo, a price list, staff stats and commission.</li>
  <li>VAT on invoices (5% on personal invoices by default).</li>
  <li>A <b>POS terminal</b> item for card payments at the counter, and printed <b>paper invoices</b>.</li>
</ul>
</td>
</tr></table>

<p align="center"><img src=".github/media/billing.gif" width="240" alt="Paying an invoice"></p>

### 🗺️ Maps

<table><tr>
<td width="280" align="center"><img src=".github/media/maps-route.gif" width="260" alt="Route on the map"></td>
<td>
<ul>
  <li>The GTA map with <b>postal codes</b>, search, nearby places and turn-by-turn routes.</li>
  <li><b>Share your location</b> until the end of the day or for a set time, or ask a friend for theirs.</li>
  <li>Saved places and a people list.</li>
  <li><b>Lost phone</b>: mark it as lost, see it on the map and make it ring.</li>
</ul>
</td>
</tr></table>

### 🚗 Garage

<table><tr>
<td width="280" align="center"><img src=".github/media/garage.gif" width="260" alt="A car in the garage app"></td>
<td>
<ul>
  <li>Every vehicle you own, impounded ones included: sort, favorite, rename.</li>
  <li>GPS to the vehicle or the impound lot, and <b>valet</b> delivery for a fee.</li>
  <li>A <b>remote</b>: lock, unlock, engine and find, within range.</li>
  <li>Share keys (owner only). Works with the framework garage, <code>tgiann-realparking</code> or ai-core.</li>
</ul>
</td>
</tr></table>

### ❤️ Health

<table><tr>
<td width="280" align="center"><img src=".github/media/health.gif" width="260" alt="Health summary"></td>
<td>
<ul>
  <li>Move, exercise and stand rings, steps, floors and heart rate, measured from what the character does.</li>
  <li>An opt-in <b>leaderboard</b>, 48 awards and streaks.</li>
</ul>
</td>
</tr></table>

### 📝 Notes · 📅 Calendar · ⏰ Clock

<table><tr>
<td width="33%" align="center"><img src=".github/media/notes.gif" width="220" alt="Writing a note"></td>
<td width="33%" align="center"><img src=".github/media/calendar.gif" width="220" alt="Adding an event"></td>
<td width="33%" align="center"><img src=".github/media/clock.gif" width="220" alt="Timers"></td>
</tr><tr>
<td valign="top">Folders, checklists, favorites, search and sort. <b>Lock a note</b> with the phone passcode or <b>share</b> it.</td>
<td valign="top">Personal and <b>public events</b>, categories, reminders, approvals, stats; works with <code>tgiann-event</code>.</td>
<td valign="top">Alarms with repeat and snooze, timers with presets, stopwatch with laps, world clock.</td>
</tr></table>

### 🎙️ Voice recorder · 🌤️ Weather · 🧮 Calculator

<table><tr>
<td width="50%" align="center"><img src=".github/media/voice.gif" width="220" alt="Recording list"></td>
<td width="50%" align="center"><img src=".github/media/weather.gif" width="220" alt="Weather and calculator"></td>
</tr><tr>
<td valign="top">Record, play, rename, move into folders and share recordings.</td>
<td valign="top">The city's weather now and today: wind, humidity, UV, rain, sunrise and sunset, with a home screen widget. A calculator with history.</td>
</tr></table>

### 🛍️ App Market

<table><tr>
<td width="280" align="center"><img src=".github/media/market.gif" width="260" alt="App Market"></td>
<td>
<ul>
  <li>For you, top charts, new, categories, games and apps, search.</li>
  <li>Free and <b>paid apps</b> (paid once from the bank, reinstalling is free).</li>
  <li>Ratings and reviews, age ratings, install and uninstall.</li>
  <li>Your custom apps and lb-phone apps are listed here too. The demo also shows the apps of the separate
      <code>tgiann-phone-apps</code> pack.</li>
</ul>
</td>
</tr></table>

### ⚙️ Settings

<table><tr>
<td width="33%" align="center"><img src=".github/media/security.gif" width="220" alt="Face ID settings"></td>
<td width="33%" align="center"><img src=".github/media/streamer.gif" width="220" alt="Streamer mode"></td>
<td width="33%" align="center"><img src=".github/media/dnd.gif" width="220" alt="Do Not Disturb"></td>
</tr></table>

- **Security:** a PIN code and **TGI Face** (face unlock for the faces you register).
- **Look:** wallpapers (also your own photos), the lock screen editor with clock fonts, colors and widgets, the home
  screen editor with folders and widgets, icon looks (Default, Dark, Clear, Tinted), phone frame colors, **TGI Glass**
  levels, dark mode.
- **Streamer mode:** hides photos, numbers, notification content, mail addresses, bank balances and locations.
- **Sounds and notifications:** ringtones, text tones, Do Not Disturb, notification settings per app.
- **TGI Key:** choose what the side key does on a press, a hold and a double press.
- Flight mode, the SIM operator, language, erase phone.

## The phone itself

<table><tr>
<td width="33%" align="center"><img src=".github/media/setup.gif" width="220" alt="Setting up a new phone"></td>
<td width="33%" align="center"><img src=".github/media/lost.gif" width="220" alt="Lost phone screen"></td>
<td width="33%" align="center"><img src=".github/media/maps.gif" width="220" alt="Map search"></td>
</tr><tr>
<td valign="top"><b>Setup</b> on a new phone: theme, account, TGI Avatar, Pulse pet, wallpaper, PIN.</td>
<td valign="top">A <b>lost or stolen</b> phone shows its owner's message and number, and can be erased.</td>
<td valign="top"><b>Signal</b> from cell towers: weaker far from a tower, indoors and in tunnels or subways. Players put a <b>jammer</b> down and phones and radios around it lose their signal.</td>
</tr></table>

- **Phone items and SIM cards:** the account lives on the phone item, so phones can be traded, stolen and found. Insert
  and eject SIM cards; a SIM keeps its number in the inventory and can be replaced at the store (the old copy stops
  working).
- **Phone store** at map locations with a clerk and a blip: phones in every color and SIM cards, paid from the bank.
- **TGI Panel** for quick toggles and **TGI Pulse**, the live area at the top for calls, timers and alerts, with a
  **Pulse pet** that reacts to how much you walk.
- **Foldable:** unfold to a big screen, split it top and bottom, swap, rotate, go full screen.
- **TDrop** to send photos and contacts to people nearby, and **show your phone** to up to 6 players around you.
- The phone in your hand is a real prop with its own animations, and can be dragged and resized on screen.
- A battery and power banks (off by default).

## Admin panel

`/phoneadmin` opens the panel in game (the command is set in
[`tgiann-phone-lib/configs/config.lua`](tgiann-phone-lib/configs/config.lua)). Who may open it is decided in
[`tgiann-phone-lib/server/editable.lua`](tgiann-phone-lib/server/editable.lua): the `admin`, `superadmin` and `god`
groups on ESX, the `command` ACE on QBCore and Qbox. Change it there for your own admin system.

Every change is checked, saved to the resource's `data/*.json` and sent to the players who need it at once, without a
restart.

<p align="center"><img src=".github/media/admin.gif" width="800" alt="The /phoneadmin panel: apps, app settings, phone store, job lines and billing tabs"></p>

| Tab | What you set there |
|---|---|
| Phone | Carrier and number prefixes, TDrop and show-phone ranges, key binds, the phone's look, TGI Key defaults, battery, ringtones and text tones |
| Apps | Built-in apps on or off, apps only in the App Market, the home screen of new phones |
| Phone store / Phone stores | Phones, SIM cards and prices; store locations, blips and clerks |
| People | Find any player: their numbers and SIM cards, give or cancel a SIM, phone accounts, reset a password |
| Job lines | 911, 311 and any number that reaches a job: which jobs answer, on duty only, calls and messages, caller privacy |
| Calls | Ringing, call sounds and audio, speaker, voicemail, call recording, video call limits and quality |
| App settings | Camera, voice recorder, calendar, mail, maps, clock, health, money, App Market, garage, account codes |
| Phone in hand | The phone prop, animations, selfie poses, when the phone leaves the hand |
| Billing / Logo requests | Who can send invoices, taxes, installments, the POS terminal; approve business logos |
| Kiwitter | Stats, limits, posting rules, Premium price and perks, badges for sale, reports, bans, accounts, the Discord feed |
| Cell signal | Signal ranges, towers and the zones that weaken it |
| Camera / Social | Camera look, tripod and selfie stick; moderation and account rules shared by the social apps |
| Compatibility | The lb-phone blacklisted words list |

Server-only secrets (log webhooks, the GIPHY key, the TURN relay for video calls) stay in
[`tgiann-phone/configs/configServer.lua`](tgiann-phone/configs/configServer.lua).

## For developers

- **About 150 exports** on the client and server: send messages and mail, start calls, notify one player or everyone,
  read numbers, add map pins, open apps, add your own apps (`AddPhoneApp`, `RemovePhoneApp`, `SendPhoneAppMessage`), and
  more. The full list is in the [documentation](https://tgiann.gitbook.io/tgiann/scripts/tgiann-phone).
- **Hooks** (`tgiann-phone:hook:*` events) for messages sent, calls started, posts created and other actions, to log
  or react in your own scripts.
- **Custom apps** run in the phone as a page of your resource; the same bridge serves TGIANN and lb-phone apps. The
  client `AddPhoneApp` puts the app on the phone; to sell it or put it on every phone, also call the server export
  `AddPhoneApp({ identifier, name, price, defaultApp })` from your resource (removed when your resource stops).
- **Garage backends** for the framework, `tgiann-realparking` and ai-core, in
  [`server/garage/backends`](tgiann-phone/server/garage/backends).
- **The UI** is React 19, Vite and Tailwind CSS 4; `bun run dev` opens it in a browser with mock data
  ([Building the UI](#building-the-ui)).

## What is in this repository

| Folder | Resource | What it does |
|---|---|---|
| [`tgiann-phone`](tgiann-phone) | the phone | Lua client and server, configs, languages, the built UI (`ui/build`) and its React source (`ui/project`) |
| [`tgiann-phone-lib`](tgiann-phone-lib) | shared services | Messaging, the social core, money, video calls, the camera, map tiles and the `/phoneadmin` panel |
| [`tgiann-phone-assets`](tgiann-phone-assets) | 3D models | The phone, the open (unfolded) phone, the tripod and selfie sticks, for GTA V Legacy (`stream`) and Enhanced (`stream_enhanced`) |

The same three folders are what the [Cfx.re Portal](https://portal.cfx.re) ships: nothing is encrypted there either.

## Installation

1. **Requirements:** [ox_lib](https://github.com/overextended/ox_lib), [oxmysql](https://github.com/overextended/oxmysql)
   and the TGIANN libraries below. They are free and open source too (LGPL-3.0); download each one from its latest
   release:

   | Resource | Needed for | Download |
   |---|---|---|
   | `tgiann-lib` | everything: framework, inventory, menus, admin panel | [tgiann-lib.zip](https://github.com/TGIANN/tgiann-lib/releases/latest) |
   | `tgiann-media-lib` | photos, videos and where they are stored | [tgiann-media-lib.zip](https://github.com/TGIANN/tgiann-media-lib/releases/latest) |
   | `tgiann-voice-lib` | voice memos, call recordings, voice in video calls (optional) | [tgiann-voice-lib.zip](https://github.com/TGIANN/tgiann-voice-lib/releases/latest) |
   | `tgiann-vehicle-images` | vehicle pictures of the Garage app (optional) | [Claim TGIANN Phone on tgiann.com](https://www.tgiann.com/package/fivem-phone) (free), then your [Cfx.re Portal](https://portal.cfx.re) |

   If you still have an old `tgiann-core` folder, delete it: `tgiann-lib` replaced it. Calls need
   [TGIANN Voice](https://github.com/TGIANN/tgiann-voice) (nothing to copy: it measures the signal from the phone's
   towers and settings and brings its own jammers), or [pma-voice](https://github.com/AvarianKnight/pma-voice) with
   the module in [`tgiann-phone/INSTALL/pma-voice`](tgiann-phone/INSTALL/pma-voice). Without `tgiann-voice-lib` the
   rest of the phone works and the server console says what is off.
2. Download `tgiann-phone-all.zip` from the [latest release](https://github.com/TGIANN/tgiann-phone/releases/latest)
   and put the three folders in your `resources` (or clone this repo as `resources/[tgiann-phone]`).
3. Add the items: [`items_ox.md`](tgiann-phone/INSTALL/items_ox.md) for ox_inventory,
   [`items_qb.md`](tgiann-phone/INSTALL/items_qb.md) for qb-inventory.
4. Start them after their dependencies:

   ```cfg
   ensure ox_lib
   ensure oxmysql
   ensure tgiann-lib
   ensure tgiann-media-lib
   ensure tgiann-voice-lib   # optional
   ensure tgiann-phone-assets
   ensure tgiann-phone-lib
   ensure tgiann-phone
   ```

   The database tables are created on the first start.
5. In game, `/phoneadmin` opens the [admin panel](#admin-panel). Before going live, look at
   [`tgiann-phone/configs/config.lua`](tgiann-phone/configs/config.lua) (phone item, SIM cards, debug logs) and set
   your own GIPHY key in `configServer.lua`: the one in the file is a shared test key with a low limit.

The full guide, every config and the exports are in the
[documentation](https://tgiann.gitbook.io/tgiann/scripts/tgiann-phone).

## Building the UI

The phone UI is React 19 + Vite + Tailwind CSS 4, built with [Bun](https://bun.sh).

```bash
cd tgiann-phone/ui/project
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
