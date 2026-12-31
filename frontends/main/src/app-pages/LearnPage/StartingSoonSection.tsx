import React from "react"
import { useQuery } from "@tanstack/react-query"
import { Container, styled } from "ol-components"
import { RiCalendarLine } from "@remixicon/react"
import { LocalDate, NoSSR, calendarDaysUntil } from "ol-utilities"
import type { LearningResource } from "api"
import { learningResourceQueries } from "api/hooks/learningResources"
import CtaLink from "@/page-components/CtaLink/CtaLink"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import SectionTitle from "./SectionTitle"
import { courseFactsLine } from "./courseFacts"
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

const CalendarIcon = styled(RiCalendarLine)(({ theme }) => ({
  width: "20px",
  height: "20px",
  color: theme.custom.colors.silverGrayDark,
}))

const CountdownValue = styled.span(({ theme }) => ({
  ...theme.typography.h3,
  color: theme.custom.colors.darkGray2,
}))

const CountdownDate = styled.span(({ theme }) => ({
  ...theme.typography.subtitle2,
  color: theme.custom.colors.red,
}))

const DOT = 22
const DOT_TOP = 40
const DOT_GAP = 20

/**
 * The courses on a timeline: a 2px rule down their left, from the first dot
 * to the list's end, with a dot beside each card. The first, the soonest, has
 * a filled centre.
 */
const List = styled.ul(({ theme }) => ({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  margin: 0,
  padding: `0 0 0 ${DOT + DOT_GAP}px`,
  listStyle: "none",
  "&::before": {
    content: '""',
    position: "absolute",
    left: `${(DOT - 2) / 2}px`,
    top: `${DOT_TOP}px`,
    bottom: 0,
    width: "2px",
    backgroundColor: theme.custom.colors.lightGray2,
  },
  "> li": {
    position: "relative",
  },
  "> li::before": {
    content: '""',
    position: "absolute",
    left: `-${DOT + DOT_GAP}px`,
    top: `${DOT_TOP}px`,
    width: `${DOT}px`,
    height: `${DOT}px`,
    boxSizing: "border-box",
    borderRadius: "50%",
    border: `1px solid ${theme.custom.colors.silverGrayLight}`,
    backgroundColor: theme.custom.colors.lightGray1,
  },
  "> li:first-of-type::after": {
    content: '""',
    position: "absolute",
    left: `-${DOT + DOT_GAP - 6}px`,
    top: `${DOT_TOP + 6}px`,
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: theme.custom.colors.silverGrayLight,
  },
}))

/**
 * The course's facts as the card's details: one line of text, so it wraps
 * like text rather than item by item. None for no facts, so the card keeps
 * its own details.
 */
const factsDetail = (course: LearningResource) => {
  const line = courseFactsLine(course)
  return line ? [{ label: "Details", value: line }] : undefined
}

/** "Today", "1 Day", "7 Days": the days until a course starts. */
export const daysLeft = (date: string) => {
  const days = calendarDaysUntil(date) ?? 0
  if (days <= 0) return "Today"
  return `${days} ${days === 1 ? "Day" : "Days"}`
}

/**
 * The courses with a start date still ahead of `asOf`, soonest first. The
 * search sorts them; this drops those whose date had passed by then, and
 * those with no date at all.
 */
export const upcomingCourses = (
  resources: LearningResource[] = [],
  asOf: number,
): UpcomingCourse[] =>
  resources
    .filter(
      (r): r is UpcomingCourse =>
        !!r.next_start_date && new Date(r.next_start_date).getTime() > asOf,
    )
    .slice(0, STARTING_SOON_COUNT)

/**
 * "Starting Soon": free courses whose next run starts soonest. The first sits
 * beside a countdown to its start; the rest are listed with their dates.
 * Hidden when no free course has a start date ahead.
 */
const StartingSoonSection: React.FC = () => {
  const { data, dataUpdatedAt } = useQuery(
    learningResourceQueries.search(STARTING_SOON_PARAMS),
  )
  /**
   * As of when the results were fetched, not now: the server's prefetch
   * hands its time to the browser with the data, so both render the same
   * list even when a start time passes in between. A refetch moves it on.
   */
  const [next, ...rest] = upcomingCourses(data?.results, dataUpdatedAt)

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
                <CalendarIcon aria-hidden />
                {/* Days from today where the visitor is, so only in the browser. */}
                <NoSSR>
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
                details={factsDetail(next)}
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
                  subtitle={courseFactsLine(course) || undefined}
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
