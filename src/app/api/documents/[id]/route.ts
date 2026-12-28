import { AppError } from "@/core/domain/errors";
import { readDocument } from "@/server/services/documents";
import { getCurrentUser } from "@/server/session";

/** Identity papers: served only to their owner and to admins, never cached. */
export async function GET(_request: Request, { params }: RouteContext<"/api/documents/[id]">): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return new Response("Connectez-vous.", { status: 401 });

  try {
    const { bytes, contentType } = await readDocument(user, (await params).id);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AppError) return new Response(error.message, { status: 404 });
    throw error;
  }
}
