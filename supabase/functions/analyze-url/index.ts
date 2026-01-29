import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface AnalysisResult {
  title: string;
  type: string;
  suggestedTags: string[];
  description?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();

    if (!url) {
      return new Response(
        JSON.stringify({ error: "URL is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Analyzing URL:", url);

    const systemPrompt = `You are a URL analyzer for a "Second Brain" knowledge management app. 
Analyze the given URL and return structured information about it.

Your task:
1. Determine the resource type from: youtube, video, article, audio, product, social, image, link
2. Extract or generate a concise, descriptive title
3. Suggest 2-5 relevant tags (lowercase, hyphen-separated for multi-word)

Rules for type detection:
- youtube: YouTube URLs (youtube.com, youtu.be)
- video: Vimeo, TikTok, other video platforms
- article: Blog posts, news articles, Medium, Substack, dev.to
- audio: Spotify, SoundCloud, podcasts
- product: Amazon, Shopify, Etsy, eBay, e-commerce
- social: Twitter/X, LinkedIn, Instagram, Facebook posts
- image: Direct image URLs (.jpg, .png, .gif, .webp, .svg)
- link: Generic websites, tools, documentation

For tags:
- Include the content type as a tag
- Add domain/platform name if relevant
- Include topic-related tags based on URL patterns
- Keep tags concise and relevant`;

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
          { role: "user", content: `Analyze this URL: ${url}` }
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
                  title: { 
                    type: "string", 
                    description: "A concise, descriptive title for the resource (max 100 chars)" 
                  },
                  type: { 
                    type: "string", 
                    enum: ["youtube", "video", "article", "audio", "product", "social", "image", "link"],
                    description: "The type of resource"
                  },
                  suggestedTags: { 
                    type: "array", 
                    items: { type: "string" },
                    description: "2-5 relevant lowercase tags"
                  },
                  description: {
                    type: "string",
                    description: "Optional brief description of the resource"
                  }
                },
                required: ["title", "type", "suggestedTags"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "analyze_url" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log("AI response:", JSON.stringify(data));

    // Extract the tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== "analyze_url") {
      throw new Error("Invalid AI response format");
    }

    const analysis: AnalysisResult = JSON.parse(toolCall.function.arguments);
    console.log("Parsed analysis:", analysis);

    return new Response(
      JSON.stringify({ success: true, analysis }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("analyze-url error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
