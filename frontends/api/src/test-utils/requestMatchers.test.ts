import { stripVTControlCharacters } from "node:util"
import axiosBase from "axios"
import { setMockResponse, requests } from "./mockAxios"

const axios = axiosBase.create()

/** The message of the failure `assertion` throws, without color codes. */
const failure = (assertion: () => void): string => {
  try {
    assertion()
  } catch (error) {
    return stripVTControlCharacters((error as Error).message)
  }
  throw new Error("The assertion passed.")
}

const makeThreeRequests = async () => {
  setMockResponse.get("/other/", [])
  setMockResponse.post("/things/?draft=true", {})
  setMockResponse.post("/things/", {})

  await axios.get("/other/")
  await axios.post("/things/?draft=true", { n: 1 })
  await axios.post("/things/", { n: 2 })
}

describe("toHaveBeenMade", () => {
  test("passes when a request matches, and with .not when none does", async () => {
    await makeThreeRequests()

    expect(requests({ method: "post", url: "/things/" })).toHaveBeenMade()
    expect(requests({ method: "delete" })).not.toHaveBeenMade()
  })

  test("a failure prints the filter and the requests made, same path first", async () => {
    await makeThreeRequests()

    expect(
      failure(() =>
        expect(requests({ method: "put", url: "/things/" })).toHaveBeenMade(),
      ),
    ).toBe(
      [
        "expect(requests(filter)).toHaveBeenMade()",
        "",
        'Expected a request matching {"method": "put", "url": "/things/"}, but none of the 3 made matched.',
        "",
        "Requests to the same path:",
        "  post /things/?draft=true",
        '    body: {"n": 1}',
        "  post /things/",
        '    body: {"n": 2}',
        "",
        "Other requests:",
        "  get /other/",
      ].join("\n"),
    )
  })

  test("a failure lists every request when none is to the filter's path", async () => {
    await makeThreeRequests()

    expect(
      failure(() => expect(requests({ method: "delete" })).toHaveBeenMade()),
    ).toBe(
      [
        "expect(requests(filter)).toHaveBeenMade()",
        "",
        'Expected a request matching {"method": "delete"}, but none of the 3 made matched.',
        "",
        "Requests made:",
        "  get /other/",
        "  post /things/?draft=true",
        '    body: {"n": 1}',
        "  post /things/",
        '    body: {"n": 2}',
      ].join("\n"),
    )
  })

  test("a failure says so when no requests were made", () => {
    expect(failure(() => expect(requests()).toHaveBeenMade())).toBe(
      [
        "expect(requests(filter)).toHaveBeenMade()",
        "",
        "Expected a request, but no requests were made.",
      ].join("\n"),
    )
  })

  test("a .not failure prints the requests that matched", async () => {
    await makeThreeRequests()

    expect(
      failure(() => expect(requests({ method: "post" })).not.toHaveBeenMade()),
    ).toBe(
      [
        "expect(requests(filter)).not.toHaveBeenMade()",
        "",
        'Expected no request matching {"method": "post"}, but 2 matched:',
        "  post /things/?draft=true",
        '    body: {"n": 1}',
        "  post /things/",
        '    body: {"n": 2}',
      ].join("\n"),
    )
  })
})

describe("toHaveBeenMadeTimes", () => {
  test("passes on the exact count, and with .not on any other", async () => {
    await makeThreeRequests()

    expect(requests({ method: "post" })).toHaveBeenMadeTimes(2)
    expect(requests({ method: "post" })).not.toHaveBeenMadeTimes(1)
    expect(requests({ method: "delete" })).toHaveBeenMadeTimes(0)
  })

  test("a failure prints the matched requests, then the rest when too few matched", async () => {
    await makeThreeRequests()

    expect(
      failure(() =>
        expect(
          requests({ path: "/things/", body: { n: 2 } }),
        ).toHaveBeenMadeTimes(2),
      ),
    ).toBe(
      [
        "expect(requests(filter)).toHaveBeenMadeTimes(count)",
        "",
        'Expected number of requests matching {"body": {"n": 2}, "path": "/things/"}: 2',
        "Received number: 1 of the 3 made",
        "",
        "Matched:",
        "  post /things/",
        '    body: {"n": 2}',
        "",
        "Requests to the same path:",
        "  post /things/?draft=true",
        '    body: {"n": 1}',
        "",
        "Other requests:",
        "  get /other/",
      ].join("\n"),
    )
  })
  test("a .not failure prints the count that was not expected", async () => {
    await makeThreeRequests()

    expect(
      failure(() =>
        expect(requests({ method: "get" })).not.toHaveBeenMadeTimes(1),
      ),
    ).toBe(
      [
        "expect(requests(filter)).not.toHaveBeenMadeTimes(count)",
        "",
        'Expected number of requests matching {"method": "get"}: not 1',
        "Received number: 1 of the 3 made",
        "",
        "Matched:",
        "  get /other/",
      ].join("\n"),
    )
  })

  test("rejects a count that is not a non-negative integer", () => {
    expect(() => expect(requests()).not.toHaveBeenMadeTimes(-1)).toThrow(
      "value must be a non-negative integer",
    )
  })
})

describe("a value that requests() did not return", () => {
  test("an array derived from the list is rejected, with what to use instead", async () => {
    await makeThreeRequests()
    const derived = requests().filter(({ method }) => method === "post")

    expect(failure(() => expect(derived).toHaveBeenMade())).toBe(
      [
        "expect(requests(filter)).toHaveBeenMade()",
        "",
        "Matcher error: received value must be the array returned by requests()",
        "",
        "Received an array that requests() did not return.",
        "",
        ".filter(), .slice() and spread each make a new array, without the filter",
        "and request log that this matcher reports. Use one of:",
        "  - the filter itself, as in requests({ method, path, body })",
        "  - a standard matcher on the new array, such as toHaveLength()",
      ].join("\n"),
    )
    expect(() => expect(derived).toHaveBeenMadeTimes(2)).toThrow(
      "Received an array that requests() did not return.",
    )
  })

  test("a value that is not an array is rejected, with its type", () => {
    const message = failure(() => expect(requests).toHaveBeenMade())

    expect(message).toContain(
      "Matcher error: received value must be the array returned by requests()",
    )
    expect(message).toMatch(/Received has type:\s+function/)
  })
})
