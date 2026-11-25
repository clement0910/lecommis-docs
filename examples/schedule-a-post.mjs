// Programme une publication sur Facebook et Instagram avec une image, la relit, décale sa date, puis la supprime.
// Node 18 ou plus, aucune dépendance. La clé est une clé personnelle de niveau `write`.
//
//   LECOMMIS_API_KEY=lcp_… LECOMMIS_ESTABLISHMENT=mon-restaurant node schedule-a-post.mjs photo.jpg

import { readFile } from "node:fs/promises";
import { basename } from "node:path";

const { LECOMMIS_API_KEY, LECOMMIS_ESTABLISHMENT, LECOMMIS_URL = "https://app.lecommis.fr" } = process.env;
const base = `${LECOMMIS_URL}/api/v1/establishments/${LECOMMIS_ESTABLISHMENT}`;
const photo = process.argv[2];

if (!LECOMMIS_API_KEY || !LECOMMIS_ESTABLISHMENT || !photo) {
  console.error("Usage : LECOMMIS_API_KEY=… LECOMMIS_ESTABLISHMENT=… node schedule-a-post.mjs photo.jpg");
  process.exit(1);
}

// Un appel à l'API. Une erreur se lit par son statut, puis par `code` ; `errors` détaille un refus des règles de publication.
async function api(method, path, body) {
  const form = body instanceof FormData;
  const response = await fetch(base + path, {
    method,
    headers: { Authorization: `Bearer ${LECOMMIS_API_KEY}`, ...(body && !form && { "Content-Type": "application/json" }) },
    body: form ? body : body && JSON.stringify(body),
  });
  if (response.status === 204) return null;

  const json = await response.json().catch(() => ({}));
  if (response.ok) return json;

  const error = new Error(`${method} ${path} : ${response.status} ${json.code ?? ""}, ${json.message ?? response.statusText}`);
  throw Object.assign(error, { status: response.status, code: json.code, errors: json.errors });
}

const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

try {
  // 1. Les comptes sur lesquels publier : un par plateforme, avec son état.
  const { external_profiles: accounts } = await api("GET", "/external_profiles");
  const targets = accounts.filter((account) => ["facebook", "instagram"].includes(account.platform));
  const unusable = targets.find((account) => account.state !== "ok");
  if (targets.length < 2) throw new Error("Il faut un compte Facebook et un compte Instagram connectés.");
  if (unusable) throw new Error(`Le compte ${unusable.platform} est en état ${unusable.state} : reconnectez-le dans Le Commis.`);
  const instagram = targets.find((account) => account.platform === "instagram");

  // 2. L'image, envoyée une fois. Son `id` sert ensuite à autant de publications que voulu.
  const upload = new FormData();
  upload.append("file", new Blob([await readFile(photo)]), basename(photo));
  const image = await api("POST", "/media", upload);
  console.log(`Image envoyée : ${image.content_type}`);

  // 3. Une publication par compte, programmées ensemble. `channels` change le texte d'un seul compte.
  const created = await api("POST", "/posts", {
    mode: "schedule",
    content: "Le plat du jour est arrivé !",
    scheduled_at: inDays(7),
    external_profile_ids: targets.map((account) => account.id),
    media: [{ id: image.id }],
    channels: [{ external_profile_id: instagram.id, content: "Le plat du jour est arrivé ! #platdujour" }],
  });
  for (const post of created.posts) console.log(`Créée : ${post.id} sur ${post.platform}, ${post.status} pour le ${post.scheduled_at}`);

  // 4. La relecture : le statut réel de chaque publication.
  const { posts } = await api("GET", `/posts?composition_uid=${created.composition_uid}`);
  for (const post of posts) console.log(`Relue : ${post.id}, ${post.status}, ${post.media.length} image, « ${post.content} »`);

  // 5. Le créneau change : une publication programmée est reprogrammée.
  for (const { id } of posts) {
    const moved = await api("PATCH", `/posts/${id}`, { scheduled_at: inDays(8) });
    console.log(`Décalée : ${moved.id}, ${moved.status} pour le ${moved.scheduled_at}`);
  }

  // 6. La suppression, possible tant que la publication n'est jamais partie.
  for (const { id } of posts) await api("DELETE", `/posts/${id}`);
  const after = await api("GET", `/posts?composition_uid=${created.composition_uid}`);
  console.log(`Supprimées : il en reste ${after.total}`);
} catch (error) {
  console.error(error.message);
  for (const refusal of error.errors ?? []) console.error(`  ${refusal.field} : ${refusal.code}, ${refusal.message}`);
  process.exit(1);
}
