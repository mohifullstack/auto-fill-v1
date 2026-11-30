interface FillMessage {
  type: "AUTOFILL_RECORD";
  record: Record<string, unknown>;
}

const FIELD_ALIASES: Record<string, string[]> = {
  mobile: ["mobile", "phone", "telephone", "contact"],
  name: ["name", "fullname", "full_name", "applicant_name", "name_en"],
  name_bn: ["name_bn", "name_bengali", "bangla_name", "name_in_bangla"],
  father: ["father", "father_name", "fathers_name", "father_name_en"],
  father_bn: ["father_bn", "father_name_bn", "fathers_name_bn"],
  mother: ["mother", "mother_name", "mothers_name", "mother_name_en"],
  mother_bn: ["mother_bn", "mother_name_bn", "mothers_name_bn"],
  email: ["email", "e_mail"],
  dob: ["dob", "birth", "date_of_birth", "birthdate", "date_of_birth"],
  nid: ["nid", "national", "national_id", "identity"],
  nid_no: ["nid_no", "nid_number", "national_id_number"],
  breg: ["breg", "birth_registration"],
  breg_no: ["breg_no", "birth_registration_number", "registration_no"],
  passport: ["passport", "passport_status"],
  passport_no: ["passport_no", "passport_number"],
  present_careof: ["present_careof", "present_care_of"],
  present_village: ["present_village", "present_village_town"],
  present_district: ["present_district"],
  present_upazila: ["present_upazila"],
  present_post: ["present_post", "present_post_office"],
  present_postcode: ["present_postcode", "present_post_code"],
  permanent_careof: ["permanent_careof", "permanent_care_of"],
  permanent_village: ["permanent_village", "permanent_village_town"],
  permanent_district: ["permanent_district"],
  permanent_upazila: ["permanent_upazila"],
  permanent_post: ["permanent_post", "permanent_post_office"],
  permanent_postcode: ["permanent_postcode", "permanent_post_code"],
  ssc_exam: ["ssc_exam", "ssc_examination"],
  ssc_board: ["ssc_board"],
  ssc_roll: ["ssc_roll", "ssc_roll_no"],
  ssc_reg: ["ssc_reg", "ssc_registration", "ssc_registration_no"],
  ssc_group: ["ssc_group", "ssc_subject"],
  ssc_year: ["ssc_year", "ssc_passing_year"],
  ssc_result_type: ["ssc_result_type"],
  ssc_result: ["ssc_result"],
  hsc_exam: ["hsc_exam", "hsc_examination"],
  hsc_board: ["hsc_board"],
  hsc_roll: ["hsc_roll", "hsc_roll_no"],
  hsc_reg: ["hsc_reg", "hsc_registration", "hsc_registration_no"],
  hsc_group: ["hsc_group", "hsc_subject"],
  hsc_year: ["hsc_year", "hsc_passing_year"],
  hsc_result_type: ["hsc_result_type"],
  hsc_result: ["hsc_result"],
  gra_exam: ["gra_exam", "graduation_exam", "graduation_degree"],
  gra_subject: ["gra_subject", "graduation_subject"],
  gra_institute: ["gra_institute", "graduation_institute"],
  gra_year: ["gra_year", "graduation_year"],
  gra_duration: ["gra_duration", "graduation_duration"],
  gra_result_type: ["gra_result_type", "graduation_result_type"],
  gra_result: ["gra_result", "graduation_result"],
  mas_exam: ["mas_exam", "masters_exam", "masters_degree"],
  mas_subject: ["mas_subject", "masters_subject"],
  mas_institute: ["mas_institute", "masters_institute"],
  mas_year: ["mas_year", "masters_year"],
  mas_duration: ["mas_duration", "masters_duration"],
  mas_result_type: ["mas_result_type", "masters_result_type"],
  mas_result: ["mas_result", "masters_result"],
  is_permanent_same: ["is_permanent_same", "same_as_present"],
  gender: ["gender", "sex"],
  religion: ["religion"],
  marital_status: ["marital_status", "marital"],
  spouse_name: ["spouse_name", "spouse"],
  quota: ["quota"],
  dep_status: ["dep_status", "dependency_status"],
};

