import React from "react"
import { renderWithProviders, screen, within } from "@/test-utils"
import { factories } from "api/test-utils"
import ReadSection from "./ReadSection"
import useExploreResources from "./useExploreResources"
import { exploreResources, skeletons } from "./exploreTestUtils"

jest.mock("./useExploreResources")
jest.mock("@/page-components/ResourceCard/ResourceCard", () => ({
  ...jest.requireActual("@/page-components/ResourceCard/ResourceCard"),
  useResourceCard: () =>
    jest.requireActual("./exploreTestUtils").resourceCardStub(),
}))
const mockUseExploreResources = jest.mocked(useExploreResources)

const readings = (count: number) =>
  Array.from({ length: count }, () =>
    factories.learningResources.documentResource(),
  )

describe("ReadSection", () => {
  test("shows its header", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ read: { top: readings(1), bottom: [] } }),
    )
    renderWithProviders(<ReadSection />)

    const section = screen.getByRole("region", { name: "Read" })
    expect(
      within(section).getByText("A fresh perspective, a few pages away."),
    ).toBeInTheDocument()
  })

  test("shows three readings on top and the rest in a list below", () => {
    const top = readings(3)
    const bottom = readings(4)
    mockUseExploreResources.mockReturnValue(
      exploreResources({ read: { top, bottom } }),
    )
    renderWithProviders(<ReadSection />)

    for (const resource of [...top, ...bottom]) {
      expect(
        screen.getByRole("heading", { level: 3, name: resource.title }),
      ).toBeInTheDocument()
    }
    const items = within(screen.getByRole("list")).getAllByRole("listitem")
    expect(items).toHaveLength(4)
    bottom.forEach((resource, i) => {
      expect(within(items[i]).getByText(resource.title)).toBeInTheDocument()
    })
  })

  test("shows fewer top readings without empty cards, and no list", () => {
    const top = readings(2)
    mockUseExploreResources.mockReturnValue(
      exploreResources({ read: { top, bottom: [] } }),
    )
    renderWithProviders(<ReadSection />)

    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2)
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  test("shows placeholders while loading", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({ documentsLoading: true }),
    )
    renderWithProviders(<ReadSection />)

    expect(screen.getByRole("region", { name: "Read" })).toBeInTheDocument()
    expect(
      within(screen.getByRole("list")).getAllByRole("listitem"),
    ).toHaveLength(4)
    expect(skeletons().length).toBeGreaterThan(0)
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument()
  })

  test("is hidden when there are no readings", () => {
    mockUseExploreResources.mockReturnValue(exploreResources())
    renderWithProviders(<ReadSection />)
    expect(
      screen.queryByRole("region", { name: "Read" }),
    ).not.toBeInTheDocument()
  })
})
