import React from "react"
import { renderWithProviders, screen, within } from "@/test-utils"
import { factories } from "api/test-utils"
import { SEARCH_VIDEOS } from "@/common/urls"
import WatchSection from "./WatchSection"
import useExploreResources from "./useExploreResources"
import { exploreResources, skeletons } from "./exploreTestUtils"

jest.mock("./useExploreResources")
jest.mock("@/page-components/ResourceCard/ResourceCard", () => ({
  ...jest.requireActual("@/page-components/ResourceCard/ResourceCard"),
  useResourceCard: () =>
    jest.requireActual("./exploreTestUtils").resourceCardStub(),
}))
const mockUseExploreResources = jest.mocked(useExploreResources)

describe("WatchSection", () => {
  test("shows its header and a link to browse videos", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ watch: [factories.learningResources.video()] }),
    )
    renderWithProviders(<WatchSection />)

    const section = screen.getByRole("region", { name: "Watch" })
    expect(
      within(section).getByRole("heading", { level: 2, name: "Watch" }),
    ).toBeInTheDocument()
    expect(
      within(section).getByText(
        "Lectures, demonstrations, and short videos from MIT.",
      ),
    ).toBeInTheDocument()
    expect(
      within(section).getByRole("link", { name: /Browse videos/ }),
    ).toHaveAttribute("href", SEARCH_VIDEOS)
  })

  test("shows each video as a card in a list, in order", () => {
    const videos = factories.learningResources.videos({ count: 4 }).results
    mockUseExploreResources.mockReturnValue(exploreResources({ watch: videos }))
    renderWithProviders(<WatchSection />)

    const items = within(screen.getByRole("list")).getAllByRole("listitem")
    expect(items).toHaveLength(4)
    videos.forEach((video, i) => {
      expect(
        within(items[i]).getByRole("heading", { level: 3, name: video.title }),
      ).toBeInTheDocument()
    })
  })

  test("shows four placeholder cards while loading", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ videosLoading: true }),
    )
    renderWithProviders(<WatchSection />)

    expect(
      within(screen.getByRole("list")).getAllByRole("listitem"),
    ).toHaveLength(4)
    expect(skeletons().length).toBeGreaterThan(0)
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument()
  })

  test("is hidden when there are no videos", () => {
    mockUseExploreResources.mockReturnValue(exploreResources())
    renderWithProviders(<WatchSection />)
    expect(
      screen.queryByRole("region", { name: "Watch" }),
    ).not.toBeInTheDocument()
  })
})
