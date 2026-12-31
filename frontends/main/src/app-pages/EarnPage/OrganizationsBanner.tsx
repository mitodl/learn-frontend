import React from "react"
import { Container, styled } from "ol-components"
import { ButtonLink } from "@mitodl/smoot-design"
import { RiArrowRightLine } from "@remixicon/react"
import { ORGANIZATIONAL_LEARNING } from "@/common/urls"

const Section = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.mitRed,
  color: theme.custom.colors.white,
}))

const Inner = styled.div(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: "24px",
  padding: "96px 0",
  [theme.breakpoints.down("md")]: {
    flexDirection: "column",
    alignItems: "flex-start",
    padding: "48px 0",
  },
}))

const Text = styled.div({
  flex: "1 0 0",
  minWidth: 0,
  maxWidth: "960px",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
})

const Kicker = styled.p(({ theme }) => ({
  ...theme.typography.subtitle2,
  fontWeight: theme.typography.fontWeightBold,
  margin: 0,
  "&::before": {
    content: '""',
    display: "block",
    width: "40px",
    height: "2px",
    marginBottom: "8px",
    backgroundColor: theme.custom.colors.brightRed,
  },
}))

const Heading = styled.h2(({ theme }) => ({
  ...theme.typography.h2,
  margin: 0,
}))

/** For organizations: a way into organizational learning. */
const OrganizationsBanner: React.FC = () => (
  <Section aria-labelledby="earn-organizations-title">
    <Container>
      <Inner>
        <Text>
          <Kicker>FOR ORGANIZATIONS</Kicker>
          <Heading id="earn-organizations-title">
            Build what your team knows, Find MIT learning opportunities for your
            organization.
          </Heading>
        </Text>
        <ButtonLink
          href={ORGANIZATIONAL_LEARNING}
          variant="bordered"
          size="large"
          endIcon={<RiArrowRightLine aria-hidden />}
        >
          Explore organizational learning
        </ButtonLink>
      </Inner>
    </Container>
  </Section>
)

export default OrganizationsBanner
