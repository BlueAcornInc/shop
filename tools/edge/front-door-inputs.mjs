import { fileURLToPath } from 'node:url';
import { ORIGIN_PATTERN } from './worker.js';

export function frontDoorInputs(subdomain, origin, remove) {
  const label = subdomain.trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) {
    throw Error('Enter one subdomain label, for example crown.');
  }
  if (['root', 'apps', 'staging'].includes(label)) {
    throw Error('This name is reserved for the apex or a separately routed service.');
  }

  let destination = 'removed';
  if (!remove) {
    if (!origin.trim()) throw Error('Origin URL is required to add or update a subdomain.');
    const url = new URL(origin.trim());
    if (url.protocol !== 'https:' || url.href !== `https://${url.hostname}/` || !ORIGIN_PATTERN.test(url.hostname)) {
      throw Error('Use the HTTPS root URL of a BlueAcornInc .aem.live storefront.');
    }
    destination = url.hostname;
  }

  return {
    host: `${label}.blueacornici.shop`,
    binding: `FRONT_DOOR_${label.toUpperCase().replace(/-/g, '_')}`,
    destination,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { SUBDOMAIN, ORIGIN_URL, REMOVE_SUBDOMAIN } = process.env;
  const fields = frontDoorInputs(SUBDOMAIN, ORIGIN_URL || '', REMOVE_SUBDOMAIN === 'true');
  for (const [key, value] of Object.entries(fields)) process.stdout.write(`${key}=${value}\n`);
}
