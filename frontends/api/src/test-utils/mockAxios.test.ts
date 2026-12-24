import axiosBase from "axios"
import { setMockResponse, requests } from "./mockAxios"

const axios = axiosBase.create()

describe("requests", () => {
  test("returns every request, oldest first, when given no filter", async () => {
    setMockResponse.get("/things/", [])
    setMockResponse.post("/things/", {})

    await axios.get("/things/")
    await axios.post("/things/", { n: 1 })

    expect(requests()).toStrictEqual([
      { method: "get", url: "/things/" },
      { method: "post", url: "/things/", body: { n: 1 } },
    ])
  })

  test("narrows to the requests matching every filter property", async () => {
    setMockResponse.get("/things/", [])
    setMockResponse.post("/things/", {})
    setMockResponse.post("/other/", {})

    await axios.get("/things/")
    await axios.post("/things/", { n: 1, extra: true })
    await axios.post("/other/", { n: 1 })
    await axios.post("/things/", { n: 2 })

    const bodies = (...args: Parameters<typeof requests>) =>
      requests(...args).map((request) => request.body)

    expect(bodies({ method: "post" })).toEqual([
      { n: 1, extra: true },
      { n: 1 },
      { n: 2 },
    ])
    expect(bodies({ method: "post", url: "/things/" })).toEqual([
      { n: 1, extra: true },
      { n: 2 },
    ])
    expect(bodies({ url: "/things/", body: { n: 2 } })).toEqual([{ n: 2 }])
    expect(bodies({ body: { n: 1 } })).toEqual([{ n: 1 }])
    expect(requests({ method: "delete" })).toEqual([])
  })

  test("accepts jest asymmetric matchers for url and body", async () => {
    setMockResponse.post("/things/7/", {})
    setMockResponse.post("/things/8/", {})

    await axios.post("/things/7/", { n: 1, extra: true })
    await axios.post("/things/8/", { n: 2 })

    expect(requests({ url: expect.stringContaining("/7/") })).toHaveLength(1)
    expect(
      requests({ body: expect.objectContaining({ extra: true }) }),
    ).toHaveLength(1)
  })

  test("url ignores the order of query parameters", async () => {
    setMockResponse.get("/things/?a=1&b=2", [])

    await axios.get("/things/?b=2&a=1")

    expect(requests({ url: "/things/?a=1&b=2" })).toHaveLength(1)
    expect(requests({ url: "/things/?b=2&a=1" })).toHaveLength(1)
    expect(requests({ url: "/things/" })).toEqual([])
  })

  test("rejects a filter that can match no request", () => {
    const url: string | undefined = undefined

    expect(() => requests({ method: "post", url })).toThrow(
      "filter.url is undefined",
    )
    expect(() => requests({ path: "/things/?a=1" })).toThrow(
      "filter.path has a query string",
    )
  })

  test("path matches any query, and searchParams reads it", async () => {
    setMockResponse.get("/things/", [])
    setMockResponse.get("/things/?q=dogs&tag=a&tag=b", [])
    setMockResponse.get("/things/7/", {})

    await axios.get("/things/")
    await axios.get("/things/?q=dogs&tag=a&tag=b")
    await axios.get("/things/7/")

    const [bare, queried] = requests({ path: "/things/" })
    expect(requests({ path: "/things/" })).toHaveLength(2)
    expect([...bare.searchParams]).toEqual([])
    expect(queried.searchParams.get("q")).toBe("dogs")
    expect(queried.searchParams.getAll("tag")).toEqual(["a", "b"])
  })
})
