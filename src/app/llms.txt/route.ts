import { llmsText } from "@/lib/llms";

export const dynamic = "force-static";

export const GET = () =>
  new Response(llmsText(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
