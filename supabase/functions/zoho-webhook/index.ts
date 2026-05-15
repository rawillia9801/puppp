import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.88.0";

type ZohoEvent = {
  source_system?: string;
  external_event_id?: string;
  event_type?: string;
  payload?: Record<string, unknown>;
};

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const secret = Deno.env.get("ZOHO_WEBHOOK_SECRET") ?? "";
  const provided = req.headers.get("x-zoho-webhook-secret") ?? "";
  if (!secret || provided !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = (await req.json()) as ZohoEvent;
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  const event = {
    source_system: body.source_system ?? "zoho",
    external_event_id: body.external_event_id ?? crypto.randomUUID(),
    event_type: body.event_type ?? "unknown",
    payload: body.payload ?? body,
    status: "received"
  };

  const { error } = await supabase
    .from("integration_events")
    .upsert(event, { onConflict: "external_event_id", ignoreDuplicates: true });

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }

  // TODO: route event_type to normalized handlers:
  // application.submitted, application.status_changed, puppy.assigned,
  // document.sent_for_signature, document.signed, invoice.created,
  // payment.received, message.sent, delivery_window.confirmed.
  return Response.json({ ok: true, event });
});
