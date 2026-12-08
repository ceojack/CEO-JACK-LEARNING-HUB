"use client";

import { useEffect, useMemo, useState } from "react";
import { blogPostToEditorContent } from "@/src/utils/blog-content";
import { blogPosts } from "@/src/utils/blog-posts";

type Article = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  date_published: string;
  read_time: string;
  image: string;
  image_alt: string;
  image_credit: string;
  intro: string;
  content: string;
  status: "draft" | "published";
  updated_at: string;
};

type Editor = Omit<Article, "id" | "read_time" | "status" | "updated_at" | "date_published"> & { date_published: string };

const emptyEditor: Editor = {
  slug: "",
  title: "",
  description: "",
  category: "Learning skills",
  date_published: new Date().toISOString().slice(0, 10),
  image: "/assets/images/banner.jpeg",
  image_alt: "",
  image_credit: "",
  intro: "",
  content: "",
};

function asEditor(article: Article): Editor {
  return {
    slug: article.slug,
    title: article.title,
    description: article.description,
    category: article.category,
    date_published: article.date_published,
    image: article.image,
    image_alt: article.image_alt,
    image_credit: article.image_credit,
    intro: article.intro,
    content: article.content,
  };
}

export function BlogManager() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionMenu, setActionMenu] = useState<{ articleId: string; top: number; left: number } | null>(null);
  const [editor, setEditor] = useState<Editor>(emptyEditor);
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);

  async function loadArticles() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/blog", { cache: "no-store" });
      const result = await response.json() as { posts?: Article[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Failed to load articles, tap to retry.");
      setArticles(result.posts ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load articles, tap to retry.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void loadArticles(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!actionMenu) return;
    function closeOnOutsideClick(event: PointerEvent) {
      if (!(event.target instanceof Element) || !event.target.closest("[data-blog-actions]")) setActionMenu(null);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setActionMenu(null);
    }
    function closeOnViewportChange() {
      setActionMenu(null);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnViewportChange);
    window.addEventListener("scroll", closeOnViewportChange, true);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnViewportChange);
      window.removeEventListener("scroll", closeOnViewportChange, true);
    };
  }, [actionMenu]);

  const visibleArticles = useMemo(() => articles.filter((article) => {
    const matchesFilter = filter === "all" || article.status === filter;
    const term = query.trim().toLowerCase();
    return matchesFilter && (!term || `${article.title} ${article.slug} ${article.category}`.toLowerCase().includes(term));
  }), [articles, filter, query]);

  function createArticle() {
    setSelectedId(null);
    setEditor(emptyEditor);
    setSlugEdited(false);
    setNotice("");
    setError("");
  }

  function editArticle(article: Article) {
    setActionMenu(null);
    setSelectedId(article.id);
    setEditor(asEditor(article));
    setSlugEdited(true);
    setNotice("");
    setError("");
  }

  function editStarterArticle(article: typeof blogPosts[number]) {
    setSelectedId(null);
    setEditor({
      slug: article.slug,
      title: article.title,
      description: article.description,
      category: article.category,
      date_published: article.datePublished,
      image: article.image,
      image_alt: article.imageAlt,
      image_credit: article.imageCredit,
      intro: article.intro,
      content: blogPostToEditorContent(article),
    });
    setSlugEdited(true);
    setNotice("This starter article will be added to the database when you save it.");
    setError("");
  }

  async function saveArticle(status: "draft" | "published") {
    if (status === "published" && !editor.intro.trim() && !editor.content.trim()) {
      setError("Add an introduction or article content before publishing.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      ...editor,
      datePublished: editor.date_published,
      imageAlt: editor.image_alt,
      imageCredit: editor.image_credit,
      status,
    };
    try {
      const response = await fetch(selectedId ? `/api/admin/blog/${selectedId}` : "/api/admin/blog", {
        method: selectedId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string; post?: { id?: string } };
      if (!response.ok) throw new Error(result.error || "The article could not be saved.");
      setNotice(status === "published" ? "Article published successfully." : "Draft saved successfully.");
      if (!selectedId && result.post?.id) setSelectedId(result.post.id);
      await loadArticles();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The article could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteArticle(article: Article) {
    setActionMenu(null);
    if (!window.confirm(`Delete “${article.title}”? This cannot be undone.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/blog/${article.id}`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "The article could not be deleted.");
      if (selectedId === article.id) createArticle();
      setNotice("Article deleted.");
      await loadArticles();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The article could not be deleted.");
    }
  }

  function toggleActionMenu(articleId: string, event: React.MouseEvent<HTMLButtonElement>) {
    if (actionMenu?.articleId === articleId) {
      setActionMenu(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const width = 176;
    const estimatedHeight = 96;
    const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
    const top = rect.bottom + estimatedHeight + 8 < window.innerHeight
      ? rect.bottom + 8
      : Math.max(8, rect.top - estimatedHeight - 8);
    setActionMenu({ articleId, top, left });
  }

  function updateField<K extends keyof Editor>(key: K, value: Editor[K]) {
    setEditor((current) => ({ ...current, [key]: value }));
    if (key === "title" && !slugEdited) {
      setEditor((current) => ({ ...current, slug: String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") }));
    }
  }

  const fieldClass = "mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-[#090f1e] px-3 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-300/50 focus:ring-2 focus:ring-indigo-400/10";

  return (
    <section className="space-y-6 text-white">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-indigo-300">Publishing</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Blog articles</h1><p className="mt-2 text-sm text-slate-400">Create, edit, preview, and publish articles on your public blog.</p></div>
        <button onClick={createArticle} type="button" className="min-h-11 rounded-xl bg-indigo-500 px-4 text-sm font-bold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-400">＋ New article</button>
      </header>

      {error ? <div role="alert" className="rounded-xl border border-rose-300/20 bg-rose-400/10 p-4 text-sm text-rose-100">{error}<button type="button" onClick={() => void loadArticles()} className="ml-2 underline">Tap to retry</button></div> : null}
      {notice ? <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-400/10 p-3 text-sm text-emerald-100">{notice}</p> : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(400px,1.05fr)]">
        <section className="min-w-0 rounded-2xl border border-white/10 bg-[#10182a] p-4 sm:p-5" aria-label="Article list">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Your articles <span className="ml-1 text-sm font-normal text-slate-500">{articles.length}</span></h2><div className="flex gap-1 rounded-lg border border-white/10 bg-[#090f1e] p-1">{(["all", "published", "draft"] as const).map((status) => <button key={status} onClick={() => setFilter(status)} type="button" className={`rounded-md px-2.5 py-1.5 text-xs capitalize ${filter === status ? "bg-indigo-400/15 text-indigo-100" : "text-slate-500 hover:text-white"}`}>{status}</button>)}</div></div>
          <label className="mt-4 block"><span className="sr-only">Search articles</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, URL, or category" className={fieldClass} /></label>
          {loading ? <div className="mt-4 animate-pulse rounded-xl bg-white/[.04] p-6 text-sm text-slate-500">Loading articles…</div> : visibleArticles.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">No articles match this view.</p> : <div className="mt-4 divide-y divide-white/[.07]">{visibleArticles.map((article) => <article key={article.id} className="flex items-center gap-3 py-4 first:pt-1 last:pb-1"><button type="button" onClick={() => editArticle(article)} className="min-w-0 flex-1 text-left"><span className="flex flex-wrap items-center gap-2"><strong className="truncate text-sm font-semibold text-slate-100">{article.title}</strong><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${article.status === "published" ? "bg-emerald-400/10 text-emerald-200" : "bg-amber-400/10 text-amber-200"}`}>{article.status}</span></span><span className="mt-1 block truncate text-xs text-slate-500">/blog/{article.slug} · {article.category}</span></button><button type="button" data-blog-actions aria-label={`More actions for ${article.title}`} aria-expanded={actionMenu?.articleId === article.id} aria-controls={`blog-actions-${article.id}`} onClick={(event) => toggleActionMenu(article.id, event)} className="inline-grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 text-xl leading-none text-slate-300 transition hover:border-indigo-300/30 hover:bg-indigo-400/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300">⋯</button></article>)}</div>}
          <details className="mt-6 rounded-xl border border-white/[.08] bg-white/[.02] p-4"><summary className="cursor-pointer text-sm font-semibold text-slate-300">Starter articles from the site</summary><p className="mt-2 text-xs leading-5 text-slate-500">Add these existing site articles to the database to edit or unpublish them here.</p><div className="mt-3 grid gap-2">{blogPosts.filter((starter) => !articles.some((article) => article.slug === starter.slug)).map((starter) => <button type="button" key={starter.slug} onClick={() => editStarterArticle(starter)} className="rounded-lg border border-white/[.07] p-3 text-left text-xs text-slate-300 hover:border-indigo-300/30 hover:bg-indigo-400/[.06]">{starter.title}<span className="mt-1 block text-[10px] text-slate-600">Add to catalog to manage this article</span></button>)}</div></details>
        </section>

        {actionMenu ? (() => {
          const article = visibleArticles.find((item) => item.id === actionMenu.articleId);
          if (!article) return null;
          return <div id={`blog-actions-${article.id}`} data-blog-actions className="fixed z-[60] w-44 overflow-hidden rounded-xl border border-white/10 bg-[#111a2c] p-1.5 shadow-2xl shadow-black/50" style={{ top: actionMenu.top, left: actionMenu.left }}>
            <button type="button" className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-200 hover:bg-white/[.06]" onClick={() => editArticle(article)}>Edit article</button>
            <div className="my-1 border-t border-white/[.08]" />
            <button type="button" className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-red-200 hover:bg-red-400/10" onClick={() => void deleteArticle(article)}>Delete article</button>
          </div>;
        })() : null}

        <section className="min-w-0 rounded-2xl border border-white/10 bg-[#10182a] p-4 sm:p-5" aria-label="Article editor">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{selectedId ? "Edit article" : "Article editor"}</h2>{selectedId ? <button type="button" onClick={createArticle} className="text-xs text-slate-400 hover:text-white">New article</button> : null}</div>
          <form className="mt-4 grid gap-4" onSubmit={(event) => { event.preventDefault(); void saveArticle("draft"); }}>
            <label className="text-xs font-semibold text-slate-300">Article title<input required maxLength={160} value={editor.title} onChange={(event) => updateField("title", event.target.value)} placeholder="A useful, clear headline" className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-300">Article URL slug<div className="mt-2 flex min-h-11 items-center rounded-xl border border-white/10 bg-[#090f1e] px-3 text-sm text-slate-500"><span className="shrink-0">/blog/</span><input required maxLength={180} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={editor.slug} onChange={(event) => { setSlugEdited(true); updateField("slug", event.target.value); }} placeholder="article-url" className="min-w-0 flex-1 bg-transparent py-2 text-white outline-none" /></div></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-300">Category<input maxLength={80} value={editor.category} onChange={(event) => updateField("category", event.target.value)} className={fieldClass} /></label><label className="text-xs font-semibold text-slate-300">Publication date<input type="date" value={editor.date_published} onChange={(event) => updateField("date_published", event.target.value)} className={fieldClass} /></label></div>
            <label className="text-xs font-semibold text-slate-300">Short description<textarea rows={2} maxLength={320} value={editor.description} onChange={(event) => updateField("description", event.target.value)} className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-300">Introduction<textarea rows={3} maxLength={2000} value={editor.intro} onChange={(event) => updateField("intro", event.target.value)} className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-300">Cover image URL<input type="text" maxLength={2048} value={editor.image} onChange={(event) => updateField("image", event.target.value)} placeholder="https://… or /assets/images/…" className={fieldClass} /></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-300">Image description<input maxLength={240} value={editor.image_alt} onChange={(event) => updateField("image_alt", event.target.value)} className={fieldClass} /></label><label className="text-xs font-semibold text-slate-300">Image credit<input maxLength={180} value={editor.image_credit} onChange={(event) => updateField("image_credit", event.target.value)} className={fieldClass} /></label></div>
            <label className="text-xs font-semibold text-slate-300">Article content<textarea rows={12} maxLength={50000} value={editor.content} onChange={(event) => updateField("content", event.target.value)} placeholder={"Write paragraphs separated by blank lines.\n\nUse ## Heading for a section, - item for a bullet, and > takeaway for a key point."} className={`${fieldClass} resize-y font-mono text-[12px] leading-6`} /><span className="mt-1 block font-normal text-slate-500">Plain text only. Use <code>##</code> for section headings, <code>-</code> for bullets, and <code>&gt;</code> for a takeaway.</span></label>
            <div className="rounded-xl border border-white/[.08] bg-[#090f1e] p-4"><span className="text-[10px] font-bold uppercase tracking-[.15em] text-indigo-300">Live preview</span><h3 className="mt-2 text-lg font-bold">{editor.title || "Your article title"}</h3><p className="mt-1 text-xs text-slate-400">{editor.description || "A short article description will appear here."}</p><p className="mt-3 line-clamp-4 whitespace-pre-wrap text-xs leading-5 text-slate-300">{editor.intro || editor.content || "Your article preview will update as you write."}</p></div>
            <div className="flex flex-wrap gap-2"><button disabled={saving} type="submit" className="min-h-11 rounded-xl border border-white/10 px-4 text-sm font-semibold text-slate-200 hover:bg-white/[.05] disabled:opacity-50">{saving ? "Saving…" : "Save draft"}</button><button disabled={saving} type="button" onClick={() => void saveArticle("published")} className="min-h-11 rounded-xl bg-indigo-500 px-4 text-sm font-bold text-white hover:bg-indigo-400 disabled:opacity-50">{saving ? "Saving…" : "Publish article"}</button></div>
          </form>
        </section>
      </div>
    </section>
  );
}
