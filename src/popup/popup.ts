import { findByMobile, getCredentials, testConnection, validateSupabaseUrl } from "../utils/supabaseClient";
import type { SupabaseCredentials } from "../utils/supabaseClient";

const settingsView = document.querySelector<HTMLElement>("#settings-view")!;
const mainView = document.querySelector<HTMLElement>("#main-view")!;
const settingsForm = document.querySelector<HTMLFormElement>("#settings-form")!;
const settingsStatus = document.querySelector<HTMLElement>("#settings-status")!;
const fillStatus = document.querySelector<HTMLElement>("#fill-status")!;
const urlInput = document.querySelector<HTMLInputElement>("#supabase-url")!;
const keyInput = document.querySelector<HTMLInputElement>("#supabase-key")!;
const disconnectButton = document.querySelector<HTMLButtonElement>("#disconnect")!;

function showStatus(target: HTMLElement, message: string, type: "success" | "error" | "warning"): void {
  target.textContent = message;
  target.className = `status ${type}`;
}

function countPopulatedProfileFields(record: object): number {
  return Object.entries(record).filter(
    ([key, value]) =>
      !["id", "created_at", "custom_fields"].includes(key) &&
      typeof value === "string" &&
      Boolean(value.trim()),
  ).length;
}

function openSettings(credentials: SupabaseCredentials | null): void {
  settingsView.hidden = false;
  mainView.hidden = true;
  disconnectButton.hidden = !credentials;
  if (credentials) {
    urlInput.value = credentials.supabaseUrl;
    keyInput.value = credentials.supabaseAnonKey;
  }
}

function openMain(): void {
  settingsView.hidden = true;
  mainView.hidden = false;
}

document.querySelectorAll<HTMLButtonElement>(".eye-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target ?? "") as HTMLInputElement | null;
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
    button.setAttribute("aria-label", input.type === "text" ? "Hide value" : "Show value");
  });
});

document.querySelector<HTMLButtonElement>("#settings-toggle")!.addEventListener("click", () => {
  void getCredentials().then(openSettings).catch((error: unknown) => {
    showStatus(fillStatus, error instanceof Error ? error.message : "Could not read settings.", "error");
  });
});

settingsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    settingsStatus.textContent = "Testing connection…";
    settingsStatus.className = "status";
    try {
      const credentials = {
        supabaseUrl: validateSupabaseUrl(urlInput.value),
        supabaseAnonKey: keyInput.value.trim(),
      };
      if (!credentials.supabaseAnonKey) throw new Error("Enter your Supabase anon key.");
      await testConnection(credentials);
      await chrome.storage.local.set(credentials);
      showStatus(settingsStatus, "Connected Successfully", "success");
      disconnectButton.hidden = false;
      window.setTimeout(openMain, 700);
    } catch (error) {
      showStatus(settingsStatus, error instanceof Error ? error.message : "Connection failed.", "error");
    }
  })();
});

disconnectButton.addEventListener("click", () => {
  void chrome.storage.local.remove(["supabaseUrl", "supabaseAnonKey"]).then(() => {
    urlInput.value = "";
    keyInput.value = "";
    showStatus(settingsStatus, "Credentials cleared.", "success");
    disconnectButton.hidden = true;
  }).catch((error: unknown) => {
    showStatus(settingsStatus, error instanceof Error ? error.message : "Could not clear credentials.", "error");
  });
});

document.querySelector<HTMLFormElement>("#fill-form")!.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    const phone = document.querySelector<HTMLInputElement>("#phone")!.value.trim();
    if (!phone) {
      showStatus(fillStatus, "Enter a phone number.", "error");
      return;
    }
    fillStatus.textContent = "Searching…";
    fillStatus.className = "status";
    try {
      const credentials = await getCredentials();
      if (!credentials) {
        openSettings(null);
        return;
      }
      const record = await findByMobile(credentials, phone);
      if (!record) {
        showStatus(fillStatus, "Data Not Found", "warning");
        return;
      }
      const populatedFields = countPopulatedProfileFields(record);
      const result = await chrome.runtime.sendMessage({
        type: "FILL_ACTIVE_TAB",
        payload: record,
      }) as { ok?: boolean; count?: number; frames?: number; failedFrames?: number; error?: string };
      if (!result?.ok) throw new Error(result?.error ?? "Could not fill this page.");
      if (!result.count) {
        const detail = result.failedFrames
          ? ` Could not reach ${result.failedFrames} page frame(s).`
          : "";
        showStatus(
          fillStatus,
          `No matching visible fields found on this page. The saved record has ${populatedFields} populated profile fields.${detail}`,
          "warning",
        );
      } else {
        const frameSummary = result.frames && result.frames > 1
          ? ` across ${result.frames} frames`
          : "";
        const failureSummary = result.failedFrames
          ? ` (${result.failedFrames} frame(s) could not be reached)`
          : "";
        if (populatedFields <= 3) {
          showStatus(
            fillStatus,
            `This Supabase record has only ${populatedFields} non-empty profile fields. Import and save the full JSON record to fill more fields.`,
            "warning",
          );
          return;
        }
        if (result.count <= 3) {
          showStatus(
            fillStatus,
            `Filled ${result.count} page fields, but the Supabase record has ${populatedFields} populated fields. Reload the extension and page, then retry.`,
            "warning",
          );
          return;
        }
        showStatus(
          fillStatus,
          `Filled ${result.count} fields${frameSummary} successfully!${failureSummary}`,
          result.failedFrames ? "warning" : "success",
        );
      }
    } catch (error) {
      showStatus(fillStatus, error instanceof Error ? error.message : "Autofill failed.", "error");
    }
  })();
});

document.querySelector<HTMLButtonElement>("#add-record")!.addEventListener("click", () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("src/edit/edit.html?mode=add") });
});
document.querySelector<HTMLButtonElement>("#edit-records")!.addEventListener("click", () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("src/edit/edit.html") });
});

void getCredentials().then((credentials) => {
  if (credentials) openMain();
  else openSettings(null);
}).catch((error: unknown) => {
  openSettings(null);
  showStatus(settingsStatus, error instanceof Error ? error.message : "Could not load settings.", "error");
});
