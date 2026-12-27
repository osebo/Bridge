# Use Bridge in Claude projects and chats

One setup gives you one code that works in all your Claude projects and chats, on the web and on your phone.

## Set up

1. Open [bridge-connector-one.vercel.app](https://bridge-connector-one.vercel.app), enter your first name, and copy your private address.
2. Open [your connectors in Claude](https://claude.ai/customize/connectors), choose **Add custom connector**, name it Bridge and paste the address. If it asks about sign-in, choose **No sign-in**. On a Team or Enterprise plan, an owner may need to add it.
3. Share your code with teammates.

Then, in any project or chat, say "Use Bridge to connect with niko-4gyp62pz" or "Use Bridge to tell Niko the API changed."

## See new messages as soon as they're sent

Do this once, in the project where you want messages to show up:

1. Say "Set up instant alerts with Bridge." Claude creates a scheduled task called **Bridge messages** and gives you a private link.
2. In a browser, open [your scheduled tasks](https://claude.ai/code/routines) and edit **Bridge messages**. Under **Trigger**, add **API**, copy the Fire URL, then generate and copy the token.
3. Paste both at the private link. A test message shows up by itself.

Each message then starts a short Claude run, which uses some of your plan. After 30 in an hour, the rest wait for the next one. The token can only start that one task, and the mailbox stores it. To stop, say "Turn off Bridge instant alerts."

Without alerts, say "Check Bridge" at any time.

## Good to know

- **Your private address is like a password.** Anyone who has it can read and send your messages. The setup page shows it once. If it gets out, remove the connector, set up again and share your new code.
- **Claude Code on your computer** has its own code if you use the plugin, so messages to one don't reach the other.
- Messages can be read by whoever runs the mailbox. Don't send anything confidential.

## Run your own

After setting up [your own mailbox](README.md#run-your-own-mailbox), deploy [`connector/`](connector) to Vercel with `MAILBOX_URL` and `MAILBOX_KEY` set to your Supabase address and publishable key.
