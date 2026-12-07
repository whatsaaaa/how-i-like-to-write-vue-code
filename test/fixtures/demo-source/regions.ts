// #region types
export interface Counter {
  count: number
}
// #endregion types

export function createCounter(): Counter {
  const counter = { count: 0 }
  // #region increment
  function increment() {
    counter.count += 1

    // #region log
    console.info(counter.count)
    // #endregion
  }
  // #endregion increment
  increment()
  return counter
}
