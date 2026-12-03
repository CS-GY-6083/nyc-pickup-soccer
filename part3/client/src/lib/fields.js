// The list of every field (GET /api/public/fields), shared by the pages
// that offer a field filter or picker. It is fetched once and reused for
// five minutes, instead of once per page visit.
//
//   loadFields().then((data) => setFields(data.fields));   // same shape as the API
//   forgetFields();                                       // after an admin adds a field
import { api } from '../api.js';

const FRESH_MS = 5 * 60_000;
let cached = null;
let loadedAt = 0;

export function loadFields() {
  if (!cached || Date.now() - loadedAt > FRESH_MS) {
    loadedAt = Date.now();
    cached = api('/public/fields').catch((error) => {
      cached = null; // don't keep a failure; the next page tries again
      throw error;
    });
  }
  return cached;
}

export function forgetFields() {
  cached = null;
}
