import { CalendarIcon, CardIcon, ClockIcon, PlusCircleIcon, TruckIcon } from "./icons";
import { SITE } from "@/lib/site";

export const BUSINESS_NOTES = [
  {
    icon: ClockIcon,
    title: "48 hours' notice",
    body: "Everything is cooked fresh to order, so please order at least 48 hours before you need it.",
  },
  {
    icon: CardIcon,
    title: "Payment first",
    body: "Payment must be confirmed before an order is placed. We'll confirm your order and payment details on WhatsApp.",
  },
  {
    icon: TruckIcon,
    title: "Leicester & UK-wide",
    body: "Delivery and pick-up are available within Leicester and beyond, across the UK.",
  },
  {
    icon: PlusCircleIcon,
    title: "Extras available",
    body: `Add ${SITE.extrasList.join(", ").toLowerCase()} at an additional cost. All soups come with assorted meat.`,
  },
  {
    icon: CalendarIcon,
    title: "Events & bulk cooking",
    body: "Trays of food are available for parties, weddings and events, sized to your number of guests.",
  },
];

export function InfoNotes({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`grid gap-6 ${compact ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"}`}>
      {BUSINESS_NOTES.map((n) => (
        <div key={n.title} className="panel p-6">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-700">
            <n.icon width={20} height={20} />
          </span>
          <h3 className="mt-4 text-base font-semibold text-neutral-900">{n.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-neutral-500">{n.body}</p>
        </div>
      ))}
    </div>
  );
}
