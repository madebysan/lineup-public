# Lineup

Find comedians by taste. Pick a portrait and follow the connections between performers with a similar style.

[Open the full catalog](https://comedylineup.santiagoalonso.com/)

## How it works

This example contains 56 real performers and 144 links. Try Ali Wong, open a related profile and return to your original row with Directory. Search by name or use Filters to choose a format, mood, style or combination of performance traits.

Desktop visits start on Full map. Choose Connections for up to eight recommendations centered on one performer. On phones and tablets, the directory opens profiles directly.

## Privacy

No account or API key is needed. The app requests portraits from the Lineup website, fonts from Google Fonts and video previews from YouTube. These requests reveal ordinary connection details to the remote hosts. This sample has no analytics and does not read or save favorites.

## Limits

The connections model creative similarity. They do not imply collaborations or endorsements. This is a small snapshot. Profiles have fewer details than the live product. Portraits and videos depend on their hosts.

## Install

Use Node.js 22.13 or later and npm. From the project root run

```sh
cd site
npm ci
npm run dev
```

Run `npm test`, `npm run lint` and `npm run build` in the site directory. Use `npm run preview` to check the production build. When deploying elsewhere, replace the sharing URL in `site/index.html` with your own hosted image.

---

[MIT](LICENSE) for the application code. See the [data and media notice](data-and-media-notice.md).

Made by [santiagoalonso.com](https://santiagoalonso.com)
