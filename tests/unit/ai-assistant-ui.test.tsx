import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AiGuidanceAssistant } from "@/features/ai/components/ai-guidance-assistant";

describe("AiGuidanceAssistant UI", () => {
  it("shows fallback navigation links when AI kill switch is disabled", () => {
    render(
      <AiGuidanceAssistant
        aiEnabled={false}
        disabledReason="Paused for review."
      />
    );

    expect(
      screen.getByText(/ai guidance assistant is currently paused/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse explore/i })).toHaveAttribute(
      "href",
      "/explore"
    );
    expect(screen.getByRole("link", { name: /open pathways/i })).toHaveAttribute(
      "href",
      "/pathways"
    );
    expect(screen.getByRole("link", { name: /browse opportunities/i })).toHaveAttribute(
      "href",
      "/opportunities"
    );
  });

  it("renders clear AI-generated guidance badge and starter questions when enabled", () => {
    render(<AiGuidanceAssistant aiEnabled defaultGradeBand="middle_school" />);

    expect(screen.getByText("AI-generated guidance")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ask assistant/i })).toBeInTheDocument();
  });
});
