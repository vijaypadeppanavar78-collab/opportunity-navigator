import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/(public)/page";

describe("HomePage", () => {
  it("renders the Opportunity Navigator heading and core exploration categories", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        name: /explore your interests safely, at your own pace/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByText(/sports & athletics/i)).toBeInTheDocument();
    expect(screen.getByText(/gaming industry/i)).toBeInTheDocument();
    expect(screen.getByText(/music & performing arts/i)).toBeInTheDocument();
  });
});
