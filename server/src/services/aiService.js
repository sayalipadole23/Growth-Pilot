import OpenAI from 'openai';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

export function isOpenAIConfigured() {
  return Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());
}

export function isFFmpegAvailable() {
  return Boolean(ffmpegStatic && fs.existsSync(ffmpegStatic));
}

function getOpenAIClient() {
  if (!isOpenAIConfigured()) {
    const err = new Error(
      'OpenAI API key is not configured. Please set OPENAI_API_KEY in server/.env.'
    );
    err.status = 503;
    throw err;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
}

const STRUCTURED_SCHEMA_GUIDE = `Respond with a valid JSON object ONLY (no markdown fences) containing:
{
  "summary": "A rich, clear, multi-paragraph creative strategy summary formatted in plain readable text.",
  "topic": "Main topic",
  "theme": "Core visual or content theme",
  "niche": "Target niche",
  "targetAudience": "Detailed target audience profile",
  "primaryKeywords": ["keyword 1", "keyword 2", ...],
  "secondaryKeywords": ["keyword 1", "keyword 2", ...],
  "trendingKeywords": ["trending keyword 1", ...],
  "seoTitles": ["SEO Title 1", "SEO Title 2", "SEO Title 3"],
  "contentIdeas": ["Content Idea 1", "Content Idea 2", "Content Idea 3", "Content Idea 4"],
  "reelAndVideoConcepts": ["Reel/Shorts Concept 1", "Reel/Shorts Concept 2", "Reel/Shorts Concept 3"],
  "captions": ["Engaging Caption 1", "Engaging Caption 2"],
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5", "#tag6"]
}`;

function parseAIJson(rawText) {
  try {
    const cleaned = rawText.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return {
      content: parsed.summary || rawText,
      structured: {
        topic: parsed.topic || '',
        theme: parsed.theme || '',
        niche: parsed.niche || '',
        targetAudience: parsed.targetAudience || '',
        primaryKeywords: parsed.primaryKeywords || [],
        secondaryKeywords: parsed.secondaryKeywords || [],
        trendingKeywords: parsed.trendingKeywords || [],
        seoTitles: parsed.seoTitles || [],
        contentIdeas: parsed.contentIdeas || [],
        reelAndVideoConcepts: parsed.reelAndVideoConcepts || [],
        captions: parsed.captions || [],
        hashtags: parsed.hashtags || [],
      },
    };
  } catch {
    return { content: rawText, structured: null };
  }
}

export async function generateTopicContent({ prompt, platform, history = [] }) {
  const client = getOpenAIClient();
  const model = process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini';

  const recentHistory = history.slice(-6).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.75,
    messages: [
      {
        role: 'system',
        content: `You are Creative AI Assistant inside WorkSpace AI, an expert content strategist, SEO keyword researcher, and social media creative director. Target platform focus: ${platform || 'Omnichannel'}.\n${STRUCTURED_SCHEMA_GUIDE}`,
      },
      ...recentHistory,
      {
        role: 'user',
        content: `Generate creative content strategy, keywords, SEO titles, captions, hashtags, Reel/Shorts concepts, and target audience insights for: "${prompt}"`,
      },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content || '';
  return parseAIJson(raw);
}

export function extractVideoFrames(videoPath, count = 4) {
  return new Promise((resolve, reject) => {
    const outDir = path.resolve(process.cwd(), 'tmp_uploads', `frames-${uuidv4()}`);
    fs.mkdirSync(outDir, { recursive: true });

    ffmpeg(videoPath)
      .on('end', () => {
        try {
          const files = fs
            .readdirSync(outDir)
            .filter((f) => f.endsWith('.jpg') || f.endsWith('.png'))
            .sort();
          const frames = files.map((f) => {
            const fp = path.join(outDir, f);
            const b64 = fs.readFileSync(fp).toString('base64');
            fs.unlinkSync(fp);
            return `data:image/jpeg;base64,${b64}`;
          });
          fs.rmdirSync(outDir);
          resolve(frames);
        } catch (err) {
          reject(err);
        }
      })
      .on('error', (err) => {
        try {
          if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
        } catch {
          // ignore cleanup error
        }
        reject(err);
      })
      .screenshots({
        count,
        folder: outDir,
        filename: 'frame-%i.jpg',
        size: '640x?',
      });
  });
}

async function fetchUrlMetadata(url) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'WorkSpaceAI-Bot/1.0' },
    });
    clearTimeout(timer);
    const contentType = resp.headers.get('content-type') || '';
    if (contentType.startsWith('video/')) {
      return { isDirectVideo: true, title: '', description: '' };
    }
    const html = await resp.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const ogTitleMatch = html.match(/property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    const ogDescMatch = html.match(/property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
    return {
      isDirectVideo: false,
      title: ogTitleMatch?.[1] || titleMatch?.[1] || '',
      description: ogDescMatch?.[1] || '',
    };
  } catch {
    return { isDirectVideo: false, title: '', description: '' };
  }
}

export async function analyzeVideoContent({ filePath, videoUrl, prompt }) {
  const client = getOpenAIClient();
  const visionModel = process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini';

  let frames = [];
  let urlMeta = null;

  if (filePath && fs.existsSync(filePath)) {
    frames = await extractVideoFrames(filePath, 4);
  } else if (videoUrl) {
    urlMeta = await fetchUrlMetadata(videoUrl);
    if (urlMeta.isDirectVideo || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(videoUrl)) {
      try {
        frames = await extractVideoFrames(videoUrl, 4);
      } catch {
        // Fallback to URL metadata if remote stream cannot be probed directly
      }
    }
  }

  const userParts = [
    {
      type: 'text',
      text: [
        'Analyze this video and extract the main topic, theme, niche, target audience, important keywords, trending hashtags, captions, SEO titles, and creative Instagram Reels / YouTube Shorts content ideas.',
        videoUrl ? `Video URL: ${videoUrl}` : '',
        urlMeta?.title ? `Page Title: ${urlMeta.title}` : '',
        urlMeta?.description ? `Page Description: ${urlMeta.description}` : '',
        prompt ? `Additional creator instructions: ${prompt}` : '',
        frames.length
          ? `Attached are ${frames.length} extracted visual frames from the video.`
          : 'No visual frames could be extracted directly; analyze based on the provided URL metadata and context.',
      ]
        .filter(Boolean)
        .join('\n'),
    },
    ...frames.map((dataUri) => ({
      type: 'image_url',
      image_url: { url: dataUri, detail: 'low' },
    })),
  ];

  const completion = await client.chat.completions.create({
    model: visionModel,
    temperature: 0.7,
    messages: [
      {
        role: 'system',
        content: `You are Creative AI Assistant's Video Intelligence engine inside WorkSpace AI.\n${STRUCTURED_SCHEMA_GUIDE}`,
      },
      {
        role: 'user',
        content: userParts,
      },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content || '';
  return {
    ...parseAIJson(raw),
    extractedFrameCount: frames.length,
  };
}
