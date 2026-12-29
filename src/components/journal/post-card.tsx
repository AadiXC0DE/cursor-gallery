import Link from "next/link";
import { coverScene } from "@/components/journal/covers";
import { Scene } from "@/components/site/scene";
import { GROUNDS } from "@/lib/art/grounds";
import type { Post } from "@/lib/journal";

/** The drawings a post is about, on its colour, doing what it is about. */
export function Cover({ post, className }: { post: Post; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden ${className ?? ""}`}
      style={{ background: GROUNDS[post.ground] }}
    >
      <Scene actors={coverScene(post)} />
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
