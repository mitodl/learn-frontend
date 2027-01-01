"use client"

import React from "react"
import { Container, styled } from "ol-components"
import { SEARCH_VIDEOS } from "@/common/urls"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import SectionHeader from "./SectionHeader"
import useExploreResources from "./useExploreResources"
import ShortsPlayer from "./ShortsPlayer"
import { VIDEO_SLICES } from "./queryParams"

const Section = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.lightGray1,
  padding: "96px 0",
  [theme.breakpoints.down("md")]: {
    padding: "48px 0",
  },
  // The mobile design's 40px above and below each section.
  [theme.breakpoints.down("sm")]: {
    padding: "40px 0",
  },
}))

const Cards = styled.ul(({ theme }) => ({
  listStyle: "none",
  margin: "24px 0 0",
  padding: 0,
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: "24px",
  // Cards in a row stretch to the tallest, so their details line up.
  "> li > *": { height: "100%" },
  [theme.breakpoints.down("lg")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  // On phones, a row of 238px cards that scrolls sideways to the screen's
  // edge, as in the mobile design.
  [theme.breakpoints.down("sm")]: {
    display: "flex",
    overflowX: "auto",
    marginRight: "-16px",
    paddingRight: "16px",
    "> li": { flex: "0 0 238px" },
  },
}))

const WATCH_COUNT = VIDEO_SLICES.watch[1] - VIDEO_SLICES.watch[0]

/**
 * "Watch": four videos after the featured one, then the shorts player. The
 * section hides only when it has neither.
 */
const WatchSection: React.FC = () => {
  const { watch, watchLoading, shorts, shortsLoading } = useExploreResources()
  const hasCards = watchLoading || watch.length > 0
  const hasShorts = shortsLoading || shorts.length > 0
  if (!hasCards && !hasShorts) return null
  return (
    <Section aria-labelledby="explore-watch-title">
      <Container>
        <SectionHeader
          id="explore-watch-title"
          title="Watch"
          subtitle="Lectures, demonstrations, and short videos from MIT."
          cta={{ label: "Browse videos", href: SEARCH_VIDEOS }}
        />
        {hasCards && (
          <Cards>
            {(watchLoading ? Array(WATCH_COUNT).fill(null) : watch).map(
              (resource, i) => (
                <li key={resource?.id ?? i}>
                  <ResourceSummaryCard
                    resource={resource}
                    isLoading={watchLoading}
                    layout="medium"
                    headingLevel={3}
                    hide={["price", "details"]}
                  />
                </li>
              ),
            )}
          </Cards>
        )}
        <ShortsPlayer shorts={shorts} isLoading={shortsLoading} />
      </Container>
    </Section>
  )
}

export default WatchSection
