import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ReportDialog,
  ReportShelterAction,
} from "../src/components/Complaints/ReportDialog";
import { complaintApi } from "../src/api/complaints";
let role = "adopter";
let signedIn = true;
vi.mock("../src/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: signedIn ? { role } : null,
    isAuthenticated: signedIn,
  }),
}));
vi.mock("../src/api/complaints", async (importOriginal) => ({
  ...(await importOriginal<any>()),
  complaintApi: { submit: vi.fn() },
}));
let host: HTMLDivElement, root: Root;
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  role = "adopter";
  signedIn = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  HTMLDialogElement.prototype.showModal = vi.fn();
  vi.mocked(complaintApi.submit).mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});
const context = {
  shelterId: "shelter",
  shelterName: "DEMO Shelter",
  conversationId: "conversation",
  messages: [
    { id: "message", sender_name: "Shelter", content: "Chosen message" } as any,
  ],
  selectedMessageId: "message",
};
async function mount() {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <ReportDialog context={context} onClose={() => {}} />
      </MemoryRouter>,
    ),
  );
}
async function fill() {
  await act(async () => {
    const select = host.querySelector("select")!;
    select.value = "Other concerns";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    const text = host.querySelector("textarea")!;
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )!.set!.call(text, "Demonstration description for review");
    text.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => {
    (
      host.querySelector("[name=accuracy_confirmed]") as HTMLInputElement
    ).click();
  });
}
it("reuses chat context, selects only chosen evidence, and reports success only after backend confirmation", async () => {
  await mount();
  await fill();
  expect(complaintApi.submit).not.toHaveBeenCalled();
  let resolve: any;
  vi.mocked(complaintApi.submit).mockReturnValue(
    new Promise((r) => {
      resolve = r;
    }),
  );
  await act(async () =>
    host
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
  expect(host.textContent).not.toContain("Report saved:");
  expect(host.textContent).toContain("Saving...");
  const [data, conv] = vi.mocked(complaintApi.submit).mock.calls[0];
  expect(conv).toBe("conversation");
  expect(data.get("message_ids")).toBe('["message"]');
  expect(data.get("accuracy_confirmed")).toBe("true");
  expect(data.get("client_id")).toBeTruthy();
  await act(async () => resolve({ id: "report", reference: "SR-DEMO" }));
  expect(host.textContent).toContain("Report Submitted Successfully");
  expect(host.textContent).toContain("SR-DEMO");
  expect(host.querySelector("a")?.getAttribute("href")).toBe("/complaints/report");
});
it("preserves inputs and shows error without false success when backend rejects", async () => {
  vi.mocked(complaintApi.submit).mockRejectedValue({
    response: { data: { detail: "Evidence rejected" } },
  });
  await mount();
  await fill();
  await act(async () =>
    host
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
  expect(host.textContent).toContain("Evidence rejected");
  expect(host.textContent).not.toContain("Report saved:");
  expect(host.querySelector("textarea")!.value).toContain("Demonstration");
});
it("shows emergency safety notice without inventing emergency contacts", async () => {
  await mount();
  await act(async () => {
    const select = host.querySelector("select")!;
    select.value = "Animal abuse or neglect";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(host.textContent).toContain(
    "Do not wait for an online complaint investigation.",
  );
});
it("requires guests to log in and hides shelter reporting from administrative public accounts", async () => {
  signedIn = false;
  await act(async () =>
    root.render(
      <MemoryRouter>
        <ReportShelterAction {...context} />
      </MemoryRouter>,
    ),
  );
  expect(host.querySelector("a")!.textContent).toContain("Log in");
  signedIn = true;
  role = "platform_admin";
  await act(async () =>
    root.render(
      <MemoryRouter>
        <ReportShelterAction {...context} />
      </MemoryRouter>,
    ),
  );
  expect(host.textContent).toBe("");
});

it("file-picker cancellation preserves the whole report without dismissal or submission", async () => {
  const close = vi.fn();
  await act(async () => root.render(<MemoryRouter><ReportDialog context={context} onClose={close} /></MemoryRouter>));
  await fill();
  const date = host.querySelector<HTMLInputElement>('[name=incident_date]')!;
  date.value = '2026-01-01';
  const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
  await act(async () => input.dispatchEvent(new Event('cancel', { bubbles: true })));
  expect(close).not.toHaveBeenCalled();
  expect(host.textContent).not.toContain('Discard unsaved report?');
  expect(host.querySelector('textarea')!.value).toContain('Demonstration');
  expect(host.querySelector('select')!.value).toBe('Other concerns');
  expect(date.value).toBe('2026-01-01');
  expect(host.querySelector<HTMLInputElement>('[name=accuracy_confirmed]')!.checked).toBe(true);
  expect(host.querySelector<HTMLInputElement>('.complaint-message-selection input')!.checked).toBe(true);
  expect(complaintApi.submit).not.toHaveBeenCalled();
  await act(async () => host.querySelector('[aria-label="Close report"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(host.textContent).toContain('Discard unsaved report?');
  expect(close).not.toHaveBeenCalled();
});
