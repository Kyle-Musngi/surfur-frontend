// Local-only browser fixture: all API traffic is intercepted; no real credentials or complaints.
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "../src/contexts/AuthContext";
import { ThemeProvider } from "../src/contexts/ThemeContext";
import { apiClient } from "../src/api/client";
import { ReportDialog } from "../src/components/Complaints/ReportDialog";
import {
  ComplaintsPage,
  ComplaintDetailPage,
} from "../src/pages/Complaints/Complaints";
import { AdminLayout } from "../src/layouts/AdminLayout/AdminLayout";
import { ShelterLayout } from "../src/layouts/ShelterLayout/ShelterLayout";
import "../src/index.css";
const params = new URLSearchParams(location.search);
const role = params.get("role")!;
const dark = params.get("dark") === "true";
const priorToken = localStorage.getItem("access_token"),
  priorTheme = localStorage.getItem("surfur_theme");
localStorage.setItem("access_token", "local-fixture-not-a-credential");
localStorage.setItem("surfur_theme", dark ? "dark" : "light");
let submissions = 0;
const now = new Date().toISOString();
const report = {
  id: "demo-report",
  reference: "SR-DEMONSTRATION",
  target: "shelter",
  shelter_id: "demo-shelter",
  shelter_name: "DEMO Shelter",
  reason: "Other concerns",
  source: "chat",
  details: "Demonstration complaint. This is not a real allegation.",
  status: "submitted",
  priority: "normal",
  created_at: now,
  updated_at: now,
  is_reporter: role === "adopter",
  historical: false,
  shared_summary:
    role === "shelter_admin" ? "Demonstration redacted notice" : "",
  allowed_transitions: ["pending_review", "under_investigation"],
  events: [],
  evidence: [],
  reporter_name: "Demo Reporter",
};
apiClient.defaults.adapter = async (config) => {
  let data: any = {};
  const url = config.url || "";
  if (url.includes("/auth/profile"))
    data = {
      id: "demo-user",
      role,
      full_name: "Demo Tester",
      assigned_shelter: { name: "DEMO Shelter" },
    };
  else if (url.endsWith("/report/")) {
    submissions++;
    data = report;
  } else if (url.includes("/complaints/stats"))
    data = { total: 1, pending: 1, submitted: 1, pending_review: 0, under_investigation: 0, awaiting_information: 0, resolved: 0, dismissed: 0, withdrawn: 0, high_priority: 0, shelters_with_active_investigations: 0 };
  else if (url.includes("/complaints/demo-report")) data = report;
  else if (url.includes("/complaints/"))
    data = { count: 1, results: [report], next: null, previous: null };
  else if (url.includes("unread-count")) data = { unread_count: 0 };
  else data = { count: 0, results: [] };
  return { data, status: 200, statusText: "OK", headers: {}, config };
};
function FormFixture() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ padding: 24, height: 900 }}>
      <h1>Demo conversation</h1>
      <button onClick={() => setOpen(true)}>Report conversation</button>
      {open && (
        <ReportDialog
          context={{
            shelterId: "demo-shelter",
            shelterName: "DEMO Shelter",
            conversationId: "demo-conversation",
            messages: [
              {
                id: "demo-message",
                created_at: now,
                sender_name: "Shelter",
                content: "Demonstration selected message",
              } as any,
            ],
            selectedMessageId: "demo-message",
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
const tick = () => new Promise((r) => setTimeout(r, 100));
const assert = (ok: boolean, label: string) => {
  if (!ok) throw Error(label);
};
function mount(mode: string) {
  const base =
    role === "platform_admin"
      ? "/admin/shelter-reports"
      : role === "shelter_admin"
        ? "/shelter/complaints"
        : "/complaints";
  const path = base + (mode === "detail" ? "/demo-report" : "");
  flushSync(() =>
    root.render(
      <ThemeProvider>
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          <AuthProvider>
            <MemoryRouter key={mode} initialEntries={[path]}>
              {mode === "form" ? (
                <FormFixture />
              ) : (
                <Routes>
                  {role === "platform_admin" ? (
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route
                        path="shelter-reports"
                        element={<ComplaintsPage />}
                      />
                      <Route
                        path="shelter-reports/:id"
                        element={<ComplaintDetailPage />}
                      />
                    </Route>
                  ) : role === "shelter_admin" ? (
                    <Route path="/shelter" element={<ShelterLayout />}>
                      <Route path="complaints" element={<ComplaintsPage />} />
                      <Route
                        path="complaints/:id"
                        element={<ComplaintDetailPage />}
                      />
                    </Route>
                  ) : (
                    <>
                      <Route path="/complaints" element={<ComplaintsPage />} />
                      <Route
                        path="/complaints/:id"
                        element={<ComplaintDetailPage />}
                      />
                    </>
                  )}
                </Routes>
              )}
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>,
    ),
  );
}
async function run() {
  try {
    if (role !== "platform_admin") {
      mount("form");
      await tick();
      window.scrollTo(0, 100);
      const before = window.scrollY;
      (document.querySelector("button") as HTMLButtonElement).click();
      await tick();
      assert(
        !!document.querySelector("dialog[open]"),
        "native report dialog opens",
      );
      assert(
        window.scrollY === before,
        "opening dialog preserves window position",
      );
      const select = document.querySelector(
        "dialog select",
      ) as HTMLSelectElement;
      select.value = "Other concerns";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await tick();
      const input = document.querySelector("textarea")!;
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )!.set!.call(
        input,
        "Demonstration report for browser verification only.",
      );
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await tick();
      (
        document.querySelector("[name=accuracy_confirmed]") as HTMLInputElement
      ).click();
      await tick();
      assert(submissions === 0, "editing does not submit");
      assert(window.scrollY === before, "typing preserves page position");
      (
        document.querySelector("button[type=submit]") as HTMLButtonElement
      ).click();
      await tick();
      assert(
        document.body.textContent!.includes("Report Submitted Successfully"),
        "confirmed success",
      );
      assert(submissions === 1, "single submission");
    }
    mount("list");
    await tick();
    await tick();
    assert(
      document.body.textContent!.includes("SR-DEMONSTRATION"),
      "list shows report",
    );
    assert(
      document.documentElement.scrollWidth <= innerWidth + 1,
      "list has no horizontal overflow",
    );
    if (role !== "adopter" && innerWidth >= 1024) {
      (
        document.querySelector(
          '[aria-label="Collapse sidebar"]',
        ) as HTMLButtonElement
      ).click();
      await tick();
      assert(
        document.documentElement.scrollWidth <= innerWidth + 1,
        "collapsed sidebar layout",
      );
      (
        document.querySelector(
          '[aria-label="Expand sidebar"]',
        ) as HTMLButtonElement
      ).click();
      await tick();
    }
    if (role !== "adopter")
      assert(
        document.querySelectorAll("[aria-current=page]").length === 1,
        "single active sidebar",
      );
    mount("detail");
    await tick();
    await tick();
    assert(
      document.body.textContent!.includes("Investigation timeline"),
      "full details",
    );
    assert(
      document.documentElement.scrollWidth <= innerWidth + 1,
      "details has no horizontal overflow",
    );
    if (role === "platform_admin") {
      const action = Array.from(document.querySelectorAll("select")).find((s) =>
        s.querySelector("option[value=warning]"),
      )!;
      action.value = "warning";
      action.dispatchEvent(new Event("change", { bubbles: true }));
      await tick();
      const text = document.querySelector("textarea")!;
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )!.set!.call(text, "Demonstration warning preview only");
      text.dispatchEvent(new Event("input", { bubbles: true }));
      await tick();
      (
        document.querySelector("button[type=submit]") as HTMLButtonElement
      ).click();
      await tick();
      assert(
        !!document.querySelector("dialog[open]"),
        "sensitive action confirmation",
      );
      (
        Array.from(document.querySelectorAll("dialog button")).find(
          (b) => b.textContent === "Cancel",
        ) as HTMLButtonElement
      ).click();
      await tick();
      assert(
        !document.querySelector("dialog[open]"),
        "confirmation cancellation",
      );
    }
    parent.postMessage(
      {
        complaintTest: true,
        result: `PASS ${innerWidth}px ${role} ${dark ? "dark" : "light"}: dialogs, page position, report list/details, responsive layout, sidebar/confirmation where applicable`,
      },
      location.origin,
    );
  } catch (e) {
    parent.postMessage(
      {
        complaintTest: true,
        failed: true,
        result: `FAIL ${innerWidth}px ${role}: ${e}`,
      },
      location.origin,
    );
  } finally {
    if (priorToken === null) localStorage.removeItem("access_token");
    else localStorage.setItem("access_token", priorToken);
    if (priorTheme === null) localStorage.removeItem("surfur_theme");
    else localStorage.setItem("surfur_theme", priorTheme);
  }
}
if (params.get("preview")) mount(params.get("preview")!); else void run();

window.addEventListener("pagehide", () => {
  if (priorToken === null) localStorage.removeItem("access_token"); else localStorage.setItem("access_token", priorToken);
  if (priorTheme === null) localStorage.removeItem("surfur_theme"); else localStorage.setItem("surfur_theme", priorTheme);
});
