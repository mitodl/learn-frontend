"use client"

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { Skeleton, styled } from "ol-components"
import { ActionButton } from "@mitodl/smoot-design"
import { RiArrowLeftLine, RiArrowRightLine } from "@remixicon/react"
import { formatDurationClockTime } from "ol-utilities"
import type { VideoResource } from "api"
import type VjsPlayer from "video.js/dist/types/player"
import VideoJsPlayer from "@/page-components/VideoPlayer/VideoJsPlayer"
import { resolveVideoSources } from "@/page-components/VideoPlayer/videoSources"
import { stripHtmlToPlainText } from "@/common/stripHtmlToPlainText"
import { ShortImage } from "@/app-pages/VideoPlaylistCollectionPage/ShortsGrid"
import { RESOURCE_DRAWER_PARAMS } from "@/common/urls"
import { useAppSearchParams } from "@/common/useAppSearchParams"

/** Thumbnails shown at a time; the arrows page through the rest. */
export const SHORTS_PER_PAGE = 5

const Layout = styled.div(({ theme }) => ({
  display: "flex",
  gap: "56px",
  marginTop: "80px",
  [theme.breakpoints.down("lg")]: {
    gap: "32px",
  },
  // Below md, one column: the short's details, then the player, then the
  // other shorts, as the mobile design orders them.
  [theme.breakpoints.down("md")]: {
    flexDirection: "column",
    gap: 0,
    marginTop: "48px",
  },
}))

/** The 9:16 player, 400px wide on desktop. */
const Stage = styled.div(({ theme }) => ({
  position: "relative",
  flexShrink: 0,
  width: "400px",
  aspectRatio: "9 / 16",
  overflow: "hidden",
  borderRadius: "16px",
  backgroundColor: theme.custom.colors.black,
  "& .vjs-tech": { objectFit: "cover" },
  // Full screen, the whole short shows, letterboxed, rather than cropped.
  "& .vjs-fullscreen .vjs-tech": { objectFit: "contain" },
  /**
   * video.js hides the progress bar in players 320px wide or less, as Stage
   * is below lg. A short's controls fit it, so keep it.
   */
  "& .video-js.vjs-layout-x-small .vjs-progress-control": { display: "flex" },
  "& .video-js.vjs-layout-x-small .vjs-custom-control-spacer": {
    display: "none",
  },
  // The design's play button: a translucent 48px circle in the middle.
  "& .vjs-big-play-button": {
    width: "48px",
    height: "48px",
    top: "50%",
    left: "50%",
    margin: 0,
    transform: "translate(-50%, -50%)",
    border: "none",
    borderRadius: "50%",
    backgroundColor: "rgba(255, 255, 255, 0.4)",
    lineHeight: "48px",
    fontSize: "24px",
  },
  "&:hover .vjs-big-play-button, & .vjs-big-play-button:focus-visible": {
    backgroundColor: "rgba(255, 255, 255, 0.6)",
  },
  [theme.breakpoints.down("lg")]: {
    width: "320px",
  },
  [theme.breakpoints.down("md")]: {
    order: 1,
    width: "100%",
    maxWidth: "400px",
    alignSelf: "center",
    marginTop: "32px",
  },
}))

const Counter = styled.span(({ theme }) => ({
  ...theme.typography.subtitle3,
  position: "absolute",
  top: "16px",
  right: "16px",
  zIndex: 1,
  padding: "2px 8px",
  borderRadius: "100px",
  backgroundColor: "rgba(0, 0, 0, 0.6)",
  color: theme.custom.colors.white,
  pointerEvents: "none",
}))

const Side = styled.div(({ theme }) => ({
  flex: "1 1 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  gap: "24px",
  // Its parts take their places around the player.
  [theme.breakpoints.down("md")]: {
    display: "contents",
  },
}))

const Details = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  paddingTop: "12px",
  [theme.breakpoints.down("md")]: {
    paddingTop: 0,
  },
}))

const Title = styled.h3(({ theme }) => ({
  ...theme.typography.h4,
  color: theme.custom.colors.darkGray2,
  margin: 0,
}))

/** The title and duration: 16px apart below md, as in the mobile design. */
const Heading = styled.div(({ theme }) => ({
  [theme.breakpoints.down("md")]: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
}))

const Duration = styled.p(({ theme }) => ({
  ...theme.typography.subtitle3,
  color: theme.custom.colors.darkGray2,
  margin: 0,
}))

const Description = styled.div(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.custom.colors.darkGray2,
  paddingTop: "24px",
  p: { margin: 0 },
  "p + p": { marginTop: "18px" },
  [theme.breakpoints.down("md")]: {
    paddingTop: 0,
  },
}))

