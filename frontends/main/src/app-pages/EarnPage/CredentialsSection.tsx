"use client"

import React, { useCallback, useEffect, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { useResourceSearchParams } from "@mitodl/course-search-utils"
import type {
  BooleanFacets,
  FacetManifest,
  Facets,
  UseResourceSearchParamsProps,
} from "@mitodl/course-search-utils"
import { useSetSearchParams } from "@mitodl/course-search-utils/next"
import { Container, styled } from "ol-components"
import { ResourceTypeEnum } from "api"
import { learningResourceQueries } from "api/hooks/learningResources"
import { useAppSearchParams } from "@/common/useAppSearchParams"
import { useHybridSearchEnabled } from "@/common/useHybridSearchEnabled"
import { useTrackedFilterSetters } from "@/common/analytics/searchFilters"
import SearchDisplay from "@/page-components/SearchDisplay/SearchDisplay"
import HybridSearchDisplay from "@/page-components/SearchDisplay/HybridSearchDisplay"
import { getFacetManifest } from "@/page-components/SearchDisplay/getFacetManifest"
import type { TabConfig } from "@/page-components/SearchDisplay/tabConfigs"
import { SearchField } from "@/page-components/SearchField/SearchField"
import CtaLink from "@/page-components/CtaLink/CtaLink"
import TopicSearchFilterBar from "@/app-pages/ChannelPage/TopicSearchFilterBar"
import { ALL_CREDENTIALS_HREF, CREDENTIALS_COUNT_REQUEST } from "./queryParams"

/** Every credential, then the academic and the professional ones. */
const EARN_TABS: TabConfig[] = [
  {
    name: "all",
    label: "All",
    defaultTab: true,
    resource_type_groups: [],
    minWidth: 55,
  },
  {
    name: "academic",
    label: "Academic",
    resource_type_groups: [],
    professional: "false",
    minWidth: 96,
    emptyNoun: "academic credentials",
  },
  {
    name: "professional",
    label: "Professional",
    resource_type_groups: [],
    professional: "true",
    minWidth: 118,
    emptyNoun: "professional credentials",
  },
]

/**
 * `professional` is here for the tabs: it carries the URL's value into the
 * search and comes back counted, and the tabs read both.
 */
const FACET_NAMES: UseResourceSearchParamsProps["facets"] = [
  "free",
  "topic",
  "delivery",
  "professional",
]

/** The narrow screen's filter drawer: Free, Topic and Format. */
const FACET_MANIFEST = getFacetManifest({}, null).filter((facet) =>
  ["free", "topic", "delivery"].includes(facet.name),
) as FacetManifest

const CONSTANT_SEARCH_PARAMS: Facets & BooleanFacets = {
  certification: true,
  resource_type: [ResourceTypeEnum.Course, ResourceTypeEnum.Program],
}

const Section = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.lightGray1,
  padding: "96px 0",
  [theme.breakpoints.down("md")]: { padding: "48px 0" },
}))

const Header = styled.div(({ theme }) => ({
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "space-between",
  gap: "24px",
  [theme.breakpoints.down("sm")]: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "16px",
  },
}))

const TitleBlock = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: "12px",
})

const Rule = styled.span(({ theme }) => ({
  display: "block",
  width: "52px",
  height: "2px",
  backgroundColor: theme.custom.colors.red,
}))

const Title = styled.h2(({ theme }) => ({
  ...theme.typography.h2,
  color: theme.custom.colors.darkGray2,
  margin: 0,
  span: {
    ...theme.typography.h5,
    color: theme.custom.colors.silverGrayDark,
    marginLeft: "8px",
  },
}))

const Description = styled.p(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.custom.colors.darkGray2,
  margin: "16px 0 0",
}))

const Cta = styled(CtaLink)({ flexShrink: 0, marginBottom: "6px" })

const Note = styled.p(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.custom.colors.darkGray2,
  textAlign: "right",
  borderTop: `1px solid ${theme.custom.colors.lightGray2}`,
  margin: "24px 0 0",
  paddingTop: "16px",
}))

