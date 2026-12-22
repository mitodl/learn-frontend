import React, { useState } from "react"
import Image from "next/image"
import { LinkAdapter, Skeleton, styled } from "ol-components"
import { getReadableResourceType } from "ol-utilities"
import { ActionButton } from "@mitodl/smoot-design"
import {
  RiAccountCircleFill,
  RiArrowLeftLine,
  RiArrowRightLine,
} from "@remixicon/react"
import { useQuery } from "@tanstack/react-query"
import { testimonialsQueries } from "api/hooks/testimonials"
import type { Attestation, AttestationResource } from "api/v0"
import { getSupportShareStoryUrl } from "@/common/config"
import { resourceDrawerSearch } from "@/common/urls"
import { resourceDrawerPushUrl } from "@/page-components/LearningResourceDrawer/resourceDrawerPushUrl"
import { env } from "@/env"
import { FEATURED_TESTIMONIAL_PARAMS } from "./queryParams"

/** The design's avatar row fits six beside the arrows. */
export const MAX_TESTIMONIALS = 6

/** The featured stories, up to the avatar row's limit. */
export const useFeaturedStories = () => {
  const { data, isLoading } = useQuery(
    testimonialsQueries.list(FEATURED_TESTIMONIAL_PARAMS),
  )
  return {
    attestations: data?.results.slice(0, MAX_TESTIMONIALS) ?? [],
    isLoading,
  }
}

/**
 * Without S3 storage (the backend's MITOL_USE_S3), media URLs are paths on the
 * API host ("/media/..."); with it they are already absolute. Resolve both
 * against the API.
 */
const mediaUrl = (url: string) =>
  new URL(url, env("NEXT_PUBLIC_MITOL_API_BASE_URL")).toString()

/**
 * The home page's testimonial photos, for a story without a cover. Picked by
 * ID rather than shuffled, so the server and client render the same one.
 */
const stockPhoto = (id: number) =>
  `/images/testimonial_images/testimonial-image-${(id % 6) + 1}.png`

/** "Read Sok’s story": the first word of the name, as the design has it. */
const storyLabel = (name: string) => `Read ${name.split(" ")[0]}’s story`

/** "Explore the course", "Explore the program" and so on. */
const exploreLabel = (resource: AttestationResource) =>
  `Explore the ${getReadableResourceType(resource.resource_type).toLowerCase()}`

/**
 * The text column is as tall as the photo: the story is centred in it and the
 * avatars and arrows sit at its bottom, so they stay put as stories change.
 */
const Content = styled.div(({ theme }) => ({
  display: "flex",
  alignItems: "stretch",
  gap: "56px",
  [theme.breakpoints.down("md")]: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: "32px",
  },
}))

/** 520px wide at the design width: the photo, with the share prompt below it. */
const Left = styled.div(({ theme }) => ({
  flex: "0 1 520px",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "24px",
  [theme.breakpoints.down("md")]: {
    flex: "none",
  },
}))

const Photo = styled.div(({ theme }) => ({
  position: "relative",
  aspectRatio: "520 / 590",
  borderRadius: "4px",
  overflow: "hidden",
  img: {
    objectFit: "cover",
  },
  [theme.breakpoints.down("md")]: {
    aspectRatio: "4 / 3",
  },
}))

/** At least as tall as the photo at the design width. */
const Right = styled.div(({ theme }) => ({
  flex: "1 1 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "48px",
  [theme.breakpoints.up("md")]: {
    minHeight: "590px",
  },
}))

const Story = styled.div({
  flex: "1 0 auto",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  gap: "24px",
})

const QuoteBlock = styled.figure({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  margin: 0,
})

const Quote = styled.blockquote(({ theme }) => ({
  ...theme.typography.h3,
  color: theme.custom.colors.darkGray2,
  margin: 0,
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.h5,
    fontSize: theme.typography.pxToRem(20),
    lineHeight: theme.typography.pxToRem(28),
  },
}))

const Attribution = styled.figcaption(({ theme }) => ({
  ...theme.typography.subtitle1,
  lineHeight: theme.typography.pxToRem(26),
  color: theme.custom.colors.darkGray2,
}))

