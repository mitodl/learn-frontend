import React from "react"
import Link from "next/link"
import { Container, styled } from "ol-components"
import { RiArrowRightLine } from "@remixicon/react"
import { useSchoolsList } from "api/hooks/learningResources"
import type { LearningResourceBaseDepartment } from "api"
import { DEPARTMENTS } from "@/common/urls"
import { analytics } from "@/common/analytics"
import CtaLink from "@/page-components/CtaLink/CtaLink"
import SectionTitle from "./SectionTitle"

/** How many department tiles to show. */
export const MAX_DEPARTMENTS = 12

type Department = LearningResourceBaseDepartment & { channel_url: string }

/**
 * The first departments by number (1, 2, … 10, … 21A), then the lettered
 * ones (CMS-W, HST, …), keeping only those with a page to link to.
 */
export const firstDepartments = (
  departments: LearningResourceBaseDepartment[],
): Department[] =>
  departments
    .filter((d): d is Department => !!d.channel_url)
    .sort((a, b) =>
      a.department_id.localeCompare(b.department_id, "en", { numeric: true }),
    )
    .slice(0, MAX_DEPARTMENTS)

const Band = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.white,
  borderTop: `1px solid ${theme.custom.colors.lightGray2}`,
  padding: "96px 0",
  [theme.breakpoints.down("sm")]: {
    padding: "32px 0",
  },
}))

const Inner = styled(Container)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "40px",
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

const Grid = styled.ul(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  gap: "24px",
  margin: 0,
  padding: 0,
  listStyle: "none",
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "repeat(2, 1fr)",
  },
  [theme.breakpoints.down("sm")]: {
    gap: "16px",
  },
}))

const Tile = styled(Link)(({ theme }) => ({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  height: "100%",
  padding: "24px",
  borderRadius: "4px",
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  backgroundColor: theme.custom.colors.white,
  color: theme.custom.colors.darkGray2,
  textDecoration: "none",
  "> svg": {
    display: "none",
    position: "absolute",
    right: "20px",
    bottom: "24px",
    width: "18px",
    height: "18px",
  },
  "&:hover, &:focus-visible": {
    borderColor: theme.custom.colors.silverGrayDark,
    boxShadow: "0 4px 12px 0 rgba(33, 35, 38, 0.05)",
    color: theme.custom.colors.red,
    "> svg": {
      display: "block",
    },
  },
  [theme.breakpoints.down("sm")]: {
    padding: "16px",
  },
}))

const Number = styled.span(({ theme }) => ({
  ...theme.typography.h1,
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.h3,
  },
}))

/** Two lines tall, so one-line names sit at the bottom like two-line ones. */
const Name = styled.span(({ theme }) => ({
  ...theme.typography.h5,
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
  height: "52px",
  // Leaves room for the hover arrow.
  paddingRight: "24px",
  alignContent: "flex-end",
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.subtitle2,
    height: "36px",
    paddingRight: 0,
  },
}))

/** Smaller than the other sections' titles in the design, with a longer rule. */
const Title = styled(SectionTitle)(({ theme }) => ({
  [theme.breakpoints.up("sm")]: {
    ...theme.typography.h3,
  },
  "&::before": {
    width: "101px",
  },
}))

/** "Browse by Department": the first twelve departments, by number. */
const DepartmentsSection: React.FC = () => {
  const { data } = useSchoolsList()
  const departments = firstDepartments(
    data?.results?.flatMap((school) => school.departments) ?? [],
  )

  if (!departments.length) return null

  return (
    <Band>
      <Inner>
        <Header>
          <Title>Browse by Department</Title>
          <CtaLink href={DEPARTMENTS}>All departments</CtaLink>
        </Header>
        <Grid>
          {departments.map((department) => (
            <li key={department.department_id}>
              <Tile
                href={new URL(department.channel_url).pathname}
                onClick={() => analytics.departmentLinkClicked({ department })}
              >
                <Number>{department.department_id}</Number>{" "}
                <Name>{department.name}</Name>
                <RiArrowRightLine aria-hidden />
              </Tile>
            </li>
          ))}
        </Grid>
      </Inner>
    </Band>
  )
}

export default DepartmentsSection
