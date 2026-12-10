export const rentalFields = ['postalCode', 'startDate', 'endDate'];

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function readRentalContext(params) {
  const postalCode = params.get('postalCode') || '';
  const startDate = params.get('startDate') || '';
  const endDate = params.get('endDate') || '';
  return {
    postalCode: /^\d{5}$/.test(postalCode) ? postalCode : '',
    startDate: validDate(startDate) ? startDate : '',
    endDate: validDate(endDate) && (!validDate(startDate) || endDate >= startDate) ? endDate : '',
  };
}

export function writeRentalContext(params, context) {
  rentalFields.forEach((field) => {
    if (context[field]) params.set(field, context[field]);
    else params.delete(field);
  });
}
