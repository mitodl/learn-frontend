import { LinkAdapter, styled } from "ol-components"

/**
 * An inline red text link, e.g. "Learn more →". An icon child is sized to
 * match the text.
 */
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

export default TextLink
