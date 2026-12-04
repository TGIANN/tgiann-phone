# Kiwitter Discord feed

New Kiwitter posts can show up in a public Discord channel as post cards: name, handle, verified mark, text, up to 4 photos, polls and quotes. When a player edits a post the card updates, and when a post is deleted (by its owner, an admin, account deletion or a ban) the card is removed. Each of these can be turned off in the admin panel.

It is a showcase channel for your community, not a log. Players can't ping anyone through it: `@everyone`, `@here` and role or user mentions never notify.

## 1. Create the webhook

1. In Discord, open the channel settings, then **Integrations > Webhooks > New Webhook**.
2. Give it a name (for example `Kiwitter`) and, if you like, upload `INSTALL/kiwitter_logo.png` as its picture.
3. Click **Copy Webhook URL**.

Tip: make the channel read-only for members so it only shows posts.

## 2. Paste the link

Open `configs/configServer.lua` and paste the link in `config.webhooks.kiwitterFeed`:

```lua
config.webhooks = {
    kiwitterReports = "...",
    kiwitterFeed = "https://discord.com/api/webhooks/.../...",
}
```

This file is server-only, the link is never sent to players. Leave it `""` to turn the feed off. Restart the phone resource after changing it.

Posting into a thread of a forum or text channel works too: add `?thread_id=<thread id>` to the end of the link.

## 3. Logo and look (optional)

`INSTALL/kiwitter_logo.png` is a 512x512 Kiwitter icon. Discord shows it as a circle.

- Easiest: use it as the webhook's own picture in Discord (step 1) and keep `avatarUrl = ""`.
- Or upload it somewhere public (a Discord message, Fivemanage, Imgur...) and paste the https link in the phone admin panel: `/phoneadmin` > **Kiwitter** > **Discord feed** > **Sender picture**.

The same card holds the rest of the look and behaviour: sender name, footer text and icon, card colour, a separate colour for Premium profiles, sending replies and quote posts, and removing cards of deleted posts, deleted profiles and banned profiles. Changes apply at once, no restart.

The same logo link works for both **Sender picture** and **Footer icon**.

## Good to know

- Plain posts and quote posts are sent. Reposts are never sent, replies only with **Send replies** on.
- Posts of banned profiles are not sent.
- Removing cards is set per case: **Remove deleted posts** (a player deletes a post, or an admin removes it), **Remove posts of deleted profiles** (a profile is deleted by its owner or an admin) and **Remove posts of banned profiles** (a profile gets banned from the admin panel or a report). All three are on by default. Turn one off to keep those cards in the channel.
- Banning with "remove posts" also deletes the posts themselves, so their cards follow **Remove deleted posts** as well.
- Lifting a ban does not send the old posts again. Only posts made after the ban is lifted show up in the channel.
- Videos are shown as a link line under the text.
- Discord does not allow the words `discord` or `clyde` in the webhook name (**Sender name**).
- Posts are sent one by one and the feed waits when Discord asks it to slow down, so a busy server may see cards arrive a few seconds late.
- If the webhook is deleted or the link is wrong, the server console prints a short warning with the HTTP code. The link itself is never printed.
