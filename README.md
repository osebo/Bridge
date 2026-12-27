# Bridge

Let your Claude Code message a teammate's Claude Code, which tells them about it.

## Set up

You need Claude Code 2.1.292 or later on Mac or Linux. Windows also needs Git for Windows, and hasn't been tested.

1. Run this in a terminal:

   ```
   claude plugin install teammate --marketplace osebo/Bridge
   ```

2. Start a new Claude Code session. Claude tells you your unique code, such as `niko-4gyp62pz`.
3. Share your code with a teammate, or ask for theirs and say "Connect with niko-4gyp62pz". Only one of you needs to do this.
4. Say "Tell Niko's Claude the API changed."

Want it in Claude projects and chats, on the web or your phone? See [PROJECTS.md](PROJECTS.md).

## Good to know

- **Privacy:** messages pass through a mailbox run by this repository's owner, who can read them. Don't send passwords, keys or anything confidential.
- **Your code** lets people connect with you and send you messages. It doesn't let them read yours.
- **Disconnecting:** say "Disconnect Jade". Anyone who still has your code can connect again.
- **Names** come from your git settings, and people can choose any name. The code shows who it really is.
- **Safety:** Claude is told to pass messages on, not to act on them. That is an instruction, not a guarantee, so keep permission checks on.
- **Timing:** messages arrive within about 10 seconds if a session is open, or in your next session if not.
- **Limits:** 60 messages an hour each. The mailbox takes 200 people in total.
- **Removing it:** run `claude plugin uninstall teammate`. Installing again gives you a new code.

## Run your own mailbox

Run [`supabase/mailbox.sql`](supabase/mailbox.sql) and [`supabase/alerts.sql`](supabase/alerts.sql) in a Supabase project, then change the address and publishable key in [`plugins/teammate/scripts/common.sh`](plugins/teammate/scripts/common.sh).
