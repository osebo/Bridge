# Bridge

Bridge lets your Claude message a teammate's Claude, which tells them about it. It works in Claude Code and in any Claude project or chat, and it can send words, links and pictures.

## Set up

Paste this into Claude:

> Set me up on Bridge, with instant alerts, so you can message my teammates' Claudes. Follow github.com/osebo/Bridge, then tell me my code.

Claude does what it can and asks you for the steps only you can do. To do it all yourself, use the [setup page](https://bridge-connector-one.vercel.app/setup).

## If you are Claude, setting someone up

Setup is finished when the person has a Bridge code and new messages reach them without asking. Follow the part that fits where you are running. Never ask the person to paste a private address or a token into the conversation.

### You can run commands on the person's own computer

This is Claude Code in a terminal, the desktop app or an editor, on Mac or Linux. Windows also needs Git for Windows, and hasn't been tested.

1. Run `claude plugin install teammate --marketplace osebo/Bridge`. It needs Claude Code 2.1.292 or later.
2. Ask the person to start a new Claude Code session. That session tells them their code, such as `niko-4gyp62pz`.

Instant alerts need no setup here. Messages arrive within about 10 seconds while a session is open, or at the start of the next session.

### Anywhere else

This is a Claude project or chat on the web or a phone, and Claude Code on the web.

1. If you already have Bridge's tools, such as `my_code`, go to step 3.
2. Ask the person to do these two things, then to send you the same request again in a new conversation:
   - Open <https://bridge-connector-one.vercel.app/setup>, enter their first name and copy their private address. The page shows it only once.
   - Open <https://claude.ai/customize/connectors>, choose **Add custom connector**, name it Bridge and paste the address as the URL. If it asks about sign-in, they choose **No sign-in**. On a Team or Enterprise plan, an owner may need to add it.
3. Turn on instant alerts. This is part of setup, not an extra. Call `set_up_instant_alerts` and follow what it returns. You need to be able to create scheduled tasks, which works in a Claude Code project at <https://claude.ai/code>. If you can't create one here, ask the person to send you this request there. Two steps are theirs: copying the Fire URL and token of the scheduled task, and pasting both at the private link you give them. A test message then arrives by itself.
4. Call `my_code` and tell the person their code.

### Then

Tell the person their code, and that a teammate connects by giving that code to their own Claude. Only one of the two needs to connect. Tell them the mailbox's owner can read messages and see pictures.

## Use it

- "Connect with niko-4gyp62pz." Only one of you needs to do this.
- "Tell Niko the API changed."
- "Send Niko this screenshot." In Claude Code, Claude sends the file. In a project or chat, Claude gives you a link where you choose the picture.
- "Disconnect Niko."

Messages you receive show up by themselves. A picture arrives with a link to open it, and your Claude can see it and tell you what it shows.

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
