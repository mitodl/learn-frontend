"use client"

import React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Container, styled } from "ol-components"
import { ButtonLink } from "@mitodl/smoot-design"
import { RiArrowRightLine } from "@remixicon/react"
import { learningResourceQueries } from "api/hooks/learningResources"
import SearchBox from "@/page-components/SearchBox/SearchBox"
import AskTimLink from "@/page-components/AiChat/AskTimLink"
import CtaLink from "@/page-components/CtaLink/CtaLink"
import { HeroLead, HeroTitle } from "@/page-components/HeroText/HeroText"
import {
  SEARCH_FREE_COURSE,
  programPageView,
  querifiedSearchUrl,
} from "@/common/urls"
import {
  CATEGORY_LINKS,
  CREDENTIAL_SEARCH_PARAMS,
  categoryHref,
  countRequest,
} from "./queryParams"

const UAI_PROGRAM_READABLE_ID = "program-v1:UAI+B2C"

/** The suggested searches under the search box. */
const POPULAR_SEARCHES = [
  "AI Specialist",
  "Leadership",
  "Data science",
  "Technical skills",
]

/**
 * The photo, faded to the page's gray and gone by the cards, sits behind the
 * title and search; the cards overlap its lower edge.
 */
const Backdrop = styled.div(({ theme }) => ({
  position: "relative",
  backgroundColor: theme.custom.colors.lightGray1,
  "&::before": {
    content: '""',
    position: "absolute",
    inset: 0,
    backgroundImage: "url(/images/earn/banner.png)",
    // Stretched to the banner, as in the design, so the dome stays in view.
    backgroundSize: "100% 100%",
    opacity: 0.18,
  },
  "&::after": {
    content: '""',
    position: "absolute",
    inset: 0,
    backgroundImage: [
      "linear-gradient(180deg, rgba(243, 244, 248, 0) 23.5%, rgb(243, 244, 248) 100%)",
      "linear-gradient(270deg, rgb(243, 244, 248) 38.5%, rgba(243, 244, 248, 0) 63.8%)",
    ].join(", "),
  },
}))

const Top = styled.div(({ theme }) => ({
  position: "relative",
  zIndex: 1,
  display: "flex",
  alignItems: "center",
  gap: "24px",
  padding: "96px 0 264px",
  [theme.breakpoints.down("md")]: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: "32px",
    padding: "48px 0 224px",
  },
}))

const TitleBlock = styled.div(({ theme }) => ({
  flexShrink: 0,
  width: "540px",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  [theme.breakpoints.down("lg")]: { width: "440px" },
  [theme.breakpoints.down("md")]: { width: "auto" },
}))

const Eyebrow = styled.p(({ theme }) => ({
  ...theme.typography.subtitle3,
  color: theme.custom.colors.red,
  margin: 0,
}))

/** The red line under "from MIT". */
const Underlined = styled.span(({ theme }) => ({
  display: "inline-block",
  borderBottom: `4px solid ${theme.custom.colors.brightRed}`,
}))

const SearchBlock = styled.div({
  flex: "1 0 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "32px",
})

const Popular = styled.div(({ theme }) => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px 12px",
  ...theme.typography.body2,
  color: theme.custom.colors.darkGray2,
}))

const Pill = styled(Link)(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.custom.colors.darkGray2,
  backgroundColor: theme.custom.colors.white,
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderRadius: "100px",
  padding: "6px 16px",
  textDecoration: "none",
  "&:hover": { borderColor: theme.custom.colors.silverGrayLight },
}))

const AskTim = styled(AskTimLink)({ padding: "4px 12px" })

/** The three ways to earn, overlapping the bottom of the backdrop. */
const Boxes = styled.div(({ theme }) => ({
  position: "relative",
  zIndex: 1,
  marginTop: "-183px",
  [theme.breakpoints.down("md")]: { marginTop: "-184px" },
}))

const TopBoxes = styled.div(({ theme }) => ({
  display: "flex",
  gap: "24px",
  [theme.breakpoints.down("md")]: { flexDirection: "column", gap: "16px" },
}))

