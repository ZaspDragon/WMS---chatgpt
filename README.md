# QR Legends GitHub App

A mobile-friendly GitHub Pages app for browsing the QR Legends warehouse backup files.

## What it does

- Reads JSON directly from the `data/` folder
- Works as a static site on GitHub Pages
- Shows inventory, companies, subscriptions, employees, freight, notifications, and raw JSON previews
- Requires **no backend** to view the backup data

## GitHub Pages setup

1. Create a new GitHub repository.
2. Upload all files from this folder.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose:
   - **Source:** Deploy from a branch
   - **Branch:** `main`
   - **Folder:** `/ (root)`
5. Save and wait about a minute.

Your site will appear at:

`https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/`

## Files

- `index.html` — main app shell
- `styles.css` — styling
- `app.js` — data loading + UI rendering
- `data/` — warehouse JSON backup files

## Notes

This version is intentionally static so it can be opened easily on iPhone and hosted with GitHub Pages.