const Summary = styled.p(({ theme }) => ({
  ...theme.typography.body1Loose,
  color: theme.custom.colors.darkGray2,
  margin: 0,
  [theme.breakpoints.down("sm")]: {
    ...theme.typography.body2Loose,
  },
}))

/** "Read Sok’s story" and "Explore the course", 40px apart. */
const Links = styled.div({
  display: "flex",
  flexWrap: "wrap",
  columnGap: "40px",
  rowGap: "12px",
})

/** A red text link, e.g. "Share your story →". The icon matches the text. */
const TextLink = styled(LinkAdapter)(({ theme }) => ({
  ...theme.typography.subtitle2,
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  color: theme.custom.colors.mitRed,
  svg: {
    width: "18px",
    height: "18px",
  },
  "&:hover": {
    textDecoration: "underline",
  },
}))

const Prompt = styled.p(({ theme }) => ({
  ...theme.typography.body1Loose,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  columnGap: "12px",
  color: theme.custom.colors.darkGray2,
  margin: 0,
}))

const Picker = styled.div({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "16px",
})

/**
 * 64px portraits; the selected one is ringed in red with 12px of space
 * inside the ring, the rest have 8px, so they stay centred in the row.
 */
const AvatarButton = styled.button(({ theme }) => ({
  display: "flex",
  padding: "8px",
  border: "none",
  borderRadius: "50%",
  background: "none",
  cursor: "pointer",
  "&[aria-pressed='true']": {
    padding: "10px",
    border: `2px solid ${theme.custom.colors.red}`,
    cursor: "default",
  },
  "&:focus-visible": {
    outline: `2px solid ${theme.custom.colors.darkGray2}`,
    outlineOffset: "2px",
  },
  [theme.breakpoints.down("sm")]: {
    padding: "4px",
    "&[aria-pressed='true']": {
      padding: "6px",
    },
  },
}))

const Avatar = styled.span(({ theme }) => ({
  position: "relative",
  display: "flex",
  width: "64px",
  height: "64px",
  borderRadius: "50%",
  overflow: "hidden",
  color: theme.custom.colors.silverGrayDark,
  img: {
    objectFit: "cover",
  },
  // The home page's placeholder for a missing portrait.
  svg: {
    width: "100%",
    height: "100%",
  },
  [theme.breakpoints.down("sm")]: {
    width: "48px",
    height: "48px",
  },
}))

const Arrows = styled.div({
  display: "flex",
  gap: "12px",
  padding: "8px",
})

/**
 * Gray, as in the design; it wraps around, so it is never disabled. The
 * design's Silver Gray is 2.77:1 on the section's background, below the 3:1
 * WCAG asks of icons, so this uses the darker shade.
 */
const PreviousButton = styled(ActionButton)(({ theme }) => ({
  color: theme.custom.colors.silverGrayDark,
}))

const StoriesSkeleton = styled(Skeleton)(({ theme }) => ({
  height: "640px",
  [theme.breakpoints.down("sm")]: {
    height: "800px",
  },
}))

/** Roughly the loaded stories' height, so the page doesn't jump. */
export const LearnerStoriesSkeleton: React.FC = () => (
  <StoriesSkeleton
    variant="rectangular"
    aria-busy="true"
    data-testid="testimonial-skeleton"
  />
)

const newTab = { target: "_blank", rel: "noopener noreferrer" }

const TestimonialAvatar: React.FC<{ attestation: Attestation }> = ({
  attestation,
}) => {
  const src = attestation.avatar_medium ?? attestation.avatar
  // A portrait that fails to load shows the placeholder, as a missing one does.
  const [failed, setFailed] = useState(false)
  return (
    <Avatar>
      {src && !failed ? (
        <Image
          src={mediaUrl(src)}
          alt=""
          fill
          sizes="64px"
          onError={() => setFailed(true)}
        />
      ) : (
        <RiAccountCircleFill aria-hidden />
      )}
    </Avatar>
  )
}

