import React from "react"
import { factories, setMockResponse, urls } from "api/test-utils"
import { act, renderWithProviders, screen, waitFor } from "@/test-utils"
import { useFeatureFlag } from "@/common/useFeatureFlag"
import { FeatureFlagsSettledContext } from "@/common/useFeatureFlagsSettled"
import { userQueries } from "api/hooks/user"
import type { User } from "api/hooks/user"
import { ContactUsLauncher } from "@mitodl/smoot-design/contact-us"
import ContactUsLauncherGate from "./ContactUsLauncherGate"

jest.mock("@/common/useFeatureFlag")
jest.mock("@mitodl/smoot-design/contact-us", () => ({
  ContactUsLauncher: jest.fn(() => <div data-testid="launcher" />),
}))

const mockEnabled = jest.mocked(useFeatureFlag)
const mockLauncher = jest.mocked(ContactUsLauncher)

const ENDPOINT = "https://learn-ai.test/http/support_agent/"

describe("ContactUsLauncherGate", () => {
  const original = process.env.NEXT_PUBLIC_LEARN_AI_SUPPORT_ENDPOINT

  beforeEach(() => {
    process.env.NEXT_PUBLIC_LEARN_AI_SUPPORT_ENDPOINT = ENDPOINT
    mockLauncher.mockClear()
  })
  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_LEARN_AI_SUPPORT_ENDPOINT
    } else {
      process.env.NEXT_PUBLIC_LEARN_AI_SUPPORT_ENDPOINT = original
    }
  })

  test("renders the launcher and forwards the signed-in email, name and username", () => {
    mockEnabled.mockReturnValue(true)
    renderWithProviders(<ContactUsLauncherGate />, {
      user: factories.user.user({
        is_authenticated: true,
        email: "learner@example.com",
        username: "ada",
        profile: { name: "Ada Lovelace" },
      }),
    })
    expect(screen.getByTestId("launcher")).toBeInTheDocument()
    expect(mockLauncher.mock.calls[0][0].settings.chat?.requestBody).toEqual({
      user_email: "learner@example.com",
      user_name: "Ada Lovelace",
      user_username: "ada",
    })
  })

  test("omits the name and username when the learner has neither", () => {
    mockEnabled.mockReturnValue(true)
    renderWithProviders(<ContactUsLauncherGate />, {
      user: factories.user.user({
        is_authenticated: true,
        email: "learner@example.com",
        username: "",
        profile: { name: "" },
      }),
    })
    expect(mockLauncher.mock.calls[0][0].settings.chat?.requestBody).toEqual({
      user_email: "learner@example.com",
    })
  })

  test("renders the launcher with no user_email for an anonymous learner", () => {
    mockEnabled.mockReturnValue(true)
    renderWithProviders(<ContactUsLauncherGate />, {
      user: { is_authenticated: false },
    })
    expect(screen.getByTestId("launcher")).toBeInTheDocument()
    expect(
      mockLauncher.mock.calls[0][0].settings.chat?.requestBody,
    ).toBeUndefined()
  })

  test("waits for the user, so the launcher never mounts as signed out first", async () => {
    mockEnabled.mockReturnValue(true)
    const me = Promise.withResolvers<User>()
    setMockResponse.get(urls.userMe.get(), me.promise)
    renderWithProviders(<ContactUsLauncherGate />)
    expect(screen.queryByTestId("launcher")).not.toBeInTheDocument()

    me.resolve(factories.user.user({ is_authenticated: true, username: "ada" }))
    await screen.findByTestId("launcher")
    expect(
      mockLauncher.mock.calls[0][0].settings.chat?.requestBody,
    ).toMatchObject({ user_username: "ada" })
  })

  test("renders the launcher as signed out when the user can't be loaded", async () => {
    mockEnabled.mockReturnValue(true)
    setMockResponse.get(urls.userMe.get(), {}, { code: 500 })
    renderWithProviders(<ContactUsLauncherGate />)
    await screen.findByTestId("launcher")
    expect(
      mockLauncher.mock.calls[0][0].settings.chat?.requestBody,
    ).toBeUndefined()
  })

  test("keeps the launcher up while a failed user request is retried", async () => {
    mockEnabled.mockReturnValue(true)
    setMockResponse.get(urls.userMe.get(), {}, { code: 500 })
    const { queryClient } = renderWithProviders(<ContactUsLauncherGate />)
    await screen.findByTestId("launcher")

    setMockResponse.get(urls.userMe.get(), new Promise(() => {}))
    act(() => {
      queryClient.refetchQueries(userQueries.me())
    })
    await waitFor(() => expect(queryClient.isFetching()).toBe(1))
    expect(screen.getByTestId("launcher")).toBeInTheDocument()
  })

  test("doesn't wait for flags to settle", () => {
    mockEnabled.mockReturnValue(true)
    renderWithProviders(
      <FeatureFlagsSettledContext.Provider value={false}>
        <ContactUsLauncherGate />
      </FeatureFlagsSettledContext.Provider>,
      { user: { is_authenticated: false } },
    )
    expect(screen.getByTestId("launcher")).toBeInTheDocument()
  })

  test("renders nothing when the flag is disabled", () => {
    mockEnabled.mockReturnValue(false)
    renderWithProviders(<ContactUsLauncherGate />, {
      user: { is_authenticated: false },
    })
    expect(screen.queryByTestId("launcher")).not.toBeInTheDocument()
  })

  test("renders nothing when the endpoint is unset", () => {
    delete process.env.NEXT_PUBLIC_LEARN_AI_SUPPORT_ENDPOINT
    mockEnabled.mockReturnValue(true)
    renderWithProviders(<ContactUsLauncherGate />, {
      user: { is_authenticated: false },
    })
    expect(screen.queryByTestId("launcher")).not.toBeInTheDocument()
  })

  test("keeps the same settings object across re-renders", () => {
    mockEnabled.mockReturnValue(true)
    const { view } = renderWithProviders(<ContactUsLauncherGate />, {
      user: { is_authenticated: true, email: "learner@example.com" },
    })
    view.rerender(<ContactUsLauncherGate />)
    expect(mockLauncher.mock.calls.length).toBeGreaterThan(1)
    const first = mockLauncher.mock.calls[0][0].settings
    const last = mockLauncher.mock.calls.at(-1)![0].settings
    expect(last).toBe(first)
  })
})