const notDark = { shouldForwardProp: (prop: string) => prop !== "dark" }

const Box = styled(
  "div",
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  flex: "1 0 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "40px",
  padding: "40px 40px 120px",
  borderRadius: "8px 8px 0 0",
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderBottom: "none",
  boxShadow: "0 12px 20px rgba(139, 149, 158, 0.25)",
  backgroundColor: dark
    ? theme.custom.colors.darkGray2
    : theme.custom.colors.white,
  [theme.breakpoints.down("md")]: {
    padding: "32px 24px",
    borderRadius: "8px",
    borderBottom: `1px solid ${theme.custom.colors.lightGray2}`,
  },
}))

const BoxText = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "12px",
})

const BoxEyebrow = styled(
  "p",
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  ...theme.typography.subtitle1,
  fontWeight: theme.typography.fontWeightBold,
  color: dark ? theme.custom.colors.silverGrayLight : theme.custom.colors.red,
  margin: 0,
}))

const BoxTitle = styled(
  "h2",
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  ...theme.typography.h3,
  color: dark ? theme.custom.colors.white : theme.custom.colors.darkGray2,
  margin: 0,
}))

const BoxBody = styled(
  "p",
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  ...theme.typography.body1,
  fontSize: theme.typography.pxToRem(18),
  lineHeight: theme.typography.pxToRem(26),
  color: dark
    ? theme.custom.colors.silverGrayLight
    : theme.custom.colors.silverGrayDark,
  margin: 0,
}))

const Links = styled.ul({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "flex",
  flexDirection: "column",
  gap: "16px",
})

const CategoryAnchor = styled(
  Link,
  notDark,
)<{ dark?: boolean }>(({ theme, dark }) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  textDecoration: "none",
  ...theme.typography.h5,
  ".label": {
    color: dark ? theme.custom.colors.white : theme.custom.colors.red,
    textDecoration: "underline",
  },
  ".count": {
    ...theme.typography.body1,
    fontSize: theme.typography.pxToRem(18),
    lineHeight: theme.typography.pxToRem(26),
    color: dark
      ? theme.custom.colors.silverGray
      : theme.custom.colors.silverGrayDark,
  },
  svg: {
    width: "20px",
    height: "20px",
    color: dark ? theme.custom.colors.white : theme.custom.colors.red,
  },
}))

const Universal = styled.div(({ theme }) => ({
  position: "relative",
  marginTop: "-55px",
  display: "flex",
  gap: "48px",
  padding: "40px",
  backgroundColor: theme.custom.colors.lightGray0,
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderRadius: "0 0 8px 8px",
  boxShadow: "0 12px 20px rgba(139, 149, 158, 0.25)",
  [theme.breakpoints.down("md")]: {
    marginTop: "16px",
    flexDirection: "column",
    gap: "24px",
    padding: "32px 24px",
    borderRadius: "8px",
  },
}))

const UniversalText = styled.div({
  flex: "1 0 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "12px",
})

const UniversalEyebrow = styled.p(({ theme }) => ({
  ...theme.typography.subtitle1,
  color: theme.custom.colors.red,
  margin: 0,
}))

const UniversalBody = styled.p(({ theme }) => ({
  ...theme.typography.body1,
  color: theme.custom.colors.silverGrayDark,
  margin: 0,
}))

const UniversalSide = styled.div({
  display: "flex",
  flexDirection: "column",
  justifyContent: "flex-end",
  gap: "32px",
})

const UniversalLead = styled.p(({ theme }) => ({
  ...theme.typography.h5,
  color: theme.custom.colors.black,
  margin: 0,
}))

const Steps = styled.ul(({ theme }) => ({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px 56px",
  margin: "24px 0 0",
  paddingLeft: "21px",
  ...theme.typography.body2,
  color: theme.custom.colors.silverGrayDark,
}))

const Ctas = styled.div({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "16px 32px",
})

type CategoryKey = keyof typeof CATEGORY_LINKS