function normalize(value: string): string {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

function visible(element: HTMLElement): boolean {
  const style = getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden" &&
    element.getClientRects().length > 0;
}

function labelText(element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const associated = element.labels
    ? Array.from(element.labels).map((label) => label.innerText).join(" ")
    : "";
  const wrapping = element.closest("label")?.textContent ?? "";
  return `${associated} ${wrapping}`.trim();
}

function sectionContext(element: HTMLElement): string {
  let parent = element.parentElement;
  for (let depth = 0; parent && depth < 7; depth += 1, parent = parent.parentElement) {
    const heading = parent.querySelector<HTMLElement>(
      ":scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > legend, :scope > [role='heading']",
    );
    if (heading) return heading.innerText || heading.textContent || "";
    const ariaLabel = parent.getAttribute("aria-label");
    if (ariaLabel) return ariaLabel;
  }
  return "";
}

function matchScore(
  element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  keys: string[],
): number {
  const probes = [
    element.name,
    element.id,
    element.getAttribute("placeholder") ?? "",
    element.getAttribute("aria-label") ?? "",
    element.getAttribute("autocomplete") ?? "",
    labelText(element),
    sectionContext(element),
  ].map(normalize).filter(Boolean);
  let score = 0;
  for (const key of keys) {
    const normalizedKey = normalize(key);
    if (!normalizedKey) continue;
    for (const probe of probes) {
      if (probe === normalizedKey) score = Math.max(score, 1000 + normalizedKey.length);
      else if (probe.includes(normalizedKey)) score = Math.max(score, 100 + normalizedKey.length);
    }
    const grouped = /^(ssc|hsc|gra|mas|present|permanent)_/.exec(key.toLocaleLowerCase());
    if (grouped) {
      const fieldPart = normalize(key.slice(grouped[0].length));
      const hasGroupContext = probes.some((probe) => probe.includes(grouped[1]));
      const matchesFieldLabel = probes.some(
        (probe) => probe === fieldPart || probe.includes(fieldPart),
      );
      if (hasGroupContext && matchesFieldLabel) {
        score = Math.max(score, 700 + normalizedKey.length);
      }
    }
  }
  return score;
}

function setValue(
  element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  value: string,
): boolean {
  if (element instanceof HTMLInputElement && element.type === "radio") {
    if (normalize(element.value) !== normalize(value)) return false;
    element.checked = true;
  } else if (element instanceof HTMLInputElement && element.type === "checkbox") {
    const normalized = normalize(value);
    element.checked = ["true", "yes", "1", "checked"].includes(normalized);
  } else {
  let selectedValue = value;
  if (element instanceof HTMLSelectElement) {
    const expected = normalize(value);
    const option = Array.from(element.options).find(
      (candidate) =>
        normalize(candidate.value) === expected ||
        normalize(candidate.textContent ?? "") === expected,
    );
    if (!option) return false;
    selectedValue = option.value;
  }

  const prototype = element instanceof HTMLInputElement
    ? HTMLInputElement.prototype
    : element instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : HTMLTextAreaElement.prototype;
  const valueSetter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (valueSetter) valueSetter.call(element, selectedValue);
  else element.value = selectedValue;
  }

  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  element.dispatchEvent(new Event("blur", { bubbles: true }));
  const previousBorder = element.style.getPropertyValue("border");
  const previousPriority = element.style.getPropertyPriority("border");
  element.style.setProperty("border", "2px solid #22c55e", "important");
  window.setTimeout(() => {
    if (previousBorder) {
      element.style.setProperty("border", previousBorder, previousPriority);
    } else {
      element.style.removeProperty("border");
    }
  }, 2000);
  return true;
}

async function fillRecord(record: Record<string, unknown>): Promise<number> {
  const fields: Array<{ key: string; aliases: string[]; value: string }> = [];
  const knownKeys = new Set<string>();
  const addField = (key: string, aliases: string[], value: unknown): void => {
    if (typeof value !== "string" || !value.trim() || knownKeys.has(key)) return;
    fields.push({ key, aliases, value });
    knownKeys.add(key);
  };
  const customFields = record.custom_fields;
  if (customFields && typeof customFields === "object" && !Array.isArray(customFields)) {
    for (const [key, value] of Object.entries(customFields as Record<string, unknown>)) {
      addField(key, [key], value);
    }
  }
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    addField(field, aliases, record[field]);
  }
  for (const [key, value] of Object.entries(record)) {
    if (key === "custom_fields" || key === "id" || key === "created_at") continue;
    if (!(key in FIELD_ALIASES)) addField(key, [key], value);
  }

  const filled = new Set<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>();
  for (const [section, prefix] of [
    ["if_applicable_hsc", "hsc_"],
    ["if_applicable_gra", "gra_"],
    ["if_applicable_mas", "mas_"],
  ]) {
    const hasSectionData = Object.entries(record).some(
      ([key, value]) =>
        key.startsWith(prefix) && typeof value === "string" && value.trim(),
    );
    if (!hasSectionData) continue;
    const checkbox = document.querySelector<HTMLInputElement>(
      `input[type="checkbox"][name="${CSS.escape(section)}"]`,
    );
    if (checkbox && !checkbox.disabled && !checkbox.checked && setValue(checkbox, "1")) {
      filled.add(checkbox);
    }
  }

  const deadline = Date.now() + 6000;
  let idleRounds = 0;
  while (Date.now() < deadline && idleRounds < 3) {
    let madeProgress = false;
    let pendingSelects = 0;
    const elements = Array.from(
      document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        "input, select, textarea",
      ),
    ).filter((element) => {
      if (!visible(element) || element.disabled) return false;
      if (
        (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
        element.readOnly
      ) return false;
      if (element instanceof HTMLInputElement) {
        return !["hidden", "submit", "button", "reset", "file", "image"].includes(element.type);
      }
      return true;
    });

    for (const element of elements) {
      if (filled.has(element)) continue;
      let bestMatch: (typeof fields)[number] | undefined;
      let bestScore = 0;
      for (const field of fields) {
        const score = matchScore(element, field.aliases);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = field;
        }
      }
      if (!bestMatch) continue;
      if (element instanceof HTMLInputElement && element.type === "radio" &&
        normalize(element.value) !== normalize(bestMatch.value)) {
        continue;
      }
      if (setValue(element, bestMatch.value)) {
        filled.add(element);
        madeProgress = true;
      } else if (element instanceof HTMLSelectElement) {
        pendingSelects += 1;
      }
    }

    if (madeProgress) idleRounds = 0;
    else if (pendingSelects === 0) idleRounds += 1;
    else idleRounds = 0;
    await new Promise((resolve) => window.setTimeout(resolve, 150));
  }
  return filled.size;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const fillMessage = message as Partial<FillMessage>;
  if (fillMessage.type !== "AUTOFILL_RECORD" || !fillMessage.record) return;
  void fillRecord(fillMessage.record).then((count) => sendResponse({ count }));
  return true;
});
