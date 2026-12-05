import { describe, it, expect, vi, afterEach } from "vitest";
import { deleteJson, patchJson, postJson, putJson } from "@/lib/api";

afterEach(() => {
    vi.unstubAllGlobals();
});

function stubFetch(response: Response | Error) {
    const fn = vi.fn(async () => {
        if (response instanceof Error) throw response;
        return response;
    });
    vi.stubGlobal("fetch", fn);
    return fn;
}

describe("postJson", () => {
    it("sends a JSON POST and returns the data on success", async () => {
        const fetchMock = stubFetch(Response.json({ user: { id: "u1" } }, { status: 200 }));

        const result = await postJson("/api/login", { email: "a@b.c" });

        expect(result).toEqual({ ok: true, status: 200, data: { user: { id: "u1" } } });
        expect(fetchMock).toHaveBeenCalledWith("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "a@b.c" }),
        });
    });

    it("sends no body when none is given", async () => {
        const fetchMock = stubFetch(Response.json({}, { status: 200 }));
        await postJson("/api/logout");
        expect(fetchMock).toHaveBeenCalledWith(
            "/api/logout",
            expect.objectContaining({ body: undefined }),
        );
    });

    it("returns the error body and status for an error response", async () => {
        stubFetch(Response.json({ error: "Invalid data", fields: { email: ["Bad"] } }, { status: 400 }));

        const result = await postJson("/api/register", {});

        expect(result).toEqual({
            ok: false,
            status: 400,
            error: { error: "Invalid data", fields: { email: ["Bad"] } },
        });
    });

    it("copes with an error response that is not JSON", async () => {
        stubFetch(new Response("Bad Gateway", { status: 502 }));
        const result = await postJson("/api/login", {});
        expect(result).toEqual({ ok: false, status: 502, error: {} });
    });

    it("returns status 0 when the server cannot be reached", async () => {
        stubFetch(new TypeError("Failed to fetch"));
        const result = await postJson("/api/login", {});
        expect(result).toEqual({ ok: false, status: 0, error: {} });
    });
});

describe("patchJson", () => {
    it("sends a JSON PATCH", async () => {
        const fetchMock = stubFetch(Response.json({ subject: { id: "s1" } }, { status: 200 }));

        const result = await patchJson("/api/subjects/s1", { difficulty: 3 });

        expect(result).toEqual({ ok: true, status: 200, data: { subject: { id: "s1" } } });
        expect(fetchMock).toHaveBeenCalledWith("/api/subjects/s1", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ difficulty: 3 }),
        });
    });
});

describe("putJson", () => {
    it("sends a JSON PUT", async () => {
        const fetchMock = stubFetch(Response.json({ slots: [] }, { status: 200 }));

        const result = await putJson("/api/availabilities", { slots: [] });

        expect(result).toEqual({ ok: true, status: 200, data: { slots: [] } });
        expect(fetchMock).toHaveBeenCalledWith("/api/availabilities", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slots: [] }),
        });
    });
});

describe("deleteJson", () => {
    it("treats an empty 204 response as success", async () => {
        const fetchMock = stubFetch(new Response(null, { status: 204 }));

        const result = await deleteJson("/api/subjects/s1");

        expect(result).toEqual({ ok: true, status: 204, data: {} });
        expect(fetchMock).toHaveBeenCalledWith(
            "/api/subjects/s1",
            expect.objectContaining({ method: "DELETE" }),
        );
    });

    it("returns the status for a 404", async () => {
        stubFetch(Response.json({ error: "Subject not found" }, { status: 404 }));
        const result = await deleteJson("/api/subjects/nope");
        expect(result).toEqual({ ok: false, status: 404, error: { error: "Subject not found" } });
    });
});