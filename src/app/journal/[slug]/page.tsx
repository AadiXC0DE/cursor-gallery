import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articleParts } from "@/components/journal/article";
import { Block } from "@/components/journal/banner";
import { PostCard } from "@/components/journal/post-card";
import { coverScene } from "@/components/journal/covers";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { SceneHeader } from "@/components/site/scene-header";
import { getPosts } from "@/lib/journal";
import { SITE } from "@/lib/site";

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
  const posts = getPosts();
  const at = posts.findIndex((other) => other.slug === slug);
  const previous = posts[at - 1];
  const next = posts[at + 1];
  const more = posts
    .filter(
      (other) => ![post.slug, previous?.slug, next?.slug].includes(other.slug)
    )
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
        <SceneHeader ground={post.ground} actors={coverScene(post)}>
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
        </SceneHeader>
        <div className="mx-auto flex max-w-[43rem] flex-col gap-6 px-4 pt-14 text-lg leading-[1.75] text-foreground/85 md:pt-20 lg:[&>:nth-child(1_of_[data-figure])]:-mx-36 xl:[&>:nth-child(1_of_[data-figure])]:-mx-52">
          <Body components={articleParts} />
        </div>
      </article>
      <nav
        aria-label="Next and previous"
        className="grid pt-24 md:auto-cols-fr md:grid-flow-col"
      >
        {previous && <Block post={previous} label="Previous" heading="h3" />}
        {next && <Block post={next} label="Next" heading="h3" />}
      </nav>
      <section aria-label="More from the journal" className="shell pt-16">
        <div className="grid gap-x-6 gap-y-12 md:grid-cols-3">
          {more.map((other) => (
            <PostCard key={other.slug} post={other} />
          ))}
        </div>
      </section>
    </>
  );
}
