# Tiktak Heat website

Static English/French site. Texts: `src/content/en.mjs` and `src/content/fr.mjs`. Photos: `src/images`.

    npm install        # first time only
    npm run build      # writes public/
    npm run preview    # http://localhost:4173

Every push to `main` publishes the site to GitHub Pages. After changing the custom domain in the
repository settings, run the "Publish to GitHub Pages" workflow again so links use the new address.
