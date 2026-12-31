"use client"

import React from "react"
import dynamic from "next/dynamic"
import EarnBanner from "./EarnBanner"
import PriceComparisonSection from "./PriceComparisonSection"
import CredentialsSection from "./CredentialsSection"
import FaqSection from "./FaqSection"
import OrganizationsBanner from "./OrganizationsBanner"

const LearningResourceDrawer = dynamic(
  () =>
    import("@/page-components/LearningResourceDrawer/LearningResourceDrawer"),
)

/** The Earn page: MIT's credentials, why they cost what they do, and search. */
const EarnPage: React.FC = () => (
  <>
    <EarnBanner />
    <PriceComparisonSection />
    <CredentialsSection />
    <FaqSection />
    <OrganizationsBanner />
    <LearningResourceDrawer />
  </>
)

export default EarnPage