const Others = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "24px",
  // Below the player, under a rule.
  [theme.breakpoints.down("md")]: {
    order: 2,
    marginTop: "24px",
    paddingTop: "24px",
    borderTop: `1px solid ${theme.custom.colors.lightGray2}`,
  },
}))

const Nav = styled.div(({ theme }) => ({
  display: "flex",
  justifyContent: "flex-end",
  gap: "16px",
  [theme.breakpoints.down("md")]: {
    justifyContent: "center",
    gap: "24px",
  },
}))

/** The arrows: square on desktop, 120px wide below md. */
const NavButton = styled(ActionButton)(({ theme }) => ({
  [theme.breakpoints.down("md")]: {
    width: "120px",
  },
}))

const Thumbnails = styled.ul(({ theme }) => ({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "grid",
  gridTemplateColumns: `repeat(${SHORTS_PER_PAGE}, minmax(0, 1fr))`,
  gap: "16px",
  // Below md, a row of 100px thumbnails that scrolls sideways.
  [theme.breakpoints.down("md")]: {
    display: "flex",
    gap: "8px",
    overflowX: "auto",
    "> li": { flex: "0 0 100px" },
  },
}))

const Thumbnail = styled("button", {
  shouldForwardProp: (prop) => prop !== "selected",
})<{ selected: boolean }>(({ theme, selected }) => ({
  position: "relative",
  display: "block",
  width: "100%",
  aspectRatio: "150 / 267",
  padding: 0,
  overflow: "hidden",
  cursor: "pointer",
  borderRadius: "8px",
  border: `2px solid ${selected ? theme.custom.colors.red : "transparent"}`,
  backgroundColor: theme.custom.colors.darkGray1,
  // So an unselected thumbnail's transparent border shows the page, not a rim.
  backgroundClip: "padding-box",
  "&:focus-visible": {
    outline: `2px solid ${theme.custom.colors.red}`,
    outlineOffset: "2px",
  },
}))

const PlayingBadge = styled.span(({ theme }) => ({
  ...theme.typography.subtitle4,
  position: "absolute",
  top: "8px",
  left: "8px",
  zIndex: 1,
  padding: "2px 4px",
  borderRadius: "4px",
  backgroundColor: theme.custom.colors.mitRed,
  color: theme.custom.colors.white,
}))

const duration = (video: VideoResource) =>
  video.video?.duration ? formatDurationClockTime(video.video.duration) : ""

/**
 * A short's description as plain paragraphs of lines, keeping the breaks its
 * markup makes: its "Featuring" and "Topics covered" lines follow the summary.
 */
export const descriptionParagraphs = (html: string): string[][] =>
  html
    .split(/<\/p>|<\/div>/i)
    .map((paragraph) =>
      paragraph
        .split(/<br\s*\/?>/i)
        .map(stripHtmlToPlainText)
        .filter(Boolean),
    )
    .filter((lines) => lines.length > 0)

const Player: React.FC<{
  video: VideoResource
  autoplay: boolean
  onReady: (player: VjsPlayer) => void
}> = ({ video, autoplay, onReady }) => {
  const src = video.video?.streaming_url ?? undefined
  // The stream only: a short without one shows its thumbnail, not YouTube.
  const sources = useMemo(() => resolveVideoSources(src, null, null), [src])
  if (!src) return <ShortImage video={video} sizes="400px" />
  return (
    <VideoJsPlayer
      sources={sources}
      tracks={video.video?.caption_urls}
      poster={video.image?.url}
      autoplay={autoplay}
      controls
      fluid={false}
      playsinline
      ariaLabel={video.title}
      onReady={onReady}
    />
  )
}

/** Less than this share of the player in view pauses it. */
const VISIBLE_TO_PLAY = 0.5

/**
 * Calls onOpen when the resource drawer opens, as a card click does. Its own
 * component, in Suspense like the drawer, because reading the URL's params
 * would otherwise hold up the page around it.
 */
const OnDrawerOpen: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const open = useAppSearchParams().has(RESOURCE_DRAWER_PARAMS.resource)
  const onOpenRef = useRef(onOpen)
  onOpenRef.current = onOpen
  useEffect(() => {
    if (open) onOpenRef.current()
  }, [open])
  return null
}

type ShortsPlayerProps = {
  shorts: VideoResource[]
  isLoading: boolean
}

/**
 * Watch's shorts: the selected short plays on the left, its title, duration
 * and description beside it, and thumbnails of the shorts below those, five
 * at a time.
 */
