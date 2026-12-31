"use client"

import React from "react"
import { Container, Skeleton, styled } from "ol-components"
import type { LearningResource } from "api"
import { useFeaturedLists } from "api/hooks/featuredLists"
import { useLearningResourcesBulkList } from "api/hooks/learningResources"
import { getLearningResourcePrices } from "ol-utilities"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import {
  PRICE_COMPARISON_LISTS_PARAMS,
  PRICE_COMPARISON_SLUG,
} from "./queryParams"

/**
 * What the two courses teach, how long they take, what they lead to and who
 * they suit. No course record holds this, so it is written here, in the
 * slot's order: the academic course first, then the professional one. An
 * editor who changes the slot's courses changes this text too.
 */
const COMPARISON = [
  {
    eyebrow: "ACADEMIC",
    rows: [
      [
        "You learn",
        "How it works: machine learning from linear models to deep learning, through hands-on Python projects",
      ],
      ["Time", "15 weeks, on a course schedule"],
      [
        "You earn",
        "A certificate that counts toward the MicroMasters® credential in Statistics and Data Science",
      ],
      ["Best if", "You want the foundations, or a path toward graduate study"],
    ],
  },
  {
    eyebrow: "PROFESSIONAL",
    rows: [
      [
        "You learn",
        "How to use it at work: machine learning applied to business problems",
      ],
      ["Time", "6 weeks, 6–8 hours a week, alongside a job"],
      [
        "You earn",
        "A professional certificate with 2.0 continuing education credits",
      ],
      ["Best if", "You need to apply it in your role now"],
    ],
  },
] as const

const Section = styled.section({ padding: "96px 0" })

const Inner = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "56px",
})

const Header = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "12px",
})

const Rule = styled.span(({ theme }) => ({
  display: "block",
  width: "52px",
  height: "2px",
  backgroundColor: theme.custom.colors.red,
}))

const Title = styled.h2(({ theme }) => ({
  ...theme.typography.h2,
  color: theme.custom.colors.black,
  margin: 0,
}))

const Subtitle = styled.p(({ theme }) => ({
  ...theme.typography.h5,
  color: theme.custom.colors.silverGrayDark,
  margin: 0,
}))

const Cards = styled.div(({ theme }) => ({
  display: "flex",
  gap: "40px",
  [theme.breakpoints.down("md")]: { flexDirection: "column", gap: "24px" },
}))

const notDark = { shouldForwardProp: (prop: string) => prop !== "dark" }

const Card = styled(
  "div",
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  flex: "1 0 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "32px",
  padding: "40px",
  borderRadius: "8px",
  border: `1px solid ${
    dark ? theme.custom.colors.lightGray2 : theme.custom.colors.silverGrayLight
  }`,
  backgroundColor: dark
    ? theme.custom.colors.darkGray2
    : theme.custom.colors.white,
  color: dark ? theme.custom.colors.white : theme.custom.colors.darkGray2,
  [theme.breakpoints.down("sm")]: { padding: "24px" },
}))

const CardTop = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "32px",
})

const Eyebrow = styled(
  "p",
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  ...theme.typography.subtitle3,
  fontWeight: theme.typography.fontWeightBold,
  color: dark ? theme.custom.colors.silverGrayLight : theme.custom.colors.red,
  margin: 0,
}))

const PriceRow = styled.div(({ theme }) => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px 32px",
  ...theme.typography.subtitle1,
}))

const Price = styled.span(({ theme }) => ({
  ...theme.typography.h1,
}))

const Rows = styled(
  "dl",
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  display: "grid",
  gridTemplateColumns: "61px 1fr",
  gap: "24px",
  margin: 0,
  paddingTop: "32px",
  borderTop: `1px solid ${
    dark ? theme.custom.colors.darkGray1 : theme.custom.colors.lightGray2
  }`,
  dt: {
    ...theme.typography.body2,
    color: dark
      ? theme.custom.colors.silverGrayLight
      : theme.custom.colors.silverGrayDark,
  },
  dd: {
    ...theme.typography.body2,
    lineHeight: theme.typography.pxToRem(22),
    margin: 0,
  },
}))

