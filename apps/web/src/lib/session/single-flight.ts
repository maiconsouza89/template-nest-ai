/** Runs one task per key at a time, and remembers its result for a while. */
export interface SingleFlight<T> {
  /**
   * The result of the task of `key`: the one that is running, the one that
   * ended less than `ttlMs` ago or, with neither, the one `task` starts now.
   * A task that fails rejects every caller that waited for it and is not
   * remembered: the next call runs again.
   */
  run(key: string, task: () => Promise<T>): Promise<T>;
}

export function createSingleFlight<T>(ttlMs: number): SingleFlight<T> {
  const flights = new Map<string, Promise<T>>();
  return {
    run(key, task) {
      const flying = flights.get(key);
      if (flying) return flying;

      const flight = task();
      flights.set(key, flight);
      const forget = () => {
        // Not the flight of a later call with the same key.
        if (flights.get(key) === flight) flights.delete(key);
      };
      flight.then(
        // The timer does not keep the process alive.
        () => void setTimeout(forget, ttlMs).unref(),
        forget,
      );
      return flight;
    },
  };
}
