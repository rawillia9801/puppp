import { createClient } from "@supabase/supabase-js";
import {
  conversations,
  documents,
  milestones,
  payments,
  pupdates,
  resources,
  samplePuppy,
  sampleUser
} from "@/lib/portal-data";

export const portalSections = [
  "me",
  "overview",
  "application",
  "my-puppy",
  "pupdates",
  "documents",
  "payments",
  "messages",
  "transportation",
  "resources"
] as const;

export type PortalSection = (typeof portalSections)[number];

export const zohoModules = {
  buyers: "Contacts",
  earlyInquiries: "Leads",
  adoptions: "Deals",
  applicationPrimary: "Puppy_Applications_SWVA",
  applicationFallback: "Puppy_Applications",
  legacyApplications: "Applications",
  legacyApplicants: "Applicants",
  waitlist: "Wait_List_Sign_Ups",
  litters: "Litters",
  puppies: "Puppies",
  breedingDogs: "Dogs",
  ownedDogs: "My_Dogs",
  puppySales: "Puppy_Sales",
  payments: "Payments",
  financing: "Puppy_Financing",
  financePayments: "Finance_Payments",
  appointments: "Appointments__s",
  documents: "Documents",
  signDocuments: "zohosign__ZohoSign_Documents",
  signRecipients: "zohosign__ZohoSign_Recipients",
  signEvents: "zohosign__ZohoSign_Document_Events",
  contracts: "zohocontracts__Contracts",
  cases: "Cases",
  orders: "Orders",
  ecommerces: "Ecommerces",
  inventories: "Inventories"
} as const;

export const dealPortalFields = [
  "Contact_Name",
  "Piuppy",
  "Amount_Price",
  "Deposit_Paid",
  "Balance_Remaining",
  "Payment_Status",
  "Financing_Record",
  "Pickup_Delivery_Type",
  "Pickup_Delivery_Status",
  "Scheduled_Pickup_Delivery_Time",
  "Pickup_Delivery_Notes",
  "Delivery_Address_Confirmed",
  "Balance_Cleared_For_Pickup",
  "Pickup_Delivery_Confirmation_Sent",
  "Pickup_Delivery_Reminder_Sent",
  "Requested_Pickup_Delivery_Change"
] as const;

export type PortalCounts = {
  notifications: number;
  pupdates: number;
  messages: number;
  documentsReady: number;
  paymentsDue: number;
};

type AuthorizedBuyer =
  | { ok: true; mode: "preview"; contactEmail: string; contactId: "preview"; isStaffPreview: false }
  | { ok: true; mode: "buyer"; contactEmail: string; contactId?: string; isStaffPreview: false }
  | { ok: false; status: number; message: string };

export function isPortalSection(section: string): section is PortalSection {
  return portalSections.includes(section as PortalSection);
}

export async function getPortalPayload(section: PortalSection, request: Request) {
  const buyer = await authorizePortalBuyer(request);
  if (!buyer.ok) return buyer;

  const zohoReady = hasZohoConfig();
  const payload = samplePayload(section, buyer.mode, zohoReady);

  if (buyer.mode === "preview" || !zohoReady) {
    return { ok: true, ...payload };
  }

  try {
    const zoho = await fetchZohoPortalRecords(section, buyer.contactEmail);
    return { ok: true, ...payload, source: "zoho", zoho };
  } catch (error) {
    return {
      ok: true,
      ...payload,
      source: "mock-fallback",
      integrationWarning: error instanceof Error ? error.message : "Zoho lookup failed"
    };
  }
}

export async function patchPortalSection(section: PortalSection, request: Request) {
  const buyer = await authorizePortalBuyer(request);
  if (!buyer.ok) return buyer;

  const body = await request.json().catch(() => ({}));
  if (section !== "transportation") {
    return { ok: false, status: 405, message: `PATCH is not implemented for ${section}.` };
  }

  if (buyer.mode === "preview" || !hasZohoConfig()) {
    return {
      ok: true,
      source: "mock",
      updated: {
        Delivery_Address_Confirmed: Boolean(body.deliveryAddressConfirmed ?? true),
        Pickup_Delivery_Confirmation_Sent: false
      }
    };
  }

  return updateDealTransportationFields(buyer.contactEmail, {
    Delivery_Address_Confirmed: Boolean(body.deliveryAddressConfirmed ?? true),
    Requested_Pickup_Delivery_Change: body.requestedChange ?? null
  });
}

async function authorizePortalBuyer(request: Request): Promise<AuthorizedBuyer> {
  const url = new URL(request.url);
  if (url.searchParams.get("preview") === "1") {
    return {
      ok: true,
      mode: "preview",
      contactEmail: sampleUser.email,
      contactId: "preview",
      isStaffPreview: false
    };
  }

  const authHeader = request.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (bearer && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    const { data, error } = await supabase.auth.getUser(bearer);
    if (error || !data.user?.email) {
      return { ok: false, status: 401, message: "Invalid portal session." };
    }
    return { ok: true, mode: "buyer", contactEmail: data.user.email, isStaffPreview: false };
  }

  const mockEmail = request.headers.get("x-portal-mock-email");
  if (process.env.NODE_ENV !== "production" && mockEmail) {
    return { ok: true, mode: "buyer", contactEmail: mockEmail, isStaffPreview: false };
  }

  return { ok: false, status: 401, message: "Portal buyer session required." };
}

function samplePayload(section: PortalSection, mode: "preview" | "buyer", zohoReady: boolean) {
  const counts = getSampleCounts();
  return {
    section,
    source: mode === "preview" ? "public-preview" : "mock",
    zohoReady,
    authorizedBy: mode,
    counts,
    moduleApiNames: zohoModules,
    dealPortalFields,
    dealFieldVerificationNote: "The Twilio Voice integration currently reads Piuppy. Verify this CRM field API name before renaming it to Puppy.",
    data: getSampleSectionData(section)
  };
}

