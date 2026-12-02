// Adapt existing Shop environment sheets to the current Adobe configuration model.
import { calcEnvironment } from './configs.js';

export async function getShopConfig() {
  const env = calcEnvironment();
  const url = env === 'prod' ? '/configs.json' : `/configs-${env}.json`;
  const response = await fetch(url);
  if (!response.ok) throw Error(`Shop configuration unavailable: ${response.status}`);
  const { data } = await response.json();
  const config = { 'shop-navigation-source': '/data/data.json' };
  data.forEach(({ key, value }) => {
    const path = key.replace(/^commerce\.headers\./, 'headers.').split('.');
    const leaf = path.pop();
    const parent = path.reduce((node, part) => {
      node[part] ??= {};
      return node[part];
    }, config);
    parent[leaf] = value;
  });
  // The original Shop demo mesh publishes an older transactional schema.
  // Its registered Commerce source supports the v12 cart and personalization fields.
  const demoMesh = 'https://edge-graph.adobe.io/api/79fae002-0e37-4d96-ba00-cfd83862c94c/graphql';
  if (config['commerce-core-endpoint'] === demoMesh) {
    config['commerce-core-endpoint'] = 'https://na1-sandbox.api.commerce.adobe.com/C6wSs2HrNy7D79CYD5AFZP/graphql';
  }
  const { headers } = config;
  if (headers && !headers.all) headers.all = { Store: headers.cart?.Store || headers.cs?.['Magento-Store-View-Code'] || 'default' };
  return { public: { default: config } };
}

let categoryRequest;

export function getShopCategories(source) {
  categoryRequest ??= fetch(source).then(async (response) => {
    if (!response.ok) throw new Error(`Shop category index unavailable: ${response.status}`);
    const { data } = await response.json();
    return data.categories.items;
  }).catch((error) => {
    console.warn('Could not load Shop categories', error);
    return [];
  });
  return categoryRequest;
}
