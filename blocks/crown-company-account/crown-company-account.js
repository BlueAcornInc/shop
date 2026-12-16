import { CompanyProfile } from '@dropins/storefront-company-management/containers/CompanyProfile.js';
import { companyEnabled, getCompany } from '@dropins/storefront-company-management/api.js';
import { render as companyRenderer } from '@dropins/storefront-company-management/render.js';
import { checkIsAuthenticated } from '../../scripts/commerce.js';

export default async function decorate(block) {
  if (!checkIsAuthenticated()) {
    block.hidden = true;
    return;
  }

  try {
    await import('../../scripts/initializers/company.js');
    if (await companyEnabled() && await getCompany()) {
      await companyRenderer.render(CompanyProfile, {})(block);
      return;
    }
  } catch (error) {
    if (!/not (associated|assigned)|does not (have|belong)/i.test(error.message)) {
      console.warn('Company profile is unavailable', error);
    }
  }

  block.hidden = true;
}