/** "Academic courses 62 →": a search, with how many results it has. */
const Category: React.FC<{ id: CategoryKey; dark?: boolean }> = ({
  id,
  dark,
}) => {
  const link = CATEGORY_LINKS[id]
  const { data } = useQuery(learningResourceQueries.search(countRequest(link)))
  return (
    <li>
      <CategoryAnchor href={categoryHref(link)} dark={dark}>
        <span className="label">{link.label}</span>
        {data ? <span className="count">{data.count}</span> : null}
        <RiArrowRightLine aria-hidden />
      </CategoryAnchor>
    </li>
  )
}

/** The top of the Earn page: its title, search, and the three ways to earn. */
const EarnBanner: React.FC = () => (
  <>
    <Backdrop>
      <Container>
        <Top>
          <TitleBlock>
            <Eyebrow>EARN</Eyebrow>
            <HeroTitle>
              Earn a credential <Underlined>from MIT</Underlined>
            </HeroTitle>
          </TitleBlock>
          <SearchBlock>
            <HeroLead>
              Learning solutions for every role and responsibility
            </HeroLead>
            <SearchBox
              placeholder="What do you want to be certified in?"
              searchParams={CREDENTIAL_SEARCH_PARAMS}
            />
            <Popular>
              <span>Popular:</span>
              {POPULAR_SEARCHES.map((query) => (
                <Pill
                  key={query}
                  href={querifiedSearchUrl([
                    ["q", query],
                    ...Object.entries(CREDENTIAL_SEARCH_PARAMS).flatMap(
                      ([key, values]) => values.map((v) => [key, v]),
                    ),
                  ])}
                >
                  {query}
                </Pill>
              ))}
              <AskTim />
            </Popular>
          </SearchBlock>
        </Top>
      </Container>
    </Backdrop>
    <Container>
      <Boxes>
        <TopBoxes>
          <Box>
            <BoxText>
              <BoxEyebrow>ACADEMIC</BoxEyebrow>
              <BoxTitle>Build a foundation in your subject</BoxTitle>
              <BoxBody>
                Study concepts and methods drawn from MIT’s academic curriculum.
              </BoxBody>
            </BoxText>
            <Links>
              <Category id="academicCourses" />
              <Category id="micromasters" />
            </Links>
          </Box>
          <Box dark>
            <BoxText>
              <BoxEyebrow dark>PROFESSIONAL</BoxEyebrow>
              <BoxTitle dark>Apply knowledge to your work</BoxTitle>
              <BoxBody dark>
                Develop practical expertise for challenges in your field.
              </BoxBody>
            </BoxText>
            <Links>
              <Category id="professionalCourses" dark />
              <Category id="executiveEducation" dark />
            </Links>
          </Box>
        </TopBoxes>
        <Universal>
          <UniversalText>
            <UniversalEyebrow>UNIVERSAL LEARNING</UniversalEyebrow>
            <BoxTitle>Not sure where to start?</BoxTitle>
            <UniversalBody>
              Discover MIT programs that start with the fundamentals and build
              your confidence step by step. Try introductory content for free,
              then decide how far you want to go.
            </UniversalBody>
          </UniversalText>
          <UniversalSide>
            <div>
              <UniversalLead>
                Designed for everyone, no technical background needed.
              </UniversalLead>
              <Steps>
                <li>Start for free</li>
                <li>Build your knowledge</li>
                <li>Apply what you learn</li>
              </Steps>
            </div>
            <Ctas>
              <ButtonLink
                href={SEARCH_FREE_COURSE}
                size="small"
                endIcon={<RiArrowRightLine aria-hidden />}
              >
                Explore Universal Learning
              </ButtonLink>
              <CtaLink
                href={programPageView({
                  readable_id: UAI_PROGRAM_READABLE_ID,
                  display_mode: null,
                })}
              >
                Explore Universal AI
              </CtaLink>
            </Ctas>
          </UniversalSide>
        </Universal>
      </Boxes>
    </Container>
  </>
)

export default EarnBanner
