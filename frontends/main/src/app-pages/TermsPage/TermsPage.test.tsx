import React from "react"
import { screen, setMockResponse, renderWithProviders } from "@/test-utils"
import { urls } from "api/test-utils"
import { Permission } from "api/hooks/user"
import { assertHeadings } from "ol-test-utilities"
import TermsPage, { OPEN_LICENSE_ID } from "./TermsPage"

describe("TermsPage", () => {
  test("Renders title", async () => {
    setMockResponse.get(urls.userMe.get(), {
      [Permission.Authenticated]: true,
    })

    renderWithProviders(<TermsPage />)
    screen.getByRole("heading", {
      name: "Terms of Service",
    })
  })

  test("Renders the Openly Licensed Content section with a linkable anchor", async () => {
    setMockResponse.get(urls.userMe.get(), {
      [Permission.Authenticated]: true,
    })

    renderWithProviders(<TermsPage />)
    const heading = screen.getByRole("heading", {
      name: "Openly Licensed Content",
    })
    expect(heading).toHaveAttribute("id", OPEN_LICENSE_ID)
    const links = screen.getAllByRole("link", {
      name: "Openly Licensed Content",
    })
    expect(links.length).toBe(2)
    links.forEach((link) => {
      expect(link).toHaveAttribute("href", `#${OPEN_LICENSE_ID}`)
    })
  })

  test("headings", () => {
    setMockResponse.get(urls.userMe.get(), {
      [Permission.Authenticated]: true,
    })

    renderWithProviders(<TermsPage />)
    assertHeadings([
      { level: 1, name: "Terms of Service" },
      { level: 2, name: "Rules for Online Conduct" },
      { level: 2, name: "User Accounts and Authority" },
      { level: 2, name: "Your Right to Use Content on the Site" },
      { level: 2, name: "Openly Licensed Content" },
      { level: 3, name: "Creative Commons License" },
      { level: 2, name: "User Postings" },
      { level: 3, name: "User Representations and Warranties." },
      { level: 3, name: "License Grant to MIT Learn." },
      { level: 3, name: "License Grant to MIT Learn Users." },
      { level: 2, name: "Use of AI Technology" },
      { level: 3, name: "AI Tutor Chatbot:" },
      { level: 3, name: "Use for AI Training:" },
      { level: 2, name: "Certificates of Completion" },
      { level: 2, name: "ID Verified Proctoring" },
      { level: 2, name: "Registration" },
      { level: 3, name: "REGISTRATION AND ENROLLMENT:" },
      { level: 4, name: "Registration process." },
      { level: 4, name: "Entrance Survey." },
      { level: 3, name: "REGISTRATION, ENROLLMENT, PAYMENT, AND REFUNDS:" },
      { level: 4, name: "Enrollment deadlines." },
      { level: 4, name: "Payment." },
      { level: 4, name: "Refunds." },
      { level: 4, name: "Enrollment code and Coupon Codes." },
      { level: 4, name: "Bundled MicroMasters Purchases." },
      { level: 4, name: "Transfers / Substitutions / Deferments." },
      { level: 4, name: "No Other Enrollment." },
      { level: 2, name: "Trademarks" },
      { level: 2, name: "Digital Millennium Copyright Act" },
      {
        level: 2,
        name: "Disclaimers of Warranty / Limitations of Liabilities",
      },
      { level: 3, name: "User Postings Disclaimer." },
      { level: 3, name: "Minors." },
      { level: 3, name: "Links to Other Sites." },
      { level: 2, name: "Indemnification" },
      { level: 2, name: "Miscellaneous" },
      { level: 3, name: "Termination Rights:" },
      { level: 3, name: "Entire Agreement." },
      { level: 3, name: "Waiver and Severability of TOS." },
      { level: 3, name: "Choice of Law/Forum Selection." },
    ])
  })
})
