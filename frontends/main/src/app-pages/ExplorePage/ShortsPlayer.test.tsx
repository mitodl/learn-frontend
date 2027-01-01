import React from "react"
import { mockRouter } from "ol-test-utilities/mocks/nextNavigation"
import { act, renderWithProviders, screen, user, within } from "@/test-utils"
import { factories } from "api/test-utils"
import type { VideoResource } from "api"
import { VIDEO_SHORT_CATEGORY } from "@/common/constants"
import ShortsPlayer, { descriptionParagraphs } from "./ShortsPlayer"
import { skeletons } from "./exploreTestUtils"

/** The stand-in video.js player handed to `onReady`. */
const mockVjsPlayer = {
  play: jest.fn(() => Promise.resolve()),
  pause: jest.fn(),
  isDisposed: jest.fn(() => false),
}

/** video.js doesn't run in tests: a stand-in that shows what it was given. */
jest.mock("@/page-components/VideoPlayer/VideoJsPlayer", () => {
  const { useEffect } = jest.requireActual("react")
  return {
    __esModule: true,
    default: function MockVideoJsPlayer(props: {
      sources: { src: string; type: string }[]
      ariaLabel?: string
      autoplay?: boolean
      onReady?: (player: typeof mockVjsPlayer) => void
    }) {
      useEffect(() => {
        props.onReady?.(mockVjsPlayer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])
      return (
        <div
          data-testid="video-player"
          data-src={props.sources[0]?.src}
          data-type={props.sources[0]?.type}
          data-autoplay={String(!!props.autoplay)}
          aria-label={props.ariaLabel}
        />
      )
    },
  }
})

/** The IntersectionObserver callbacks registered, to report visibility. */
let observed: IntersectionObserverCallback[] = []
beforeEach(() => {
  mockVjsPlayer.play.mockClear()
  mockVjsPlayer.pause.mockClear()
  observed = []
  window.IntersectionObserver = jest.fn((callback) => {
    observed.push(callback)
    return { observe: jest.fn(), disconnect: jest.fn() }
  }) as unknown as typeof IntersectionObserver
})

/** Reports the player's visible share to every observer. */
const showPlayer = (intersectionRatio: number) =>
  act(() => {
    observed.forEach((callback) =>
      callback(
        [{ intersectionRatio } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      ),
    )
  })

let streamCount = 0
const short = (overrides: Partial<VideoResource> = {}): VideoResource =>
  factories.learningResources.video({
    resource_category: VIDEO_SHORT_CATEGORY,
    description: "<p>A short summary.</p>",
    video: {
      duration: "PT48S",
      streaming_url: `https://example.com/short-${++streamCount}.m3u8`,
    },
    ...overrides,
  } as Partial<VideoResource>)

const shortsList = (count: number) =>
  Array.from({ length: count }, () => short())

const player = () => screen.getByTestId("video-player")
const thumbnails = () =>
  within(screen.getByRole("list", { name: "Shorts" })).getAllByRole("button")

describe("ShortsPlayer", () => {
  test("shows the first short's title, duration and description", () => {
    const first = short({
      title: "Transistor design",
      description:
        "<p>Where do materials science and chemistry meet?</p>" +
        "<p>Featuring: Jessica Sandland<br>Topics covered: chemistry</p>",
    })
    renderWithProviders(
      <ShortsPlayer shorts={[first, short()]} isLoading={false} />,
    )

    expect(
      screen.getByRole("heading", { level: 3, name: "Transistor design" }),
    ).toBeInTheDocument()
    expect(screen.getByText("0:48")).toBeInTheDocument()
    const summary = screen.getByText(
      "Where do materials science and chemistry meet?",
    )
    expect(summary.tagName).toBe("P")
    // The credits keep their own lines, as plain text.
    const credits = screen.getByText(/^Featuring: Jessica Sandland/)
    expect(credits.innerHTML).toBe(
      "Featuring: Jessica Sandland<br>Topics covered: chemistry",
    )
  })

  test("loads the first short, waiting for the user to press play", () => {
    const shorts = shortsList(3)
    renderWithProviders(<ShortsPlayer shorts={shorts} isLoading={false} />)

    expect(player()).toHaveAttribute("data-src", shorts[0].video?.streaming_url)
    expect(player()).toHaveAttribute("aria-label", shorts[0].title)
    expect(player()).toHaveAttribute("data-autoplay", "false")
    expect(screen.getByText("1 / 3")).toBeInTheDocument()
  })

  test("lists the shorts as thumbnails, the first marked as playing", () => {
    const shorts = shortsList(3)
    renderWithProviders(<ShortsPlayer shorts={shorts} isLoading={false} />)

    const buttons = thumbnails()
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(
      shorts.map((s) => `Play ${s.title}`),
    )
    expect(buttons[0]).toHaveAttribute("aria-current", "true")
    expect(buttons[1]).not.toHaveAttribute("aria-current")
    expect(within(buttons[0]).getByText("Playing")).toBeInTheDocument()
    expect(within(buttons[1]).queryByText("Playing")).not.toBeInTheDocument()
  })

  test("a picked thumbnail's short plays and its details show", async () => {
    const shorts = shortsList(3)
    renderWithProviders(<ShortsPlayer shorts={shorts} isLoading={false} />)

    await user.click(thumbnails()[2])

    expect(player()).toHaveAttribute("data-src", shorts[2].video?.streaming_url)
    expect(player()).toHaveAttribute("data-autoplay", "true")
    expect(
      screen.getByRole("heading", { level: 3, name: shorts[2].title }),
    ).toBeInTheDocument()
    expect(screen.getByText("3 / 3")).toBeInTheDocument()
    expect(thumbnails()[2]).toHaveAttribute("aria-current", "true")
    expect(within(thumbnails()[2]).getByText("Playing")).toBeInTheDocument()
  })

  test("clicking the loaded short's thumbnail starts it", async () => {
    const shorts = shortsList(3)
    renderWithProviders(<ShortsPlayer shorts={shorts} isLoading={false} />)

    await user.click(thumbnails()[0])

    // Its player doesn't remount, so the click plays it directly.
    expect(mockVjsPlayer.play).toHaveBeenCalledTimes(1)
    expect(player()).toHaveAttribute("data-src", shorts[0].video?.streaming_url)
  })

  test("clicking another short's thumbnail loads it rather than playing the current one", async () => {
    const shorts = shortsList(3)
    renderWithProviders(<ShortsPlayer shorts={shorts} isLoading={false} />)

    await user.click(thumbnails()[1])

    expect(mockVjsPlayer.play).not.toHaveBeenCalled()
    expect(player()).toHaveAttribute("data-src", shorts[1].video?.streaming_url)
    expect(player()).toHaveAttribute("data-autoplay", "true")
  })

  test("keeps the picked short when a refreshed list gains a newer one", async () => {
    const shorts = shortsList(3)
    const { view } = renderWithProviders(
      <ShortsPlayer shorts={shorts} isLoading={false} />,
    )
    await user.click(thumbnails()[1])

    view.rerender(
      <ShortsPlayer shorts={[short(), ...shorts]} isLoading={false} />,
    )

    expect(player()).toHaveAttribute("data-src", shorts[1].video?.streaming_url)
    expect(screen.getByText("3 / 4")).toBeInTheDocument()
  })

  test("goes back to the first short, without playing it, when the picked one leaves the list", async () => {
    const shorts = shortsList(3)
    const { view } = renderWithProviders(
      <ShortsPlayer shorts={shorts} isLoading={false} />,
    )
    await user.click(thumbnails()[2])

    view.rerender(
      <ShortsPlayer shorts={shorts.slice(0, 2)} isLoading={false} />,
    )

    expect(player()).toHaveAttribute("data-src", shorts[0].video?.streaming_url)
    expect(player()).toHaveAttribute("data-autoplay", "false")
    expect(screen.getByText("1 / 2")).toBeInTheDocument()
  })

  test.each([
    ["https://example.com/a.m3u8", "application/x-mpegURL"],
    ["https://example.com/a.mpd", "application/dash+xml"],
    ["https://example.com/a.mp4", "video/mp4"],
  ])("plays %s as %s", (url, type) => {
    renderWithProviders(
      <ShortsPlayer
        shorts={[
          short({ video: { streaming_url: url } } as Partial<VideoResource>),
        ]}
        isLoading={false}
      />,
    )

    expect(player()).toHaveAttribute("data-type", type)
  })

  test("the arrows step through the shorts, each disabled at its end", async () => {
    const shorts = shortsList(2)
    renderWithProviders(<ShortsPlayer shorts={shorts} isLoading={false} />)
    const previous = screen.getByRole("button", { name: "Previous short" })
    const next = screen.getByRole("button", { name: "Next short" })

    expect(previous).toBeDisabled()
    await user.click(next)
    expect(
      screen.getByRole("heading", { level: 3, name: shorts[1].title }),
    ).toBeInTheDocument()
    expect(next).toBeDisabled()
    await user.click(previous)
    expect(
      screen.getByRole("heading", { level: 3, name: shorts[0].title }),
    ).toBeInTheDocument()
  })

  test("shows five thumbnails at a time, paging with the selection", async () => {
    const shorts = shortsList(7)
    renderWithProviders(<ShortsPlayer shorts={shorts} isLoading={false} />)

    expect(thumbnails()).toHaveLength(5)
    const next = screen.getByRole("button", { name: "Next short" })
    for (let i = 0; i < 5; i++) await user.click(next)

    expect(thumbnails().map((b) => b.getAttribute("aria-label"))).toEqual(
      shorts.slice(5).map((s) => `Play ${s.title}`),
    )
    expect(thumbnails()[0]).toHaveAttribute("aria-current", "true")
  })

  test("pauses when scrolled mostly out of view, not while mostly in it", () => {
    renderWithProviders(
      <ShortsPlayer shorts={shortsList(2)} isLoading={false} />,
    )

    showPlayer(0.8)
    expect(mockVjsPlayer.pause).not.toHaveBeenCalled()
    showPlayer(0.2)
    expect(mockVjsPlayer.pause).toHaveBeenCalledTimes(1)
  })

  test("pauses when a card opens the resource drawer", async () => {
    renderWithProviders(
      <ShortsPlayer shorts={shortsList(2)} isLoading={false} />,
      {
        url: "/explore",
      },
    )
    expect(mockVjsPlayer.pause).not.toHaveBeenCalled()

    await act(() => mockRouter.push("/explore?resource=123"))

    expect(mockVjsPlayer.pause).toHaveBeenCalledTimes(1)
  })

  test("a single short has no arrows or thumbnails", () => {
    renderWithProviders(<ShortsPlayer shorts={[short()]} isLoading={false} />)

    expect(player()).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Next short" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("list", { name: "Shorts" }),
    ).not.toBeInTheDocument()
  })

  test("a short without a stream or duration shows its thumbnail and no time", () => {
    const noStream = short({
      video: { duration: "" },
    } as Partial<VideoResource>)
    renderWithProviders(<ShortsPlayer shorts={[noStream]} isLoading={false} />)

    expect(screen.queryByTestId("video-player")).not.toBeInTheDocument()
    expect(screen.queryByText(/^\d+:\d\d$/)).not.toBeInTheDocument()
  })

  test("shows placeholders while loading", () => {
    renderWithProviders(<ShortsPlayer shorts={[]} isLoading />)

    expect(skeletons().length).toBeGreaterThan(0)
    expect(screen.queryByTestId("video-player")).not.toBeInTheDocument()
  })

  test("renders nothing without shorts", () => {
    const { view } = renderWithProviders(
      <ShortsPlayer shorts={[]} isLoading={false} />,
    )
    expect(view.container).toBeEmptyDOMElement()
  })
})

describe("descriptionParagraphs", () => {
  test("splits paragraphs and line breaks, dropping markup and empty lines", () => {
    expect(
      descriptionParagraphs(
        "<p>One &amp; <b>two</b></p><p></p><p>Three<br/>Four<br></p>",
      ),
    ).toEqual([["One & two"], ["Three", "Four"]])
  })

  test("keeps a description without markup as one paragraph", () => {
    expect(descriptionParagraphs("Just text")).toEqual([["Just text"]])
  })
})
