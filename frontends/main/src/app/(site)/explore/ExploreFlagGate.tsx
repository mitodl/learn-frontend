"use client"

import React from "react"
import { notFound } from "next/navigation"
import { FeatureFlags } from "@/common/feature_flags"
import { useFeatureFlagsSettled } from "@/common/useFeatureFlagsSettled"
import { useFeatureFlag } from "@/common/useFeatureFlag"

/**
 * The Explore and Earn pages while the home page redesign is on, since only
 * the redesign links to them; not found otherwise.
 */
const ExploreFlagGate: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const enabled = useFeatureFlag(FeatureFlags.HomePageRedesign)
  const flagsSettled = useFeatureFlagsSettled()

  if (!flagsSettled) return null
  if (!enabled) return notFound()
  return <>{children}</>
}

export default ExploreFlagGate
