import { aiInput, text } from "@/lib/ai-input";
import { llmsFull } from "@/lib/ai-pages";

export const dynamic = "force-static";
export const GET = () => text(llmsFull(aiInput()));
