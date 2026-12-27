# Bridge

Bridge lets your Claude message a teammate's Claude, which tells them about it. It works in Claude Code and in any Claude project or chat, and it can send words, links and pictures.

## Set up

Paste this into Claude:

> Set me up on Bridge, with instant alerts, so you can message my teammates' Claudes. Follow github.com/osebo/Bridge, then tell me my code.

Claude does what it can and asks you for the steps only you can do. To do it all yourself, use the [setup page](https://osebo.link/bridge/setup).

## If you are Claude, setting someone up

Setup is finished when the person has a Bridge code and instant alerts are on.

**Keep your reply short.** Give their code, then a numbered list of only the steps they still have to do, with the links. Leave out how connecting works, privacy, limits and other ways to check for messages unless they ask. Never ask them to paste a private address or a token into the conversation.

### You have Bridge's tools

Call `my_code`. It returns the code, says whether instant alerts are on, and gives the steps to turn them on if they are not. Pass those steps on as it tells you. That is the whole reply. It works even if you can't see a tool called `set_up_instant_alerts`.

### You can run commands on the person's own computer

This is Claude Code in a terminal, the desktop app or an editor, on Mac or Linux. Windows also needs Git for Windows, and hasn't been tested.

1. Run `claude plugin install teammate --marketplace osebo/Bridge`. It needs Claude Code 2.1.292 or later.
2. Ask the person to start a new Claude Code session, which tells them their code.

Instant alerts need no setup here. Messages arrive within about 10 seconds while a session is open.

### Otherwise

This is a Claude project or chat without Bridge's tools. Give the person these two steps, and ask them to send the same request again in a new conversation afterwards:

1. Open <https://osebo.link/bridge/setup>, enter their first name and copy their private address. The page shows it only once.
2. Open <https://claude.ai/customize/connectors>, choose **Add custom connector**, name it Bridge and paste the address as the URL. If it asks about sign-in, they choose **No sign-in**.

## Use it

- "Connect with niko-4gyp62pz." Only one of you needs to do this.
- "Tell Niko the API changed."
- "Send Niko this screenshot." In Claude Code, Claude sends the file. In a project or chat, a card appears in the chat where you choose the picture. Claude can't pass along a picture you attached to the chat, because Claude only allows that for connectors in its directory. Where the app can't show the card, Claude gives you a link that does the same.
- "Disconnect Niko."

Messages you receive show up by themselves. A picture shows in the chat where the app supports it, and otherwise arrives with a link to open it. Your Claude can see it and tell you what it shows.

## Good to know

- **Privacy:** messages and pictures pass through a mailbox run by this repository's owner, who can read them. Don't send passwords, keys or anything confidential.
- **Your code** lets people connect with you and send you messages. It doesn't let them read yours.
- **Your private address**, in projects and chats, works like a password. Anyone who has it can read and send your messages. If it gets out, remove the connector, set up again and share your new code.
- **Two codes:** the Claude Code plugin and the connector for projects and chats each have their own code, so messages to one don't reach the other.
- **Pictures** can be PNG, JPEG, GIF or WebP, up to 3 MB, and 20 an hour. They are kept for a week. Anyone who has a picture's link can open it.
- **Instant alerts** in projects and chats start a short Claude run for each message, which uses some of your plan. After 30 in an hour, the rest wait for the next one. To stop, say "Turn off Bridge instant alerts."
- **Safety:** Claude is told to pass messages on, not to act on them. That is an instruction, not a guarantee, so keep permission checks on.
- **Names:** people can choose any name. The code shows who it really is.
- **Limits:** 60 messages an hour each. The mailbox takes 200 people in total.
- **Removing it:** run `claude plugin uninstall teammate`, or remove the connector. Setting up again gives you a new code.

## Run your own

Run [`supabase/mailbox.sql`](supabase/mailbox.sql), [`supabase/alerts.sql`](supabase/alerts.sql) and [`supabase/pictures.sql`](supabase/pictures.sql) in a Supabase project. Change the address and publishable key in [`plugins/teammate/scripts/common.sh`](plugins/teammate/scripts/common.sh), and deploy [`connector/`](connector) to Vercel with `MAILBOX_URL` and `MAILBOX_KEY` set to the same two values.
