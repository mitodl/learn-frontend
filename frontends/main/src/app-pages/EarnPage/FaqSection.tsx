"use client"

import React from "react"
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Container,
  styled,
} from "ol-components"
import { RiAddLine, RiSubtractLine } from "@remixicon/react"

/**
 * Draft answers: the design has the questions only, so these need product's
 * review before launch.
 */
const QUESTIONS = [
  {
    question: "Are all certificates and credentials paid?",
    answer:
      "Yes. Many academic courses are free to audit, and you pay only if you choose the certificate track. Professional courses and programs are paid.",
  },
  {
    question: "Can I learn for free before choosing a credential?",
    answer:
      "Yes. Look for courses marked free to audit, or start with MIT Learn's free courses and learning materials, then decide whether to earn a credential.",
  },
  {
    question: "Who awards the certificate?",
    answer:
      "The MIT unit that offers the course or program. Each course page says who offers it.",
  },
  {
    question: "Does a credential count toward a degree?",
    answer:
      "Most certificates don't. Some programs, such as MicroMasters® programs, can count toward graduate study. Each program page explains what its credential leads to.",
  },
  {
    question: "Where do I enroll?",
    answer:
      "On the course or program's page. Choose one above to open it, then follow its enrollment link.",
  },
]

const Section = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.white,
  borderTop: `1px solid ${theme.custom.colors.lightGray2}`,
  padding: "96px 0",
  [theme.breakpoints.down("md")]: { padding: "48px 0" },
}))

const Inner = styled.div(({ theme }) => ({
  display: "flex",
  gap: "80px",
  [theme.breakpoints.down("md")]: { flexDirection: "column", gap: "32px" },
}))

const Intro = styled.div(({ theme }) => ({
  flexShrink: 0,
  width: "412px",
  paddingTop: "40px",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  [theme.breakpoints.down("md")]: { width: "auto", paddingTop: 0 },
}))

const Kicker = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  ...theme.typography.subtitle1,
  color: theme.custom.colors.black,
  "&::before": {
    content: '""',
    display: "block",
    width: "40px",
    height: "2px",
    backgroundColor: theme.custom.colors.red,
  },
}))

const Title = styled.h2(({ theme }) => ({
  ...theme.typography.h2,
  color: theme.custom.colors.darkGray2,
  margin: 0,
}))

const Items = styled.div({
  flex: "1 0 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "16px",
})

const Item = styled(Accordion)(({ theme }) => ({
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderRadius: "4px",
  boxShadow: "none",
  "&::before": { display: "none" },
  "&.MuiAccordion-rounded:first-of-type, &.MuiAccordion-rounded:last-of-type": {
    borderRadius: "4px",
  },
}))

const Summary = styled(AccordionSummary)({
  padding: "0 24px",
  ".MuiAccordionSummary-content": { margin: "24px 0" },
  ".MuiAccordionSummary-expandIconWrapper svg": {
    width: "24px",
    height: "24px",
  },
})

const Question = styled.span(({ theme }) => ({
  ...theme.typography.h5,
  color: theme.custom.colors.darkGray2,
}))

const Answer = styled(AccordionDetails)(({ theme }) => ({
  ...theme.typography.body1,
  color: theme.custom.colors.silverGrayDark,
  padding: "0 24px 24px",
}))

const FaqItem: React.FC<{
  index: number
  question: string
  answer: string
}> = ({ index, question, answer }) => {
  const [expanded, setExpanded] = React.useState(false)
  const headerId = `earn-faq-header-${index}`
  const panelId = `earn-faq-panel-${index}`
  return (
    <Item
      disableGutters
      expanded={expanded}
      onChange={() => setExpanded(!expanded)}
    >
      <Summary
        id={headerId}
        aria-controls={panelId}
        expandIcon={expanded ? <RiSubtractLine /> : <RiAddLine />}
      >
        <Question>{question}</Question>
      </Summary>
      <Answer id={panelId} aria-labelledby={headerId}>
        {answer}
      </Answer>
    </Item>
  )
}

/** "A few good questions", answered one at a time. */
const FaqSection: React.FC = () => (
  <Section aria-labelledby="earn-faq-title">
    <Container>
      <Inner>
        <Intro>
          <Kicker>Before you begin</Kicker>
          <Title id="earn-faq-title">A few good questions</Title>
        </Intro>
        <Items>
          {QUESTIONS.map((item, index) => (
            <FaqItem key={item.question} index={index} {...item} />
          ))}
        </Items>
      </Inner>
    </Container>
  </Section>
)

export default FaqSection
