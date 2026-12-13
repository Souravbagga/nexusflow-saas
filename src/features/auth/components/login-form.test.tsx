// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

// The server action is replaced: these tests cover the form's behaviour,
// not Supabase. Auth against a real project is covered by Playwright.
const signIn = vi.fn();
vi.mock("../actions", () => ({ signIn: (...args: unknown[]) => signIn(...args) }));

describe("LoginForm", () => {
  beforeEach(() => signIn.mockReset());

  it("validates in the browser before calling the server", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter your email address")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(signIn).not.toHaveBeenCalled();
  });

  it("submits values and the next path, then shows a server error", async () => {
    signIn.mockResolvedValue({ ok: false, error: "Incorrect email or password." });
    const user = userEvent.setup();
    render(<LoginForm next="/w/acme/projects" />);

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "secret-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
    expect(signIn).toHaveBeenCalledWith(
      { email: "ada@example.com", password: "secret-pass" },
      "/w/acme/projects",
    );
  });

  it("maps server-side field errors onto fields", async () => {
    signIn.mockResolvedValue({
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: { email: ["Enter a valid email address"] },
    });
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "x");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const password = screen.getByLabelText("Password");

    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
  });
});
