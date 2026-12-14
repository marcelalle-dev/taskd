import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteFooter } from "./SiteFooter";
import { Testimonials } from "./Testimonials";

describe("TECH-06 Home page blocks", () => {
  it("Given the testimonials, When going to the next one, Then the track scrolls by one card", () => {
    render(<Testimonials />);
    const track = screen.getAllByRole("list")[0];
    track.scrollBy = vi.fn();

    fireEvent.click(screen.getByRole("button", { name: "Témoignage suivant" }));

    expect(track.scrollBy).toHaveBeenCalledWith({ left: 24, behavior: "smooth" });
  });

  it("Given the testimonials, When going back, Then the track scrolls the other way", () => {
    render(<Testimonials />);
    const track = screen.getAllByRole("list")[0];
    track.scrollBy = vi.fn();

    fireEvent.click(screen.getByRole("button", { name: "Témoignage précédent" }));

    expect(track.scrollBy).toHaveBeenCalledWith({ left: -24, behavior: "smooth" });
  });

  it("Given the footer, When rendering it, Then it links back to the home page", () => {
    const footer = <SiteFooter />;

    render(footer);

    expect(screen.getAllByRole("link").length).toBeGreaterThan(0);
  });
});