const ShortsPlayer: React.FC<ShortsPlayerProps> = ({ shorts, isLoading }) => {
  // The selected short's id, not its position, so a refreshed list that
  // gains or reorders shorts keeps the one being watched.
  const [selectedId, setSelectedId] = useState<number | null>(null)
  // Only a short the user picks starts on its own; the first waits for Play.
  const [picked, setPicked] = useState(false)
  const playerRef = useRef<VjsPlayer | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const pause = () => {
    const player = playerRef.current
    if (player && !player.isDisposed()) player.pause()
  }
  const hasShorts = !isLoading && shorts.length > 0
  // Scrolling the player mostly out of view pauses it.
  useEffect(() => {
    const stage = stageRef.current
    if (!hasShorts || !stage || typeof IntersectionObserver === "undefined") {
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < VISIBLE_TO_PLAY) {
          const player = playerRef.current
          if (player && !player.isDisposed()) player.pause()
        }
      },
      { threshold: VISIBLE_TO_PLAY },
    )
    observer.observe(stage)
    return () => observer.disconnect()
  }, [hasShorts])
  if (isLoading) {
    return (
      <Layout>
        <Stage>
          <Skeleton variant="rectangular" width="100%" height="100%" />
        </Stage>
        <Side>
          <Details>
            <Skeleton variant="text" width="60%" height={30} />
            <Skeleton variant="text" width="100%" height={72} />
          </Details>
        </Side>
      </Layout>
    )
  }
  if (shorts.length === 0) return null
  const found = shorts.findIndex((s) => s.id === selectedId)
  // If the selected short has left the list, start over without playing.
  const index = Math.max(found, 0)
  const video = shorts[index]
  const select = (i: number) => {
    const player = playerRef.current
    if (i === index && player && !player.isDisposed()) {
      // Already loaded: its player won't remount, so start it directly.
      player.play()?.catch(() => {})
    }
    setSelectedId(shorts[i].id)
    setPicked(true)
  }
  const pageStart = Math.floor(index / SHORTS_PER_PAGE) * SHORTS_PER_PAGE
  const page = shorts.slice(pageStart, pageStart + SHORTS_PER_PAGE)
  const videoDuration = duration(video)
  const paragraphs = descriptionParagraphs(video.description ?? "")
  return (
    <Layout>
      <Stage ref={stageRef}>
        <Suspense>
          <OnDrawerOpen onOpen={pause} />
        </Suspense>
        <Counter aria-hidden>
          {index + 1} / {shorts.length}
        </Counter>
        {/* A new player per short, so each loads its own source. */}
        <Player
          key={video.id}
          video={video}
          autoplay={picked && found !== -1}
          onReady={(player) => {
            playerRef.current = player
          }}
        />
      </Stage>
      <Side>
        <Details aria-live="polite">
          <Heading>
            <Title>{video.title}</Title>
            {videoDuration && <Duration>{videoDuration}</Duration>}
          </Heading>
          {paragraphs.length > 0 && (
            <Description>
              {paragraphs.map((lines, i) => (
                <p key={i}>
                  {lines.map((line, j) => (
                    <React.Fragment key={j}>
                      {j > 0 && <br />}
                      {line}
                    </React.Fragment>
                  ))}
                </p>
              ))}
            </Description>
          )}
        </Details>
        {shorts.length > 1 && (
          <Others>
            <Nav>
              <NavButton
                variant="bordered"
                size="medium"
                edge="rounded"
                aria-label="Previous short"
                disabled={index === 0}
                onClick={() => select(index - 1)}
              >
                <RiArrowLeftLine aria-hidden />
              </NavButton>
              <NavButton
                variant="primary"
                size="medium"
                edge="rounded"
                aria-label="Next short"
                disabled={index === shorts.length - 1}
                onClick={() => select(index + 1)}
              >
                <RiArrowRightLine aria-hidden />
              </NavButton>
            </Nav>
            <Thumbnails aria-label="Shorts">
              {page.map((short, i) => {
                const position = pageStart + i
                const isSelected = position === index
                return (
                  <li key={short.id}>
                    <Thumbnail
                      type="button"
                      selected={isSelected}
                      aria-current={isSelected ? "true" : undefined}
                      aria-label={`Play ${short.title}`}
                      onClick={() => select(position)}
                    >
                      <ShortImage video={short} sizes="150px" />
                      {isSelected && (
                        <PlayingBadge aria-hidden>Playing</PlayingBadge>
                      )}
                    </Thumbnail>
                  </li>
                )
              })}
            </Thumbnails>
          </Others>
        )}
      </Side>
    </Layout>
  )
}

export default ShortsPlayer
