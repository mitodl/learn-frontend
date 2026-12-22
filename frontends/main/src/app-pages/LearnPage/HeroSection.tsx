import React from "react"
import Image from "next/image"
import { ChipLink, Container, styled } from "ol-components"
import { RiArrowRightLine } from "@remixicon/react"
import { ChannelTypeEnum } from "api/v0"
import { TOPICS, makeChannelViewPath } from "@/common/urls"
import SearchBox from "@/page-components/SearchBox/SearchBox"
import AskTimLink from "@/page-components/AiChat/AskTimLink"
import { HeroLead, HeroTitle } from "@/page-components/HeroText/HeroText"
import { FREE_COURSE_PARAMS } from "./links"

/** Each topic's label and its channel's name, which its page's URL uses. */
const TOPIC_PILLS = [
  { label: "Mathematics", name: "mathematics" },
  { label: "Economics", name: "economics" },
  { label: "Humanities", name: "humanities" },
]

const Banner = styled.section(({ theme }) => ({
  position: "relative",
  backgroundColor: theme.custom.colors.white,
  [theme.breakpoints.down("md")]: {
    padding: "32px 0 24px",
  },
}))

/**
 * Ends 3px right of the page's center, 80px before the photo, so the column
 * is 641px wide at full width.
 */
const Content = styled.div(({ theme }) => ({
  width: "calc(50% + 3px)",
  display: "flex",
  flexDirection: "column",
  gap: "40px",
  padding: "96px 0",
  [theme.breakpoints.down("md")]: {
    width: "auto",
    gap: "24px",
    padding: 0,
  },
}))

const TitleBlock = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  [theme.breakpoints.down("sm")]: {
    gap: "4px",
  },
}))

const Eyebrow = styled.p(({ theme }) => ({
  ...theme.typography.subtitle3,
  fontWeight: theme.typography.fontWeightBold,
  color: theme.custom.colors.red,
  textTransform: "uppercase",
  margin: 0,
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.subtitle2,
  },
}))

const Underlined = styled.span(({ theme }) => ({
  display: "inline-block",
  borderBottom: `4px solid ${theme.custom.colors.brightRed}`,
  [theme.breakpoints.down("sm")]: {
    borderBottomWidth: "2px",
  },
}))

/** Black, and smaller on phones, unlike the home page's lead. */
const Lead = styled(HeroLead)(({ theme }) => ({
  color: theme.custom.colors.black,
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.body2Loose,
    color: theme.custom.colors.darkGray2,
  },
}))

const SearchBlock = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "24px",
})

const Pills = styled.div(({ theme }) => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "12px",
  [theme.breakpoints.down("sm")]: {
    gap: "24px 8px",
  },
}))

const Pill = styled(ChipLink)(({ theme }) => ({
  borderColor: theme.custom.colors.lightGray2,
}))

const AllTopicsPill = styled(Pill)(({ theme }) => ({
  "&&": {
    backgroundColor: theme.custom.colors.lightGray1,
  },
  ".MuiChip-label": {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
  },
  svg: { width: "16px", height: "16px" },
}))

const AskTim = styled(AskTimLink)({
  padding: "4px 12px",
})

/**
 * Full width, at the hero's full height, from 80px right of the text to the
 * window's edge. Under the text on smaller screens.
 */
const Photo = styled.div(({ theme }) => ({
  position: "absolute",
  top: 0,
  bottom: 0,
  left: "calc(50% + 83px)",
  right: 0,
  [theme.breakpoints.down("md")]: {
    position: "relative",
    left: "auto",
    height: "320px",
    marginTop: "24px",
  },
  [theme.breakpoints.down("sm")]: {
    height: "190px",
  },
}))

/** The top of the Learn page: the title, a free-course search and a photo. */
const HeroSection: React.FC = () => (
  <Banner>
    <Container>
      <Content>
        <TitleBlock>
          <Eyebrow>Learn</Eyebrow>
          <HeroTitle>
            MIT courses.
            <br />
            <Underlined>Free to learn</Underlined>
          </HeroTitle>
        </TitleBlock>
        <Lead>
          Study subjects in depth with free MIT courses, from approachable
          introductions to rigorous academic materials.
        </Lead>
        <SearchBlock>
          <SearchBox params={FREE_COURSE_PARAMS} />
          <Pills>
            {TOPIC_PILLS.map(({ label, name }) => (
              <Pill
                key={name}
                size="large"
                variant="outlinedWhite"
                label={label}
                href={makeChannelViewPath(ChannelTypeEnum.Topic, name)}
              />
            ))}
            <AllTopicsPill
              size="large"
              variant="outlinedWhite"
              label={
                <>
                  All Topics
                  <RiArrowRightLine aria-hidden />
                </>
              }
              href={TOPICS}
            />
            <AskTim />
          </Pills>
        </SearchBlock>
      </Content>
      <Photo>
        <Image
          src="/images/learn/hero.jpg"
          alt=""
          fill
          sizes="(max-width: 900px) 100vw, 50vw"
          style={{ objectFit: "cover" }}
          priority
        />
      </Photo>
    </Container>
  </Banner>
)

export default HeroSection
