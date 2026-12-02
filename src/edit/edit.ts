import {
  RECORD_FIELDS,
  RECORD_SECTIONS,
  type AutofillRecord,
  type RecordFieldDefinition,
} from "../types/record";
import {
  deleteRecord,
  findById,
  getCredentials,
  listRecords,
  saveRecord,
  testConnection,
  validateSupabaseUrl,
} from "../utils/supabaseClient";
import type { SupabaseCredentials } from "../utils/supabaseClient";

const fieldSections = document.querySelector<HTMLDivElement>("#field-sections")!;
const recordsList = document.querySelector<HTMLDivElement>("#records-list")!;
const recordStatus = document.querySelector<HTMLDivElement>("#record-status")!;
const settingsStatus = document.querySelector<HTMLDivElement>("#settings-status")!;
const editorForm = document.querySelector<HTMLFormElement>("#record-form")!;
const settingsForm = document.querySelector<HTMLFormElement>("#settings-form")!;
const settingsPanel = document.querySelector<HTMLElement>("#settings-panel")!;
const urlInput = document.querySelector<HTMLInputElement>("#supabase-url")!;
const keyInput = document.querySelector<HTMLInputElement>("#supabase-key")!;
const recordCount = document.querySelector<HTMLElement>("#record-count")!;
const searchInput = document.querySelector<HTMLInputElement>("#search")!;
let records: AutofillRecord[] = [];
let editingId: number | string | undefined;
let currentCustomFields: Record<string, string> = {};

function showStatus(
  target: HTMLElement,
  message: string,
  type: "success" | "error" | "warning" = "success",
): void {
  target.textContent = message;
  target.className = `status ${type}`;
}

function addFieldControl(field: RecordFieldDefinition, parent: HTMLElement): void {
  const wrapper = document.createElement("div");
  wrapper.className = field.control === "checkbox"
    ? "field field-checkbox-row"
    : "field";
  const id = `field-${String(field.key)}`;
  const label = document.createElement("label");
  label.htmlFor = id;
  label.textContent = field.label;

  if (field.control === "radio") {
    wrapper.append(label);
    const options = document.createElement("div");
    options.className = "radio-options";
    for (const [index, option] of (field.options ?? []).entries()) {
      const optionLabel = document.createElement("label");
      optionLabel.className = "radio-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = String(field.key);
      input.id = `${id}-${index}`;
      input.value = option;
      input.required = Boolean(field.required && index === 0);
      const text = document.createElement("span");
      text.textContent = option;
      optionLabel.append(input, text);
      options.append(optionLabel);
    }
    wrapper.append(options);
  } else if (field.control === "checkbox") {
    const checkboxLabel = document.createElement("label");
    checkboxLabel.className = "checkbox-option";
    checkboxLabel.htmlFor = id;
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = String(field.key);
    input.id = id;
    input.value = "1";
    checkboxLabel.append(document.createTextNode(field.label), input);
    wrapper.append(checkboxLabel);
  } else if (field.control === "select") {
    const select = document.createElement("select");
    select.name = String(field.key);
    select.id = id;
    select.required = Boolean(field.required);
    select.append(new Option("Select an option", ""));
    for (const option of field.options ?? []) {
      select.append(new Option(option, option));
    }
    wrapper.append(label, select);
  } else {
    const input = document.createElement("input");
    input.type = field.control === "email" || field.control === "date" ? field.control : "text";
    input.name = String(field.key);
    input.id = id;
    input.required = Boolean(field.required);
    if (field.control === "date") input.setAttribute("autocomplete", "bday");
    wrapper.append(label, input);
  }
  parent.append(wrapper);
}

function buildSection(
  section: (typeof RECORD_SECTIONS)[number],
  hideHeading = false,
): HTMLElement {
  const container = section.collapsible
      ? document.createElement("details")
      : document.createElement("section");
  container.className = "record-section";
  if (section.title === "Identity Documents") container.classList.add("identity-section");
  if (!hideHeading) {
    if (section.collapsible) {
      const summary = document.createElement("summary");
      summary.textContent = section.title;
      container.append(summary);
    } else {
      const heading = document.createElement("h2");
      heading.className = "form-section-title";
      heading.textContent = section.title;
      container.append(heading);
    }
  }
  const grid = document.createElement("div");
  if (section.title === "Identity Documents") {
    grid.className = "form-grid identity-fields";
  } else if (
    section.title === "Present Address" ||
    section.title === "Permanent Address"
  ) {
    grid.className = "form-grid address-fields";
  } else {
    grid.className = "form-grid";
  }
  for (const field of section.fields) {
    if (section.title === "Permanent Address" && field.key === "is_permanent_same") {
      continue;
    }
    addFieldControl(field, grid);
  }
  container.append(grid);
  return container;
}

