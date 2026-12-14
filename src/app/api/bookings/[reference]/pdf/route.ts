import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { formatDateLong, formatINR } from "@/lib/utils";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/bookings/[reference]/pdf — downloadable booking confirmation.
 * Server-generated PDF (pdfkit). Owner or admin only.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ reference: string }> },
) {
  try {
    const user = await requireUser();
    const { reference } = await ctx.params;

    const booking = await prisma.booking.findUnique({
      where: { reference },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        package: {
          include: {
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
            destination: { select: { name: true, city: true, country: true } },
          },
        },
        travelDate: true,
        travellers: true,
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    if (!booking) return new NextResponse("Booking not found", { status: 404 });
    if (booking.userId !== user.id && user.role !== "ADMIN") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const stream = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];
    stream.on("data", (c) => chunks.push(c));
    const done = new Promise<Buffer>((resolve) =>
      stream.on("end", () => resolve(Buffer.concat(chunks))),
    );

    /* ---------------- design ---------------- */
    const INK = "#0A0F1E";
    const GOLD = "#C9A45C";
    const GREY = "#5D688A";

    stream.rect(0, 0, 595.28, 128).fill("#0A0F1E");
    stream.fillColor("#FAF6EF").font("Helvetica-Bold").fontSize(26).text("VOYARA", 50, 44);
    stream
      .fillColor(GOLD)
      .font("Helvetica")
      .fontSize(9)
      .text("D E S C O R E   P L A C E S .   C R E A T E   S T O R I E S .", 50, 78);
    stream
      .fillColor("#8F97B3")
      .fontSize(8.5)
      .text("Booking Confirmation  ·  Demo document (no real payment)", 50, 98);

    stream.fillColor(GREY).font("Helvetica").fontSize(8).text("BOOKING REFERENCE", 400, 44, { width: 145, align: "right" });
    stream.fillColor("#FAF6EF").font("Helvetica-Bold").fontSize(16).text(booking.reference, 400, 56, { width: 145, align: "right" });
    stream.fillColor(GOLD).font("Helvetica-Bold").fontSize(9).text(booking.status, 400, 78, { width: 145, align: "right" });

    let y = 160;
    const section = (title: string) => {
      stream.fillColor(GOLD).font("Helvetica-Bold").fontSize(8.5).text(title.toUpperCase(), 50, y);
      y += 16;
      stream.moveTo(50, y - 4).lineTo(545, y - 4).strokeColor("#E4D8C4").lineWidth(0.75).stroke();
      y += 6;
    };
    const line = (label: string, value: string, opts: { bold?: boolean } = {}) => {
      stream.fillColor(GREY).font("Helvetica").fontSize(9).text(label, 50, y, { width: 190 });
      stream
        .fillColor(INK)
        .font(opts.bold ? "Helvetica-Bold" : "Helvetica")
        .fontSize(opts.bold ? 10.5 : 9.5)
        .text(value, 250, y, { width: 295 });
      y += 17;
    };

    section("Trip");
    line("Package", booking.package.name, { bold: true });
    line("Destination", `${booking.package.destination.name}, ${booking.package.destination.country}`);
    line("Departure", formatDateLong(booking.travelDate.date));
    line("Duration", `${booking.package.durationDays} days`);

    y += 6;
    section("Travellers");
    line("Lead traveller", booking.user.name);
    line("Email", booking.user.email);
    if (booking.user.phone) line("Phone", booking.user.phone);
    line(
      "Party",
      `${booking.adults} adult(s)${booking.children ? `, ${booking.children} child(ren)` : ""}`,
    );
    booking.travellers.forEach((t, i) => {
      line(`  ${i + 1}. ${t.name}`, `Age ${t.age}${t.gender ? ` · ${t.gender}` : ""} · ${t.type.toLowerCase()}`);
    });

    y += 6;
    section("Payment (simulated)");
    line("Base price", formatINR(booking.basePrice));
    line("Taxes & fees", formatINR(booking.taxAmount));
    if (booking.discountAmount > 0) {
      line(`Discount${booking.couponCode ? ` (${booking.couponCode})` : ""}`, `− ${formatINR(booking.discountAmount)}`);
    }
    line("Total", formatINR(booking.totalAmount), { bold: true });
    const p = booking.payments[0];
    if (p) {
      line("Transaction ID", p.transactionId);
      line("Method", p.method.replace("_", " "));
      line("Payment status", p.status.replace(/_/g, " "));
    } else {
      line("Payment status", booking.paymentStatus.replace(/_/g, " "));
    }

    y += 10;
    stream.roundedRect(50, y, 495, 54, 8).fillColor("#F5EFE5").fill();
    stream
      .fillColor("#A5813F")
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("DEMO PAYMENT — NO REAL MONEY WAS TRANSFERRED", 64, y + 12, { width: 465 });
    stream
      .fillColor(GREY)
      .font("Helvetica")
      .fontSize(8.5)
      .text(
        `This confirmation was generated by a demonstration booking platform. The transaction shown is fully simulated. Questions: ${new URL(env.appUrl).host}`,
        64,
        y + 28,
        { width: 465, lineGap: 2 },
      );

    stream
      .fillColor("#8F97B3")
      .fontSize(7.5)
      .text(
        `Issued ${formatDateLong(new Date())} · Voyara demo · Booking ${booking.reference}`,
        50,
        770,
        { width: 495, align: "center" },
      );

    stream.end();
    const pdf = await done;

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="voyara-${booking.reference}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return new NextResponse(error.message, { status: error.status });
    }
    console.error("[pdf]", error);
    return new NextResponse("Failed to generate PDF", { status: 500 });
  }
}
