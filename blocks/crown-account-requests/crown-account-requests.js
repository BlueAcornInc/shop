import { events } from '@dropins/tools/event-bus.js';
import { checkIsAuthenticated, CORE_FETCH_GRAPHQL, rootLink } from '../../scripts/commerce.js';
import { customerRequestsAvailable, fetchCustomerRequests } from '../../scripts/crown-customer-history.js';
import { renderRequests } from '../../scripts/crown-account-requests-view.js';

const query = `query CrownPartsQuotes($page: Int!) {
  negotiableQuotes(pageSize: 10, currentPage: $page) {
    items { uid name status updated_at }
    page_info { current_page total_pages }
  }
}`;

export default function decorate(block) {
  const mode = block.textContent.trim().toLowerCase();
  const view = ['overview', 'rentals'].includes(mode) ? mode : 'quotes';
  let request;
  let partsPage = 1;
  let signedIn = checkIsAuthenticated();

  const load = async () => {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const { signal } = controller;
    const services = { history: 'loading', parts: 'loading' };
    const links = Object.fromEntries(
      ['/customer/login', '/cart', '/build-my-truck', '/rentals', '/customer/quotes', '/customer/rentals'].map((path) => [path, rootLink(path)]),
    );
    const update = () => {
      if (signal.aborted) return;
      renderRequests(block, {
        view,
        signedIn,
        links,
        ...services,
        changePage(page) {
          partsPage = page;
          load();
        },
      });
    };
    update();
    if (!signedIn) return;

    const history = customerRequestsAvailable()
      ? fetchCustomerRequests(signal)
      : Promise.resolve('unavailable');

    history.then((records) => {
      services.history = records;
      update();
    }).catch(() => {
      services.history = 'error';
      update();
    });

    if (view !== 'quotes') return;
    try {
      const { data, errors } = await CORE_FETCH_GRAPHQL.fetchGraphQl(query, {
        variables: { page: partsPage }, method: 'POST', cache: 'no-store', signal,
      });
      if (errors?.length || !data?.negotiableQuotes) throw Error('Parts quotes unavailable');
      const result = data.negotiableQuotes;
      services.parts = { items: result.items, page: result.page_info };
    } catch {
      services.parts = 'error';
    }
    update();
  };

  events.on('authenticated', (state) => {
    signedIn = Boolean(state);
    partsPage = 1;
    load();
  }, { eager: true });
  if (!request) load();
}
