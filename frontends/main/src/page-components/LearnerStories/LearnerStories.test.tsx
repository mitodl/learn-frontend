import React from "react"
import { fireEvent, renderWithProviders, screen, user } from "@/test-utils"
import { testimonials as factories } from "api/test-utils/factories"
import type { Attestation } from "api/v0"
import { getSupportShareStoryUrl } from "@/common/config"
import LearnerStories from "./LearnerStories"

jest.mock("@/common/config", () => {
  const actual = jest.requireActual("@/common/config")
  return {
    ...actual,
    getSupportShareStoryUrl: jest.fn(actual.getSupportShareStoryUrl),
  }
})

const STORY = factories.testimonial({
  id: 8,
  attestant_name: "Sok Danica",
  quote: "Nobody made me feel I didn’t belong.",
  location: "Cambodia",
  summary: "Sok studied microeconomics on her own schedule.",
  story_url: "https://news.example.com/sok",
})

const renderStories = (attestations: Attestation[] = [STORY]) =>
  renderWithProviders(<LearnerStories attestations={attestations} />)

/** With one story there is no avatar row, so the only image is the photo. */
const photoOf = (attestation: Attestation) =>
  renderStories([attestation]).view.container.querySelector("img")!

describe("LearnerStories", () => {
  afterEach(() => {
    window.history.pushState({}, "", "/")
  })

  test("shows the story's location, summary and full-story link", () => {
    renderStories()
    screen.getByText("Sok Danica · Cambodia")
    screen.getByText(STORY.summary!)
    const link = screen.getByRole("link", { name: "Read Sok’s story" })
    expect(link).toHaveAttribute("href", STORY.story_url)
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  })

  test("leaves out the details a story doesn't have", () => {
    const bare = factories.testimonial({ attestant_name: "Someone Else" })
    renderStories([bare])
    screen.getByText("Someone Else")
    expect(screen.queryByText(/·/)).not.toBeInTheDocument()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  test("the photo is decorative", () => {
    expect(photoOf(STORY)).toHaveAttribute("alt", "")
  })

  test("a story without a cover has no photo, and the share prompt follows it", () => {
    jest
      .mocked(getSupportShareStoryUrl)
      .mockReturnValueOnce("https://example.com/share")
    const { view } = renderStories([{ ...STORY, cover: null }])

    expect(view.container.querySelector("img")).toBeNull()
    const quote = screen.getByText(/Nobody made me feel/)
    const prompt = screen.getByText("Has MIT helped you learn?")
    expect(
      quote.compareDocumentPosition(prompt) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  test.each([
    ["missing", { avatar: null, avatar_medium: null }],
    ["present", {}],
  ])(
    "an avatar shows the placeholder icon when its portrait is %s or fails to load",
    (_label, portrait) => {
      const other = factories.testimonial({
        attestant_name: "Someone Else",
        ...portrait,
      })
      renderStories([STORY, other])
      const avatar = screen.getByRole("button", {
        name: "Show Someone Else’s story",
      })
      const img = avatar.querySelector("img")
      if (img) fireEvent.error(img)
      expect(avatar.querySelector("img")).toBeNull()
      expect(avatar.querySelector("svg")).not.toBeNull()
    },
  )

  test("Explore goes to the resource's page on Learn when it has one", () => {
    const resource = factories.attestationResource({
      page_url: "https://learn.example.com/courses/14.01",
    })
    renderStories([{ ...STORY, resource }])
    const link = screen.getByRole("link", { name: "Explore the course" })
    expect(link).toHaveAttribute("href", resource.page_url)
    expect(link).not.toHaveAttribute("target")
  })

  test("Explore opens the drawer for a resource without its own page", async () => {
    const resource = factories.attestationResource({
      id: 42,
      title: "Intro to Economics",
      page_url: null,
    })
    renderStories([{ ...STORY, resource }])
    const link = screen.getByRole("link", { name: "Explore the course" })
    expect(link).toHaveAttribute(
      "href",
      "/search?resource=42&resource_title=intro-to-economics",
    )
    await user.click(link)
    expect(window.location.pathname).toBe("/")
    expect(new URLSearchParams(window.location.search).get("resource")).toBe(
      "42",
    )
  })

  test.each([
    ["program", "Explore the program"],
    ["video", "Explore the video"],
    ["podcast_episode", "Explore the podcast episode"],
  ] as const)("Explore names a %s", (resourceType, name) => {
    const resource = factories.attestationResource({
      resource_type: resourceType,
    })
    renderStories([{ ...STORY, resource }])
    screen.getByRole("link", { name })
  })
})
