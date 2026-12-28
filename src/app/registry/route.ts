import { resolveRegistry } from "@/lib/registry";

export const dynamic = "force-static";
export const GET = async () =>
  Response.json(await resolveRegistry("registry", "/registry"));
