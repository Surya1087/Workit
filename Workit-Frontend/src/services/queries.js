// Prefixes group related queries so writes and socket events invalidate the same data.
export const keys = {
  listings: ['listings'],
  gig: id => ['gig', id],
  received: id => ['gig', id, 'received'],
  proposal: id => ['gig', id, 'proposal'],
  bids: ['bids'],
  saved: ['saved-gigs'],
  conversations: ['conversations'],
  thread: id => ['thread', id],
  recipient: id => ['recipient', id],
};

export function invalidateGig(cache, id) {
  return Promise.all([keys.listings, keys.gig(id), keys.bids, ['overview']].map(queryKey =>
    cache.invalidateQueries({ queryKey })
  ));
}
