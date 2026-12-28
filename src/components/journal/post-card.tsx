import Link from "next/link";
import { GROUNDS } from "@/lib/art/grounds";
import type { Post } from "@/lib/journal";

/** The drawings a post is about, on its colour. */
export function Cover({ post, className }: { post: Post; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-[6%] px-[8%] ${className ?? ""}`}
      style={{ background: GROUNDS[post.ground] }}
    >
      {post.cover.map((art) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={art}
          src={`/art/${art}.svg`}
          alt=""
          className="min-w-0 max-w-40 flex-1"
        />
      ))}
    </div>
  );
}

export function PostCard({
  post,
  heading: Heading = "h3",
}: {
  post: Post;
  heading?: "h2" | "h3";
}) {
  return (
    <article className="group relative flex flex-col gap-4">
      <Cover post={post} className="aspect-[4/3]" />
      <Heading className="text-xl font-bold leading-snug text-balance">
        <Link
          href={`/journal/${post.slug}`}
          className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4"
        >
          {post.title}
        </Link>
      </Heading>
      <p className="leading-relaxed text-muted-foreground">{post.summary}</p>
    </article>
  );
}
