"use client"

import React from "react"
import { Container, styled } from "ol-components"
import { VisuallyHidden } from "@mitodl/smoot-design"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import EpisodeList from "./EpisodeList"
import useExploreResources from "./useExploreResources"

const Section = styled.section(({ theme }) => ({
  padding: "40px 0 80px",
  [theme.breakpoints.down("md")]: {
    padding: "32px 0 48px",
  },
  [theme.breakpoints.down("sm")]: {
    paddingBottom: "64px",
  },
}))

/**
 * A large video beside a reading and three episodes, as Figma's 680 : 540.
 * Without a video, the reading and episodes take the full width.
 */
const Columns = styled("div", {
  shouldForwardProp: (prop) => prop !== "withVideo",
})<{ withVideo: boolean }>(({ theme, withVideo }) => ({
  display: "grid",
  gridTemplateColumns: withVideo
    ? "minmax(0, 680fr) minmax(0, 540fr)"
    : "minmax(0, 1fr)",
  gap: "56px",
  alignItems: "start",
  [theme.breakpoints.down("lg")]: {
    gap: "24px",
  },
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
  },
}))

const Side = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "36px",
  minWidth: 0,
})

/**
 * A video, a reading and podcast episodes, at the top of the page, just
 * below the banner: the Featured slot's, or else the newest. Hidden when it has none of them, like the other
 * sections.
 */
const FeaturedSection: React.FC = () => {
  const { featured } = useExploreResources()
  const withVideo = featured.videoLoading || featured.video !== undefined
  const loading =
    featured.videoLoading || featured.readingLoading || featured.episodesLoading
  if (
    !loading &&
    !featured.video &&
    !featured.reading &&
    featured.episodes.length === 0
  ) {
    return null
  }
  return (
    <Section aria-labelledby="explore-featured-title">
      <Container>
        <VisuallyHidden as="h2" id="explore-featured-title">
          Featured
        </VisuallyHidden>
        <Columns withVideo={withVideo}>
          {withVideo && (
            <ResourceSummaryCard
              resource={featured.video}
              isLoading={featured.videoLoading}
              layout="large"
              headingLevel={3}
              hide={["price"]}
            />
          )}
          <Side>
            <ResourceSummaryCard
              resource={featured.reading}
              isLoading={featured.readingLoading}
              layout="medium"
              headingLevel={3}
              hide={["price"]}
            />
            {/* An empty box list would still draw its outline. */}
            {(featured.episodesLoading || featured.episodes.length > 0) && (
              <EpisodeList
                episodes={featured.episodes}
                isLoading={featured.episodesLoading}
                count={3}
                variant="box"
              />
            )}
          </Side>
        </Columns>
      </Container>
    </Section>
  )
}

export default FeaturedSection
