# Deploying for free (Cloudflare Pages)

Result: your site at `https://<project-name>.pages.dev`, rebuilt automatically on every push to GitHub. No domain purchase needed.

1. Create free accounts at [github.com](https://github.com) and [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. Push this project to a new GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial scaffold"
   git branch -M main
   git remote add origin https://github.com/<you>/rifle-build-planner.git
   git push -u origin main
   ```
3. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, then pick the repository.
4. Build settings:
   - Framework preset: **Vite** (or None)
   - Build command: `npm run build`
   - Build output directory: `dist`
5. Pick a project name. It becomes your free address: `<name>.pages.dev`.
6. Deploy. Every later `git push` redeploys automatically, and pull requests get preview URLs.

## Adding a domain later

Cloudflare Pages → your project → **Custom domains** → add the domain. Keep the `.pages.dev` address and set it to redirect, so old links keep working.

## Free-plan notes

- Static files are served with unlimited bandwidth on the free plan.
- 500 builds per month on the free plan, far more than this project needs.
- If Cloudflare ever stops fitting, the `dist/` folder deploys unchanged to Netlify or GitHub Pages.
