import React from "react"
import { Container, styled } from "ol-components"
import LearnerStories, {
  LearnerStoriesSkeleton,
  useFeaturedStories,
} from "@/page-components/LearnerStories/LearnerStories"
import SectionTitle from "./SectionTitle"

const Band = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.lightGray1,
  padding: "96px 0",
  [theme.breakpoints.down("sm")]: {
    padding: "32px 0",
  },
}))

/** The design's title here is Dark Gray 2, under a 68px rule. */
const Title = styled(SectionTitle)(({ theme }) => ({
  color: theme.custom.colors.darkGray2,
  "&::before": {
    width: "68px",
  },
}))

/** "From Our Community": learner stories, with the title beside the photo. */
const CommunitySection: React.FC = () => {
  // The route prefetches the stories, so the placeholder below only shows if
  // that prefetch failed.
  const { attestations, isLoading } = useFeaturedStories()

  // Nothing to feature: leave the section out rather than show an empty card.
  if (!isLoading && attestations.length === 0) return null

  const title = <Title>From Our Community</Title>
  return (
    <Band>
      <Container>
        {attestations.length ? (
          <LearnerStories attestations={attestations} heading={title} />
        ) : (
          <>
            {title}
            <LearnerStoriesSkeleton />
          </>
        )}
      </Container>
    </Band>
  )
}

export default CommunitySection
