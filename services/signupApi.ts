import * as FileSystem from "expo-file-system/legacy";
import { WorkAvailabilityState } from "../components/signup/WorkAvailability";
import { SafetyReliabilityState } from "../components/signup/SafetyAndReliability";

const BASE_URL = "https://ovena-backend-production.up.railway.app";
// https://ovena-backend-production.up.railway.app

// ── JSON helper (GET) ─────────────────────────────────────────────────────────
async function getJSON(endpoint: string, token?: string) {
  console.log("🌐 GET →", endpoint);

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const rawText = await res.text();
  console.log(`📥 Raw response (${res.status}):`, rawText.slice(0, 500));

  let data: any;
  try {
    data = JSON.parse(rawText);
  } catch {
    console.error("❌ Non-JSON response body:", rawText);
    throw new Error(
      `Server returned a non-JSON response (HTTP ${res.status}).\n\nPreview:\n${rawText.slice(0, 300)}`
    );
  }

  if (!res.ok) {
    console.error("❌ Backend error response:", JSON.stringify(data, null, 2));
    throw new Error(
      data?.message || data?.detail || JSON.stringify(data) || `Request failed: ${res.status}`
    );
  }

  console.log("✅ Response:", JSON.stringify(data, null, 2));
  return data;
}

// ── JSON helper (PUT) ─────────────────────────────────────────────────────────
async function putJSON(endpoint: string, body: object, token?: string) {
  console.log("🌐 PUT →", endpoint);
  console.log("📤 Payload:", JSON.stringify(body, null, 2));

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  const rawText = await res.text();
  console.log(`📥 Raw response (${res.status}):`, rawText.slice(0, 500));

  let data: any;
  try {
    data = JSON.parse(rawText);
  } catch {
    console.error("❌ Non-JSON response body:", rawText);
    throw new Error(
      `Server returned a non-JSON response (HTTP ${res.status}).\n\nPreview:\n${rawText.slice(0, 300)}`
    );
  }

  if (!res.ok) {
    console.error("❌ Backend error response:", JSON.stringify(data, null, 2));
    throw new Error(
      data?.message || data?.detail || JSON.stringify(data) || `Request failed: ${res.status}`
    );
  }

  console.log("✅ Response:", JSON.stringify(data, null, 2));
  return data;
}

// ── FormData helper (PUT — multipart) ────────────────────────────────────────
async function putFormData(endpoint: string, formData: FormData, token: string) {
  console.log("🌐 PUT (multipart) →", endpoint);
  function logFormParts(formData: FormData) {
  const parts: any[] = (formData as any)._parts ?? [];
  console.log(
    "🧾 Form parts:",
    JSON.stringify(
      parts.map(([key, v]) => [
        key,
        v && typeof v === "object" && !Array.isArray(v)
          ? { uri: String(v.uri), name: String(v.name), type: String(v.type) }
          : typeof v === "string"
          ? v.slice(0, 40)
          : `<${typeof v}>`,
      ])
    )
  );
}
  console.log("🔑 Token:", token);

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      // ⚠️ Do NOT set Content-Type manually — fetch auto-sets it with the
      // correct multipart boundary when body is FormData.
    },
    body: formData,
  });

  const rawText = await res.text();
  console.log(`📥 Raw response (${res.status}):`, rawText.slice(0, 500));

  let data: any;
  try {
    data = JSON.parse(rawText);
  } catch {
    console.error("❌ Non-JSON response body:", rawText);
    throw new Error(
      `Server returned a non-JSON response (HTTP ${res.status}).\n\nPreview:\n${rawText.slice(0, 300)}`
    );
  }

  if (!res.ok) {
    console.error("❌ Backend error response:", JSON.stringify(data, null, 2));
    throw new Error(
      data?.message || data?.detail || JSON.stringify(data) || `Request failed: ${res.status}`
    );
  }

  console.log("✅ Response:", JSON.stringify(data, null, 2));
  return data;
}

// ── Onboarding status — resume-in-progress signup ────────────────────────────
// GET /api/accounts/onboard/driver/status/ tells us where an applicant
// currently stands in the onboarding flow, so Signup.tsx can drop a
// returning applicant back at the right step instead of restarting at 1.
//
//   current_phase      — how many submission phases have been completed
//                         (0 = none, 1 = phase/1/ done, … 4 = phase/4/ done)
//   phases_complete     — list of completed phase numbers
//   all_phases_complete — true once phase/4/ has been submitted
//   submission_status   — backend's review status string (e.g. "pending")
//   reviewer_note       — optional note from a reviewer, if any
//   phase_data          — raw per-phase data the backend has on file
export interface OnboardingStatus {
  current_phase: number;
  phases_complete: number[];
  all_phases_complete: boolean;
  submission_status: string;
  reviewer_note: string;
  phase_data: Record<string, any>;
}

