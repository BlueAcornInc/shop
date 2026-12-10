// Fixture for an external scheduler. Dates are inclusive in the source's local calendar.
export const demoWindows = [
  { label: 'Jan 12–15', startDate: '2027-01-12', endDate: '2027-01-15' },
  { label: 'Jan 19–22', startDate: '2027-01-19', endDate: '2027-01-22' },
];

const coverage = { startDate: '2027-01-01', endDate: '2027-01-31' };
const fleet = {
  crown_demo_29407: {
    'CROWN-FL-R-WP-3200-R': { unitCount: 4, blocks: [] },
    'CROWN-FL-R-PE-4500-R': { unitCount: 2, blocks: [] },
    'CROWN-FL-R-C5-1050-R': {
      unitCount: 1,
      blocks: [{
        unit: 1, startDate: '2027-01-20', endDate: '2027-01-21', reason: 'maintenance',
      }],
    },
  },
  crown_demo_10108: {
    'CROWN-FL-R-RR-5700-R': {
      unitCount: 2,
      blocks: [
        {
          unit: 1, startDate: '2027-01-19', endDate: '2027-01-20', reason: 'booking',
        },
        {
          unit: 2, startDate: '2027-01-21', endDate: '2027-01-22', reason: 'maintenance',
        },
      ],
    },
    'CROWN-FL-R-SP-1500-R': { unitCount: 2, blocks: [] },
    'CROWN-FL-R-TSP-1500-R': {
      unitCount: 1,
      blocks: [{
        unit: 1, startDate: '2027-01-14', endDate: '2027-01-16', reason: 'turnaround',
      }],
    },
  },
};

export function mockRentalAvailability(sourceCode, { startDate, endDate }, skus) {
  const request = {
    sourceCode, startDate, endDate, quantity: 1, skus,
  };
  const response = {
    provider: 'mock-fleet-scheduler', mode: 'simulation', coverage, request, results: [],
  };
  if (!startDate || !endDate) return { ...response, status: 'dates_required' };
  if (startDate < coverage.startDate || endDate > coverage.endDate) {
    return { ...response, status: 'outside_fixture_coverage' };
  }
  const results = skus.map((sku) => {
    const model = fleet[sourceCode]?.[sku];
    if (!model) return { sku, status: 'unknown' };
    const blocks = model.blocks.filter((block) => (
      block.startDate <= endDate && block.endDate >= startDate
    ));
    const blockedUnits = new Set(blocks.map(({ unit }) => unit));
    const availableUnits = model.unitCount - blockedUnits.size;
    return {
      sku,
      status: availableUnits >= request.quantity ? 'available' : 'unavailable',
      availableUnits,
      constraints: [...new Set(blocks.map(({ reason }) => reason))],
    };
  });
  return { ...response, status: 'evaluated', results };
}
