import { orderComediansForBrowse } from './curatedComedianOrder';

const DATA_BASE_URL = `${import.meta.env.BASE_URL}data`;

let comedianIndexPromise;
let graphPromise;
const comedianProfilePromises = new Map();

async function loadJson(path) {
  const response = await fetch(`${DATA_BASE_URL}/${path}`);
  if (!response.ok) {
    throw new Error(`Failed to load ${path}: ${response.status}`);
  }
  return response.json();
}

export function loadComedianIndex() {
  comedianIndexPromise ||= loadJson('comedian-index.json').then(orderComediansForBrowse).catch((error) => {
    comedianIndexPromise = undefined;
    throw error;
  });
  return comedianIndexPromise;
}

export function loadComedianProfile(slug) {
  if (!slug) {
    return Promise.reject(new Error('Missing comedian slug'));
  }

  const normalizedSlug = String(slug);
  if (!comedianProfilePromises.has(normalizedSlug)) {
    const profilePromise = loadJson(`profiles/${encodeURIComponent(normalizedSlug)}.json`)
      .catch((error) => {
        comedianProfilePromises.delete(normalizedSlug);
        throw error;
      });
    comedianProfilePromises.set(normalizedSlug, profilePromise);
  }

  return comedianProfilePromises.get(normalizedSlug);
}

export function loadBrowseComedians() {
  return loadComedianIndex();
}

export function loadGraph() {
  graphPromise ||= loadJson('graph.json').catch((error) => {
    graphPromise = undefined;
    throw error;
  });
  return graphPromise;
}