export async function getOnboardingStatus(token: string): Promise<OnboardingStatus> {
  return getJSON("/api/accounts/onboard/driver/status/", token);
}

// ── Step 1 — Personal Info ────────────────────────────────────────────────────
// Does not require a token. Returns access + refresh JWT on success.
export async function submitPersonalInfo(personalInfo: {
  first_name: string;
  last_name: string;
  phone_number: string;
  email: string;
  gender: string;
  residential_address: string;
  birth_date: string;           // "YYYY-MM-DD" — formatted by Signup.tsx
  next_of_kin_name?: string;
  next_of_kin_phone?: string;
  next_of_kin_address?: string;
  password: string;
}): Promise<{ access: string; refresh: string }> {
  return putJSON("/api/accounts/onboard/driver/phase/1/", personalInfo);
}

// ── Step 2 — Identification & Documentation ───────────────────────────────────
// Sends the license image as a multipart file upload.
export async function submitDocInfo(
  docInfo: {
    drivers_license: string;   // license NUMBER (text)
    nin: string;
    bvn: string;
    vehicleType: string;
    vehicleMake: string;
    plateNumber: string;
    guarantorName: string;
    guarantorPhone?: string;
    guarantorTwoName?: string;
    guarantorTwoPhone?: string;
  },
  token: string
) {
  const license = docInfo.drivers_license?.trim();
  if (!license) {
    throw new Error("Please enter your driver's license number before continuing.");
  }

  const formData = new FormData();
  formData.append("drivers_license",  license);
  formData.append("nin",              docInfo.nin);
formData.append("bvn",              docInfo.bvn ?? "");
  formData.append("vehicle_type",     docInfo.vehicleType);
  formData.append("vehicle_make",     docInfo.vehicleMake);
  formData.append("plate_number",     docInfo.plateNumber);
  formData.append("guarantor1_name",  docInfo.guarantorName);
  formData.append("guarantor1_phone", docInfo.guarantorPhone ?? "");
  formData.append("guarantor2_name",  docInfo.guarantorTwoName ?? "");
  formData.append("guarantor2_phone", docInfo.guarantorTwoPhone ?? "");

  return putFormData("/api/accounts/onboard/driver/phase/2/", formData, token);
}

// ── Step 3 — Work Availability + Safety & Reliability ────────────────────────
export async function submitWorkAndSafety(
  work: WorkAvailabilityState,
  safety: SafetyReliabilityState,
  token: string
) {
  if (!safety.bagImage || typeof safety.bagImage !== "string") {
    throw new Error("Please upload an image of your delivery bag before continuing.");
  }

  const complianceAnswers = {
    have_you_worked_as_delivery_rider: work.have_you_worked_as_delivery_rider,
    how_long_worked_as_rider:          work.how_long_worked_as_rider,
    familiarity_with_local_routes:     work.familiarity_with_local_routes,
    have_used_gps_for_deliveries:      work.have_used_gps_for_deliveries,
    willing_to_follow_traffic_rules:   safety.trafficRules,
    willing_to_wear_helmet_and_gear:   safety.helmet,
    punctuality_self_rating:           safety.punctuality,
    has_health_condition:              safety.healthIssue,
    health_condition_details:          safety.healthDetails ?? "",
    why_work_with_us:                  safety.reason,
    how_soon_can_you_start:            safety.availability,
  };

  const bag = await prepareImageForUpload(safety.bagImage, "bag", "Delivery bag image");
  console.log("🎒 delivery_bag:", bag);

  return uploadFileMultipart({
    endpoint: "/api/accounts/onboard/driver/phase/3/",
    token,
    file: bag,
    fieldName: "delivery_bag",
    parameters: {
      availability:       JSON.stringify(work.schedule),
      compliance_answers: JSON.stringify(complianceAnswers),
    },
  });
}
async function prepareImageForUpload(uri: string, baseName: string, label = "Image") {
  const from = /^(file|content):\/\//.test(uri) ? uri : `file://${uri}`;
  const ext = /\.(png|jpe?g)$/i.exec(uri)?.[1]?.toLowerCase() ?? "jpg";
  const name = `${baseName}-${Date.now()}.${ext}`;
  const to = `${FileSystem.cacheDirectory}${name}`;

  await FileSystem.copyAsync({ from, to });

  const info = await FileSystem.getInfoAsync(to);
  if (!info.exists || (info as any).size === 0) {
    throw new Error(`${label} could not be read. Please choose the photo again.`);
  }
  return { uri: to, name, type: ext === "png" ? "image/png" : "image/jpeg", size: (info as any).size };
}

