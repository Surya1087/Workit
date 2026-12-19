const sorts = new Map([
  ['recent', { createdAt: -1, _id: -1 }],
  ['oldest', { createdAt: 1, _id: 1 }],
  ['highest-budget', { budget: -1, _id: -1 }],
  ['lowest-budget', { budget: 1, _id: 1 }],
]);

function gigQuery(params, defaultStatus = 'open') {
  const { status = defaultStatus, sort = 'recent', search = '', limit = '20', skip = '0' } = params;
  if (!['open', 'assigned', 'closed', 'all'].includes(status) || !sorts.has(sort)) {
    throw new Error('Choose a valid status and sort order.');
  }
  if (typeof search !== 'string' || search.length > 200) throw new Error('Search must be 200 characters or fewer.');
  if (![limit, skip].every(v => typeof v === 'string' && /^\d+$/.test(v) && Number.isSafeInteger(Number(v))) ||
      +limit < 1 || +limit > 100) throw new Error('Invalid page size or offset.');

  const query = status === 'all' ? {} : { status };
  if (params.ids !== undefined) {
    if (typeof params.ids !== 'string') throw new Error('Invalid gig IDs.');
    const ids = params.ids ? params.ids.split(',') : [];
    if (ids.some(id => !/^[a-f0-9]{24}$/i.test(id))) throw new Error('Invalid gig ID.');
    query._id = { $in: ids };
  }
  if (search.trim()) {
    const literal = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = ['title', 'description'].map(field => ({ [field]: { $regex: literal, $options: 'i' } }));
  }

  for (const [key, op] of [['minBudget', '$gte'], ['maxBudget', '$lte']]) {
    const value = params[key];
    if (!value) continue;
    if (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value) || !Number.isFinite(+value)) {
      throw new Error('Enter a non-negative budget.');
    }
    query.budget ??= {};
    query.budget[op] = Number(value);
  }
  if (query.budget?.$gte > query.budget?.$lte) throw new Error('Minimum budget exceeds maximum.');

  // Dates represent whole UTC calendar days, including the selected end date.
  for (const [key, op] of [['startDate', '$gte'], ['endDate', '$lt']]) {
    const value = params[key];
    if (!value) continue;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid date.');
    const date = new Date(value);
    if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error('Invalid date.');
    if (op === '$lt') date.setUTCDate(date.getUTCDate() + 1);
    query.createdAt ??= {};
    query.createdAt[op] = date;
  }
  if (query.createdAt?.$gte >= query.createdAt?.$lt) throw new Error('Start date exceeds end date.');
  return { query, sort: sorts.get(sort), limit: +limit, skip: +skip };
}

module.exports = gigQuery;
