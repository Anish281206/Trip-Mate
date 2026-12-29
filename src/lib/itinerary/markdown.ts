import type { ItineraryStructuredData } from "@/types/chat";

function money(amount: number | undefined, currency: string): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "—";
  return `${currency} ${Math.round(amount).toLocaleString("en-IN")}`;
}

export function buildItineraryMarkdown(options: {
  title: string;
  destination: string;
  origin?: string;
  startDate?: string;
  endDate?: string;
  travellers?: number;
  budget?: number;
  currency: string;
  data: ItineraryStructuredData;
}): string {
  const { title, destination, origin, startDate, endDate, travellers, budget, currency, data } =
    options;
  const lines: string[] = [`# ${title}`, ""];

  if (data.summary) lines.push(data.summary, "");

  lines.push("| Detail | Value |", "| --- | --- |");
  lines.push(`| Destination | ${destination} |`);
  if (origin) lines.push(`| From | ${origin} |`);
  if (startDate) lines.push(`| Dates | ${startDate}${endDate ? ` → ${endDate}` : ""} |`);
  if (travellers) lines.push(`| Travellers | ${travellers} |`);
  if (budget) lines.push(`| Budget | ${money(budget, currency)} |`);
  lines.push(`| Estimated total | ${money(data.estimated_total, currency)} |`, "");

  lines.push("## Day-by-day itinerary", "");
  for (const day of data.days) {
    lines.push(`### Day ${day.day}${day.date ? ` (${day.date})` : ""} — ${day.title}`);
    if (day.morning) lines.push(`- **Morning:** ${day.morning}`);
    if (day.afternoon) lines.push(`- **Afternoon:** ${day.afternoon}`);
    if (day.evening) lines.push(`- **Evening:** ${day.evening}`);
    if (day.notes) lines.push(`- _${day.notes}_`);
    if (day.estimated_cost) lines.push(`- Estimated spend: ${money(day.estimated_cost, currency)}`);
    lines.push("");
  }

  lines.push("## Estimated costs", "", "| Item | Amount | Basis |", "| --- | --- | --- |");
  for (const item of data.cost_breakdown) {
    const basis =
      item.basis === "live_quote"
        ? `Live quote${item.source ? ` · ${item.source}` : ""}${
            item.checked_at ? ` · checked ${new Date(item.checked_at).toLocaleString("en-IN")}` : ""
          }`
        : "Estimate";
    lines.push(`| ${item.category}: ${item.description} | ${money(item.amount, currency)} | ${basis} |`);
  }
  lines.push(`| **Total (estimated)** | **${money(data.estimated_total, currency)}** | |`, "");

  if (data.booking_guidance.length > 0) {
    lines.push("## Booking guidance", "");
    data.booking_guidance.forEach((g) => lines.push(`- ${g}`));
    lines.push("");
  }

  return lines.join("\n");
}
