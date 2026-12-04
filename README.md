# 2048 Cube: Twist & Merge · website and privacy policy

The game's site, served by GitHub Pages at
<https://biyonik.github.io/cube2048-privacy/>, in 11 languages.

**That root URL is the privacy policy URL in Google Play Console. Keep it
working:** the root page carries the full policy (`#privacy-policy`), and
`/privacy/` has the policy on its own. Every language has the same pair:
`/<code>/` and `/<code>/privacy/` (`tr`, `de`, `es`, `fr`, `pt`, `ru`, `ar`,
`ja`, `ko`, `zh-tw`). English lives at the root.

## Layout

| Path | What |
| --- | --- |
| `src/i18n/<code>.json` | All text, one file per language. `en.json` is the source; the policy's English text prevails. |
| `src/captions.json` | Store-shot captions, copied from the app (`tool/store_shots/captions.json`). |
| `src/build.mjs` | Writes every `index.html`, `404.html`, `sitemap.xml`, `robots.txt`. No dependencies. |
| `src/assets.py` | Makes `assets/shots`, `assets/og`, `assets/img` and `assets/fonts` from the app repo. |
| `assets/site.css`, `assets/site.js` | Hand-written. "Night Prism", the app's look. |

The generated pages are committed, so Pages needs no build step.

## Rebuilding

```sh
# text or layout changed
SITE_EMAIL=<contact address> node src/build.mjs

# store art or fonts changed (needs Pillow and fontTools)
python src/assets.py D:/cube2048
```

The contact address is not stored in `src/`: the build takes it from
`SITE_EMAIL`. `node src/build.mjs --preview` fills in a placeholder for local
checks; never push a preview build.

Preview locally with `python -m http.server` in this folder.

## When the app changes what it does with data

Update the policy in `src/i18n/en.json` first, then in every other language,
bump `policy.updated`, rebuild, and update the Data safety form in Play
Console to match.
