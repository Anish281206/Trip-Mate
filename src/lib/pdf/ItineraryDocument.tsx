import React from "react";
import {
  Document,
  Image as PdfImage,
  Link as PdfLink,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ItineraryRow } from "@/types/database";
import type { ItineraryStructuredData } from "@/types/chat";

export interface EmbeddedPdfImage {
  dataUri: string;
  title: string;
  sourceName?: string;
}

const CERULEAN = "#007BA7";
const INK = "#0A202E";
const MUTED = "#4B6B7E";
const BORDER = "#D5E6F0";
const SOFT_BG = "#F2F8FB";

const styles = StyleSheet.create({
  page: {
    paddingTop: 34,
    paddingBottom: 42,
    paddingHorizontal: 36,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: INK,
    lineHeight: 1.45,
  },
  headerBanner: {
    backgroundColor: CERULEAN,
    borderRadius: 10,
    padding: 18,
    color: "#FFFFFF",
    marginBottom: 14,
  },
  brandTag: {
    fontSize: 8.5,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    opacity: 0.9,
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    fontSize: 9.5,
  },
  summaryBox: {
    backgroundColor: SOFT_BG,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 11,
    marginBottom: 14,
  },
  imageGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  imageCard: {
    flex: 1,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: BORDER,
  },
  photo: {
    width: "100%",
    height: 105,
    objectFit: "cover",
  },
  photoCaption: {
    fontSize: 7.5,
    color: MUTED,
    paddingHorizontal: 6,
    paddingVertical: 4,
    backgroundColor: SOFT_BG,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: CERULEAN,
    marginTop: 8,
    marginBottom: 8,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  dayCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
  },
  dayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  dayTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: INK,
  },
  dayCost: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: CERULEAN,
  },
  slotRow: {
    marginBottom: 3,
  },
  slotLabel: {
    fontFamily: "Helvetica-Bold",
  },
  noteText: {
    fontSize: 9,
    color: MUTED,
    marginTop: 2,
  },
  table: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: SOFT_BG,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: 9,
  },
  tableFooter: {
    flexDirection: "row",
    backgroundColor: SOFT_BG,
    paddingVertical: 7,
    paddingHorizontal: 8,
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
  },
  colItem: { flex: 3, paddingRight: 6 },
  colBasis: { flex: 2, paddingRight: 6, color: MUTED, fontSize: 8.5 },
  colAmount: { flex: 1.2, textAlign: "right" },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 4,
    paddingRight: 8,
  },
  bulletDot: {
    width: 12,
    fontFamily: "Helvetica-Bold",
    color: CERULEAN,
  },
  bulletText: {
    flex: 1,
  },
  disclaimer: {
    marginTop: 12,
    padding: 9,
    borderRadius: 6,
    backgroundColor: SOFT_BG,
    fontSize: 8,
    color: MUTED,
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: MUTED,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 6,
  },
});

function pdfMoney(amount: number | null | undefined, currency: string): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "-";
  return `${currency} ${Math.round(amount).toLocaleString("en-IN")}`;
}

