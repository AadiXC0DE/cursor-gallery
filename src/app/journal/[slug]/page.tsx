import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cover, PostCard } from "@/components/journal/post-card";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { getPosts } from "@/lib/journal";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () =>
  getPosts().map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => getPosts().find((post) => post.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = find((await params).slug);
  if (!post) return {};
  const { title, summary: description } = post;
  const url = `/journal/${post.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      publishedTime: post.date,
      siteName: SITE.name,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = find(slug);
  if (!post) notFound();
  const { default: Body } = await import(`@/content/journal/${slug}.mdx`);
  const more = getPosts()
    .filter((other) => other.slug !== slug)
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    url: `${SITE.url}/journal/${slug}`,
    author: { "@type": "Person", name: SITE.author, url: SITE.authorUrl },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Breadcrumbs
        trail={[
          ["Journal", "/journal"],
          [post.title, `/journal/${slug}`],
        ]}
      />
      <article>
        <header
          className={cn(
            "pt-16",
            DARK_GROUNDS.includes(post.ground) ? "text-white" : "text-black"
          )}
          style={{ background: GROUNDS[post.ground] }}
        >
          <div className="shell grid gap-10 py-14 md:py-20 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div className="flex flex-col gap-6">
              <h1 className="display text-5xl md:text-7xl">{post.title}</h1>
              <p className="max-w-xl text-lg leading-relaxed">{post.summary}</p>
              <p className="text-sm">
                <time dateTime={post.date}>
                  {new Date(post.date).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </time>
                , {post.minutes} minute read
              </p>
            </div>
            <Cover post={post} className="!bg-transparent !px-0" />
          </div>
        </header>
        <div className="mx-auto flex max-w-[43rem] flex-col gap-6 px-4 pt-14 text-lg leading-[1.75] text-foreground/85 md:pt-20">
          <Body />
        </div>
      </article>
      <section aria-label="More from the journal" className="shell pt-28">
        <div className="grid gap-x-6 gap-y-12 border-t border-border pt-12 md:grid-cols-3">
          {more.map((other) => (
            <PostCard key={other.slug} post={other} />
          ))}
        </div>
      </section>
    </>
  );
}
