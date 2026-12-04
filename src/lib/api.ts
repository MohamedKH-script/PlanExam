export type ApiError = {
    error?: string;
    fields?: Record<string, string[] | undefined>;
};

export type ApiResult<T> =
    | { ok: true; status: number; data: T }
    | { ok: false; status: number; error: ApiError };

/**
 -POSTs JSON and never throws.
 -status 0 means the server could not be reached.
 */
export async function postJson<T = unknown>(
    url: string,
    body?: unknown,
): Promise<ApiResult<T>> {
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok) return { ok: true, status: res.status, data: json as T };
        return { ok: false, status: res.status, error: json as ApiError };
    } catch {
        return { ok: false, status: 0, error: {} };
    }
}