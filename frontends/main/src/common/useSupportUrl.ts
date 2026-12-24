"use client"

import { FeatureFlags } from "@/common/feature_flags"
import { useFeatureFlag } from "@/common/useFeatureFlag"
import { OCW_GIVE_URL, SUPPORT } from "@/common/urls"

/**
 * Where a support link goes: the Support page, or OCW's giving page while the
 * Support page's flag is off, since the page 404s then.
 */
const useSupportUrl = (): string =>
  useFeatureFlag(FeatureFlags.SupportPage) ? SUPPORT : OCW_GIVE_URL

export { useSupportUrl }
