import { llmsFullText } from "@/lib/llms";

export const dynamic = "force-static";

export const GET = () =>
  new Response(llmsFullText(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
