import { aiInput, text } from "@/lib/ai-input";
import { llmsTxt } from "@/lib/ai-pages";

export const dynamic = "force-static";
export const GET = () => text(llmsTxt(aiInput()));