function buildAddressPair(
  present: (typeof RECORD_SECTIONS)[number],
  permanent: (typeof RECORD_SECTIONS)[number],
): HTMLElement {
  const pair = document.createElement("div");
  pair.className = "address-pair";
  const heading = document.createElement("div");
  heading.className = "address-pair-heading";
  const addressTitle = document.createElement("h2");
  addressTitle.textContent = "Address Details";
  heading.append(addressTitle);

  const sameAddressField = permanent.fields.find(
    (field) => field.key === "is_permanent_same",
  );
  if (sameAddressField) addFieldControl(sameAddressField, heading);

  const subheading = document.createElement("div");
  subheading.className = "address-pair-subheading";
  for (const section of [present, permanent]) {
    const title = document.createElement("h2");
    title.textContent = section.title;
    subheading.append(title);
  }

  pair.append(
    heading,
    subheading,
    buildSection(present, true),
    buildSection(permanent, true),
  );
  return pair;
}

function buildForm(): void {
  const present = RECORD_SECTIONS.find((section) => section.title === "Present Address");
  const permanent = RECORD_SECTIONS.find((section) => section.title === "Permanent Address");
  const addedAddressSections = new Set<string>();

  for (const section of RECORD_SECTIONS) {
    if (section.title === "Present Address" && present && permanent) {
      fieldSections.append(buildAddressPair(present, permanent));
      addedAddressSections.add("Present Address");
      addedAddressSections.add("Permanent Address");
      continue;
    }
    if (addedAddressSections.has(section.title)) continue;
    fieldSections.append(buildSection(section));
  }
}

function updateSpouseField(): void {
  const maritalStatus = editorForm.elements.namedItem("marital_status");
  const spouseInput = editorForm.elements.namedItem("spouse_name");
  if (spouseInput instanceof HTMLInputElement) {
    spouseInput.disabled =
      !(maritalStatus instanceof HTMLSelectElement) ||
      maritalStatus.value !== "Married";
  }
}

const ADDRESS_PAIRS = [
  ["present_careof", "permanent_careof"],
  ["present_village", "permanent_village"],
  ["present_district", "permanent_district"],
  ["present_upazila", "permanent_upazila"],
  ["present_post", "permanent_post"],
  ["present_postcode", "permanent_postcode"],
] as const;

function updatePermanentAddress(copyPresent: boolean): void {
  const same = editorForm.elements.namedItem("is_permanent_same");
  if (!(same instanceof HTMLInputElement)) return;
  for (const [presentKey, permanentKey] of ADDRESS_PAIRS) {
    const present = editorForm.elements.namedItem(presentKey);
    const permanent = editorForm.elements.namedItem(permanentKey);
    if (!(present instanceof HTMLInputElement || present instanceof HTMLSelectElement)) continue;
    if (!(permanent instanceof HTMLInputElement || permanent instanceof HTMLSelectElement)) continue;
    permanent.disabled = same.checked;
    if (copyPresent && same.checked) permanent.value = present.value;
  }
}

function setControlValue(key: string, value: string): void {
  const controls = Array.from(
    editorForm.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      `[name="${CSS.escape(key)}"]`,
    ),
  );
  if (!controls.length) return;
  const first = controls[0];
  if (first instanceof HTMLSelectElement) {
    if (value && !Array.from(first.options).some((option) => option.value === value)) {
      first.append(new Option(value, value));
    }
    first.value = value;
  } else if (first.type === "radio") {
    for (const control of controls) {
      if (control instanceof HTMLInputElement) {
        control.checked = control.value.toLocaleLowerCase() === value.toLocaleLowerCase();
      }
    }
  } else if (first.type === "checkbox") {
    first.checked = ["1", "true", "yes", "checked"].includes(value.toLocaleLowerCase());
  } else {
    first.value = value;
  }
}

