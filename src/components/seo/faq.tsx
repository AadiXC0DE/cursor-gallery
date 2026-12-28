import { JsonLd } from "@/components/seo/json-ld";
import { FAQ, type FaqPage } from "@/content/faq";

/** Questions people ask, answered in the first sentence. */
export function Faq({ page }: { page: FaqPage }) {
  const questions = FAQ[page];
  return (
    <section
      aria-labelledby="questions"
      className="shell grid gap-8 pt-28 lg:grid-cols-[18rem_1fr] lg:gap-16"
    >
      <JsonLd
        data={{
          "@type": "FAQPage",
          mainEntity: questions.map(({ q, a }) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: { "@type": "Answer", text: a },
          })),
        }}
      />
      <h2 id="questions" className="display text-4xl md:text-5xl">
        Good questions
      </h2>
      <dl className="flex max-w-3xl flex-col">
        {questions.map(({ q, a }) => (
          <div key={q} className="border-t border-border py-6">
            <dt className="text-lg font-bold">{q}</dt>
            <dd className="pt-2 leading-relaxed text-muted-foreground">{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