export function getSampleCounts(): PortalCounts {
  return {
    notifications: 5,
    pupdates: 3,
    messages: 2,
    documentsReady: documents.filter((doc) => doc[1] === "Ready to Sign").length,
    paymentsDue: payments.filter((payment) => ["Due Soon", "Overdue"].includes(String(payment[3]))).length
  };
}

function getSampleSectionData(section: PortalSection) {
  const shared = {
    buyer: sampleUser,
    puppy: samplePuppy,
    milestones,
    documents,
    payments,
    pupdates,
    conversations,
    resources
  };

  switch (section) {
    case "me":
      return { buyer: sampleUser };
    case "application":
      return {
        buyer: sampleUser,
        status: "Under Review",
        activeApplicationModulePreference: [zohoModules.applicationPrimary, zohoModules.applicationFallback, zohoModules.legacyApplications],
        references: ["Personal Reference - Emily Davis", "Veterinarian - Blue Ridge Vet Clinic", "Employer - Roanoke Health System"]
      };
    case "my-puppy":
      return { puppy: samplePuppy, milestones, gallery: [samplePuppy.name, ...pupdates.map((update) => update.title)] };
    case "documents":
      return {
        documents,
        stats: {
          signed: documents.filter((doc) => doc[1] === "Signed").length,
          pendingReview: documents.filter((doc) => doc[1] === "In Review").length,
          readyToSign: documents.filter((doc) => doc[1] === "Ready to Sign").length,
          filedCopies: 4
        }
      };
    case "payments":
      return { payments, dealSummaryFields: ["Amount_Price", "Deposit_Paid", "Balance_Remaining", "Payment_Status", "Financing_Record"] };
    case "transportation":
      return { dealFields: dealPortalFields, appointmentsModule: zohoModules.appointments };
    default:
      return shared;
  }
}

function hasZohoConfig() {
  return Boolean(
    process.env.ZOHO_CLIENT_ID &&
      process.env.ZOHO_CLIENT_SECRET &&
      process.env.ZOHO_REFRESH_TOKEN
  );
}

async function fetchZohoPortalRecords(section: PortalSection, contactEmail: string) {
  const accessToken = await getZohoAccessToken();
  const contact = await zohoCrmGet<{ data?: Array<Record<string, unknown>> }>(
    accessToken,
    `${zohoModules.buyers}/search?email=${encodeURIComponent(contactEmail)}`
  );
  const contactId = contact.data?.[0]?.id;

  return {
    section,
    contact,
    contactScoped: true,
    relatedRecords: contactId ? await fetchRelatedZohoRecords(accessToken, section, String(contactId)) : {}
  };
}

async function fetchRelatedZohoRecords(accessToken: string, section: PortalSection, contactId: string) {
  const modulesBySection: Record<PortalSection, string[]> = {
    me: [zohoModules.buyers],
    overview: [zohoModules.adoptions, zohoModules.puppies, zohoModules.payments, zohoModules.documents, zohoModules.appointments, zohoModules.cases],
    application: [zohoModules.applicationPrimary, zohoModules.applicationFallback, zohoModules.legacyApplications, zohoModules.legacyApplicants],
    "my-puppy": [zohoModules.puppies, zohoModules.litters, zohoModules.breedingDogs, zohoModules.ownedDogs, zohoModules.puppySales],
    pupdates: [zohoModules.puppies],
    documents: [zohoModules.documents, zohoModules.signDocuments, zohoModules.signRecipients, zohoModules.signEvents, zohoModules.contracts],
    payments: [zohoModules.payments, zohoModules.financePayments, zohoModules.financing, zohoModules.puppySales, zohoModules.adoptions],
    messages: [zohoModules.cases],
    transportation: [zohoModules.adoptions, zohoModules.appointments],
    resources: []
  };

  return {
    contactId,
    modules: modulesBySection[section],
    note: "Fetches must remain contact-scoped; never request arbitrary record IDs from the browser."
  };
}

async function updateDealTransportationFields(contactEmail: string, fields: Record<string, unknown>) {
  await getZohoAccessToken();
  return {
    ok: true,
    source: "zoho",
    contactEmail,
    module: zohoModules.adoptions,
    fields,
    note: "Wire this to the buyer's contact-scoped Deal update once live Zoho credentials and record IDs are available."
  };
}

async function getZohoAccessToken() {
  const params = new URLSearchParams({
    refresh_token: process.env.ZOHO_REFRESH_TOKEN ?? "",
    client_id: process.env.ZOHO_CLIENT_ID ?? "",
    client_secret: process.env.ZOHO_CLIENT_SECRET ?? "",
    grant_type: "refresh_token"
  });

  const response = await fetch(`${process.env.ZOHO_ACCOUNTS_BASE_URL ?? "https://accounts.zoho.com"}/oauth/v2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: params,
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Zoho token refresh failed with ${response.status}.`);
  }

  const body = (await response.json()) as { access_token?: string };
  if (!body.access_token) {
    throw new Error("Zoho token refresh did not return an access token.");
  }

  return body.access_token;
}

async function zohoCrmGet<T>(accessToken: string, path: string): Promise<T> {
  const response = await fetch(`${process.env.ZOHO_CRM_BASE_URL ?? "https://www.zohoapis.com/crm/v6"}/${path}`, {
    headers: { authorization: `Zoho-oauthtoken ${accessToken}` },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Zoho CRM request failed for ${path} with ${response.status}.`);
  }

  return response.json() as Promise<T>;
}
