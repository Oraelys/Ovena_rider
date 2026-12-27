// services/driverStatusApi.ts
// GET /api/driver/status/ — tells us whether the driver's account is approved.
//
// Server responses:
//   200 { detail, data: { is_approved, id, full_name, days_taken_for_approval } }
//   ??? { detail: "User is inactive", code: "user_inactive" }   (unapproved / new driver)
//
// We key off `code === "user_inactive"` rather than the HTTP status, so this
// works whether the backend answers that case with 401 or 403.

const BASE_URL = "https://ovena-backend-production.up.railway.app";

export type DriverStatusResult =
  | { state: "approved"; id: number; fullName: string; daysTakenForApproval: string | null }
  | { state: "pending"; reason: "inactive" | "not_approved" }
  | { state: "unauthenticated" }; // token missing/invalid/expired — not the same as "inactive"

export type EntryRoute = "HomeScreen" | "PendingApproval" | "Login_SignUp";

export async function getDriverStatus(token: string): Promise<DriverStatusResult> {
  const res = await fetch(`${BASE_URL}/api/driver/status/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
    cache: "no-store",
  });

  const raw = await res.text();
  console.log("[DriverStatus]", res.status, raw.slice(0, 300));
  let body: any = null;
  try { body = JSON.parse(raw); } catch { /* handled below */ }

  // Unapproved account — the "second answer" from the server.
  if (body?.code === "user_inactive") {
    return { state: "pending", reason: "inactive" };
  }

  // Bad / expired token (any other 401).
  if (res.status === 401) {
    return { state: "unauthenticated" };
  }

  if (!res.ok || !body?.data) {
    throw new Error(body?.detail || `Could not check account status (${res.status}).`);
  }

  const d = body.data;
  if (d.is_approved === true) {
    return {
      state: "approved",
      id: d.id,
      fullName: d.full_name ?? "",
      daysTakenForApproval: d.days_taken_for_approval ?? null,
    };
  }

  // 200 but is_approved === false: treat the same as inactive.
  return { state: "pending", reason: "not_approved" };
}

/**
 * Decide where a driver with a freshly stored/validated token should land.
 *
 * Network or server errors fall back to "HomeScreen": the backend rejects every
 * request from an inactive user anyway, so this gate is about UX, not security,
 * and an offline approved driver shouldn't be locked out.
 */
export async function resolveEntryRoute(token: string): Promise<EntryRoute> {
  try {
    const status = await getDriverStatus(token);
    if (status.state === "pending") return "PendingApproval";
    if (status.state === "unauthenticated") return "Login_SignUp";
    return "HomeScreen";
  } catch (err) {
    console.warn("[DriverStatus] check failed, falling back to HomeScreen:", err);
    return "HomeScreen";
  }
}