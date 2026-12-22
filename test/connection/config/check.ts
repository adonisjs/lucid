// Compare each property separately so a failure names the option. In particular,
// mutual assignability alone misses optional keys and changes to or from any.
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

export type Changes<Actual, Reviewed> = {
  [K in keyof Actual | keyof Reviewed]: K extends keyof Actual
    ? K extends keyof Reviewed
      ? Equal<Pick<Actual, K>, Pick<Reviewed, K>> extends true
        ? never
        : K
      : K
    : K
}[keyof Actual | keyof Reviewed]

export type AssertUnchanged<Keys extends never> = Keys

type Original = { port?: number }
export type RegressionChecks = [
  // @ts-expect-error An additional optional key requires review.
  AssertUnchanged<Changes<Original & { host?: string }, Original>>,
  // @ts-expect-error A removed optional key requires review.
  AssertUnchanged<Changes<{}, Original>>,
  // @ts-expect-error A changed type requires review even with the same key.
  AssertUnchanged<Changes<{ port?: string }, Original>>,
  // @ts-expect-error Losing the type to any requires review.
  AssertUnchanged<Changes<{ port?: any }, Original>>,
]