export function ItineraryDocument({
  itinerary,
  data,
  images,
}: {
  itinerary: ItineraryRow;
  data: ItineraryStructuredData;
  images: EmbeddedPdfImage[];
}) {
  const currency = itinerary.currency || "INR";

  return (
    <Document
      title={itinerary.title}
      author="Tripmate AI Planner"
      subject={`Travel itinerary for ${itinerary.destination}`}
    >
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerBanner}>
          <Text style={styles.brandTag}>Tripmate · Personalized AI Itinerary</Text>
          <Text style={styles.title}>{itinerary.title}</Text>
          <View style={styles.metaRow}>
            <Text>
              Destination: {itinerary.destination}
              {itinerary.origin ? ` (from ${itinerary.origin})` : ""}
            </Text>
            {itinerary.start_date ? (
              <Text>
                Dates: {itinerary.start_date}
                {itinerary.end_date ? ` to ${itinerary.end_date}` : ""}
              </Text>
            ) : null}
            {itinerary.travellers ? (
              <Text>Travellers: {itinerary.travellers}</Text>
            ) : null}
            {itinerary.budget_amount ? (
              <Text>Budget: {pdfMoney(Number(itinerary.budget_amount), currency)}</Text>
            ) : null}
            <Text>
              Estimated total: {pdfMoney(data.estimated_total, currency)}
            </Text>
          </View>
        </View>

        {/* Summary */}
        {data.summary ? (
          <View style={styles.summaryBox}>
            <Text>{data.summary}</Text>
          </View>
        ) : null}

        {/* Embedded Destination Photos */}
        {images.length > 0 ? (
          <View style={styles.imageGrid}>
            {images.slice(0, 3).map((img, idx) => (
              <View key={idx} style={styles.imageCard}>
                <PdfImage src={img.dataUri} style={styles.photo} />
                <Text style={styles.photoCaption}>
                  {img.title.slice(0, 46)}
                  {img.sourceName ? ` · ${img.sourceName}` : ""}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Day-by-day plan */}
        <Text style={styles.sectionTitle}>Day-by-Day Itinerary</Text>
        {(data.days ?? []).map((day) => (
          <View key={day.day} style={styles.dayCard} wrap={false}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayTitle}>
                Day {day.day}
                {day.date ? ` (${day.date})` : ""} — {day.title}
              </Text>
              {typeof day.estimated_cost === "number" && day.estimated_cost > 0 ? (
                <Text style={styles.dayCost}>
                  Est. {pdfMoney(day.estimated_cost, currency)}
                </Text>
              ) : null}
            </View>

            {day.morning ? (
              <Text style={styles.slotRow}>
                <Text style={styles.slotLabel}>Morning: </Text>
                {day.morning}
              </Text>
            ) : null}
            {day.afternoon ? (
              <Text style={styles.slotRow}>
                <Text style={styles.slotLabel}>Afternoon: </Text>
                {day.afternoon}
              </Text>
            ) : null}
            {day.evening ? (
              <Text style={styles.slotRow}>
                <Text style={styles.slotLabel}>Evening: </Text>
                {day.evening}
              </Text>
            ) : null}
            {day.notes ? <Text style={styles.noteText}>Tip: {day.notes}</Text> : null}
          </View>
        ))}

        {/* Estimated Cost Breakdown */}
        <Text style={styles.sectionTitle}>
          Estimated Cost Breakdown (Not a Bookable Package)
        </Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colItem}>Category &amp; Details</Text>
            <Text style={styles.colBasis}>Source / Basis</Text>
            <Text style={styles.colAmount}>Amount</Text>
          </View>

          {(data.cost_breakdown ?? []).map((item, idx) => (
            <View key={idx} style={styles.tableRow} wrap={false}>
              <View style={styles.colItem}>
                <Text>
                  <Text style={styles.slotLabel}>{item.category}: </Text>
                  {item.description}
                </Text>
                {item.booking_url ? (
                  <PdfLink src={item.booking_url}>
                    <Text style={{ color: CERULEAN, fontSize: 8 }}>
                      Open booking link
                    </Text>
                  </PdfLink>
                ) : null}
              </View>
              <Text style={styles.colBasis}>
                {item.basis === "live_quote"
                  ? `Live quote${item.source ? ` (${item.source})` : ""}${
                      item.checked_at
                        ? ` · checked ${new Date(item.checked_at).toLocaleString("en-IN")}`
                        : ""
                    }`
                  : "Estimated"}
              </Text>
              <Text style={styles.colAmount}>
                {pdfMoney(item.amount, currency)}
              </Text>
            </View>
          ))}

          <View style={styles.tableFooter}>
            <Text style={styles.colItem}>Estimated Trip Total</Text>
            <Text style={styles.colBasis}>Combined estimate</Text>
            <Text style={styles.colAmount}>
              {pdfMoney(data.estimated_total, currency)}
            </Text>
          </View>
        </View>

        {/* Booking Guidance */}
        {(data.booking_guidance ?? []).length > 0 ? (
          <View wrap={false}>
            <Text style={styles.sectionTitle}>Booking Guidance</Text>
            {data.booking_guidance.map((tip, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <Text style={styles.bulletDot}>•</Text>
                <Text style={styles.bulletText}>{tip}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.disclaimer}>
          <Text>
            Prices marked &quot;Live quote&quot; were fetched from live providers at
            the timestamp shown and may change prior to booking. Totals combine
            separate flight, hotel, and daily estimates and are not sold as a
            single bookable package.
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            Generated by Tripmate ·{" "}
            {new Date(data.generated_at || itinerary.created_at).toLocaleString(
              "en-IN"
            )}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
