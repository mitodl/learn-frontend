import React from "react"
import { renderWithProviders, screen, within } from "@/test-utils"
import { factories } from "api/test-utils"
import type { PodcastEpisodeResource, VideoResource } from "api"
import TimeSection from "./TimeSection"
import useExploreResources from "./useExploreResources"
import { exploreResources, skeletons } from "./exploreTestUtils"

jest.mock("./useExploreResources")
// With a bookmark handler, as for every visitor: signed out, it asks them to sign up.
jest.mock("@/page-components/ResourceCard/ResourceCard", () => ({
  ...jest.requireActual("@/page-components/ResourceCard/ResourceCard"),
  useResourceCard: () => ({
    ...jest.requireActual("./exploreTestUtils").resourceCardStub(),
    handleAddToUserListClick: jest.fn(),
  }),
}))
const mockUseExploreResources = jest.mocked(useExploreResources)

const lr = factories.learningResources
const empty = { twoMinutes: [], twentyMinutes: [], hour: [], weekend: [] }

const columns = () =>
  within(screen.getByRole("region", { name: "How much time do you have?" }))
    .getAllByRole("listitem")
    .filter((item) => item.getAttribute("aria-label"))

describe("TimeSection", () => {
  test("shows its title and the four columns in order", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({
        time: {
          twoMinutes: [lr.video()],
          twentyMinutes: [lr.podcastEpisode()],
          hour: [lr.video()],
          weekend: [lr.documentResource()],
        },
      }),
    )
    renderWithProviders(<TimeSection />)

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "How much time do you have?",
      }),
    ).toBeInTheDocument()
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["2 minutes", "20 minutes", "An hour", "A weekend"])
  })

  test("shows each column's items in order, with their titles", () => {
    const hour = [lr.video(), lr.video()]
    mockUseExploreResources.mockReturnValue(
      exploreResources({ time: { ...empty, hour } }),
    )
    renderWithProviders(<TimeSection />)

    const column = screen.getByRole("listitem", { name: "An hour" })
    expect(
      within(column)
        .getAllByRole("heading", { level: 4 })
        .map((heading) => heading.textContent),
    ).toEqual(hour.map((video) => video.title))
  })

  test("shows a video's or episode's length, a bookmark, and no price", () => {
    const video = lr.video({
      video: { duration: "PT2M" },
    } as Partial<VideoResource>)
    const episode = lr.podcastEpisode({
      podcast_episode: { duration: "PT20M" },
    } as Partial<PodcastEpisodeResource>)
    mockUseExploreResources.mockReturnValue(
      exploreResources({
        time: { ...empty, twoMinutes: [video], twentyMinutes: [episode] },
      }),
    )
    renderWithProviders(<TimeSection />)

    const two = screen.getByRole("listitem", { name: "2 minutes" })
    const twenty = screen.getByRole("listitem", { name: "20 minutes" })
    // The short form shows; the long one is for screen readers.
    expect(within(two).getByText("2 min")).toBeInTheDocument()
    expect(within(twenty).getByText("20 min")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: `Bookmark: ${video.title}` }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: `Bookmark: ${episode.title}` }),
    ).toBeInTheDocument()
    expect(screen.queryByText("Free")).toBeNull()
  })

  test("leaves out a column whose slot is empty", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({
        time: { ...empty, twoMinutes: [lr.video()], weekend: [lr.course()] },
      }),
    )
    renderWithProviders(<TimeSection />)

    expect(
      columns().map((column) => column.getAttribute("aria-label")),
    ).toEqual(["2 minutes", "A weekend"])
  })

  test("shows placeholders in every column while loading", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ timeLoading: true }),
    )
    renderWithProviders(<TimeSection />)

    expect(columns()).toHaveLength(4)
    expect(skeletons().length).toBeGreaterThan(0)
  })

  test("renders nothing when every slot is empty", () => {
    mockUseExploreResources.mockReturnValue(exploreResources())
    const { view } = renderWithProviders(<TimeSection />)

    expect(view.container).toBeEmptyDOMElement()
  })
})
