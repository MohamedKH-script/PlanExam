export type ApiError = {
    error?: string;
    reason?: string;
    fields?: Record<string, string[] | undefined>;
};

export type ApiResult<T> =
    | { ok: true; status: number; data: T }
    | { ok: false; status: number; error: ApiError };

async function request<T>(
    method: "POST" |"PUT" | "PATCH" | "DELETE",
    url: string,
    body?: unknown,
): Promise<ApiResult<T>> {
    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        // 204 responses have no body, so a parse failure just means "empty".
        const json = await res.json().catch(() => ({}));
        if (res.ok) return { ok: true, status: res.status, data: json as T };
        return { ok: false, status: res.status, error: json as ApiError };
    } catch {
        return { ok: false, status: 0, error: {} };
    }
}

/** All three never throw.
 * status 0 means the server could not be reached. */
export function postJson<T = unknown>(url: string, body?: unknown) {
    return request<T>("POST", url, body);
}

export function putJson<T = unknown>(url: string, body?: unknown) {
    return request<T>("PUT", url, body);
}

export function patchJson<T = unknown>(url: string, body?: unknown) {
    return request<T>("PATCH", url, body);
}

export function deleteJson<T = unknown>(url: string) {
    return request<T>("DELETE", url);
}