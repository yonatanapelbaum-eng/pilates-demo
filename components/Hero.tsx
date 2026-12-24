import type { Content } from "@/lib/content";
import Photo from "./Photo";

export default function Hero({ hero, image }: { hero: Content["hero"]; image: Content["images"]["hero"] }) {
  return (
    <section id="top" data-hide-float aria-labelledby="hero-title" className="relative pb-10 pt-2 lg:pb-16 lg:pt-6">
      <div className="mx-auto flex max-w-page flex-col gap-6 px-4 md:px-8 lg:flex-row lg:items-center lg:gap-14">
        {/* Text: the start (right) side on desktop, below the picture on a phone. */}
        <div className="order-2 lg:order-1 lg:w-[46%]">
          <h1 id="hero-title" data-reveal className="text-[clamp(32px,10.4vw,44px)] font-medium leading-[1.05] tracking-[-0.025em] md:text-[clamp(40px,7.4vw,80px)] lg:text-display">
            {hero.title}
          </h1>
          <p data-reveal className="mt-5 max-w-[34ch] text-body lg:mt-7 lg:text-lead">
            {hero.subtitle}
          </p>
          <div data-reveal className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:mt-9">
            <a href={hero.primary.href} className="btn btn-primary w-full sm:w-auto">
              {hero.primary.label}
            </a>
            <a href={hero.secondary.href} className="btn btn-outline w-full sm:w-auto">
              {hero.secondary.label}
            </a>
          </div>

          <dl data-reveal className="mt-9 grid grid-cols-3 gap-4 lg:mt-12 lg:max-w-[520px]">
            {hero.stats.map((s) => (
              <div key={s.label} className="flex flex-col">
                <dt className="order-2 mt-1 text-small font-semibold">{s.label}</dt>
                <dd className="order-1 font-display text-lead font-medium tabular">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* The picture */}
        <div className="order-1 lg:order-2 lg:flex-1">
          <div className="shutter relative aspect-[4/3] overflow-hidden rounded-3xl bg-sand">
            <Photo
              src={image.src}
              fallback={image.fallback}
              alt={image.alt}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1024px) 52vw, 100vw"
              className="object-cover object-[60%_50%]"
            />
            <p className="absolute left-3 top-3 rounded-full bg-sage px-4 py-2 text-small font-semibold text-ink lg:bottom-6 lg:left-6 lg:top-auto">
              {hero.tag}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
