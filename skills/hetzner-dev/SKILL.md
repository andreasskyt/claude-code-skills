---
name: hetzner-dev
description: Deploy, update, or add a domain to a Next.js / Node app on your Hetzner server (YOUR_SERVER_IP) using pm2 + nginx + certbot, with DNS at Simply. Use when the user types /hetzner, or says "deploy to hetzner", "put this live", "go live", "push this to the server", "ship it to the server", "update the live site", "redeploy", "the site is down", or "add a domain/subdomain" for a project that runs on the Hetzner box. Guides step-by-step by default and can run steps over SSH when the user says "do it for me".
---

# Hetzner deploy & ops

Get a project live on your Hetzner server, or update one that's already live. This skill encodes the exact, battle-tested path plus the three mistakes that have bitten us before (baked in as ⚠️ guards).

## How to drive this skill

1. Figure out the intent and say which playbook you're running:
   - **Deploy** a brand-new app → *Playbook A*
   - **Update / redeploy** an app already on the server → *Playbook B*
   - **Add or switch a domain** on an existing app → *Playbook C*
   - Something's broken → *Troubleshooting*
2. Gather the inputs you need (ask the user only for what's missing):
   - **repo** (GitHub, e.g. `git@github.com:andreasskyt/<repo>.git`)
   - **app name** (pm2 process name + folder, e.g. `bottleneckfinder`)
   - **subdomain/domain** (e.g. `bottleneckfinder.yourdomain.com`)
   - **port** (must be free — see step "pick a free port")
3. **Default behavior = GUIDE.** Print the exact copy-paste block for each step and let you run it. Move one step at a time, confirm output, then continue.
4. **Run-for-me on request.** If he says "do it for me" / "run it", check whether passwordless SSH works:
   ```bash
   ssh -o BatchMode=yes -o ConnectTimeout=5 hetzner 'echo ok'
   ```
   - If it prints `ok` → you may run the steps yourself with `ssh hetzner '<command>'` via the Bash tool (still show what you're about to run, and never run destructive commands without confirmation).
   - If it fails (password/passphrase prompt) → tell him to do the **one-time passwordless SSH setup** below, then fall back to guiding for now.

## Server facts

- **Host:** `root@YOUR_SERVER_IP`
- **Login:** SSH; passphrase is in 1Password under **"passphrase"**. Never store or echo the actual secret.
- **Apps live in:** `/root/<app>`
- **Process manager:** `pm2` (already configured to resurrect on reboot — just `pm2 save` after changes)
- **Web server:** nginx. Vhosts in `/etc/nginx/sites-available/<app>`, symlinked into `/etc/nginx/sites-enabled/`. `nginx.conf` includes both `conf.d/*.conf` and `sites-enabled/*`.
- **SSL:** certbot (`--nginx`), auto-renews.
- **DNS:** Simply (manually add records in the Simply dashboard).
- **GitHub:** org `andreasskyt`. Two keys live in the server's `~/.ssh`: `id_ed25519` (account key, **passphrase-protected** → unusable in non-interactive SSH) and `id_ed25519_queued` (**passphrase-free**). For **non-interactive** `git pull` (run-for-me), point the repo at the passphrase-free key via a **read-only deploy key** — see guard #4. There is **NO token** anywhere on the server; don't go hunting for one.
- Other apps already running (don't disturb): n8n, ceodashboard, mywebsite, skyt-audit, automation (n8n), plus a Docker container.

## ⚠️ The four guards (these have burned us — never skip)

1. **nginx block MUST include `listen [::]:80;` (IPv6).** Without it, `localhost`/IPv6 requests fall through to another site's block and 301-redirect forever. The first symptom is "I get a 301 to https but no cert / wrong site."
2. **Port 3001 is taken by a Docker container.** Never assume a port is free — always check. We use 3010+ for new apps.
3. **Set the port explicitly with `-p`, don't rely on `PORT=`.** If a project's `package.json` `start` script hardcodes a port (e.g. `next start -p 3000`), the `PORT=` env var is ignored. Use the `node_modules/.bin/next ... -- start -p <port>` form, OR edit the start script to plain `next start` so `PORT=` works. Be consistent with whatever the nginx `proxy_pass` points at.
4. **Non-interactive `git pull` needs a deploy key — there is NO token on the server.** The server's account key `id_ed25519` is passphrase-protected, so `ssh hetzner 'git pull'` fails `Permission denied (publickey)` (BatchMode can't unlock it). It "works sometimes" only when a passphrase was typed/agent-cached in a live session. The durable fix (per repo, do once): register the server's **passphrase-free** key as a **read-only deploy key**, then point that repo at it. See **"One-time: deploy key for non-interactive pull"** below. Don't hunt for tokens in `.zshrc`/env/`.git-credentials`/`gh` config — they don't exist.

---

## Playbook A — Deploy a new app → live domain

```bash
# 1. connect
ssh root@YOUR_SERVER_IP                       # passphrase from 1Password

# 2. clone into a fresh folder
mkdir /root/<app> && cd /root/<app>
git clone git@github.com:andreasskyt/<repo>.git .   # passphrase prompt

# 3. (optional) env file, if the project needs one
#    nano .env   → paste from the project's template → Ctrl+O, Enter, Ctrl+X

# 4. install + build
npm ci && npm run build

# 5. pick a FREE port (⚠️ guard #2)
sudo ss -ltnp | grep LISTEN                  # ports currently bound
grep proxy_pass /etc/nginx/sites-available/* # ports nginx already proxies to
#    choose one NOT listed above, e.g. 3010

# 6. start under pm2 (⚠️ guard #3 — explicit -p)
pm2 start node_modules/.bin/next --name <app> -- start -p <port>
pm2 save
curl -I http://127.0.0.1:<port>              # expect: HTTP/1.1 200 OK
```

**7. DNS (Simply dashboard):** add an `A` record — Name `<sub>`, Value `YOUR_SERVER_IP`. (Skip if a `*.yourdomain.com` wildcard already points here.) Then on the server:
```bash
dig +short <sub>.yourdomain.com             # wait until it returns YOUR_SERVER_IP
```

**8. nginx vhost:**
```bash
sudo nano /etc/nginx/sites-available/<app>   # paste the block below
sudo ln -s /etc/nginx/sites-available/<app> /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
curl -I -H "Host: <sub>.yourdomain.com" http://127.0.0.1   # expect 200, not 301
```

```nginx
server {
    listen 80;
    listen [::]:80;                # ⚠️ guard #1 — IPv6 is mandatory
    server_name <sub>.yourdomain.com;
    location / {
        proxy_pass http://127.0.0.1:<port>;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**9. SSL:**
```bash
sudo certbot --nginx -d <sub>.yourdomain.com    # choose redirect (option 2)
curl -I https://<sub>.yourdomain.com             # expect HTTP/2 200
```

✅ Open `https://<sub>.yourdomain.com`.

---

## Playbook B — Update / redeploy an existing app

```bash
ssh root@YOUR_SERVER_IP
cd /root/<app>
git pull                                     # passphrase prompt
npm ci && npm run build                      # `npm ci` only needed if deps changed; otherwise `npm run build`
pm2 restart <app>
# pm2 save is NOT needed for a restart (process list unchanged)
```
Then hard-refresh the site. If unsure of the app/folder name: `ls /root` and `pm2 list`.

---

## Playbook C — Add or switch a domain on an existing app

```bash
# new domain pointing at an already-running app on <port>:
# 1. Simply: A record <sub> → YOUR_SERVER_IP ; wait for dig to resolve
# 2. nginx vhost (same block as Playbook A step 8) → ln -s → nginx -t → reload
# 3. sudo certbot --nginx -d <sub>.yourdomain.com
```
If the app reads its domain from `.env` (e.g. OAuth redirect URIs / Airtable), update it:
```bash
cd /root/<app> && nano .env       # change the domain → Ctrl+O, Enter, Ctrl+X
pm2 restart <app>
```
Then update any client-side redirect URIs (e.g. Airtable, Google) to the new domain.

---

## One-time: deploy key for non-interactive `git pull` (guard #4)

Do this **once per repo** so run-for-me deploys (`ssh hetzner 'git pull'`) work without a passphrase. It uses the server's existing **passphrase-free** key (`id_ed25519_queued`) as a GitHub **read-only deploy key**, and points the repo at it. Requires a local `gh` logged in as `andreasskyt` with `repo` scope (`gh auth status`).

```bash
# 1. (local) grab the server's passphrase-free public key
ssh hetzner 'cat ~/.ssh/id_ed25519_queued.pub' > /tmp/hetzner_queued.pub

# 2. (local) register it as a READ-ONLY deploy key on the repo
gh repo deploy-key add /tmp/hetzner_queued.pub \
  --repo andreasskyt/<repo> --title "hetzner-<app>-deploy"

# 3. (server) point THIS repo at that key (per-repo, no global ~/.ssh/config change)
ssh hetzner 'cd /root/<app> && git config core.sshCommand \
  "ssh -i ~/.ssh/id_ed25519_queued -o IdentitiesOnly=yes -o StrictHostKeyChecking=no"'

# 4. (server) verify — should greet the repo by name, then pull cleanly
ssh hetzner 'cd /root/<app> && git fetch origin && git pull'
```

Notes:
- A given deploy key attaches to **one repo only** — that's why it's per-repo. Read-only is correct (we only pull).
- If the working tree is dirty from a prior file-copy/build (e.g. `M page.tsx`, `M package-lock.json`), `git checkout -- <files>` first so the pull fast-forwards.
- **Already set up:** `SKYT-Systems-Website` (app `mywebsite`), 2026-06-14. `konnotation-aios` (app `konnotation-aios`, port 3012, dedicated key `~/.ssh/konno_deploy`), 2026-06-19. Add others here as you do them.
- Stopgap when no deploy key exists yet and you can't pull: `scp` the changed file(s) to `/root/<app>/...`, then `npm run build && pm2 restart <app>`. Content matches `main`, so a later `git pull` still fast-forwards.

---

## Troubleshooting

- **App logs:** `pm2 logs <app> --lines 30 --nostream`  (look for `EADDRINUSE` = port collision → pick another port, fix nginx `proxy_pass`, restart).
- **301-loop / wrong site on a new domain:** you forgot `listen [::]:80;` (guard #1). Add it, `nginx -t && systemctl reload nginx`.
- **Reload "didn't take" / flaky:** the box has hit inotify limits before. `sudo nginx -t && sudo nginx -s reload` (direct signal) instead of systemctl; if needed raise limits: `echo 'fs.inotify.max_user_watches=524288' | sudo tee -a /etc/sysctl.conf && sudo sysctl -p`.
- **Which port serves what:** `grep proxy_pass /etc/nginx/sites-available/*` and `sudo ss -ltnp`.
- **Cert won't issue:** DNS must resolve to YOUR_SERVER_IP first (`dig +short <sub>.yourdomain.com`) and ports 80/443 must be open (also check the Hetzner Cloud firewall in the console).
- **Verify a vhost is actually loaded:** `sudo nginx -T | grep -A6 "server_name <sub>"`.
- **`git pull` fails `Permission denied (publickey)` over `ssh hetzner '...'`:** the account key is passphrase-protected and BatchMode can't unlock it — there is **NO token** to find. Fix once with the **deploy key** setup above (guard #4). Don't waste time grepping `.zshrc`/env/`.git-credentials`/`gh` config.

---

## One-time setup: passwordless SSH (enables "run it for me")

your normal login key (`~/.ssh/id_ed25519`) is **passphrase-protected**, so `BatchMode` (non-interactive) auth can't use it. Use a **dedicated, passphrase-free key** for automation. Run these **on Andreas's Mac** once:
```bash
# 1. dedicated key with NO passphrase, only for deploy automation
ssh-keygen -t ed25519 -f ~/.ssh/hetzner -N "" -C "hetzner-claude"

# 2. authorize it on the server (prompts ONCE for the 1Password passphrase to log in
#    with the existing key and install the new one)
ssh-copy-id -i ~/.ssh/hetzner.pub root@YOUR_SERVER_IP

# 3. add an alias so `ssh hetzner` just works
cat >> ~/.ssh/config <<'EOF'

Host hetzner
  HostName YOUR_SERVER_IP
  User root
  IdentityFile ~/.ssh/hetzner
  IdentitiesOnly yes
EOF

# 4. verify passwordless
ssh -o BatchMode=yes hetzner 'echo ok'   # should print: ok
```
After step 4 prints `ok`, run-for-me works (`ssh hetzner '<command>'`). Until then, guide and let you paste.

> Note: a passphrase-free key grants root to the server from this Mac — fine for a solo operator's deploy automation. If you'd rather keep a passphrase, instead run `ssh-add --apple-use-keychain ~/.ssh/hetzner` and add `UseKeychain yes` + `AddKeysToAgent yes` to the `Host hetzner` block, so macOS unlocks it from the Keychain.
> Cleanup (optional): the earlier `ssh-copy-id` mistakenly added `id_ed25519_sebstroem` to the server's `~/.ssh/authorized_keys` — harmless, remove that line later if you want it tidy.
