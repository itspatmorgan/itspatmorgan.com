import type { APIRoute } from "astro";
import guide from "@/data/design-studio-agent.txt?raw";
import { RELEASE } from "@/site/_data/release";

export const GET: APIRoute = () => new Response(guide.replaceAll("{release}", RELEASE), {
  headers: { "Content-Type": "text/plain; charset=utf-8" },
});
