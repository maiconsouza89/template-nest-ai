import { mapPage, toPage } from './page.js';

const ID_1 = '0198c0de-0000-7000-8000-000000000001';
const ID_2 = '0198c0de-0000-7000-8000-000000000002';
const ID_3 = '0198c0de-0000-7000-8000-000000000003';

describe('toPage', () => {
  const rows = [{ id: ID_1 }, { id: ID_2 }, { id: ID_3 }];

  it('drops the extra row and points the cursor at the last item', () => {
    expect(toPage(rows, 2)).toEqual({
      items: [{ id: ID_1 }, { id: ID_2 }],
      nextCursor: ID_2,
    });
  });

  it('has no next cursor when the rows fit the limit', () => {
    expect(toPage(rows, 3)).toEqual({ items: rows, nextCursor: null });
    expect(toPage([], 3)).toEqual({ items: [], nextCursor: null });
  });
});

describe('mapPage', () => {
  it('maps the items and keeps the cursor', () => {
    const page = { items: [{ id: ID_1 }], nextCursor: ID_1 };

    expect(mapPage(page, (item) => item.id)).toEqual({
      items: [ID_1],
      nextCursor: ID_1,
    });
  });
});
