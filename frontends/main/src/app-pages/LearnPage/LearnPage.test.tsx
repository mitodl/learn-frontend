import React from "react"
import { setMockResponse, urls } from "api/test-utils"
import {
  learningResources as resourceFactories,
  testimonials as testimonialFactories,
} from "api/test-utils/factories"
import type { Attestation } from "api/v0"
import type { LearningResource, LearningResourceBaseDepartment } from "api"
import {
  renderWithProviders,
  screen,
  user,
  waitFor,
  within,
} from "@/test-utils"
import {
  ABOUT,
  DEPARTMENTS,
  EARN,
  OCW_GIVE_URL,
  RECOMMENDER_QUERY_PARAM,
  SUPPORT,
} from "@/common/urls"
import { FeatureFlags } from "@/common/feature_flags"
import { useFeatureFlag } from "@/common/useFeatureFlag"
import { FEATURED_TESTIMONIAL_PARAMS } from "@/page-components/LearnerStories/queryParams"
import LearnPage from "./LearnPage"
import { upcomingCourses } from "./StartingSoonSection"
import {
  FREE_COURSES,
  ONLINE_COURSES,
  SELF_STUDY_COURSES,
  UPCOMING_COURSES,
} from "./links"
import {
  FEATURED_COURSES_SLUG,
  LEARN_LISTS_PARAMS,
  RECOMMENDED_PATH_SLUG,
  STARTING_SOON_PARAMS,
  featuredCourseIds,
  recommendedPathIds,
} from "./queryParams"

jest.mock("@/common/analytics/posthog", () => ({
  capturePostHog: jest.fn(),
  initPostHog: jest.fn(),
}))

jest.mock("@/common/useFeatureFlag")
const mockUseFeatureFlag = jest.mocked(useFeatureFlag)

/** A department; `linked: false` leaves it without a page. */
const department = (id: string, linked = true) =>
  resourceFactories.department({
    department_id: id,
    name: `Department ${id}`,
    channel_url: linked ? `https://learn.mit.edu/c/department/${id}/` : null,
  })

/** A free course starting `days` from now; negative days have passed. */
const startingCourse = (title: string, days: number) =>
  resourceFactories.course({
    title,
    free: true,
    next_start_date: new Date(Date.now() + days * DAY).toISOString(),
  })
const DAY = 24 * 60 * 60 * 1000

/** A slot as the API returns it: only slots with a learning path. */
const slot = (slug: string, title: string, items: LearningResource[]) => ({
  slug,
  resource_list_id: 100,
  title,
  description: `About ${title}.`,
  resource_ids: items.map((item) => item.id),
})

/**
 * The bulk request for a slot's courses, answered out of the slot's order:
 * the sections put them back in it.
 */
const mockCourses = (ids: number[], items: LearningResource[]) => {
  const shown = items.filter((item) => ids.includes(item.id)).reverse()
  setMockResponse.get(urls.learningResources.list({ resource_id: ids }), {
    count: shown.length,
    next: null,
    previous: null,
    results: shown,
  })
}

const setup = ({
  featured = [],
  path = [],
  stories = [],
  departments = [],
  courses = [],
}: {
  /** The `learn` slot's courses, in order; none leaves the slot empty. */
  featured?: LearningResource[]
  /** The recommended path's courses, in order; none leaves its slot empty. */
  path?: LearningResource[]
  stories?: Attestation[]
  departments?: LearningResourceBaseDepartment[]
  courses?: LearningResource[]
} = {}) => {
  setMockResponse.get(urls.userMe.get(), { is_authenticated: false })
  const lists = [
    ...(featured.length
      ? [slot(FEATURED_COURSES_SLUG, "Featured free courses", featured)]
      : []),
    ...(path.length
      ? [slot(RECOMMENDED_PATH_SLUG, "Introductory programming", path)]
      : []),
  ]
  setMockResponse.get(urls.featuredLists.list(LEARN_LISTS_PARAMS), {
    count: lists.length,
    next: null,
    previous: null,
    results: lists,
  })
  mockCourses(featuredCourseIds(lists), featured)
  mockCourses(recommendedPathIds(lists), path)
  setMockResponse.get(urls.search.resources(STARTING_SOON_PARAMS), {
    count: courses.length,
    next: null,
    previous: null,
    results: courses,
    metadata: { aggregations: {}, suggestions: [] },
  })
  // Two schools, as departments come grouped by school.
  const half = Math.ceil(departments.length / 2)
  setMockResponse.get(urls.schools.list(), {
    count: 2,
    next: null,
    previous: null,
    results: [
      resourceFactories.school({ departments: departments.slice(0, half) }),
      resourceFactories.school({ departments: departments.slice(half) }),
    ],
  })
  setMockResponse.get(urls.testimonials.list(FEATURED_TESTIMONIAL_PARAMS), {
    count: stories.length,
    next: null,
    previous: null,
    results: stories,
  })
  return renderWithProviders(<LearnPage />)
}

