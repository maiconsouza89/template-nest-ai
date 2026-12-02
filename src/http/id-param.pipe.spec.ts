import { NotFoundError } from './domain-error.js';
import { IdParamPipe } from './id-param.pipe.js';

class ThingNotFoundError extends NotFoundError {
  constructor() {
    super('thing_not_found', 'Thing not found.');
  }
}

describe('IdParamPipe', () => {
  const pipe = new IdParamPipe(ThingNotFoundError);

  it('lets a UUID through as it came', () => {
    const id = '0198c0de-0000-7000-8000-000000000000';

    expect(pipe.transform(id)).toBe(id);
  });

  it.each(['abc', '123', '', '0198c0de-0000-7000-8000-00000000000'])(
    'throws the not-found error of the feature for "%s"',
    (value) => {
      expect(() => pipe.transform(value)).toThrow(ThingNotFoundError);
    },
  );
});
