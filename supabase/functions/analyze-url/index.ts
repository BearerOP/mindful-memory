import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface AnalysisResult {
  title: string;
  type: string;
  suggestedTags: string[];
  description?: string;
  thumbnail?: string;
  favicon?: string;
}

async function getMetadata(url: string) {
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 5000); // 5s timeout

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
    });

    clearTimeout(id);
    const html = await response.text();

    // Simple regex-based extraction
    const ogTitle =
      html.match(/<meta\s+(?:property|name)="og:title"\s+content="(.*?)"/i)?.[1] ||
      html.match(/<meta\s+(?:property|name)="twitter:title"\s+content="(.*?)"/i)?.[1] ||
      html.match(/<title>(.*?)<\/title>/i)?.[1];

    const ogDesc =
      html.match(/<meta\s+(?:property|name)="og:description"\s+content="(.*?)"/i)?.[1] ||
      html.match(/<meta\s+(?:property|name)="twitter:description"\s+content="(.*?)"/i)?.[1] ||
      html.match(/<meta\s+name="description"\s+content="(.*?)"/i)?.[1];

    const ogImage =
      html.match(/<meta\s+(?:property|name)="og:image"\s+content="(.*?)"/i)?.[1] ||
      html.match(/<meta\s+(?:property|name)="twitter:image"\s+content="(.*?)"/i)?.[1] ||
      html.match(/<meta\s+(?:property|name)="twitter:image:src"\s+content="(.*?)"/i)?.[1] ||
      html.match(/<link\s+rel="image_src"\s+href="(.*?)"/i)?.[1];

    let favicon =
      html.match(/<link\s+rel="(?:shortcut\s+)?icon"\s+href="(.*?)"/i)?.[1] ||
      html.match(/<link\s+rel="apple-touch-icon"\s+href="(.*?)"/i)?.[1];

    const baseUrl = new URL(url);

    const formatUrl = (path: string | undefined) => {
      if (!path) return undefined;
      if (path.startsWith("http")) return path;
      if (path.startsWith("//")) return `https:${path}`;
      return `${baseUrl.origin}${path.startsWith("/") ? "" : "/"}${path}`;
    };

    const finalFavicon = formatUrl(favicon) || `${baseUrl.origin}/favicon.ico`;
    const finalThumbnail = formatUrl(ogImage);

    return {
      extractedTitle: ogTitle?.trim(),
      extractedDescription: ogDesc?.trim(),
      thumbnail: finalThumbnail,
      favicon: finalFavicon,
      pageSnippet: html.slice(0, 1000), // First 1000 chars for AI context
    };
  } catch (error) {
    console.error("Metadata extraction error:", error);
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();

    if (!url) {
      return new Response(JSON.stringify({ error: "URL is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Analyzing URL:", url);

    // NEW: Fetch metadata first
    const metadata = await getMetadata(url);

    const systemPrompt = `You are a URL analyzer for a "Second Brain" knowledge management app. 
Analyze the given URL and provided metadata to return structured information.

Your task:
1. Determine the resource type from: youtube, video, article, audio, product, social, image, link
2. Extract or generate a concise, descriptive title
3. Suggest 2-5 relevant tags (lowercase, hyphen-separated for multi-word)

Rules for type detection:
- youtube: YouTube URLs
- video: Vimeo, TikTok, etc.
- article: Blogs, news, Medium, Substack, papers
- audio: Spotify, SoundCloud, podcasts
- product: Amazon, e-commerce, Shopify
- social: Twitter/X, LinkedIn, Instagram, Reddit
- image: Direct links to images
- link: Everything else

Use the provided metadata to improve your analysis. If technical metadata is present (og:image, description), suggest it in the response.`;

    const userMessage = `URL: ${url}${metadata ? `\nExtracted Title: ${metadata.extractedTitle}\nExtracted Description: ${metadata.extractedDescription}\nThumbnail: ${metadata.thumbnail}\nFavicon: ${metadata.favicon}` : ""}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "analyze_url",
              description: "Return structured analysis of a URL",
              parameters: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  type: {
                    type: "string",
                    enum: ["youtube", "video", "article", "audio", "product", "social", "image", "link"],
                  },
                  suggestedTags: {
                    type: "array",
                    items: { type: "string" },
                  },
                  description: { type: "string" },
                  thumbnail: { type: "string" },
                  favicon: { type: "string" },
                },
                required: ["title", "type", "suggestedTags"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "analyze_url" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("Invalid AI response");

    const analysis: AnalysisResult = JSON.parse(toolCall.function.arguments);

    // If AI didn't return thumbnail/favicon but we extracted them, overlay them
    if (!analysis.thumbnail && metadata?.thumbnail) analysis.thumbnail = metadata.thumbnail;
    if (!analysis.favicon && metadata?.favicon) analysis.favicon = metadata.favicon;
    if (!analysis.description && metadata?.extractedDescription) analysis.description = metadata.extractedDescription;

    console.log("Final analysis:", analysis);

    return new Response(JSON.stringify({ success: true, analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("analyze-url error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
