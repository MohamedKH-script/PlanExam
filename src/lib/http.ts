import { z } from "zod";

export function unauthorized() {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
}

export function notFound(what: string) {
    return Response.json({ error: `${what} not found` }, { status: 404 });
}

export function serverError(label: string, error: unknown) {
    console.error(label, error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
}

type ParseResult<T> = { ok: true; data: T } | { ok: false; response: Response };

export async function parseBody<S extends z.ZodType>(
    request: Request,
    schema: S,
): Promise<ParseResult<z.infer<S>>> {
    let json: unknown;
    try {
        json = await request.json();
    } catch {
        return { ok: false, response: Response.json({ error: "Invalid JSON body" }, { status: 400 }) };
    }

    const parsed = schema.safeParse(json);
    if (!parsed.success) {
        return {
            ok: false,
            response: Response.json(
                { error: "Invalid data", fields: z.flattenError(parsed.error).fieldErrors },
                { status: 400 },
            ),
        };
    }
    return { ok: true, data: parsed.data };
}

export function forbidden(message = "Forbidden") {
    return Response.json({ error: message }, { status: 403 });
}