describe("LearnPage", () => {
  afterEach(() => {
    jest.useRealTimers()
  })

  test("the hero's search stays within free courses", async () => {
    const { location } = setup()
    screen.getByRole("heading", {
      level: 1,
      name: "MIT courses. Free to learn",
    })
    const searchbox = screen.getByRole("textbox", { name: /search for/i })
    await user.click(searchbox)
    await user.paste("physics")
    await user.type(searchbox, "[Enter]")
    expect(location.current.pathname).toBe("/search")
    expect(Object.fromEntries(location.current.searchParams)).toEqual({
      resource_type_group: "course",
      free: "true",
      q: "physics",
    })
  })

  test("an empty search goes to all free courses", async () => {
    const { location } = setup()
    await user.click(screen.getByRole("button", { name: /search/i }))
    expect(Object.fromEntries(location.current.searchParams)).toEqual({
      resource_type_group: "course",
      free: "true",
    })
  })

  test("the topic pills open their topic pages", () => {
    setup()
    expect(
      ["Mathematics", "Economics", "Humanities"].map((name) =>
        screen.getByRole("link", { name }).getAttribute("href"),
      ),
    ).toEqual([
      "/c/topic/mathematics",
      "/c/topic/economics",
      "/c/topic/humanities",
    ])
    expect(screen.getByRole("link", { name: "All Topics" })).toHaveAttribute(
      "href",
      "/topics",
    )
  })

  test("AskTIM opens the recommendation bot's drawer", async () => {
    const { location } = setup()
    await user.click(screen.getByRole("link", { name: /^Ask\s?TIM$/ }))
    expect(location.current.searchParams.has(RECOMMENDER_QUERY_PARAM)).toBe(
      true,
    )
    expect(
      await screen.findByTestId("ai-chat-entry-screen"),
    ).toBeInTheDocument()
  })

  test("the open-education strip counts its years and links to About", () => {
    jest.useFakeTimers({ now: new Date("2027-06-01T12:00:00Z") })
    setup()
    const strip = screen.getByRole("complementary", {
      name: "Open education at MIT",
    })
    within(strip).getByText("26 years")
    within(strip).getByText(/since 2001/)
    within(strip).getByText("2,700+")
    expect(
      within(strip).getByRole("link", {
        name: "Our commitment to open learning",
      }),
    ).toHaveAttribute("href", ABOUT)
  })

  test.each([
    { supportPageOn: true, href: SUPPORT },
    { supportPageOn: false, href: OCW_GIVE_URL },
  ])(
    "Support our mission links to $href when the Support page flag is $supportPageOn",
    ({ supportPageOn, href }) => {
      mockUseFeatureFlag.mockImplementation(
        (flag) => flag === FeatureFlags.SupportPage && supportPageOn,
      )
      setup()
      expect(
        screen.getByRole("link", { name: "Support our mission" }),
      ).toHaveAttribute("href", href)
    },
  )

  test("the two ways to study link to their searches", () => {
    setup()
    expect(
      screen.getByRole("link", { name: "Browse self-study courses" }),
    ).toHaveAttribute("href", SELF_STUDY_COURSES)
    expect(
      screen.getByRole("link", { name: "Browse online courses" }),
    ).toHaveAttribute("href", ONLINE_COURSES)
  })

  test("the comparison button shows and hides the comparison table", async () => {
    setup()
    const toggle = screen.getByRole("button", { name: "Compare study options" })
    expect(toggle).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("table")).not.toBeInTheDocument()

    await user.click(toggle)
    expect(toggle).toHaveAccessibleName("Hide comparison")
    expect(toggle).toHaveAttribute("aria-expanded", "true")
    const table = screen.getByRole("table", {
      name: "Self-study and online courses compared",
    })
    expect(toggle).toHaveAttribute(
      "aria-controls",
      table.parentElement!.getAttribute("id"),
    )
    const pace = within(table).getByRole("row", { name: /^Pace/ })
    expect(
      within(pace)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["Your own", "Self-paced or scheduled"])

    await user.click(toggle)
    expect(toggle).toHaveAccessibleName("Compare study options")
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  test("the Earn banner links to credentials", () => {
    setup()
    screen.getByRole("heading", {
      level: 2,
      name: "Interested in Earning a Credential?",
    })
    expect(
      screen.getByRole("link", { name: "Browse credentials" }),
    ).toHaveAttribute("href", EARN)
  })

  test("From Our Community shows the featured learner stories", async () => {
    const story = testimonialFactories.testimonial({
      quote: "Nobody made me feel I didn’t belong.",
    })
    setup({ stories: [story] })
    await screen.findByText(`“${story.quote}”`)
    screen.getByRole("heading", { level: 2, name: "From Our Community" })
  })

  test("From Our Community is left out when there are no stories", async () => {
    setup()
    // While the stories load, the title shows above a placeholder.
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "From Our Community" }),
      ).not.toBeInTheDocument(),
    )
  })

  test("Browse by Department shows the first 12 departments by number", async () => {
    const ids = ["HST", "10", "2", "21A", "1", "21G", "7", "CMS-W", "9"]
    setup({
      departments: [
        ...ids.map((id) => department(id)),
        ...["18", "14", "15", "8", "6"].map((id) => department(id)),
        department("3", false),
      ],
    })
    const section = (
      await screen.findByRole("heading", { name: "Browse by Department" })
    ).closest("section")!
    const tiles = within(section).getAllByRole("listitem")
    expect(tiles.map((tile) => tile.textContent)).toEqual(
      ["1", "2", "6", "7", "8", "9", "10", "14", "15", "18", "21A", "21G"].map(
        (id) => `${id} Department ${id}`,
      ),
    )
    expect(
      within(section).getByRole("link", { name: "1 Department 1" }),
    ).toHaveAttribute("href", "/c/department/1")
    // Next's Link drops the trailing slash.
    expect(
      within(section).getByRole("link", { name: "All departments" }),
    ).toHaveAttribute("href", DEPARTMENTS.replace(/\/$/, ""))
  })

  test("Browse by Department is left out without department pages", async () => {
    setup({ departments: [department("1", false)] })
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "From Our Community" }),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByRole("heading", { name: "Browse by Department" }),
    ).not.toBeInTheDocument()
  })

  test("Starting Soon counts down to the next course and lists the rest", async () => {
    setup({
      courses: [
        startingCourse("Already started", -1),
        startingCourse("Next course", 7),
        ...[1, 2, 3, 4, 5].map((n) =>
          startingCourse(`Later course ${n}`, 7 + n),
        ),
      ],
    })
    const section = (
      await screen.findByRole("heading", { name: "Starting Soon" })
    ).closest("section")!
    within(section).getByText("7 Days")
    within(section).getByRole("heading", { name: "Next course" })
    const list = within(section).getByRole("list", {
      name: "More courses starting soon",
    })
    expect(
      within(list)
        .getAllByRole("heading")
        .map((heading) => heading.textContent),
    ).toEqual([1, 2, 3, 4].map((n) => `Later course ${n}`))
    expect(within(section).queryByText("Already started")).toBeNull()
    expect(
      within(section).getByRole("link", { name: "All upcoming courses" }),
    ).toHaveAttribute("href", UPCOMING_COURSES)
  })

  test("Starting Soon is left out when no course has a start date ahead", async () => {
    setup({
      courses: [
        startingCourse("Already started", -1),
        resourceFactories.course({ free: true, next_start_date: null }),
      ],
    })
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "From Our Community" }),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByRole("heading", { name: "Starting Soon" }),
    ).not.toBeInTheDocument()
  })

  test("Featured Courses shows the slot's first 7 courses in its order", async () => {
    const featured = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
      resourceFactories.course({ title: `Featured course ${n}` }),
    )
    setup({ featured })
    // Rendering the whole page with seven courses is slow under a parallel
    // run, so this allows more than the default 1s.
    const section = (
      await screen.findByRole(
        "heading",
        { name: "Featured Courses" },
        { timeout: 5000 },
      )
    ).closest("section")!
    await waitFor(
      () =>
        expect(
          within(section)
            .getAllByRole("heading", { level: 3 })
            .map((heading) => heading.textContent),
        ).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `Featured course ${n}`)),
      { timeout: 5000 },
    )
    expect(
      within(section).getByRole("link", { name: "Browse all courses" }),
    ).toHaveAttribute("href", FREE_COURSES)
  })

  test("Featured Courses is left out while its slot is empty", async () => {
    setup()
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "From Our Community" }),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByRole("heading", { name: "Featured Courses" }),
    ).not.toBeInTheDocument()
  })

  test("Recommended Path lists the path's courses in order", async () => {
    const path = [1, 2, 3, 4, 5].map((n) =>
      resourceFactories.course({
        title: `Path course ${n}`,
        platform: { code: "ocw", name: "MIT OpenCourseWare" },
      }),
    )
    setup({ path })
    const section = (
      await screen.findByRole("heading", { name: "Introductory programming" })
    ).closest("section")!
    within(section).getByText("Recommended path")
    within(section).getByText("About Introductory programming.")
    within(section).getByText("5 courses / Self-study", {
      normalizer: (t) => t.replace(/\s+/g, " "),
    })
    const steps = within(section).getByRole("list", {
      name: "Introductory programming courses",
    })
    await waitFor(() =>
      expect(
        within(steps)
          .getAllByRole("heading")
          .map((heading) => heading.textContent),
      ).toEqual([1, 2, 3, 4, 5].map((n) => `Path course ${n}`)),
    )
    // No public page for a learning path yet.
    expect(
      within(section).queryByRole("link", { name: "View learning path" }),
    ).toBeNull()
  })

  test("Recommended Path leaves out Self-study when a course isn't on OCW", async () => {
    setup({
      path: [
        resourceFactories.course({
          platform: { code: "ocw", name: "MIT OpenCourseWare" },
        }),
        resourceFactories.course({
          platform: { code: "mitxonline", name: "MITx Online" },
        }),
      ],
    })
    await screen.findByText("2 courses")
  })

  test("Starting Soon shows each course's duration, delivery and pace", async () => {
    const facts = (duration: string) =>
      ({
        duration,
        delivery: [{ code: "online", name: "Online" }],
        pace: [{ code: "instructor_paced", name: "Instructor-paced" }],
      }) as Partial<LearningResource>
    setup({
      courses: [
        { ...startingCourse("Next course", 7), ...facts("4 weeks") },
        { ...startingCourse("Later course", 9), ...facts("2 weeks") },
      ] as LearningResource[],
    })
    const section = (
      await screen.findByRole("heading", { name: "Starting Soon" })
    ).closest("section")!
    // The next course's card shows them as its details.
    within(section).getByText("4 weeks · Online · Instructor-paced")
    // A listed course shows them on one line under its title.
    const list = within(section).getByRole("list", {
      name: "More courses starting soon",
    })
    within(list).getByText("2 weeks · Online · Instructor-paced")
  })

  test("Recommended Path counts the whole path and shows each course's number", async () => {
    const path = Array.from({ length: 12 }, (_, i) =>
      resourceFactories.course({
        title: `Path course ${i + 1}`,
        platform: { code: "ocw", name: "MIT OpenCourseWare" },
        course: {
          course_numbers: [
            {
              value: `6.10${i}`,
              listing_type: "primary",
              department: { department_id: "6", name: "EECS" },
            },
          ],
        },
      } as Partial<LearningResource>),
    )
    setup({ path })
    const section = (
      await screen.findByRole("heading", { name: "Introductory programming" })
    ).closest("section")!
    // Ten courses are listed, but the path has twelve.
    within(section).getByText("12 courses / Self-study", {
      normalizer: (t) => t.replace(/\s+/g, " "),
    })
    const steps = within(section).getByRole("list", {
      name: "Introductory programming courses",
    })
    await waitFor(() =>
      expect(within(steps).getAllByRole("heading")).toHaveLength(10),
    )
    within(steps).getByText("6.100")
    within(steps).getByText("6.109")
  })

  test("Recommended Path is left out while its slot is empty", async () => {
    setup()
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "From Our Community" }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.queryByText("Recommended path")).not.toBeInTheDocument()
  })
})

describe("upcomingCourses", () => {
  test("keeps the courses starting after the given time, as of that time", () => {
    const asOf = Date.UTC(2027, 0, 5, 12)
    const at = (title: string, iso: string) =>
      resourceFactories.course({ title, next_start_date: iso })
    const courses = [
      at("Started before", "2027-01-05T11:00:00Z"),
      // Already started by now, but still ahead as of when the list was fetched.
      at("Starts after", "2027-01-05T13:00:00Z"),
      resourceFactories.course({ title: "No date", next_start_date: null }),
    ]
    expect(upcomingCourses(courses, asOf).map((c) => c.title)).toEqual([
      "Starts after",
    ])
  })
})
