import { NextResponse } from "next/server";
import { getPortalPayload, isPortalSection, patchPortalSection } from "@/lib/portal-bff";

export async function GET(request: Request, { params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;

  if (!isPortalSection(section)) {
    return NextResponse.json({ error: "Unknown portal endpoint." }, { status: 404 });
  }

  const payload = await getPortalPayload(section, request);
  if (payload.ok !== true) {
    const errorPayload = payload as { message: string; status: number };
    return NextResponse.json({ error: errorPayload.message }, { status: errorPayload.status });
  }

  return NextResponse.json(payload);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;

  if (!isPortalSection(section)) {
    return NextResponse.json({ error: "Unknown portal endpoint." }, { status: 404 });
  }

  const payload = await patchPortalSection(section, request);
  if (payload.ok !== true) {
    const errorPayload = payload as { message: string; status: number };
    return NextResponse.json({ error: errorPayload.message }, { status: errorPayload.status });
  }

  return NextResponse.json(payload);
}
