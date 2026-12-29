import React from "react"
import Image from "next/image"
import { Container, styled } from "ol-components"
import { ButtonLink } from "@mitodl/smoot-design"
import { RiArrowRightLine } from "@remixicon/react"
import { pluralize } from "ol-utilities"
import type { LearningResource } from "api"
import { useFeaturedLists } from "api/hooks/featuredLists"
import { useLearningResourcesBulkList } from "api/hooks/learningResources"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import { courseNumber } from "./courseFacts"
import { RECOMMENDED_PATH_URL } from "./links"
import {
  LEARN_LISTS_PARAMS,
  RECOMMENDED_PATH_SLUG,
  recommendedPathIds,
} from "./queryParams"

/**
 * shortcut: the Figma's photo, which Bilal approved until he sends a cleared
 * MIT image. The same image for every path; editors can't choose one.
 */
const PATH_IMAGE = "/images/learn/recommended-path.png"

const Band = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.darkGray2,
  color: theme.custom.colors.white,
}))

const Inner = styled(Container)(({ theme }) => ({
  display: "flex",
  alignItems: "stretch",
  gap: "56px",
  [theme.breakpoints.down("md")]: {
    gap: 0,
  },
}))

/** The full height of the section, beside the text. */
const Photo = styled.div(({ theme }) => ({
  position: "relative",
  flex: "0 0 304px",
  [theme.breakpoints.down("md")]: {
    display: "none",
  },
}))

const Content = styled.div(({ theme }) => ({
  flex: 1,
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  gap: "72px",
  padding: "56px 0",
  [theme.breakpoints.down("lg")]: {
    gap: "40px",
  },
  [theme.breakpoints.down("md")]: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: "32px",
    padding: "48px 0",
  },
  [theme.breakpoints.down("sm")]: {
    padding: "32px 0",
  },
}))

const Text = styled.div(({ theme }) => ({
  flex: "0 0 348px",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "16px",
  [theme.breakpoints.down("md")]: {
    flexBasis: "auto",
  },
}))

const Label = styled.p(({ theme }) => ({
  ...theme.typography.subtitle3,
  textTransform: "uppercase",
  margin: 0,
}))

const Title = styled.h2(({ theme }) => ({
  ...theme.typography.h2,
  margin: 0,
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.h3,
  },
}))

const Description = styled.p(({ theme }) => ({
  ...theme.typography.body1,
  lineHeight: "26px",
  color: theme.custom.colors.silverGrayLight,
  margin: 0,
}))

const Summary = styled.p(({ theme }) => ({
  ...theme.typography.body1,
  color: theme.custom.colors.silverGrayLight,
  margin: 0,
  whiteSpace: "pre-wrap",
}))

const PathButton = styled(ButtonLink)({
  marginTop: "24px",
})

const Steps = styled.ol({
  flex: 1,
  minWidth: 0,
  margin: 0,
  padding: 0,
  listStyle: "none",
})

const Step = styled.li({
  display: "flex",
  alignItems: "center",
  gap: "24px",
  // A rule between steps, not after the last.
  "&:last-of-type .MitSummaryCard": {
    borderBottom: "none",
  },
})

const StepCard = styled(ResourceSummaryCard)(({ theme }) => ({
  flex: 1,
  minWidth: 0,
  borderBottom: `1px solid ${theme.custom.colors.darkGray1}`,
}))

const StepNumber = styled.span(({ theme }) => ({
  ...theme.typography.subtitle1,
  flex: "0 0 24px",
  color: theme.custom.colors.silverGray,
}))

/**
 * "5 courses  /  Self-study": self-study when every course is on OCW. The
 * count is the whole path's, which can be longer than the steps listed.
 */
const pathSummary = (total: number, courses: LearningResource[]) => {
  const allCourses = courses.every((r) => r.resource_type === "course")
  const count = `${total} ${pluralize(allCourses ? "course" : "item", total)}`
  const selfStudy = courses.every((r) => r.platform?.code === "ocw")
  return selfStudy ? `${count}  /  Self-study` : count
}

/**
 * "Recommended Path": the learning path an editor put in the
 * `learn-recommended-path` slot, its title and description beside its
 * courses in order. Hidden while the slot is empty.
 */
const RecommendedPathSection: React.FC = () => {
  // The route prefetches both queries.
  const lists = useFeaturedLists(LEARN_LISTS_PARAMS)
  const path = lists.data?.results.find(
    (list) => list.slug === RECOMMENDED_PATH_SLUG,
  )
  const ids = recommendedPathIds(lists.data?.results)
  const resources = useLearningResourcesBulkList(ids)

  const byId = new Map(resources.data?.map((r) => [r.id, r]))
  const courses = ids
    .map((id) => byId.get(id))
    .filter((r): r is LearningResource => r !== undefined)

  if (!path || courses.length === 0) return null

  return (
    <Band>
      <Inner>
        <Photo>
          <Image
            src={PATH_IMAGE}
            alt=""
            fill
            sizes="304px"
            style={{ objectFit: "cover" }}
          />
        </Photo>
        <Content>
          <Text>
            <Label>Recommended path</Label>
            <Title>{path.title}</Title>
            {path.description && <Description>{path.description}</Description>}
            <Summary>{pathSummary(path.resource_ids.length, courses)}</Summary>
            {RECOMMENDED_PATH_URL && (
              <PathButton
                href={RECOMMENDED_PATH_URL}
                size="large"
                endIcon={<RiArrowRightLine aria-hidden />}
              >
                View learning path
              </PathButton>
            )}
          </Text>
          <Steps aria-label={`${path.title} courses`}>
            {courses.map((course, i) => (
              <Step key={course.id}>
                <StepNumber aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </StepNumber>
                <StepCard
                  resource={course}
                  layout="row-compact"
                  frame="none"
                  surface="dark"
                  hide={["eyebrow", "details", "price", "actions"]}
                  subtitle={courseNumber(course)}
                  headingLevel={3}
                />
              </Step>
            ))}
          </Steps>
        </Content>
      </Inner>
    </Band>
  )
}

export default RecommendedPathSection