function getControlValue(field: RecordFieldDefinition): string {
  const controls = Array.from(
    editorForm.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      `[name="${CSS.escape(String(field.key))}"]`,
    ),
  );
  if (!controls.length) return "";
  const first = controls[0];
  if (first instanceof HTMLSelectElement) return first.value;
  if (first.type === "radio") {
    return controls.find(
      (control): control is HTMLInputElement =>
        control instanceof HTMLInputElement && control.checked,
    )?.value ?? "";
  }
  if (first.type === "checkbox") return first.checked ? "1" : "0";
  return first.value;
}

function collectRecord(): Partial<AutofillRecord> {
  const record: Partial<AutofillRecord> = {
    custom_fields: { ...currentCustomFields },
  };
  for (const field of RECORD_FIELDS) {
    const value = getControlValue(field);
    Object.assign(record, { [field.key]: value });
  }
  return record;
}

const IMPORT_ALIASES: Record<string, string> = {
  phone: "mobile",
  full_name: "name",
  father_name: "father",
  mother_name: "mother",
  date_of_birth: "dob",
};

function toFieldString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

async function importJsonRecord(): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(
      document.querySelector<HTMLTextAreaElement>("#json-record")!.value,
    );
  } catch {
    throw new Error("Enter valid JSON before importing.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Import a single JSON object.");
  }

  const source = parsed as Record<string, unknown>;
  editorForm.reset();
  currentCustomFields = {};
  editingId = undefined;
  document.querySelector<HTMLElement>("#form-title")!.textContent = "Add a record";
  document.querySelector<HTMLButtonElement>("#save-record")!.textContent = "Save Record";
  document.querySelector<HTMLButtonElement>("#cancel-edit")!.hidden = true;
  const sourceValues = new Map(
    Object.entries(source).map(([key, value]) => [key.toLocaleLowerCase(), value]),
  );
  const custom: Record<string, string> = {};
  for (const field of RECORD_FIELDS) {
    const key = String(field.key);
    const value = sourceValues.has(key.toLocaleLowerCase())
      ? sourceValues.get(key.toLocaleLowerCase())
      : sourceValues.get(
          Object.keys(IMPORT_ALIASES).find((alias) => IMPORT_ALIASES[alias] === key) ?? "",
        );
    if (value !== undefined) setControlValue(key, toFieldString(value));
  }

  const recognized = new Set([
    ...RECORD_FIELDS.map((field) => String(field.key).toLocaleLowerCase()),
    ...Object.keys(IMPORT_ALIASES),
    "custom_fields",
    "id",
    "created_at",
  ]);
  for (const [key, value] of Object.entries(source)) {
    if (!recognized.has(key.toLocaleLowerCase())) custom[key] = toFieldString(value);
  }
  const importedCustom = sourceValues.get("custom_fields");
  if (importedCustom && typeof importedCustom === "object" && !Array.isArray(importedCustom)) {
    for (const [key, value] of Object.entries(importedCustom as Record<string, unknown>)) {
      custom[key] = toFieldString(value);
    }
  }
  currentCustomFields = custom;
  updatePermanentAddress(false);
  updateSpouseField();

  const importedId = typeof source.id === "number" && Number.isSafeInteger(source.id)
    ? source.id
    : typeof source.id === "string" && /^-?\d+$/.test(source.id.trim())
      ? source.id.trim()
      : undefined;
  if (importedId !== undefined) {
    const credentials = await getCredentials();
    if (credentials) {
      editingId = (await findById(credentials, importedId))?.id;
    }
  }

  document.querySelector<HTMLElement>("#form-title")!.textContent =
    editingId === undefined ? "Add a record" : "Edit record";
  document.querySelector<HTMLButtonElement>("#save-record")!.textContent =
    editingId === undefined ? "Save Record" : "Update Record";
  document.querySelector<HTMLButtonElement>("#cancel-edit")!.hidden =
    editingId === undefined;
  showStatus(recordStatus, "JSON loaded. Review the fields, then save the record.");
}

