import React from "react"
import { renderWithProviders, screen, within } from "@/test-utils"
import { factories } from "api/test-utils"
import { formatDuration } from "ol-utilities"
import { SEARCH_PODCASTS } from "@/common/urls"
import ListenSection from "./ListenSection"
import useExploreResources from "./useExploreResources"
import { exploreResources, skeletons } from "./exploreTestUtils"

jest.mock("./useExploreResources")
const mockUseExploreResources = jest.mocked(useExploreResources)

const episode = factories.learningResources.podcastEpisode

describe("ListenSection", () => {
  test("shows its header and a link to browse podcasts", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listen: { feature: episode(), more: [] } }),
    )
    renderWithProviders(<ListenSection />)

    const section = screen.getByRole("region", { name: "Listen" })
    expect(
      within(section).getByText("Podcasts and conversations from MIT."),
    ).toBeInTheDocument()
    expect(
      within(section).getByRole("link", { name: /Browse podcasts/ }),
    ).toHaveAttribute("href", SEARCH_PODCASTS)
  })

  test("features one episode, with its offeror, title and duration", () => {
    const feature = episode({ offered_by: { name: "MIT OpenCourseWare" } })
    feature.podcast_episode.duration = "PT45M"
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listen: { feature, more: [] } }),
    )
    renderWithProviders(<ListenSection />)

    const panel = screen.getByRole("article", { name: feature.title })
    expect(within(panel).getByText("Featured")).toBeInTheDocument()
    expect(within(panel).getByText("MIT OpenCourseWare")).toBeInTheDocument()
    expect(
      within(panel).getByRole("link", { name: feature.title }),
    ).toHaveAttribute("href", feature.learn_url)
    expect(within(panel).getByText(formatDuration("PT45M"))).toBeInTheDocument()
  })

  test.each([
    { picked: true, shown: "shows" },
    { picked: false, shown: "leaves out" },
  ])("$shown the Editor's pick label when picked is $picked", ({ picked }) => {
    const feature = episode()
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listen: { feature, more: [], picked } }),
    )
    renderWithProviders(<ListenSection />)

    const panel = screen.getByRole("article", { name: feature.title })
    expect(within(panel).getByText("Featured")).toBeInTheDocument()
    expect(!!within(panel).queryByText("Editor’s pick")).toBe(picked)
  })

  test("the listen button opens the episode and is described by its title", () => {
    const feature = episode()
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listen: { feature, more: [] } }),
    )
    renderWithProviders(<ListenSection />)

    const button = screen.getByRole("link", { name: "Listen to episode" })
    expect(button).toHaveAttribute("href", feature.learn_url)
    expect(button).toHaveAccessibleDescription(feature.title)
  })

  test("shows the description as plain text", () => {
    const feature = episode({
      description: "<p>Discover <strong>how</strong> it works.</p>",
    })
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listen: { feature, more: [] } }),
    )
    renderWithProviders(<ListenSection />)

    const panel = screen.getByRole("article", { name: feature.title })
    expect(
      within(panel).getByText("Discover how it works."),
    ).toBeInTheDocument()
    expect(panel.querySelector("strong")).toBeNull()
  })

  test("lists more episodes beside the featured one", () => {
    const more = [episode(), episode(), episode()]
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listen: { feature: episode(), more } }),
    )
    renderWithProviders(<ListenSection />)

    expect(
      screen.getByRole("heading", { level: 3, name: "More episodes" }),
    ).toBeInTheDocument()
    const items = within(screen.getByRole("list")).getAllByRole("listitem")
    expect(items).toHaveLength(3)
    more.forEach((e, i) => {
      expect(
        within(items[i]).getByRole("link", { name: e.title }),
      ).toBeVisible()
    })
  })

  test("leaves out More episodes when there are none", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listen: { feature: episode(), more: [] } }),
    )
    renderWithProviders(<ListenSection />)
    expect(screen.queryByText("More episodes")).not.toBeInTheDocument()
  })

  test("shows placeholders while loading", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ listenLoading: true }),
    )
    renderWithProviders(<ListenSection />)

    expect(screen.getByRole("region", { name: "Listen" })).toBeInTheDocument()
    expect(screen.queryByRole("article")).not.toBeInTheDocument()
    expect(skeletons().length).toBeGreaterThan(0)
  })

  test("is hidden when there is no episode to feature", () => {
    mockUseExploreResources.mockReturnValue(exploreResources())
    renderWithProviders(<ListenSection />)
    expect(
      screen.queryByRole("region", { name: "Listen" }),
    ).not.toBeInTheDocument()
  })
})
