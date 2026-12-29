import Link from "next/link";
import { coverScene } from "@/components/journal/covers";
import { Scene } from "@/components/site/scene";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import type { Post } from "@/lib/journal";
import { cn } from "@/lib/utils";

const ground = (post: Post) => ({
  className: DARK_GROUNDS.includes(post.ground) ? "text-white" : "text-black",
  style: { background: GROUNDS[post.ground] },
});

const TITLE =
  "display text-balance group-hover:underline group-hover:decoration-4 group-hover:underline-offset-4";

/** The story on top: the full width, with its cover acting next to it. */
export function Lead({ post }: { post: Post }) {
  const { className, style } = ground(post);
  return (
    <article>
      <Link
        href={`/journal/${post.slug}`}
        className={cn(
          "group relative block overflow-hidden -outline-offset-8",
          className
        )}
        style={style}
      >
        <div className="shell flex flex-col justify-center py-12 md:min-h-[38rem]">
          <div className="relative z-10 flex flex-col gap-6 md:w-1/2">
            <h2 className={cn(TITLE, "text-5xl md:text-8xl")}>{post.title}</h2>
            <p className="max-w-md text-lg leading-relaxed">{post.summary}</p>
            <p className="text-sm font-semibold">{post.minutes} minute read</p>
          </div>
        </div>
        <Scene
          actors={coverScene(post)}
          className="relative inset-auto h-80 md:absolute md:inset-y-0 md:left-1/2 md:right-0 md:h-auto"
        />
      </Link>
    </article>
  );
}

/** A story as a block of its own colour, words on top and cover below. */
export function Block({
  post,
  label,
  heading: Heading = "h2",
  className,
}: {
  post: Post;
  /** Where it leads, when that is the point of the block. */
  label?: string;
  heading?: "h2" | "h3";
  className?: string;
}) {
  const { className: ink, style } = ground(post);
  return (
    <article className={cn("flex", className)}>
      <Link
        href={`/journal/${post.slug}`}
        className={cn(
          "group flex w-full flex-col overflow-hidden -outline-offset-8",
          ink
        )}
        style={style}
      >
        <div className="flex flex-col gap-3 p-6 md:p-8">
          {label && <p className="text-lg font-bold">{label}</p>}
          <Heading className={cn(TITLE, "text-3xl md:text-4xl")}>
            {post.title}
          </Heading>
          <p className="max-w-md leading-relaxed">{post.summary}</p>
        </div>
        <div className="relative mt-auto h-72 md:h-80">
          <Scene actors={coverScene(post)} />
        </div>
      </Link>
    </article>
  );
}
