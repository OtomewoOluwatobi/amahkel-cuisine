import Image from "next/image";
import Link from "next/link";
import { DishCard } from "@/components/DishCard";
import { InfoNotes } from "@/components/InfoNotes";
import { CalendarIcon, WhatsAppIcon } from "@/components/icons";
import { FavouritesCarousel } from "@/components/FavouritesCarousel";
import { getCategories, getFeaturedDishes } from "@/lib/queries";
import { waMeLink } from "@/lib/whatsapp-link";
import { whatsappNumber } from "@/lib/site";
import { getRewardOffer } from "@/lib/rewards-server";
import { formatGBP } from "@/lib/money";
import { DishImage } from "@/components/DishImage";

export default async function HomePage() {
  const [featured, categories, waNumber, reward] = await Promise.all([
    getFeaturedDishes(8), getCategories(), whatsappNumber(), getRewardOffer(),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="bg-brand-900 text-white">
        <div className="container-page grid items-center gap-10 py-12 md:py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">
          <div>
            <p className="badge-float bg-sun-500 text-brand-950">
              Nigerian kitchen · Leicester, UK
            </p>
            <h1 className="mt-6 text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] md:text-[44px] xl:text-[52px]">
              Authentic Nigerian food, <span className="text-sun-400">cooked fresh</span> for you.
            </h1>
            <p className="mt-3 font-script text-[28px] text-brand-300 md:text-[34px]">…love at first bite</p>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-50/85 md:text-lg">
              Party jollof, rich soups, peppered meats and small chops, by the portion or in 2L, 3L and 4L party trays. Delivered
              across Leicester and the UK.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/menu" className="btn-sun">Browse the menu</Link>
              {waNumber && (
                <a href={waMeLink(waNumber, "Hello Amahkel Cuisine, I'd like to make an enquiry.")} target="_blank" rel="noopener" className="btn border border-white/40 text-white hover:bg-white/10">
                  <WhatsAppIcon /> Chat on WhatsApp
                </a>
              )}
            </div>
            <p className="mt-6 text-sm text-brand-100/70">Please order at least 48 hours ahead.</p>
          </div>
          <div className="grid grid-cols-3 gap-3 md:gap-4">
            {[1, 2, 3, 4, 5, 6].map((n, i) => (
              <div key={n} className={`overflow-hidden rounded-2xl ${i % 2 ? "translate-y-4" : ""}`}>
                <Image src={`/images/food-${n}.jpg`} alt="A dish from Amahkel Cuisine" width={300} height={210} className="aspect-square h-full w-full object-cover" priority={i < 3} />
              </div>
            ))}
          </div>
        </div>
        <FavouritesCarousel />
      </section>

      {reward && (
        <section className="container-page pt-10 md:pt-14" aria-labelledby="gift-heading">
          <div className="overflow-hidden rounded-2xl bg-brand-900 text-white">
            <div className="grid md:grid-cols-[minmax(0,1.3fr)_minmax(240px,0.7fr)]">
              <div className="p-6 sm:p-9 lg:p-12">
                <p className="text-sm font-semibold text-sun-400">A little extra from our kitchen</p>
                <h2 id="gift-heading" className="mt-3 max-w-xl text-[28px] leading-tight font-semibold md:text-[38px]">
                  Spend {formatGBP(reward.thresholdPence)}, enjoy a gift on us.
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-50/90">
                  Add your favourites to your order and we&apos;ll include one free {reward.dishName} ({reward.variantLabel}) when your food and priced extras reach {formatGBP(reward.thresholdPence)}.
                </p>
                <div className="mt-6 border-t border-white/20 pt-5 text-sm leading-relaxed text-brand-50/85">
                  <p>One gift per qualifying order, added automatically at checkout.</p>
                  <p className="mt-1">Delivery charges and extras priced later on WhatsApp do not count towards the minimum.</p>
                </div>
                <Link href="/menu" className="btn-sun mt-6">Explore the menu</Link>
              </div>
              <div className="min-h-56 bg-brand-50 md:min-h-full">
                <DishImage src={reward.imageUrl} name={reward.dishName} />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      <section className="container-page pt-10 md:pt-12">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {categories.map((c) => (
            <Link key={c.id} href={`/menu#${c.slug}`} className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-neutral-200 px-4 text-sm font-medium whitespace-nowrap text-neutral-900 transition hover:border-neutral-900">
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-page py-10 md:py-12">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="section-title">Customer favourites</h2>
            <p className="section-sub">Pick a single portion or a party tray.</p>
          </div>
          <Link href="/menu" className="btn-outline hidden md:inline-flex">See full menu</Link>
        </div>
        <div className="grid gap-4 rounded-2xl bg-neutral-50 p-3 sm:p-4 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((d) => <DishCard key={d.id} dish={d} featured />)}
        </div>
        <Link href="/menu" className="btn-outline mt-8 w-full md:hidden">See full menu</Link>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-28 bg-neutral-50 py-12 md:py-16">
        <div className="container-page">
          <h2 className="section-title">How ordering works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {[
              ["Choose your food", "Add single portions or 2L / 3L / 4L trays to your cart. Add extras like pomo or smoked fish."],
              ["Pick a date", "Choose delivery or pick-up at least 48 hours ahead, and give us your UK address."],
              ["Confirm payment", "We'll message you on WhatsApp to confirm your order and payment. Your order is placed once payment is confirmed."],
              ["Enjoy!", "We cook fresh and deliver in Leicester or send across the UK. Love at first bite."],
            ].map(([title, body], i) => (
              <li key={title} className="panel p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-sun-500 text-base font-semibold text-brand-950">{i + 1}</span>
                <h3 className="mt-4 text-base font-semibold text-neutral-900">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-500">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Business notes */}
      <section className="container-page py-12 md:py-16">
        <h2 className="section-title">Good to know</h2>
        <p className="section-sub mb-8">A few things to know before you order.</p>
        <InfoNotes />
      </section>

      {/* Events banner */}
      <section className="container-page">
        <div className="relative overflow-hidden rounded-2xl bg-brand-900 p-8 text-white md:p-12">
          <div className="absolute inset-0 opacity-25">
            <Image src="/images/hero-food.jpg" alt="" fill className="object-cover" sizes="100vw" />
          </div>
          <div className="relative max-w-xl">
            <span className="badge-float gap-1.5 bg-sun-500 text-brand-950"><CalendarIcon width={14} height={14} /> Events</span>
            <h2 className="mt-4 text-[28px] leading-tight font-semibold md:text-[36px]">Available for event and bulk cooking</h2>
            <p className="mt-3 text-brand-50/85">Birthdays, weddings, church and office events. Tell us your guest numbers and we'll plan the trays.</p>
            <Link href="/events" className="btn-sun mt-6">Plan your event</Link>
          </div>
        </div>
      </section>
    </>
  );
}
