"use client"

import React from "react"
import { ContactUsLauncher } from "@mitodl/smoot-design/contact-us"
import { useUserMe } from "api/hooks/user"
import { FeatureFlags } from "@/common/feature_flags"
import { useFeatureFlag } from "@/common/useFeatureFlag"
import { isContactUsEnabled, getContactUsSettings } from "./contactUsConfig"

const ContactUsLauncherGate: React.FC = () => {
  const enabled = useFeatureFlag(FeatureFlags.ContactUs)
  const { data: user, isFetched } = useUserMe()
  const authed = user?.is_authenticated ? user : undefined
  const email = authed?.email
  const name = authed?.profile?.name
  const username = authed?.username
  const settings = React.useMemo(
    () => getContactUsSettings({ email, name, username }),
    [email, name, username],
  )

  // The launcher drops a signed-in learner's saved card if it mounts without
  // their identity, so wait for /me to answer or fail. isError won't do: it
  // resets on every refetch, which would unmount an open card.
  if (!isFetched || !enabled || !isContactUsEnabled()) {
    return null
  }

  return <ContactUsLauncher settings={settings} />
}

export default ContactUsLauncherGate