/**
 * Every course and program that ends in a certificate: searchable, filtered
 * by topic, format and whether it is free to audit, and split into academic
 * and professional. The topic page's search layout, with the Earn page's
 * filters and tabs.
 */
const CredentialsSection: React.FC = () => {
  const searchParams = useAppSearchParams()
  const setSearchParams = useSetSearchParams()
  const total = useQuery(
    learningResourceQueries.search(CREDENTIALS_COUNT_REQUEST),
  )

  const setPage = useCallback(
    (newPage: number) => {
      setSearchParams((current) => {
        const copy = new URLSearchParams(current)
        if (newPage === 1) {
          copy.delete("page")
        } else {
          copy.set("page", newPage.toString())
        }
        return copy
      })
    },
    [setSearchParams],
  )
  const onFacetsChange = useCallback(() => setPage(1), [setPage])

  const {
    hasFacets,
    params,
    setParamValue: rawSetParamValue,
    clearAllFacets,
    toggleParamValue: rawToggleParamValue,
    currentText,
    setCurrentText,
    setCurrentTextAndQuery,
  } = useResourceSearchParams({
    searchParams,
    setSearchParams,
    facets: FACET_NAMES,
    onFacetsChange,
  })
  const { setParamValue, toggleParamValue } = useTrackedFilterSetters({
    setParamValue: rawSetParamValue,
    toggleParamValue: rawToggleParamValue,
  })
  useEffect(() => {
    setCurrentText(params.q ?? "")
  }, [params, setCurrentText])

  const page = +(searchParams.get("page") ?? "1")
  const isHybridSearch = useHybridSearchEnabled()
  const Display = isHybridSearch ? HybridSearchDisplay : SearchDisplay
  const facetNames = useMemo(() => FACET_NAMES, [])

  return (
    <Section aria-labelledby="all-credentials-title">
      <Container>
        <Header>
          <TitleBlock>
            <Rule aria-hidden />
            <Title id="all-credentials-title">
              All credentials
              {total.data ? <span>({total.data.count})</span> : null}
            </Title>
          </TitleBlock>
          <Cta href={ALL_CREDENTIALS_HREF}>
            See every credential on MIT Learn
          </Cta>
        </Header>
        <Description>
          Every paid MIT course, module, and program that ends in a certificate
          or credential: academic, Universal Learning, and professional.
        </Description>
        <Display
          filterBarSlot={(aggregations) => (
            <TopicSearchFilterBar
              facets={["topic", "delivery", "free"]}
              freeLabel="Free to audit"
              showFreeCount
              currentText={currentText}
              setCurrentText={setCurrentText}
              setCurrentTextAndQuery={setCurrentTextAndQuery}
              setPage={setPage}
              params={params}
              setParamValue={setParamValue}
              toggleParamValue={toggleParamValue}
              aggregations={aggregations}
              resourceTypeGroup={null}
            />
          )}
          drawerSearchSlot={
            <SearchField
              value={currentText}
              placeholder="Search for courses, programs, and learning materials..."
              onChange={(e) => setCurrentText(e.target.value)}
              onSubmit={(e) => setCurrentTextAndQuery(e.target.value)}
              onClear={() => setCurrentTextAndQuery("")}
              setPage={setPage}
            />
          }
          resultsHeadingEl="h3"
          filterHeadingEl="h3"
          page={page}
          setSearchParams={setSearchParams}
          requestParams={params}
          setPage={setPage}
          facetManifest={FACET_MANIFEST}
          facetNames={facetNames}
          constantSearchParams={CONSTANT_SEARCH_PARAMS}
          hasFacets={hasFacets}
          setParamValue={setParamValue}
          clearAllFacets={clearAllFacets}
          toggleParamValue={toggleParamValue}
          showProfessionalToggle={false}
          resultsLayout="cards"
          tabs={EARN_TABS}
        />
        <Note>Each course page has current dates and prices.</Note>
      </Container>
    </Section>
  )
}

export default CredentialsSection
