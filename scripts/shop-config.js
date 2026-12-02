// Adapt existing Shop environment sheets to the current Adobe configuration model.
import { calcEnvironment } from './configs.js';

export async function getShopConfig() {
  const env = calcEnvironment();
  const url = env === 'prod' ? '/configs.json' : `/configs-${env}.json`;
  const response = await fetch(url);
  if (!response.ok) throw Error(`Shop configuration unavailable: ${response.status}`);
  const { data } = await response.json();
  const config = {};
  for (const { key, value } of data) {
    const path = key.replace(/^commerce\.headers\./, 'headers.').split('.');
    const leaf = path.pop();
    const parent = path.reduce((node, part) => {
      node[part] ??= {};
      return node[part];
    }, config);
    parent[leaf] = value;
  }
  const headers = config.headers;
  if (headers && !headers.all) headers.all = { Store: headers.cart?.Store || headers.cs?.['Magento-Store-View-Code'] || 'default' };
  return { public: { default: config } };
}
