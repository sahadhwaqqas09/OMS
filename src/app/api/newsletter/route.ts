import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { subscribeNewsletter } from "@/lib/db";

const schema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export async function POST(req: NextRequest) {
  try {
    const { email } = schema.parse(await req.json());
    const result = await subscribeNewsletter(email);
    return NextResponse.json({
      success: true,
      alreadySubscribed: result.alreadySubscribed,
      message: result.alreadySubscribed
        ? "This email is already subscribed to the ONE MAN SHOW PERFUMES private ledger."
        : "Welcome to the ONE MAN SHOW PERFUMES private ledger.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Subscription failed." },
      { status: 400 }
    );
  }
}
