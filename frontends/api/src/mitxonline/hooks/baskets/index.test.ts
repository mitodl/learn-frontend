import { act, renderHook, waitFor } from "@testing-library/react"
import { useQuery } from "@tanstack/react-query"
import { setupReactQueryTest } from "../../../hooks/test-utils"
import { setMockResponse } from "../../../test-utils"
import { factories, urls } from "../../test-utils"
import { basketQueries, useAddToBasket } from "./index"

describe("useAddToBasket", () => {
  test("makes the response the current basket", async () => {
    const product = factories.baskets.product()
    const added = factories.baskets.basket()
    // A refetch would return a different basket, so seeing `added` means the
    // response was written to the cache.
    let baskets: unknown[] = []
    setMockResponse.get(urls.baskets.current(), () => baskets)
    setMockResponse.post(urls.baskets.createFromProduct(product.id), added)
    const { wrapper } = setupReactQueryTest()
    const { result } = renderHook(
      () => ({
        basket: useQuery(basketQueries.current()),
        addToBasket: useAddToBasket(),
      }),
      { wrapper },
    )
    await waitFor(() => expect(result.current.basket.isSuccess).toBe(true))
    baskets = [factories.baskets.basket()]

    act(() => result.current.addToBasket.mutate(product.id))

    await waitFor(() => expect(result.current.basket.data).toEqual(added))
  })
})
