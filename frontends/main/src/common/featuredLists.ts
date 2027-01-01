import type { QueryClient } from "@tanstack/react-query"
import type { FeaturedList } from "api"
import { featuredListsQueries } from "api/hooks/featuredLists"
import type { learningResourceQueries } from "api/hooks/learningResources"

type ListsParams = Parameters<typeof featuredListsQueries.list>[0]
type ResourcesQuery = ReturnType<typeof learningResourceQueries.list>

/**
 * The ids behind the first `perSlot` items of every slot, for one request,
 * sorted so the query (and its cache key) doesn't depend on slot order. Empty
 * when no slot has items, so nothing is fetched. `perSlot` is one count for
 * every slot, or each slot's own.
 */
export const featuredListResourceIds = (
  lists: FeaturedList[],
  perSlot: number | ((list: FeaturedList) => number),
): number[] =>
  [
    ...new Set(
      lists.flatMap((list) =>
        list.resource_ids.slice(
          0,
          typeof perSlot === "number" ? perSlot : perSlot(list),
        ),
      ),
    ),
  ].sort((a, b) => a - b)

/**
 * Server prefetch of a page's featured list slots and, in one request, their
 * resources, so its sections render with their items. Best-effort: a failure
 * leaves the browser to fetch them.
 *
 * `resourceIds` picks the ids to fetch from the slots; `resourcesQuery` is the
 * query the page runs for them, so the prefetch fills the same cache entry.
 */
export const prefetchFeaturedLists = async (
  queryClient: QueryClient,
  {
    listsParams,
    resourceIds,
    resourcesQuery,
  }: {
    listsParams: ListsParams
    resourceIds: (lists: FeaturedList[]) => number[]
    resourcesQuery: (ids: number[]) => ResourcesQuery
  },
) => {
  try {
    const lists = await queryClient.fetchQuery(
      featuredListsQueries.list(listsParams),
    )
    const ids = resourceIds(lists.results)
    if (ids.length) {
      await queryClient.prefetchQuery(resourcesQuery(ids))
    }
  } catch {
    // The page fetches for itself.
  }
}
