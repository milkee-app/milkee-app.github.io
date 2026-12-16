# Milkee website

Public website: https://milkee-app.github.io/

Static, accessible website for Milkee. French, English, Spanish, Chinese and Georgian pages describe the app, link to its verified Google Play listing, explain LLL France / CoFAM-based milk storage and the app’s more cautious choices, and provide privacy, terms, legal information, help and account deletion instructions.

## Development

Node.js 22 or newer. No package installation is required.

```sh
npm run build
npm test
npm run preview
```

The preview opens at http://127.0.0.1:4173/fr/ and maps production links to the local server without modifying the build output.

Edit `content/{fr,en,es,zh,ka}.json` for translations, `assets/site.css` for presentation and `scripts/build.mjs` for page structure and official source URLs. All translations must keep the same page and section structure. Language links retain the current page. The website works without JavaScript. The audience script runs only when a public PostHog token is configured. Assets and fonts are hosted locally.

## Publishing

GitHub Pages uses GitHub Actions. Every push to `main` builds and checks the site, then deploys `dist/`. Configure Settings → Pages → Source → GitHub Actions. The workflow uses only `contents: read` for the build and `pages: write` / `id-token: write` for deployment.

The mobile app uses localized URLs of this form:

```text
https://milkee-app.github.io/fr/
https://milkee-app.github.io/fr/privacy/
https://milkee-app.github.io/fr/terms/
https://milkee-app.github.io/fr/storage/
https://milkee-app.github.io/fr/legal/
https://milkee-app.github.io/fr/support/
https://milkee-app.github.io/fr/delete-account/
```

Replace `fr` with `en`, `es`, `zh` or `ka`. Unknown mobile locales should fall back to English. Changing the GitHub Pages hostname requires updating the site URL in `scripts/build.mjs`, `scripts/check.mjs` and the mobile URL configuration.

## Content maintenance

The privacy policy and homepage were updated on 2026-12-07 to distinguish automatic error diagnostics in new mobile versions from optional PostHog usage statistics. Older app versions may still expose the previous diagnostics choice. The policy describes data minimization without promising anonymity or an unverified retention period; technical installation identifiers and network IP exposure are disclosed. Keep the five translations aligned with the mobile Preferences → Privacy information. Sentry server privacy settings and store disclosures require separate verification before distributing the automatic mode.

The LLL France and CoFAM sources were checked on 2026-12-13. The guide distinguishes changes to location durations made with mobile version 1.0.9 from those made with older versions. Recheck the LLL France / CoFAM originals when storage rules change and update every translation and date. The homepage is shown directly in French at the root URL, with all five languages available from its language menu. Legal pages include a collapsible contents list on mobile. The homepage presents Home, Inventory and Sharing in an interactive preview with a caption for each screen on mobile and desktop. Native radio controls work without JavaScript.

Screenshots are raw Android captures of the app version recorded in `assets/screenshots.json` with fictional data in French; captions disclose this in all languages. Keep their original proportions and the entire screen, including navigation. Do not crop or reconstruct the app interface. Regenerate them in the mobile checkout with mock mode enabled in `.env.local` and Metro restarted. The capture command must target the actual development package, for example `MILKEE_CAPTURE_PACKAGE=com.milkee.mobile.dev ANDROID_SERIAL=emulator-5554 npm run store:capture`. Restore the previous local mock setting afterwards, then import the successful capture run:

```sh
node scripts/import-screenshots.mjs /path/to/mobile/audit/screens/store-latest /path/to/mobile store-YYYYMMDD-HHMMSS
npm run build
npm test
```

The import requires the expected run name and records dimensions, hashes, timestamps and app version in `assets/screenshots.json`. Checks verify that the published files match that record. Styles and screenshots use content-based URL versions to avoid stale browser assets. The icon and font files come from the Milkee mobile project. The family illustration is a locally hosted WebP created for the homepage. DM Sans is distributed under the included SIL Open Font License.

The publisher requested a GitHub-only public identity. No personal name, personal email or postal address is published. The legal page therefore provides limited publisher information and must not be represented as a complete statutory notice. No blanket legal compliance claim is made. Actual provider retention periods, processing regions and any required health-data legal basis need to be verified by the operator; this website does not invent them. Account deletion does not promise automatic deletion of historical analytics or support data. Requests containing private account information should use in-app support.

The account-deletion page currently documents in-app deletion only. There is no private external request form or contact channel, and GitHub is not private messaging. Do not present this page as a complete Google Play web account-deletion flow until a private external request mechanism exists. The publisher declined to publish a personal email or supply a support alias during the review on 2026-12-02.

## Website traffic

GitHub Pages injects the public EU PostHog project token from the repository
variable `POSTHOG_WEB_PROJECT_TOKEN`. Builds without it render without analytics.
In PostHog, filter by `source = milkee_website` and use total event counts.
Group by `$pathname` to compare pages or languages.

| Event | When it fires | Breakdown |
| --- | --- | --- |
| `$pageview` | A tracked page loads | `$pathname` |
| `website_navigation_clicked` | A visitor follows an instrumented link to the app section, storage guide, support or privacy | `destination` |
| `website_preview_selected` | A visitor selects a different app preview by mouse, touch or keyboard | `screen` (home, inventory or sharing) |
| `website_google_play_clicked` | A visitor follows a Google Play download link | `$pathname` |

All events use the same placeholder ID. The tracker sends no cookies, referrer,
URL parameters or visitor identifiers and respects Global Privacy Control and
Do Not Track.