function populateForm(record: Partial<AutofillRecord>): void {
  for (const field of RECORD_FIELDS) {
    const value = record[field.key];
    if (value !== undefined && value !== null) {
      setControlValue(String(field.key), String(value));
    }
  }
  currentCustomFields = { ...(record.custom_fields ?? {}) };
  updatePermanentAddress(false);
  updateSpouseField();
}

function resetForm(): void {
  editorForm.reset();
  currentCustomFields = {};
  editingId = undefined;
  document.querySelector<HTMLElement>("#form-title")!.textContent = "Add a record";
  document.querySelector<HTMLButtonElement>("#save-record")!.textContent = "Save Record";
  document.querySelector<HTMLButtonElement>("#cancel-edit")!.hidden = true;
  updatePermanentAddress(false);
  updateSpouseField();
}

function startEditing(record: AutofillRecord): void {
  editingId = record.id;
  editorForm.reset();
  populateForm(record);
  document.querySelector<HTMLElement>("#form-title")!.textContent = "Edit record";
  document.querySelector<HTMLButtonElement>("#save-record")!.textContent = "Update Record";
  document.querySelector<HTMLButtonElement>("#cancel-edit")!.hidden = false;
  document.querySelector("#record-editor")!.scrollIntoView({ behavior: "smooth" });
}

function exportJsonRecord(): void {
  const record = collectRecord();
  if (editingId !== undefined) record.id = editingId;
  const blob = new Blob([JSON.stringify(record, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${record.mobile || "autofill-record"}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus(recordStatus, "JSON exported.");
}

function renderRecords(): void {
  const term = searchInput.value.trim().toLocaleLowerCase();
  const filtered = records.filter((record) =>
    `${record.mobile} ${record.name ?? ""}`.toLocaleLowerCase().includes(term),
  );
  recordsList.replaceChildren();
  recordCount.textContent = `${filtered.length} ${filtered.length === 1 ? "record" : "records"}${term ? " found" : ""}`;
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = term ? "No records match your search." : "No records yet. Add your first record above.";
    recordsList.append(empty);
    return;
  }

  for (const record of filtered) {
    const card = document.createElement("article");
    card.className = "record-card";
    const info = document.createElement("div");
    info.className = "record-info";
    const name = document.createElement("div");
    name.className = "record-name";
    name.textContent = record.name?.trim() || "Unnamed record";
    const mobile = document.createElement("div");
    mobile.className = "record-phone";
    mobile.textContent = record.mobile;
    info.append(name, mobile);
    const actions = document.createElement("div");
    actions.className = "record-actions";
    const edit = document.createElement("button");
    edit.className = "button secondary";
    edit.type = "button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => startEditing(record));
    const remove = document.createElement("button");
    remove.className = "button danger";
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      if (record.id === undefined || !window.confirm(`Delete the record for ${record.mobile}?`)) return;
      void deleteRecordFlow(record);
    });
    actions.append(edit, remove);
    card.append(info, actions);
    recordsList.append(card);
  }
}

function credentialsRequired(): Promise<SupabaseCredentials> {
  return getCredentials().then((credentials) => {
    if (!credentials) throw new Error("Connect your Supabase database in Database settings first.");
    return credentials;
  });
}

async function loadRecords(): Promise<void> {
  records = await listRecords(await credentialsRequired());
  renderRecords();
}

async function deleteRecordFlow(record: AutofillRecord): Promise<void> {
  try {
    await deleteRecord(await credentialsRequired(), record.id!);
    records = records.filter((item) => item.id !== record.id);
    renderRecords();
    showStatus(recordStatus, "Record deleted.");
  } catch (error) {
    showStatus(recordStatus, error instanceof Error ? error.message : "Could not delete record.", "error");
  }
}

buildForm();
updateSpouseField();
editorForm.querySelector<HTMLSelectElement>('[name="marital_status"]')?.addEventListener("change", updateSpouseField);
editorForm.querySelector<HTMLInputElement>('[name="is_permanent_same"]')?.addEventListener("change", () => {
  const same = editorForm.elements.namedItem("is_permanent_same");
  updatePermanentAddress(same instanceof HTMLInputElement && same.checked);
});
for (const [presentKey] of ADDRESS_PAIRS) {
  editorForm.querySelector<HTMLInputElement | HTMLSelectElement>(
    `[name="${CSS.escape(presentKey)}"]`,
  )?.addEventListener("input", () => {
    const same = editorForm.elements.namedItem("is_permanent_same");
    updatePermanentAddress(same instanceof HTMLInputElement && same.checked);
  });
}

editorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    const data = collectRecord();
    const mobile = data.mobile?.trim();
    if (!mobile) {
      showStatus(recordStatus, "Mobile is required to save a record.", "error");
      return;
    }
    data.mobile = mobile;
    try {
      data.dob = data.dob || null;
      const result = await saveRecord(await credentialsRequired(), {
        ...data,
        ...(editingId !== undefined ? { id: editingId } : {}),
      });
      const successMessage = result === "updated"
        ? "Record updated successfully!"
        : "New record saved successfully!";
      showStatus(recordStatus, successMessage);
      resetForm();
      try {
        await loadRecords();
      } catch (error) {
        showStatus(
          recordStatus,
          `${successMessage} The saved-record list could not be refreshed: ${error instanceof Error ? error.message : "Unknown error."}`,
          "warning",
        );
      }
    } catch (error) {
      showStatus(recordStatus, error instanceof Error ? error.message : "Could not save record.", "error");
    }
  })();
});

document.querySelector<HTMLButtonElement>("#import-json")!.addEventListener("click", () => {
  void importJsonRecord().catch((error: unknown) => {
    showStatus(recordStatus, error instanceof Error ? error.message : "Could not import JSON.", "error");
  });
});
document.querySelector<HTMLButtonElement>("#export-json")!.addEventListener("click", exportJsonRecord);
document.querySelector<HTMLButtonElement>("#cancel-edit")!.addEventListener("click", resetForm);
searchInput.addEventListener("input", renderRecords);

document.querySelector<HTMLButtonElement>("#settings-toggle")!.addEventListener("click", () => {
  settingsPanel.hidden = !settingsPanel.hidden;
  if (!settingsPanel.hidden) {
    void getCredentials().then((credentials) => {
      if (credentials) {
        urlInput.value = credentials.supabaseUrl;
        keyInput.value = credentials.supabaseAnonKey;
      }
    }).catch((error: unknown) => showStatus(settingsStatus, error instanceof Error ? error.message : "Could not load credentials.", "error"));
  }
});
document.querySelector<HTMLButtonElement>("#settings-close")!.addEventListener("click", () => {
  settingsPanel.hidden = true;
});

document.querySelectorAll<HTMLButtonElement>(".eye-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target ?? "") as HTMLInputElement | null;
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
    button.setAttribute("aria-label", input.type === "text" ? "Hide value" : "Show value");
  });
});

settingsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    settingsStatus.textContent = "Testing connection…";
    try {
      const credentials = {
        supabaseUrl: validateSupabaseUrl(urlInput.value),
        supabaseAnonKey: keyInput.value.trim(),
      };
      if (!credentials.supabaseAnonKey) throw new Error("Enter your Supabase anon key.");
      await testConnection(credentials);
      await chrome.storage.local.set(credentials);
      showStatus(settingsStatus, "Connected Successfully");
      await loadRecords();
    } catch (error) {
      showStatus(settingsStatus, error instanceof Error ? error.message : "Connection failed.", "error");
    }
  })();
});

document.querySelector<HTMLButtonElement>("#disconnect")!.addEventListener("click", () => {
  void chrome.storage.local.remove(["supabaseUrl", "supabaseAnonKey"]).then(() => {
    urlInput.value = "";
    keyInput.value = "";
    records = [];
    renderRecords();
    showStatus(settingsStatus, "Credentials cleared.");
  }).catch((error: unknown) => showStatus(settingsStatus, error instanceof Error ? error.message : "Could not clear credentials.", "error"));
});

const isAddMode = new URLSearchParams(location.search).get("mode") === "add";
if (isAddMode) document.querySelector("#record-editor")!.scrollIntoView();
void loadRecords().catch((error: unknown) => {
  recordCount.textContent = "Database not connected";
  recordsList.replaceChildren();
  const message = document.createElement("div");
  message.className = "empty";
  message.textContent = error instanceof Error ? error.message : "Could not load records.";
  recordsList.append(message);
  settingsPanel.hidden = false;
});