/**
 * The resource's own page on Learn when it has one, so learners reach it in
 * one click; otherwise its drawer, opened in place.
 */
const ExploreLink: React.FC<{ resource: AttestationResource }> = ({
  resource,
}) => {
  const label = (
    <>
      {exploreLabel(resource)}
      <RiArrowRightLine aria-hidden />
    </>
  )
  return resource.page_url ? (
    <TextLink href={resource.page_url}>{label}</TextLink>
  ) : (
    <TextLink
      href={resourceDrawerSearch(resource.id, resource.title)}
      pushUrl={() => resourceDrawerPushUrl(resource)}
    >
      {label}
    </TextLink>
  )
}

type LearnerStoriesProps = {
  /** At least one story; see {@link useFeaturedStories}. */
  attestations: Attestation[]
  /** A section title above the quote, beside the photo, as on Learn. */
  heading?: React.ReactNode
}

/**
 * Learner stories: a photo, the selected story, and an avatar per story to
 * switch between them. A story without a cover shows one of the home page's
 * photos. The page renders `LearningResourceDrawer` for "Explore the …" links
 * to resources without a page of their own.
 */
const LearnerStories: React.FC<LearnerStoriesProps> = ({
  attestations,
  heading,
}) => {
  const shareStoryUrl = getSupportShareStoryUrl()
  const [selectedIndex, setSelected] = useState(0)
  const count = attestations.length
  // A refetch can return fewer stories than the visitor's selection; fall back
  // to the first.
  const inRange = (i: number) => (i < count ? i : 0)
  const selected = inRange(selectedIndex)
  const attestation = attestations[selected]
  const { resource } = attestation
  const step = (by: number) =>
    setSelected((i) => (inRange(i) + by + count) % count)

  return (
    <Content>
      <Left>
        <Photo>
          <Image
            src={
              attestation.cover
                ? mediaUrl(attestation.cover)
                : stockPhoto(attestation.id)
            }
            alt=""
            fill
            sizes="(max-width: 900px) 100vw, 520px"
          />
        </Photo>
        {shareStoryUrl ? (
          <Prompt>
            Has MIT helped you learn?
            <TextLink href={shareStoryUrl} {...newTab}>
              Share your story
              <RiArrowRightLine aria-hidden />
            </TextLink>
          </Prompt>
        ) : null}
      </Left>
      <Right>
        {heading}
        <Story aria-live="polite">
          <QuoteBlock>
            <Quote>“{attestation.quote}”</Quote>
            <Attribution>
              {attestation.attestant_name}
              {attestation.location ? ` · ${attestation.location}` : null}
            </Attribution>
          </QuoteBlock>
          {attestation.summary ? (
            <Summary>{attestation.summary}</Summary>
          ) : null}
          {attestation.story_url || resource ? (
            <Links>
              {attestation.story_url ? (
                <TextLink href={attestation.story_url} {...newTab}>
                  {storyLabel(attestation.attestant_name)}
                  <RiArrowRightLine aria-hidden />
                </TextLink>
              ) : null}
              {resource ? <ExploreLink resource={resource} /> : null}
            </Links>
          ) : null}
        </Story>
        {count > 1 ? (
          <Picker role="group" aria-label="More stories">
            {attestations.map((item, i) => (
              <AvatarButton
                key={item.id}
                type="button"
                aria-pressed={i === selected}
                aria-label={`Show ${item.attestant_name}’s story`}
                onClick={() => setSelected(i)}
              >
                <TestimonialAvatar attestation={item} />
              </AvatarButton>
            ))}
            <Arrows>
              <PreviousButton
                variant="text"
                size="medium"
                aria-label="Show previous story"
                onClick={() => step(-1)}
              >
                <RiArrowLeftLine aria-hidden />
              </PreviousButton>
              <ActionButton
                variant="primary"
                size="medium"
                aria-label="Show next story"
                onClick={() => step(1)}
              >
                <RiArrowRightLine aria-hidden />
              </ActionButton>
            </Arrows>
          </Picker>
        ) : null}
      </Right>
    </Content>
  )
}

export default LearnerStories
