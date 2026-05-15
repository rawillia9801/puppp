import { PortalApp } from "@/components/portal-app";

export default async function PortalPage({
  params
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  return <PortalApp slug={slug?.[0] ?? "overview"} />;
}
