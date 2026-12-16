import ArticleShareButton from "@/app/components/articleShareButton";
import { decodeArticleId } from "@/lib/articleUtils";
import { extractArticleContent } from "@/lib/articleParser";
import AddNoteButton from "@/app/components/addNoteButton";
import ArticleViewsCounter from "@/app/components/articleViewsCounter";
import ListenToDescriptionButton from "@/app/article/[slug]/component/listenToDescriptionButton";
import Topbar from "@/app/article/[slug]/component/topbar";
import SourceLogo from "@/app/components/sourceLogo";
import { getSourceLogoSrc } from "@/lib/newsImage";
import { ExternalLink, Calendar, Clock, BadgeCheck } from "lucide-react";
import { Metadata } from "next";
import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function normalizeForComparison(value: string) {
  return value
    .toLowerCase()
    .replace(/\.\.\.$/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isDuplicateDescription(description: string, content: string) {
  const normalizedDescription = normalizeForComparison(description);
  const normalizedContent = normalizeForComparison(content);

  return (
    normalizedDescription.length > 0 &&
    (normalizedContent === normalizedDescription ||
      normalizedContent.startsWith(normalizedDescription) ||
      normalizedDescription.startsWith(normalizedContent))
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const url = decodeArticleId(slug);

  if (!URL.canParse(url) || !/^https?:\/\//i.test(url)) {
    return {
      title: "Article | Antigravity News",
      description: "Read the full story on Antigravity News.",
    };
  }

  const article = await extractArticleContent(url);
  const description =
    article?.excerpt || "Read the full story on Antigravity News.";
  const title = article?.title;
  const image = article?.image;

  return {
    title: title ? `${title} | Antigravity News` : "Article | Antigravity News",
    description,
    openGraph: {
      images: image ? [image] : [],
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const url = decodeArticleId(slug);

  if (!URL.canParse(url) || !/^https?:\/\//i.test(url)) {
    redirect("/");
  }

  const extractedArticle = await extractArticleContent(url);

  const extractedContent = extractedArticle?.content?.trim() || "";
  const articleContent =
    extractedContent &&
    extractedContent !== "Content not available for this article."
      ? extractedContent
      : extractedArticle?.excerpt?.trim() ||
        "Open the original journal source to read the full story.";
  const articleTitle = extractedArticle?.title || "Article preview unavailable";
  const articleDescription = extractedArticle?.excerpt?.trim() || "";
  const hasReadableArticleContent = articleContent.length > 0;
  const shouldShowDescription =
    articleDescription &&
    hasReadableArticleContent &&
    !isDuplicateDescription(articleDescription, articleContent);
  const articleImage = extractedArticle?.image || null;
  const publishedTime = extractedArticle?.publishedTime;
  const articlePublishedAt = publishedTime && Number.isFinite(Date.parse(publishedTime))
    ? publishedTime
    : null;
  const sourceName =
    extractedArticle?.siteName || new URL(url).hostname.replace(/^www\./, "");
  const wordCount = hasReadableArticleContent
    ? articleContent.split(/\s+/).filter(Boolean).length
    : 0;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));
  const sourceLogoSrc = getSourceLogoSrc(url);

  const articleDate = articlePublishedAt
    ? new Date(articlePublishedAt)
    : new Date();
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(articleDate)
    .toUpperCase();

  return (
    <main className="min-h-screen bg-white dark:bg-[#0B0F19] selection:bg-blue-100 selection:text-blue-900">
      <article className="w-full px-3.5 py-4 md:px-6 md:py-8">
        {!articleImage && (
          <div className="max-w-4xl mx-auto relative mb-5 md:mb-6 pr-14 [&>button]:bottom-0 [&>button]:right-0 [&>button]:drop-shadow-none">
            <ArticleShareButton article={{ title: articleTitle, url }} />
            <Topbar
              isOverlay={false}
              article={{
                title: articleTitle,
                url: url,
                publishedTime: articlePublishedAt ?? undefined,
                siteName: sourceName,
              }}
            />
          </div>
        )}

        {articleImage && (
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] md:aspect-auto md:h-[400px] lg:h-[480px] xl:h-[520px] rounded-2xl md:rounded-3xl overflow-hidden mb-5 md:mb-8 shadow-lg md:shadow-xl">
            <img
              src={articleImage}
              alt={articleTitle}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/60" />
            <ArticleShareButton article={{ title: articleTitle, url }} />
            <div className="absolute top-3 md:top-4 left-0 right-0 z-10">
              <Topbar
                isOverlay={true}
                article={{
                  title: articleTitle,
                  url: url,
                  publishedTime: articlePublishedAt ?? undefined,
                  siteName: sourceName,
                }}
              />
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto">
          {/* Unified Toolbar: Metadata (Row 1 on md+) + 3 Action Buttons (Row 2 on md+) */}
          <div className="flex flex-col gap-4 md:gap-3.5 mb-5 md:mb-7 md:py-3.5 md:border-y md:border-slate-200/80 md:dark:border-slate-800">
            {/* Metadata (2nd on mobile, 1st row on md+) */}
            <div className="order-2 md:order-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 px-3 py-2.5 md:p-0 md:border-0 md:rounded-none md:bg-transparent md:dark:bg-transparent flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-x-3 md:gap-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2 md:contents">
                <div className="flex items-center gap-2 min-w-0 group">
                  <SourceLogo
                    src={sourceLogoSrc}
                    alt={`${sourceName} logo`}
                    fallbackLabel={sourceName}
                    sizeClassName="h-5 w-5 md:h-6 md:w-6"
                  />
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-[13px] md:text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate">
                      {sourceName}
                    </span>
                    <BadgeCheck
                      size={16}
                      className="shrink-0 text-blue-500 fill-blue-500/10"
                    />
                  </div>
                </div>
                {articlePublishedAt && (
                  <>
                    <span
                      aria-hidden
                      className="hidden md:inline-block h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600"
                    />
                    <div className="flex items-center gap-1.5 text-[11px] md:text-xs text-slate-500/95 dark:text-slate-400 shrink-0">
                      <Calendar size={12} className="md:w-3.5 md:h-3.5" />
                      <span className="font-medium tracking-tight">
                        {formattedDate}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800 md:border-0 md:pt-0 md:contents">
                <span
                  aria-hidden
                  className="hidden md:inline-block h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600"
                />
                <div className="flex items-center gap-1.5 text-[11.5px] md:text-xs text-slate-500/95 dark:text-slate-400 shrink-0">
                  <Clock size={12} className="md:w-3.5 md:h-3.5" />
                  <span>{readTime} min read</span>
                </div>
                <span
                  aria-hidden
                  className="hidden md:inline-block h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600"
                />
                <ArticleViewsCounter
                  key={url}
                  articleKey={url}
                  title={articleTitle}
                  publishedAt={articlePublishedAt}
                  className="text-[11.5px] md:text-xs text-slate-500/95 dark:text-slate-400 shrink-0"
                  iconClassName="text-slate-400 dark:text-slate-500"
                  iconType="trending"
                />
              </div>
            </div>

            {/* Action Buttons (1st on mobile, 2nd row on md+) */}
            <div className="order-1 md:order-2 grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center md:gap-2.5 w-full">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 md:bg-blue-50/60 px-3.5 md:px-4 text-xs font-semibold text-blue-700 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-blue-500/40 dark:bg-blue-950/35 dark:text-blue-300 dark:focus-visible:ring-offset-slate-950 group"
              >
                <ExternalLink
                  size={14}
                  className="group-hover:scale-110 transition-transform"
                />
                Open Journal
              </a>
              <ListenToDescriptionButton
                title={articleTitle}
                text={articleContent}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-cyan-200 bg-white px-3.5 md:px-4 text-xs font-semibold text-slate-900 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-cyan-500/40 dark:bg-slate-900/95 dark:text-white dark:focus-visible:ring-offset-slate-950"
              />
              <AddNoteButton
                title={articleTitle}
                link={url}
                publishedAt={articlePublishedAt ?? undefined}
                sourceName={sourceName}
                buttonLabel="Add Notes"
                buttonIcon="pencil"
                buttonClassName="hidden md:inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-4 text-xs font-semibold text-slate-900 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-emerald-500/40 dark:bg-slate-900/95 dark:text-white dark:focus-visible:ring-offset-slate-950 group"
              />
            </div>
          </div>

          {/* Headline + Description + Body inside aligned column */}
          <div className="w-full">
            {/* Title */}
            <h5 className="w-full text-[20px] md:text-[26px] lg:text-[32px] font-extrabold md:font-black text-slate-900 dark:text-white leading-[1.22] md:leading-[1.16] text-center md:text-left mb-3 md:mb-4 tracking-tight">
              {articleTitle}
            </h5>

            {shouldShowDescription && (
              <p className="mb-4 md:mb-6 px-2 md:px-0 text-[13px] md:text-[17px] font-normal md:font-medium leading-relaxed text-slate-500/95 dark:text-slate-400 md:text-slate-600 md:dark:text-slate-300 text-center md:text-left">
                {articleDescription}
              </p>
            )}

            <div
              aria-hidden
              className="mx-auto mb-5 h-px w-12 rounded-full bg-slate-200/90 dark:bg-slate-800 md:hidden"
            />

            {/* Content */}
            <div className="w-full prose prose-slate dark:prose-invert max-w-none font-sans">
              {articleContent.split("\n\n").map((para, i) => (
                <p
                  key={i}
                  className="text-[14px] md:text-base lg:text-[16.5px] text-slate-700 dark:text-slate-300 leading-[1.68] md:leading-[1.78] text-center md:text-left mb-4 md:mb-5"
                >
                  {para}
                </p>
              ))}
            </div>
          </div>

          {/* Source Attribution Section */}
          <div className="mt-10 pt-6 md:mt-14 md:pt-8 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 sm:gap-5 p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-800 shadow-xs transition-all duration-300 hover:shadow-md">
              <div className="flex items-center justify-between gap-3 sm:justify-start min-w-0">
                <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
                  <div className="shrink-0 p-2 sm:p-2.5 bg-white/95 dark:bg-slate-800 rounded-xl sm:rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-700">
                    <SourceLogo
                      src={sourceLogoSrc}
                      alt={sourceName}
                      fallbackLabel={sourceName}
                      sizeClassName="h-7 w-7 sm:h-10 sm:w-10"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-[9.5px] sm:text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-[0.18em]">
                        Original Source
                      </h4>
                      <span className="hidden sm:inline-flex rounded-full bg-blue-500/10 dark:bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                        Verified
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate sm:hidden">
                      {sourceName}
                    </p>
                    <p className="hidden sm:block text-slate-500/95 dark:text-slate-400 text-xs md:text-sm leading-relaxed mt-0.5">
                      This content was distilled for a focused reading experience. All rights belong to{" "}
                      <span className="font-bold text-slate-900 dark:text-slate-200">
                        {sourceName}
                      </span>
                      .
                    </p>
                  </div>
                </div>
                <span className="sm:hidden shrink-0 rounded-full bg-blue-500/10 dark:bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                  Verified
                </span>
              </div>

              <p className="sm:hidden text-slate-500/95 dark:text-slate-400 text-xs leading-relaxed">
                This content was distilled for a focused reading experience. All rights belong to{" "}
                <span className="font-bold text-slate-900 dark:text-slate-200">
                  {sourceName}
                </span>
                .
              </p>

              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex sm:inline-flex shrink-0 items-center justify-center gap-1.5 w-full sm:w-auto rounded-xl bg-blue-500/10 hover:bg-blue-500/15 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 py-2.5 px-4 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors group"
              >
                Read original publication
                <ExternalLink
                  size={13}
                  className="sm:w-3.5 sm:h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                />
              </a>
            </div>
          </div>
        </div>
      </article>
    </main>
  );
}