async function uploadFileMultipart(opts: {
  endpoint: string;
  token: string;
  file: { uri: string; name: string; type: string };
  fieldName: string;
  parameters: Record<string, string>; // the non-file fields
}) {
  console.log("🌐 PUT (native multipart) →", opts.endpoint);

  const res = await FileSystem.uploadAsync(`${BASE_URL}${opts.endpoint}`, opts.file.uri, {
    httpMethod: "PUT",
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: opts.fieldName,
    mimeType: opts.file.type,
    parameters: opts.parameters,
    headers: { Authorization: `Bearer ${opts.token}` },
  });

  const rawText = res.body ?? "";
  console.log(`📥 Raw response (${res.status}):`, rawText.slice(0, 500));

  let data: any;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(
      `Server returned a non-JSON response (HTTP ${res.status}).\n\nPreview:\n${rawText.slice(0, 300)}`
    );
  }

  if (res.status < 200 || res.status >= 300) {
    console.error("❌ Backend error response:", JSON.stringify(data, null, 2));
    throw new Error(
      data?.message || data?.detail || JSON.stringify(data) || `Request failed: ${res.status}`
    );
  }

  console.log("✅ Response:", JSON.stringify(data, null, 2));
  return data;
}

// ── Step 4 — Bank Details + Selfie ───────────────────────────────────────────
export async function submitBankAndSelfie(
  bankDetails: {
    bank_name: string;
    bank_code: string;
    account_number: string;
    account_name: string;
  },
  faceImage: string,
  ids: { nin: string; bvn?: string },   // collected on the Identification step
  token: string
) {
  if (!faceImage) {
    throw new Error("Please take a selfie before submitting.");
  }
  if (!ids.nin?.trim()) {
    throw new Error("Your NIN is missing. Go back to the Identification step and enter it again.");
  }

    const file = await prepareImageForUpload(faceImage, "selfie", "Selfie image");
  console.log("🤳 Selfie upload file:", file);

  return uploadFileMultipart({
    endpoint: "/api/accounts/onboard/driver/phase/4/",
    token,
    file,
    fieldName: "verified_selfie",
    parameters: {
      bank_name:      bankDetails.bank_name,
      bank_code:      bankDetails.bank_code,
      account_number: bankDetails.account_number,
      account_name:   bankDetails.account_name,
      nin:            ids.nin.trim(),
      bvn:            ids.bvn?.trim() ?? "",
    },
  });
}

// ── Driver Login ──────────────────────────────────────────────────────────────
// Dedicated endpoint — separate from the onboarding BASE_URL.
// Sends phone_number + password, returns { access, refresh } on success.
//
// Usage in SignInScreen:
//   const { access, refresh } = await driverLogin(phoneNumber, password);
//   navigation.reset({ index: 0, routes: [{ name: "HomeScreen" }] });
//
const DRIVER_LOGIN_URL = "https://ovena-backend-production.up.railway.app/api/accounts/driver-login/";

export async function driverLogin(
  phone_number: string,
  password: string
): Promise<{ access: string; refresh: string }> {
  console.log("🌐 POST →", DRIVER_LOGIN_URL);
  console.log("📤 Payload:", JSON.stringify({ phone_number, password }, null, 2));

  const res = await fetch(DRIVER_LOGIN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone_number, password }),
  });

  const rawText = await res.text();
  console.log(`📥 Raw response (${res.status}):`, rawText.slice(0, 500));

  let data: any;
  try {
    data = JSON.parse(rawText);
  } catch {
    console.error("❌ Non-JSON response body:", rawText);
    throw new Error(
      `Server returned a non-JSON response (HTTP ${res.status}).\n\nPreview:\n${rawText.slice(0, 300)}`
    );
  }

 if (!res.ok) {
  const inactive = data?.code === "user_inactive";

  // Expected for unapproved drivers — not worth an error log.
  if (!inactive) {
    console.error("❌ Login error response:", JSON.stringify(data, null, 2));
  }

  const err: any = new Error(
    data?.message || data?.detail || JSON.stringify(data) || `Login failed: ${res.status}`
  );
  err.code = data?.code;      // "user_inactive" when the account isn't approved
  err.status = res.status;
  throw err;
}

  console.log("✅ Driver login successful");
  return { access: data.access, refresh: data.refresh };
}