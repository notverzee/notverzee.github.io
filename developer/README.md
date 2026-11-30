# Twechon Developer Portal

This is a separate Node service for the private site editor. The public website remains on GitHub Pages; the portal is intended to run at `https://dev.twechon.com` on Render.

## Security model

- The five-click shortcut on the Team page only opens the portal. GitHub OAuth checks the account against `GITHUB_ALLOWED_USER` before issuing an eight-hour, HttpOnly session cookie.
- OAuth requests only `read:user`. The OAuth token is used to verify identity, then discarded.
- The portal's repository editor only exposes the page paths listed in `server.mjs`. It creates a branch and pull request; it never pushes to `main` or deploys changes directly.
- The Copilot SDK runs on the server in `empty` mode with no repository tools. It can only see the selected page source sent with the request; it cannot access or modify repository files. A maintainer applies reviewed edits in the editor before opening a PR.
- Each Copilot request uses a dedicated temporary runtime data directory that is removed when the request finishes.
- Copilot telemetry is disabled by default, and the SDK uses its bundled stdio runtime.
- Sessions are held in memory and expire after eight hours. A service restart logs everyone out. Keep the Render service at one instance unless shared session storage is added.

## Local development

1. Use Node.js 22.12 or later and run `npm ci` in this directory.
2. Set the required environment variables listed below.
3. Run `npm start`; the portal listens on port 3000 by default.
4. Set the GitHub OAuth callback URL to `http://localhost:3000/auth/github/callback`.

The Team-page shortcut opens `http://localhost:3000` when the site is previewed on localhost.

## Render deployment

1. Create a GitHub OAuth App with callback URL `https://dev.twechon.com/auth/github/callback`. Use `read:user` only.
2. Create and install a GitHub App on `notverzee/notverzee.github.io`, granting **Contents: read and write** and **Pull requests: read and write**. The editor uses these permissions only to create review branches and pull requests.
3. Create a Render Web Service from this repository using the root `render.yaml`.
4. Configure the environment variables in Render. Add a DNS record for `dev.twechon.com` pointing to the Render service, then add that custom domain in Render.
5. Test sign-in, source loading, and pull-request creation before relying on the portal.

Required Render secrets:

| Variable | Purpose |
| --- | --- |
| `GITHUB_ALLOWED_USER` | The single GitHub username allowed to sign in |
| `GITHUB_OAUTH_CLIENT_ID` / `GITHUB_OAUTH_CLIENT_SECRET` | OAuth identity verification |
| `GITHUB_APP_ID` / `GITHUB_APP_INSTALLATION_ID` / `GITHUB_APP_PRIVATE_KEY` | Short-lived repository access for creating PRs |
| `COPILOT_GITHUB_TOKEN` | Server-side Copilot SDK authentication; must belong to an account with Copilot access |

`PORTAL_URL`, `GITHUB_REPOSITORY`, `GITHUB_BASE_BRANCH`, and `COPILOT_MODEL` are non-secret settings. Never commit credentials or paste them into the browser.

## Current editor scope

The editor can load and propose pull requests for the Shows, Books, Socials, Games, and Team pages, plus the Home page where featured entries are kept. Since the site currently stores content in HTML, edits are made in the page source; a later CMS/data migration can replace this source editor with structured forms. All submitted changes require review and merge as a GitHub pull request.
