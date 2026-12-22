import React from "react"
import { styled } from "ol-components"
import LearnerStories, {
  LearnerStoriesSkeleton,
  useFeaturedStories,
} from "@/page-components/LearnerStories/LearnerStories"
import { Section, SectionInner, SectionTitle } from "./SectionLayout"

const Band = styled(Section)(({ theme }) => ({
  [theme.breakpoints.up("md")]: {
    paddingTop: "64px",
    paddingBottom: "64px",
  },
}))

const Inner = styled(SectionInner)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "40px",
  [theme.breakpoints.down("sm")]: {
    gap: "24px",
  },
}))

const Header = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  color: theme.custom.colors.darkGray2,
}))

const Description = styled.p(({ theme }) => ({
  ...theme.typography.body1,
  fontSize: theme.typography.pxToRem(18),
  lineHeight: theme.typography.pxToRem(26),
  margin: 0,
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.body1Loose,
  },
}))

const TestimonialSection: React.FC = () => {
  // The route prefetches the stories on the server, so the page normally
  // renders with them (or without the section) and the placeholder below
  // only shows if that prefetch failed.
  const { attestations, isLoading } = useFeaturedStories()

  // Nothing to feature: leave the section out rather than show an empty card.
  if (!isLoading && attestations.length === 0) return null

  return (
    <Band shade="gray">
      <Inner>
        <Header>
          <SectionTitle>The impact of open education</SectionTitle>
          <Description>
            See how access to MIT learning experiences is making a difference in
            people's lives and careers.
          </Description>
        </Header>
        {attestations.length ? (
          <LearnerStories attestations={attestations} />
        ) : (
          <LearnerStoriesSkeleton />
        )}
      </Inner>
    </Band>
  )
}

export default TestimonialSection
