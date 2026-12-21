# Lineup

Find comedians by taste. Pick a portrait and follow the connections between performers with a similar style.

[Explore Lineup](https://comedylineup.santiagoalonso.com/)

![Lineup directory and full map of comedy styles](docs/lineup.png)

<details>
<summary>Earlier designs</summary>

The original walkthrough shows the previous directory, mood filters and profile panel.

![Filtering the map by mood and opening Patrice O’Neal’s profile](docs/demo.gif)

The earlier welcome screen used this illustration to explain connections.

<img src="docs/editorial-atlas-network.png" width="360" alt="Early portrait network centered on Patrice O’Neal">

</details>

## How it works

Lineup maps 383 comedians across six clusters, with 2,417 connections between them. Try Ali Wong, open a related profile and return to your original row with Directory. Search by name or use Filters to choose a format, mood, style or combination of performance traits.

Desktop visits start on Full map. Choose Connections for up to eight recommendations centered on one performer. On phones and tablets, the directory opens profiles directly.

## Privacy

No account or API key is needed. The app requests portraits from the Lineup website, fonts from Google Fonts and video previews from YouTube. These requests reveal ordinary connection details to the remote hosts. This edition has no analytics and does not read or save favorites.

## Limits

Connections reflect similarities in performance style. They do not imply collaborations or endorsements. The public catalog includes every performer and connection. The hosted product also includes extended commentary and sources. Portraits and videos depend on their hosts.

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
