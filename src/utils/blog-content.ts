import type { BlogPost, BlogSection } from "@/src/utils/blog-posts";

export function blogPostToEditorContent(post: Pick<BlogPost, "sections">) {
  return post.sections.map((section) => {
    const blocks = [`## ${section.heading}`, ...section.paragraphs];
    if (section.bullets?.length) blocks.push(section.bullets.map((bullet) => `- ${bullet}`).join("\n"));
    if (section.takeaway) blocks.push(`> ${section.takeaway}`);
    return blocks.join("\n\n");
  }).join("\n\n");
}

export function parseBlogEditorContent(content: string): BlogSection[] {
  const sections: BlogSection[] = [];
  let current: BlogSection = { heading: "The guide", paragraphs: [] };
  let paragraph: string[] = [];
  let bullets: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) current.paragraphs.push(paragraph.join(" ").trim());
    paragraph = [];
  };
  const flushBullets = () => {
    if (bullets.length) {
      current.bullets = [...(current.bullets ?? []), ...bullets];
      bullets = [];
    }
  };
  const flushSection = () => {
    flushParagraph();
    flushBullets();
    if (current.paragraphs.length || current.bullets?.length || current.takeaway) sections.push(current);
  };

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushBullets();
    } else if (line.startsWith("## ")) {
      flushSection();
      current = { heading: line.slice(3).trim() || "The guide", paragraphs: [] };
    } else if (line.startsWith("- ")) {
      flushParagraph();
      bullets.push(line.slice(2).trim());
    } else if (line.startsWith("> ")) {
      flushParagraph();
      flushBullets();
      current.takeaway = line.slice(2).trim();
    } else {
      paragraph.push(line);
    }
  }
  flushSection();
  return sections;
}

