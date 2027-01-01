"use client"

import React from "react"
import { Container, styled } from "ol-components"
import type { LearningResource } from "api"
import { ResourceSummaryCard } from "@/page-components/SummaryCard/ResourceSummaryCard"
import SectionHeader from "./SectionHeader"
import useExploreResources from "./useExploreResources"
import { TIME_ITEMS_SHOWN } from "./queryParams"

const Section = styled.section(({ theme }) => ({
  padding: "96px 0",
  backgroundColor: theme.custom.colors.lightGray1,
  [theme.breakpoints.down("md")]: {
    padding: "48px 0",
  },
  // The mobile design's 40px above and below each section.
  [theme.breakpoints.down("sm")]: {
    padding: "40px 0",
  },
}))

/** On phones, the design's smaller title: h4, not h3. */
const Header = styled(SectionHeader)(({ theme }) => ({
  [theme.breakpoints.down("sm")]: {
    h2: { ...theme.typography.h4 },
  },
}))

/** Four columns, two below md, one on phones. */
const Columns = styled.ul(({ theme }) => ({
  listStyle: "none",
  margin: "24px 0 0",
  padding: 0,
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: "16px",
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  [theme.breakpoints.down("sm")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
  },
}))

/** A white card per column. */
const Column = styled.li(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  padding: "24px",
  backgroundColor: theme.custom.colors.white,
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderRadius: "8px",
  boxShadow: "0 4px 12px rgb(33 35 38 / 5%)",
  [theme.breakpoints.down("sm")]: {
    padding: "16px",
  },
}))

const ColumnTitle = styled.h3(({ theme }) => ({
  ...theme.typography.h4,
  color: theme.custom.colors.darkGray2,
  margin: 0,
}))

/**
 * The column's items, a rule between them. Each card brings its own 16px
 * above and below; the last stops 8px short, as in the design.
 */
const Items = styled.ul(({ theme }) => ({
  listStyle: "none",
  margin: 0,
  padding: 0,
  "> li": {
    borderBottom: `1px solid ${theme.custom.colors.lightGray2}`,
  },
  "> li:last-of-type": {
    marginBottom: "-8px",
    borderBottom: "none",
  },
}))

type TimeKey = "twoMinutes" | "twentyMinutes" | "hour" | "weekend"

/** The columns, in order, and their titles. */
const COLUMNS: { key: TimeKey; title: string }[] = [
  { key: "twoMinutes", title: "2 minutes" },
  { key: "twentyMinutes", title: "20 minutes" },
  { key: "hour", title: "An hour" },
  { key: "weekend", title: "A weekend" },
]

/**
 * "How much time do you have?": for each length of time, the first items of
 * the learning path an editor chose for its slot. A column whose slot is
 * empty is left out, and the section with it when every slot is.
 */
const TimeSection: React.FC = () => {
  const { time, timeLoading } = useExploreResources()
  const columns = COLUMNS.filter(
    ({ key }) => timeLoading || time[key].length > 0,
  )
  if (columns.length === 0) return null
  return (
    <Section aria-labelledby="explore-time-title">
      <Container>
        <Header id="explore-time-title" title="How much time do you have?" />
        <Columns>
          {columns.map(({ key, title }) => {
            const items: (LearningResource | null)[] = timeLoading
              ? Array(TIME_ITEMS_SHOWN).fill(null)
              : time[key]
            return (
              <Column key={key} aria-label={title}>
                <ColumnTitle>{title}</ColumnTitle>
                <Items>
                  {items.map((resource, i) => (
                    <li key={resource?.id ?? i}>
                      <ResourceSummaryCard
                        resource={resource}
                        isLoading={timeLoading}
                        layout="row-compact"
                        frame="none"
                        headingLevel={4}
                        hide={["price"]}
                      />
                    </li>
                  ))}
                </Items>
              </Column>
            )
          })}
        </Columns>
      </Container>
    </Section>
  )
}

export default TimeSection
