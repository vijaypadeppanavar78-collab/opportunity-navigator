import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/features/auth/components/login-form";
import { SignupForm } from "@/features/auth/components/signup-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe("Auth forms", () => {
  it("renders accessible labels and shows session expired banner on LoginForm", () => {
    render(<LoginForm reason="session_expired" />);

    expect(screen.getByText(/please sign in to continue/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });

  it("shows validation error on empty LoginForm submit", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter your username/i)).toBeInTheDocument();
    });
  });

  it("requires privacy acknowledgement and matching confirm password on SignupForm", async () => {
    render(<SignupForm />);

    fireEvent.change(screen.getByLabelText(/display name/i), {
      target: { value: "Aarav" },
    });
    fireEvent.change(screen.getByLabelText(/username/i), {
      target: { value: "aarav_01" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password1" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "Password1" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/please review and acknowledge the child safety and privacy notice/i)
      ).toBeInTheDocument();
    });
  });
});
