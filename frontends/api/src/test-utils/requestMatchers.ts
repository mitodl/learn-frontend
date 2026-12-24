import { isEmpty, partition } from "lodash"
import { requestQueryOf } from "./mockAxios"
import type { RecordedRequest, RequestFilter } from "./mockAxios"

type Utils = jest.MatcherContext["utils"]

const queryOf = (
  context: jest.MatcherContext,
  name: string,
  received: unknown,
) => {
  const query = requestQueryOf(received)
  if (!query) {
    const { utils } = context
    throw new Error(
      utils.matcherErrorMessage(
        utils.matcherHint(name, "requests(filter)", "", {
          isNot: context.isNot,
        }),
        `${utils.RECEIVED_COLOR("received")} value must be the array returned by requests()`,
        Array.isArray(received)
          ? DERIVED_ARRAY_HELP
          : utils.printWithType("Received", received, utils.printReceived),
      ),
    )
  }
  return query
}

/**
 * An array that `requests()` did not return is nearly always one derived from
 * its result, which looks to the test's author like the same list.
 */
const DERIVED_ARRAY_HELP = [
  "Received an array that requests() did not return.",
  "",
  ".filter(), .slice() and spread each make a new array, without the filter",
  "and request log that this matcher reports. Use one of:",
  "  - the filter itself, as in requests({ method, path, body })",
  "  - a standard matcher on the new array, such as toHaveLength()",
].join("\n")

const matching = (utils: Utils, filter: RequestFilter) =>
  isEmpty(filter) ? "" : ` matching ${utils.printExpected(filter)}`

const printRequests = (utils: Utils, list: RecordedRequest[]) =>
  list.map(({ method, url, body }) => {
    const line = `  ${method} ${url}`
    return utils.RECEIVED_COLOR(
      body === undefined ? line : `${line}\n    body: ${utils.stringify(body)}`,
    )
  })

/**
 * The requests that did not match, those to the filter's path first: a request
 * to the right path with the wrong method, query or body is the likeliest
 * reason an expected request is missing.
 */
const printUnmatched = (
  utils: Utils,
  filter: RequestFilter,
  log: RecordedRequest[],
  matched: RecordedRequest[],
) => {
  const unmatched = log.filter((request) => !matched.includes(request))
  if (unmatched.length === 0) return []
  const path =
    filter.path ??
    (typeof filter.url === "string" ? filter.url.split("?")[0] : undefined)
  const [samePath, others] = partition(unmatched, (r) => r.path === path)
  if (samePath.length === 0) {
    return [
      "",
      matched.length === 0 ? "Requests made:" : "Other requests:",
      ...printRequests(utils, others),
    ]
  }
  return [
    "",
    "Requests to the same path:",
    ...printRequests(utils, samePath),
    ...(others.length > 0
      ? ["", "Other requests:", ...printRequests(utils, others)]
      : []),
  ]
}

const requestMatchers = {
  toHaveBeenMade(this: jest.MatcherContext, received: RecordedRequest[]) {
    const { filter, log } = queryOf(this, "toHaveBeenMade", received)
    const { utils } = this
    const pass = received.length > 0
    const hint = utils.matcherHint("toHaveBeenMade", "requests(filter)", "", {
      isNot: this.isNot,
    })
    const message = () =>
      (pass
        ? [
            hint,
            "",
            `Expected no request${matching(utils, filter)}, but ${received.length} matched:`,
            ...printRequests(utils, received),
          ]
        : [
            hint,
            "",
            log.length === 0
              ? `Expected a request${matching(utils, filter)}, but no requests were made.`
              : `Expected a request${matching(utils, filter)}, but none of the ${log.length} made matched.`,
            ...printUnmatched(utils, filter, log, received),
          ]
      ).join("\n")
    return { pass, message }
  },

  toHaveBeenMadeTimes(
    this: jest.MatcherContext,
    received: RecordedRequest[],
    count: number,
  ) {
    const { filter, log } = queryOf(this, "toHaveBeenMadeTimes", received)
    const { utils } = this
    const hint = utils.matcherHint(
      "toHaveBeenMadeTimes",
      "requests(filter)",
      "count",
      { isNot: this.isNot },
    )
    if (!Number.isInteger(count) || count < 0) {
      throw new Error(
        utils.matcherErrorMessage(
          hint,
          `${utils.EXPECTED_COLOR("count")} value must be a non-negative integer`,
          utils.printWithType("Count", count, utils.printExpected),
        ),
      )
    }
    const pass = received.length === count
    const message = () =>
      [
        hint,
        "",
        `Expected number of requests${matching(utils, filter)}: ${this.isNot ? "not " : ""}${utils.printExpected(count)}`,
        `Received number: ${utils.printReceived(received.length)} of the ${log.length} made`,
        ...(received.length > 0
          ? ["", "Matched:", ...printRequests(utils, received)]
          : []),
        ...(received.length < count
          ? printUnmatched(utils, filter, log, received)
          : []),
      ].join("\n")
    return { pass, message }
  },
}

declare global {
  // @types/jest declares its matcher types in the `jest` namespace, which only
  // another namespace declaration can extend.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace jest {
    interface Matchers<R> {
      /**
       * Passes when the list returned by `requests(filter)` has a request in
       * it. A failure prints the filter and the requests that were made.
       */
      toHaveBeenMade(): R
      /**
       * Passes when the list returned by `requests(filter)` has exactly
       * `count` requests in it.
       */
      toHaveBeenMadeTimes(count: number): R
    }
  }
}

export { requestMatchers }
