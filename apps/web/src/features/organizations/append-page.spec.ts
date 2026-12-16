import { appendPage } from './append-page';

interface Item {
  id: string;
  name: string;
}

const item = (id: string): Item => ({ id, name: `Item ${id}` });
const idOf = ({ id }: Item) => id;

const [A, B, C] = ['a', 'b', 'c'].map(item);

describe('appendPage', () => {
  it('puts the items of the page below the ones in sight', () => {
    expect(appendPage([A, B], [C], idOf)).toEqual([A, B, C]);
  });

  it('leaves out an item already in sight', () => {
    expect(
      appendPage([A, B], [{ ...B, name: 'Renomeado' }, C], idOf).map(idOf),
    ).toEqual(['a', 'b', 'c']);
    expect(appendPage([A, B], [B, C], idOf)[1]).toBe(B);
  });

  it('keeps the items in sight with an empty page', () => {
    expect(appendPage([A], [], idOf)).toEqual([A]);
  });

  it('tells the items apart by `idOf`', () => {
    const byName = ({ name }: Item) => name;

    expect(
      appendPage([A], [{ id: 'a', name: 'Outro' }], byName).map(byName),
    ).toEqual(['Item a', 'Outro']);
  });
});
