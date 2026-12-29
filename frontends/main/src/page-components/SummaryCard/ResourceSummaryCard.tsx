import React from "react"
import type { LearningResource } from "api"
import { useResourceCard } from "../ResourceCard/ResourceCard"
import { resourceCardActions } from "../ResourceCard/resourceCardActions"
import { resourceDrawerPushUrl } from "../LearningResourceDrawer/resourceDrawerPushUrl"
import { SignupPopover } from "../SignupPopover/SignupPopover"
import { SummaryCard, SummaryCardSkeleton } from "./SummaryCard"
import type {
  CardAction,
  Detail,
  SummaryCardLayout,
  Visual,
} from "./SummaryCard"
import { learningResourceContent } from "./summaryCardAdapters"

type ResourceSummaryCardProps = SummaryCardLayout & {
  resource?: LearningResource | null
  isLoading?: boolean
  /** Leave out what a card has no room or use for, such as the price. */
  hide?: ("visual" | "eyebrow" | "price" | "details" | "actions")[]
  /** Shown in place of the resource's picture, such as its start date. */
  visual?: Visual
  /** Shown under the title in place of the resource's own subtitle. */
  subtitle?: string
  /** Shown in place of the resource's own details. */
  details?: Detail[]
  onCardClick?: () => void
  className?: string
}

/**
 * A learning resource as a `SummaryCard`, with the actions resource cards
 * have everywhere:
 *  - the title opens the resource drawer;
 *  - the bookmark opens the Add to List dialog, or for signed-out visitors a
 *    popover asking them to sign up;
 *  - for learning path editors, a second button opens Add to Learning Path.
 */
const ResourceSummaryCard: React.FC<ResourceSummaryCardProps> = ({
  resource,
  isLoading,
  hide = [],
  visual,
  subtitle,
  details,
  onCardClick,
  className,
  ...layout
}) => {
  const {
    anchorEl,
    handleClosePopover,
    handleAddToLearningPathClick,
    handleAddToUserListClick,
    inUserList,
    inLearningPath,
    onClick,
  } = useResourceCard(resource)

  if (isLoading) {
    return (
      <SummaryCardSkeleton
        layout={layout.layout}
        frame={layout.frame}
        surface={layout.surface}
        className={className}
      />
    )
  }
  if (!resource) return null

  const actions: CardAction[] = resourceCardActions({
    resource,
    inLearningPath,
    inUserList,
    onAddToLearningPathClick: handleAddToLearningPathClick,
    onAddToUserListClick: handleAddToUserListClick,
  })

  const content = learningResourceContent(resource)
  return (
    <>
      <SummaryCard
        {...content}
        {...layout}
        visual={
          hide.includes("visual") ? undefined : (visual ?? content.visual)
        }
        eyebrow={hide.includes("eyebrow") ? undefined : content.eyebrow}
        subtitle={subtitle ?? content.subtitle}
        price={hide.includes("price") ? undefined : content.price}
        details={
          hide.includes("details") ? undefined : (details ?? content.details)
        }
        actions={hide.includes("actions") ? undefined : actions}
        /**
         * The resource's own page where it has one, for crawlers; a click
         * still opens the drawer in place.
         */
        pushUrl={() => resourceDrawerPushUrl(resource)}
        onLinkClick={() => {
          onClick?.()
          onCardClick?.()
        }}
        className={className}
      />
      <SignupPopover anchorEl={anchorEl} onClose={handleClosePopover} />
    </>
  )
}

export { ResourceSummaryCard }
export type { ResourceSummaryCardProps }
