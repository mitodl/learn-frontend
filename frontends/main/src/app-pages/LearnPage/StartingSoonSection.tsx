import React from "react"
import { useQuery } from "@tanstack/react-query"
import { Container, styled } from "ol-components"
import { LocalDate, NoSSR, calendarDaysUntil, isInPast } from "ol-utilities"
import type { LearningResource } from "api"
import { learningResourceQueries } from "api/hooks/learningResources"
import CtaLink from "@/page-components/CtaLink/CtaLink"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import SectionTitle from "./SectionTitle"
import { UPCOMING_COURSES } from "./links"
import { STARTING_SOON_COUNT, STARTING_SOON_PARAMS } from "./queryParams"

type UpcomingCourse = LearningResource & { next_start_date: string }

const Band = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.lightGray1,
  padding: "80px 0",
  [theme.breakpoints.down("sm")]: {
    padding: "32px 0",
  },
}))

const Columns = styled(Container)(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
  gap: "56px",
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "32px",
  },
}))

const Intro = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "32px",
  paddingTop: "32px",
  [theme.breakpoints.down("md")]: {
    paddingTop: 0,
    gap: "24px",
  },
}))

const Heading = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "12px",
})

const Description = styled.p(({ theme }) => ({
  ...theme.typography.body1,
  color: theme.custom.colors.darkGray2,
  margin: 0,
}))

const Next = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  width: "100%",
  paddingTop: "8px",
  [theme.breakpoints.down("md")]: {
    paddingTop: 0,
  },
}))

const NextLabel = styled.h3(({ theme }) => ({
  ...theme.typography.subtitle3,
  color: theme.custom.colors.silverGrayDark,
  textTransform: "uppercase",
  margin: 0,
}))

const NextRow = styled.div(({ theme }) => ({
  display: "flex",
  alignItems: "flex-start",
  gap: "24px",
  "> :last-child": {
    flex: "0 1 310px",
    minWidth: 0,
  },
  [theme.breakpoints.down("sm")]: {
    flexDirection: "column",
    gap: "16px",
    "> :last-child": {
      flexBasis: "auto",
      width: "100%",
    },
  },
}))

const Countdown = styled.div(({ theme }) => ({
  flexShrink: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  width: "160px",
  height: "160px",
  padding: "24px",
  boxSizing: "border-box",
  border: `1px solid ${theme.custom.colors.silverGrayLight}`,
  borderRadius: "8px",
  textAlign: "center",
  [theme.breakpoints.down("sm")]: {
    width: "100%",
    height: "auto",
  },
}))

const CountdownLabel = styled.span(({ theme }) => ({
  ...theme.typography.subtitle2,
  color: theme.custom.colors.red,
}))

const CountdownValue = styled.span(({ theme }) => ({
  ...theme.typography.h3,
  color: theme.custom.colors.darkGray2,
}))

const CountdownDate = styled.span(({ theme }) => ({
  ...theme.typography.subtitle2,
  color: theme.custom.colors.darkGray2,
}))

const List = styled.ul({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  margin: 0,
  padding: 0,
  listStyle: "none",
})

/** "Today", "1 Day", "7 Days": the days until a course starts. */
export const daysLeft = (date: string) => {
  const days = calendarDaysUntil(date) ?? 0
  if (days <= 0) return "Today"
  return `${days} ${days === 1 ? "Day" : "Days"}`
}

/**
 * The courses with a start date still ahead, soonest first. The search sorts
 * them; this drops those whose date passed since the index was last updated,
 * and those with no date at all.
 */
export const upcomingCourses = (
  resources: LearningResource[] = [],
): UpcomingCourse[] =>
  resources
    .filter(
      (r): r is UpcomingCourse =>
        !!r.next_start_date && isInPast(r.next_start_date) === false,
    )
    .slice(0, STARTING_SOON_COUNT)

/**
 * "Starting Soon": free courses whose next run starts soonest. The first sits
 * beside a countdown to its start; the rest are listed with their dates.
 * Hidden when no free course has a start date ahead.
 */
const StartingSoonSection: React.FC = () => {
  const { data } = useQuery(
    learningResourceQueries.search(STARTING_SOON_PARAMS),
  )
  const [next, ...rest] = upcomingCourses(data?.results)

  if (!next) return null

  return (
    <Band>
      <Columns>
        <Intro>
          <Heading>
            <SectionTitle>Starting Soon</SectionTitle>
            <Description>
              Scheduled online courses with a start date. Enroll before they
              begin.
            </Description>
          </Heading>
          <CtaLink href={UPCOMING_COURSES}>All upcoming courses</CtaLink>
          <Next>
            <NextLabel>Next course starts in</NextLabel>
            <NextRow>
              <Countdown>
                {/* Days from today where the visitor is, so only in the browser. */}
                <NoSSR>
                  <CountdownLabel>Course starts in</CountdownLabel>
                  <CountdownValue>
                    {daysLeft(next.next_start_date)}
                  </CountdownValue>
                </NoSSR>
                <CountdownDate>
                  <LocalDate date={next.next_start_date} format="MMM D" />
                </CountdownDate>
              </Countdown>
              <ResourceSummaryCard
                resource={next}
                layout="medium"
                frame="box"
                detailsStyle="inline"
                headingLevel={4}
              />
            </NextRow>
          </Next>
        </Intro>
        {rest.length > 0 && (
          <List aria-label="More courses starting soon">
            {rest.map((course) => (
              <li key={course.id}>
                <ResourceSummaryCard
                  resource={course}
                  layout="row-compact"
                  frame="box"
                  visual={{ kind: "date", date: course.next_start_date }}
                  hide={["details"]}
                  headingLevel={3}
                />
              </li>
            ))}
          </List>
        )}
      </Columns>
    </Band>
  )
}

export default StartingSoonSection
