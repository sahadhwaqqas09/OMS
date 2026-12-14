import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkDelhiveryServiceability } from "@/lib/integrations/delhivery";

const schema = z.object({
  pinCode: z.string().trim(),
});

export async function POST(req: NextRequest) {
  try {
    const { pinCode } = schema.parse(await req.json());
    const result = await checkDelhiveryServiceability(pinCode);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        configured: false,
        serviceable: false,
        message: err instanceof Error ? err.message : "Serviceability check failed.",
      },
      { status: 400 }
    );
  }
}