const Summary = styled.p(({ theme }) => ({
  ...theme.typography.subtitle1,
  color: theme.custom.colors.silverGrayDark,
  borderLeft: `2px solid ${theme.custom.colors.red}`,
  padding: "4px 0 4px 16px",
  margin: 0,
  strong: {
    fontWeight: "inherit",
    color: theme.custom.colors.darkGray2,
  },
}))

/**
 * "$3,850": the certificate's price where the course is free to audit, with
 * thousands separators as in the design (the shared formatter has none).
 */
const priceOf = (resource: LearningResource) => {
  const prices = getLearningResourcePrices(resource)
  const display = resource.free
    ? prices.certificate.display
    : prices.course.display
  return display?.replace(/\d{4,}/g, (digits) =>
    Number(digits).toLocaleString("en-US"),
  )
}

const ComparisonCard: React.FC<{
  index: 0 | 1
  resource?: LearningResource
  isLoading: boolean
}> = ({ index, resource, isLoading }) => {
  const dark = index === 1
  const { eyebrow, rows } = COMPARISON[index]
  return (
    <Card dark={dark}>
      <CardTop>
        <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
        <ResourceSummaryCard
          layout="row-compact"
          frame="none"
          surface={dark ? "dark" : "light"}
          headingLevel={3}
          resource={resource}
          isLoading={isLoading}
          hide={["price", "details", "actions"]}
        />
        {isLoading ? (
          <Skeleton variant="text" width="60%" height={60} />
        ) : resource ? (
          <PriceRow>
            <Price>{priceOf(resource)}</Price>
            <span>
              {resource.free ? "Free audit available" : "No free audit"}
            </span>
            {resource.certification ? <span>Certificate track</span> : null}
          </PriceRow>
        ) : null}
      </CardTop>
      <Rows dark={dark}>
        {rows.map(([term, detail]) => (
          <React.Fragment key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </React.Fragment>
        ))}
      </Rows>
    </Card>
  )
}

/**
 * An academic course beside a professional one on the same subject, to show
 * why their prices differ. The courses are the first two of the
 * earn-price-comparison slot's path; without both, the section hides.
 */
const PriceComparisonSection: React.FC = () => {
  // The route prefetches both queries.
  const lists = useFeaturedLists(PRICE_COMPARISON_LISTS_PARAMS)
  const ids =
    lists.data?.results
      .find((list) => list.slug === PRICE_COMPARISON_SLUG)
      ?.resource_ids.slice(0, 2) ?? []
  const resources = useLearningResourcesBulkList(ids)
  const isLoading = lists.isLoading || (ids.length > 0 && resources.isLoading)
  const byId = new Map(resources.data?.map((r) => [r.id, r]))
  const [academic, professional] = ids.map((id) => byId.get(id))

  if (!isLoading && (!academic || !professional)) return null

  return (
    <Section aria-labelledby="price-comparison-title">
      <Container>
        <Inner>
          <Header>
            <Rule aria-hidden />
            <Title id="price-comparison-title">
              Why the price is different
            </Title>
            {academic && professional ? (
              <Subtitle>
                Why {priceOf(professional)} when there’s a {priceOf(academic)}{" "}
                course on machine learning?
              </Subtitle>
            ) : null}
          </Header>
          <Cards>
            <ComparisonCard
              index={0}
              resource={academic}
              isLoading={isLoading}
            />
            <ComparisonCard
              index={1}
              resource={professional}
              isLoading={isLoading}
            />
          </Cards>
          <Summary>
            In short:{" "}
            <strong>
              Professional courses cost more for less time, built around your
              job. Most offerings follow this pattern, but not all.
            </strong>
          </Summary>
        </Inner>
      </Container>
    </Section>
  )
}

export default PriceComparisonSection
