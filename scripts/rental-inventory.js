import { getConfigValue } from '@dropins/tools/lib/aem/configs.js';
import { rootLink } from './commerce.js';

export async function getRentalInventoryDemo() {
  const response = await fetch(rootLink('/rental-inventory-demo.json'));
  if (!response.ok) return null;
  const { data } = await response.json();
  if (!Array.isArray(data) || !data.length) return null;
  return { store: data[0].store, locations: data };
}

export async function getSourceRentalSkus(store, source, skus, signal) {
  const endpoint = getConfigValue('commerce-core-endpoint') || getConfigValue('commerce-endpoint');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Store: store },
    body: JSON.stringify({
      query: `query RentalSource($skus: [String!]!, $sourceCodes: [String!]) {
        storeConfig { store_code }
        sourceAvailability(skus: $skus, source_codes: $sourceCodes, only_in_stock: true) {
          sku
          sources { source_code is_in_stock }
        }
      }`,
      variables: { skus, sourceCodes: [source] },
    }),
    signal,
  });
  const { data, errors } = await response.json();
  if (!response.ok || errors?.length || data?.storeConfig?.store_code !== store) {
    throw Error('Commerce rental inventory could not be loaded');
  }
  return new Set(data.sourceAvailability.filter(({ sources }) => (
    sources.some(({ source_code: code, is_in_stock: inStock }) => code === source && inStock)
  )).map(({ sku }) => sku));
}
