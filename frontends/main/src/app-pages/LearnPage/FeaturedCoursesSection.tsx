import React from "react"
import { Container, styled } from "ol-components"
import type { LearningResource } from "api"
import { useFeaturedLists } from "api/hooks/featuredLists"
import { useLearningResourcesBulkList } from "api/hooks/learningResources"
import CtaLink from "@/page-components/CtaLink/CtaLink"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import SectionTitle from "./SectionTitle"
import { FREE_COURSES } from "./links"
import { LEARN_LISTS_PARAMS, featuredCourseIds } from "./queryParams"

const Band = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.white,
  padding: "80px 0",
  [theme.breakpoints.down("sm")]: {
    padding: "32px 0",
  },
}))

const Inner = styled(Container)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "56px",
  [theme.breakpoints.down("sm")]: {
    gap: "24px",
  },
}))

const Header = styled.div(({ theme }) => ({
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "space-between",
  gap: "12px",
  [theme.breakpoints.down("sm")]: {
    flexDirection: "column",
    alignItems: "flex-start",
  },
}))

const Cards = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "32px",
})

/** The large card beside two medium ones, as Figma's 680 : 572. */
const Top = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "minmax(0, 680fr) minmax(0, 572fr)",
  gap: "24px",
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
  },
}))

const Side = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "20px",
})

const Row = styled.ul(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: "20px",
  margin: 0,
  padding: 0,
  listStyle: "none",
  // Cards in a row match the tallest, whose title wraps.
  "& > li > *": { height: "100%" },
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  [theme.breakpoints.down("sm")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
  },
}))

/**
 * "Featured Courses": the courses an editor put in the `learn` slot, in the
 * slot's order. The first is large, the next two sit beside it, and up to
 * four more run along the bottom. Hidden while the slot is empty.
 */
const FeaturedCoursesSection: React.FC = () => {
  // The route prefetches both queries.
  const lists = useFeaturedLists(LEARN_LISTS_PARAMS)
  const ids = featuredCourseIds(lists.data?.results)
  const resources = useLearningResourcesBulkList(ids)

  const byId = new Map(resources.data?.map((r) => [r.id, r]))
  const courses = ids
    .map((id) => byId.get(id))
    .filter((r): r is LearningResource => r !== undefined)
  const [first, ...rest] = courses
  const side = rest.slice(0, 2)
  const bottom = rest.slice(2)

  if (!first) return null

  return (
    <Band>
      <Inner>
        <Header>
          <SectionTitle>Featured Courses</SectionTitle>
          <CtaLink href={FREE_COURSES}>Browse all courses</CtaLink>
        </Header>
        <Cards>
          <Top>
            <ResourceSummaryCard
              resource={first}
              layout="large"
              frame="box"
              headingLevel={3}
            />
            {side.length > 0 && (
              <Side>
                {side.map((course) => (
                  <ResourceSummaryCard
                    key={course.id}
                    resource={course}
                    layout="medium"
                    frame="box"
                    headingLevel={3}
                  />
                ))}
              </Side>
            )}
          </Top>
          {bottom.length > 0 && (
            <Row>
              {bottom.map((course) => (
                <li key={course.id}>
                  <ResourceSummaryCard
                    resource={course}
                    layout="row-compact"
                    frame="box"
                    headingLevel={3}
                  />
                </li>
              ))}
            </Row>
          )}
        </Cards>
      </Inner>
    </Band>
  )
}

export default FeaturedCoursesSection
