// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import GermanError from "../(de)/error";
import EnglishError from "../(en)/en/error";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/app/components/BrandHeader", () => ({ BrandHeader: () => null }));

async function render(page: React.ReactElement) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () => {
    root.render(page);
  });
  return { container, unmount: () => act(async () => root.unmount()) };
}

const props = (retry: () => void) => ({ error: new Error("connect ECONNREFUSED"), reset: () => {}, retry });

describe("error pages", () => {
  it("explain in their language, without the error's details, and retry on click", async () => {
    const retry = vi.fn();
    const { container, unmount } = await render(<GermanError {...props(retry)} />);
    expect(container.querySelector("h1")?.textContent).toBe("Es ist ein Fehler aufgetreten");
    expect(container.textContent).not.toContain("ECONNREFUSED");
    expect(container.querySelector('a[href="/"]')).not.toBeNull();
    await act(async () => {
      container.querySelector("button")?.click();
    });
    expect(retry).toHaveBeenCalledOnce();
    await unmount();
  });

  it("in English, link to the English home page", async () => {
    const { container, unmount } = await render(<EnglishError {...props(() => {})} />);
    expect(container.querySelector("h1")?.textContent).toBe("Something went wrong");
    expect(container.querySelector("button")?.textContent).toBe("Try again");
    expect(container.querySelector('a[href="/en"]')).not.toBeNull();
    await unmount();
  });
});
